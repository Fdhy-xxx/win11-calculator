/**
 * 计算器核心状态机（Composable）。
 *
 * 视图层只负责渲染与事件绑定，所有状态与运算逻辑集中在此。
 * 对外契约项：expression / currentValue / error / press / activeKeyId / memory / hasMemory。
 *
 * 运算一律走 utils/decimal.js，避免浮点误差直接暴露给用户。
 */
import { computed, getCurrentInstance, onMounted, onUnmounted, ref } from 'vue'
import {
  MAX_SIGNIFICANT,
  add,
  subtract,
  multiply,
  divide,
  formatResult,
  trimFloatError,
} from '../utils/decimal.js'
import { resolveKeyId } from '../utils/keyboardMap.js'

/** 数字键 id → 数字字符。 */
const DIGITS = {
  zero: '0',
  one: '1',
  two: '2',
  three: '3',
  four: '4',
  five: '5',
  six: '6',
  seven: '7',
  eight: '8',
  nine: '9',
}

/** 运算符 id → 显示符号（减号使用 U+2212，与键盘区一致）。 */
const OPERATOR_SYMBOLS = {
  add: '+',
  subtract: '−',
  multiply: '×',
  divide: '÷',
}

/** 除零错误文案。 */
const DIVIDE_BY_ZERO_MESSAGE = '除数不能为零'

/** 平方结果超出双精度可表示范围时的文案。 */
const OVERFLOW_MESSAGE = '溢出'

/** 对负数开平方等非法数学输入时的文案。 */
const INVALID_INPUT_MESSAGE = '无效输入'

/**
 * 统计数值文本中的有效数字位数（忽略正负号、小数点与前导零）。
 *
 * @param {string} text 数值文本，如 '0.0123'、'-45.6'
 * @return {number} 有效数字位数
 */
function countSignificantDigits(text) {
  const digitsOnly = text.replace(/[-.]/g, '').replace(/^0+/, '')
  return digitsOnly.length
}

/**
 * 依据运算符 id 执行十进制运算。
 *
 * @param {string} operator 运算符 id：add / subtract / multiply / divide
 * @param {number} left 左操作数
 * @param {number} right 右操作数
 * @return {number} 运算结果；除零时为 ±Infinity 或 NaN，由调用方判定
 */
function calculate(operator, left, right) {
  switch (operator) {
    case 'add':
      return add(left, right)
    case 'subtract':
      return subtract(left, right)
    case 'multiply':
      return multiply(left, right)
    case 'divide':
      return divide(left, right)
    default:
      return right
  }
}

/**
 * 创建计算器状态机。
 *
 * @return {{expression: import('vue').Ref<string>, currentValue: import('vue').Ref<string>, error: import('vue').Ref<string>, press: (keyId: string) => void}}
 *     契约项与内部状态严格分离，内部状态不外泄
 */
export function useCalculator() {
  /** 顶部历史表达式，如 '12 +'、'12 + 3 ='、''。 */
  const expression = ref('')
  /** 底部当前显示值，如 '0'、'12.5'。 */
  const currentValue = ref('0')
  /** 错误文案，非空即错误态。 */
  const error = ref('')

  // ---- 内部状态（不对外暴露）----
  /** 待参与运算的左操作数。 */
  let firstOperand = null
  /** 当前挂起的运算符 id。 */
  let pendingOperator = null
  /** 下一次输入数字时是否要「替换」而不是「追加」。 */
  let waitingForOperand = false
  /** 上一次结算使用的运算符，供连续等号复用。 */
  let lastOperator = null
  /** 上一次结算使用的右操作数，供连续等号复用。 */
  let lastOperand = null
  /**
   * 当前 currentValue 是否由「单目运算 / 百分比」在挂起运算符下生成。
   *
   * 用于区分两种 waitingForOperand === true 的形态：
   * - `5 + =`：用户没输入新操作数，等号应复用 firstOperand（5 + 5）
   * - `12 + x² =`：单目已产出 144 作为右操作数，等号应使用 currentValue（12 + 144）
   * 两者都要求「下一个数字键替换显示」，所以 waitingForOperand 仍置 true。
   */
  let operandFromUnary = false

  /** 最近一次由物理键盘触发的按键 id，仅供 UI 做按下闪现。 */
  const activeKeyId = ref(null)
  /** 闪现复位定时器句柄（内部使用）。 */
  let flashTimer = null

  /** 内存寄存器值，null 表示未存储。 */
  const memory = ref(null)
  /** 是否已存值：供 MC/MR 启用与高亮，以及禁用态样式。 */
  const hasMemory = computed(() => memory.value !== null)

  /**
   * 全量复位内部状态与显示（C 键语义，同时用于错误态下的自动复位）。
   *
   * @return {void}
   */
  function resetAll() {
    expression.value = ''
    currentValue.value = '0'
    error.value = ''
    firstOperand = null
    pendingOperator = null
    waitingForOperand = false
    lastOperator = null
    lastOperand = null
    operandFromUnary = false
  }

  /**
   * 进入错误态：显示文案、清空悬挂的运算状态，并让下一个数字重新开始。
   *
   * @param {string} message 错误文案
   * @return {void}
   */
  function enterErrorState(message) {
    error.value = message
    currentValue.value = message
    firstOperand = null
    pendingOperator = null
    lastOperator = null
    lastOperand = null
    waitingForOperand = true
    operandFromUnary = false
  }

  /**
   * 输入一个数字字符。
   *
   * @param {string} digit 单个数字字符 '0'-'9'
   * @return {void}
   */
  function inputDigit(digit) {
    if (error.value) resetAll()

    // 一旦落笔输入数字，currentValue 就重新变回「用户手打的普通操作数」
    operandFromUnary = false

    if (waitingForOperand) {
      // 结算完毕或错误复位后开始全新输入，历史表达式应清空；
      // 但刚按完运算符时 pendingOperator 不为 null（如 '12 +' 后按 5），必须保留上下文
      if (pendingOperator === null) expression.value = ''
      currentValue.value = digit
      waitingForOperand = false
      return
    }

    if (currentValue.value === '0') {
      currentValue.value = digit
      return
    }

    // 负数零（如 '-0'）后追加数字时保留负号
    if (currentValue.value === '-0') {
      currentValue.value = `-${digit}`
      return
    }

    if (countSignificantDigits(currentValue.value) >= MAX_SIGNIFICANT) return

    currentValue.value += digit
  }

  /**
   * 输入小数点，已存在小数点时忽略。
   *
   * @return {void}
   */
  function inputDecimal() {
    if (error.value) resetAll()

    // 同 inputDigit：开始手打小数即视为普通操作数
    operandFromUnary = false

    if (waitingForOperand) {
      // 与 inputDigit 同款语义：仅在无挂起运算符（即结算完毕/错误复位）时清空历史
      if (pendingOperator === null) expression.value = ''
      currentValue.value = '0.'
      waitingForOperand = false
      return
    }

    if (currentValue.value.includes('.')) return

    currentValue.value += '.'
  }

  /**
   * 退格：删除末位字符；删空或只剩负号时回到 '0'。错误态下忽略。
   *
   * @return {void}
   */
  function backspace() {
    if (error.value) return

    const next = currentValue.value.slice(0, -1)
    if (next === '' || next === '-' || next === '-0') {
      currentValue.value = '0'
      return
    }

    currentValue.value = next
  }

  /**
   * CE：只清除当前输入，保留已挂起的运算与历史表达式。
   *
   * @return {void}
   */
  function clearEntry() {
    currentValue.value = '0'
    waitingForOperand = false
    error.value = ''
    operandFromUnary = false
  }

  /**
   * C：全部复位。
   *
   * @return {void}
   */
  function clearAll() {
    resetAll()
  }

  /**
   * 按下运算符：必要时先结算前一步，再挂起新运算符。
   *
   * @param {string} operatorId 运算符 id：add / subtract / multiply / divide
   * @return {void}
   */
  function pressOperator(operatorId) {
    if (error.value) return

    const symbol = OPERATOR_SYMBOLS[operatorId]

    // 连续按运算符：只替换符号，不重复结算，currentValue 保持不变
    // 若 currentValue 已由单目运算产出（如 12 + x²），它是一个真实右操作数，此时应结算而非替换
    if (pendingOperator !== null && waitingForOperand && !operandFromUnary) {
      pendingOperator = operatorId
      expression.value = `${formatResult(firstOperand)} ${symbol}`
      return
    }

    let left

    if (pendingOperator !== null) {
      // 链式运算：先结算挂起的那一步，例如 1 + 2 + → 按下第二个 + 时先得 3
      const right = Number(currentValue.value)
      const result = calculate(pendingOperator, firstOperand, right)
      if (!Number.isFinite(result)) {
        // 结算失败也要先把算式补全再进错误态，否则历史表达式会停在 '2 ÷'
        expression.value = `${formatResult(firstOperand)} ${OPERATOR_SYMBOLS[pendingOperator]} ${formatResult(right)} =`
        enterErrorState(DIVIDE_BY_ZERO_MESSAGE)
        return
      }
      currentValue.value = formatResult(result)
      left = result
    } else {
      left = Number(currentValue.value)
    }

    firstOperand = left
    pendingOperator = operatorId
    waitingForOperand = true
    lastOperator = null
    lastOperand = null
    operandFromUnary = false
    expression.value = `${formatResult(left)} ${symbol}`
  }

  /**
   * 按下等号：结算挂起运算，或复现上一次运算（连续等号）。
   *
   * @return {void}
   */
  function pressEquals() {
    if (error.value) return

    let operator = pendingOperator
    let left
    let right

    if (pendingOperator !== null) {
      left = firstOperand
      // 刚按完运算符就按等号 → 右操作数取左操作数（5 + = → 10）；
      // 但若显示值已由单目运算/百分比产出（12 + x² =），它是真实右操作数（12 + 144）
      right = waitingForOperand && !operandFromUnary ? firstOperand : Number(currentValue.value)
    } else if (lastOperator !== null) {
      // 连续等号：以当前显示值作为左操作数，重复上一次运算
      operator = lastOperator
      left = Number(currentValue.value)
      right = lastOperand
    } else {
      return
    }

    const result = calculate(operator, left, right)

    // 先落地完整算式再判断结果：除零进入错误态时，历史表达式也要保留 '2 ÷ 0 =' 的完整形态
    expression.value = `${formatResult(left)} ${OPERATOR_SYMBOLS[operator]} ${formatResult(right)} =`

    if (!Number.isFinite(result)) {
      enterErrorState(DIVIDE_BY_ZERO_MESSAGE)
      return
    }

    currentValue.value = formatResult(result)

    firstOperand = null
    pendingOperator = null
    lastOperator = operator
    lastOperand = right
    waitingForOperand = true
    operandFromUnary = false
  }

  /**
   * 把单目运算结果落到显示与表达式上。
   *
   * 若当前有挂起的二元运算符，表达式拼成 `${左操作数} ${符号} ${单目形态}`，
   * 但**不动** firstOperand / pendingOperator，因此随后按等号能正常结算。
   *
   * @param {number} result 单目运算结果
   * @param {string} unaryText 单目形态文本，如 'sqr(12)'、'√(9)'、'1/(4)'
   * @return {void}
   */
  function commitUnaryResult(result, unaryText) {
    currentValue.value = formatResult(result)
    expression.value =
      pendingOperator === null
        ? unaryText
        : `${formatResult(firstOperand)} ${OPERATOR_SYMBOLS[pendingOperator]} ${unaryText}`
    waitingForOperand = true
    // 有挂起运算符时，这个 currentValue 就是下一步结算的右操作数
    operandFromUnary = pendingOperator !== null
    lastOperator = null
    lastOperand = null
  }

  /**
   * 执行单目运算：1/x、x²、√x。
   *
   * @param {'reciprocal'|'square'|'squareRoot'} kind 单目运算类型
   * @return {void}
   */
  function applyUnary(kind) {
    if (error.value) return

    const current = Number(currentValue.value)
    const currentText = formatResult(current)

    if (kind === 'reciprocal') {
      if (current === 0) {
        enterErrorState(DIVIDE_BY_ZERO_MESSAGE)
        return
      }
      commitUnaryResult(divide(1, current), `1/(${currentText})`)
      return
    }

    if (kind === 'square') {
      const squared = multiply(current, current)
      if (!Number.isFinite(squared)) {
        enterErrorState(OVERFLOW_MESSAGE)
        return
      }
      commitUnaryResult(squared, `sqr(${currentText})`)
      return
    }

    if (kind === 'squareRoot') {
      if (current < 0) {
        enterErrorState(INVALID_INPUT_MESSAGE)
        return
      }
      // 借 decimal.js 的 trimFloatError 收口，避免 √2 之类的浮点尾数误差
      commitUnaryResult(trimFloatError(Math.sqrt(current)), `√(${currentText})`)
    }
  }

  /**
   * 正负号：翻转当前操作数的符号，保留输入态尾部小数点。
   *
   * 两种形态：
   * - 刚按完运算符（如 `5 +`）→ 翻转待运算的 firstOperand 并重写表达式
   * - 其余情况 → 直接翻转显示串首位 '-'，不做数值转换（'5.' → '-5.'）
   *
   * @return {void}
   */
  function toggleSign() {
    if (error.value) return

    if (pendingOperator !== null && waitingForOperand) {
      firstOperand = firstOperand === 0 ? 0 : -firstOperand
      currentValue.value = formatResult(firstOperand)
      expression.value = `${formatResult(firstOperand)} ${OPERATOR_SYMBOLS[pendingOperator]}`
      return
    }

    // '0' / '0.' / '0.0' 这类零值取反无意义，保持原样
    if (Number(currentValue.value) === 0) return

    currentValue.value = currentValue.value.startsWith('-') ? currentValue.value.slice(1) : `-${currentValue.value}`
  }

  /**
   * 百分比：按 Windows 标准模式语义区分三种情形。
   *
   * - 无挂起运算符：v / 100（50 % → 0.5）
   * - 挂起 + / −：firstOperand * v / 100（200 + 10 % → 20）
   * - 挂起 × / ÷：v / 100（200 × 10 % → 0.1）
   *
   * @return {void}
   */
  function applyPercent() {
    if (error.value) return

    const current = Number(currentValue.value)
    const currentText = formatResult(current)

    if (pendingOperator === null) {
      currentValue.value = formatResult(divide(current, 100))
      expression.value = `${currentText}%`
    } else if (pendingOperator === 'add' || pendingOperator === 'subtract') {
      currentValue.value = formatResult(divide(multiply(firstOperand, current), 100))
      expression.value = `${formatResult(firstOperand)} ${OPERATOR_SYMBOLS[pendingOperator]} ${currentText}%`
    } else {
      currentValue.value = formatResult(divide(current, 100))
      expression.value = `${formatResult(firstOperand)} ${OPERATOR_SYMBOLS[pendingOperator]} ${currentText}%`
    }

    waitingForOperand = true
    operandFromUnary = pendingOperator !== null
    lastOperator = null
    lastOperand = null
  }

  // ---- 内存寄存器操作（memory 不参与 resetAll，C/CE 不清内存，只有 MC 清）----

  /**
   * MC：清空内存寄存器。
   *
   * @return {void}
   */
  function memoryClear() {
    if (error.value) return
    memory.value = null
  }

  /**
   * MS：把当前显示值存入内存。
   *
   * @return {void}
   */
  function memoryStore() {
    if (error.value) return
    memory.value = trimFloatError(Number(currentValue.value))
  }

  /**
   * M+：内存 += 当前显示值；空内存时等价于 MS。
   *
   * @return {void}
   */
  function memoryAdd() {
    if (error.value) return
    const current = Number(currentValue.value)
    memory.value = memory.value === null ? trimFloatError(current) : add(memory.value, current)
  }

  /**
   * M−：内存 -= 当前显示值；空内存时记为负值。
   *
   * @return {void}
   */
  function memorySubtract() {
    if (error.value) return
    const current = Number(currentValue.value)
    memory.value =
      memory.value === null ? trimFloatError(-current) : subtract(memory.value, current)
  }

  /**
   * MR：把内存值作为一次新的数值输入填入显示区。
   *
   * @return {void}
   */
  function memoryRecall() {
    if (error.value || memory.value === null) return
    currentValue.value = formatResult(memory.value)
    waitingForOperand = false
    // 与「输入一个数字」语义一致：无挂起运算符时清空历史算式，有则保留（如 '12 +'）
    if (pendingOperator === null) expression.value = ''
  }

  /**
   * 唯一事件入口：按 keyId 分发到对应处理函数。
   *
   * @param {string} keyId 键盘区 KEYS[].id 之一
   * @return {void}
   */
  function press(keyId) {
    if (Object.prototype.hasOwnProperty.call(DIGITS, keyId)) {
      inputDigit(DIGITS[keyId])
      return
    }

    switch (keyId) {
      case 'decimal':
        inputDecimal()
        return
      case 'backspace':
        backspace()
        return
      case 'clearEntry':
        clearEntry()
        return
      case 'clear':
        clearAll()
        return
      case 'add':
      case 'subtract':
      case 'multiply':
      case 'divide':
        pressOperator(keyId)
        return
      case 'equals':
        pressEquals()
        return
      case 'reciprocal':
      case 'square':
      case 'squareRoot':
        applyUnary(keyId)
        return
      case 'percent':
        applyPercent()
        return
      case 'negate':
        toggleSign()
        return
      case 'memoryClear':
        memoryClear()
        return
      case 'memoryRecall':
        memoryRecall()
        return
      case 'memoryAdd':
        memoryAdd()
        return
      case 'memorySubtract':
        memorySubtract()
        return
      case 'memoryStore':
        memoryStore()
        return
      default:
        return
    }
  }

  /**
   * 把物理键盘事件接到 press()。
   *
   * @param {KeyboardEvent} event 键盘事件
   * @return {void}
   */
  function handleKeydown(event) {
    const keyId = resolveKeyId(event)
    if (!keyId) return
    // 阻止 Backspace 后退、'/' 快速查找、Enter 提交表单等浏览器默认行为
    event.preventDefault()

    // 仅键盘触发时置闪现态；鼠标点击靠 CSS :active，不走这里
    if (flashTimer !== null) clearTimeout(flashTimer)
    activeKeyId.value = keyId
    flashTimer = setTimeout(() => {
      activeKeyId.value = null
      flashTimer = null
    }, 140)

    press(keyId)
  }

  // 只在组件 setup 上下文里注册全局监听：
  // node 侧直接调用 useCalculator() 时 getCurrentInstance() 为 null，跳过以免触发 Vue 生命周期警告
  if (getCurrentInstance() !== null) {
    onMounted(() => window.addEventListener('keydown', handleKeydown))
    onUnmounted(() => {
      window.removeEventListener('keydown', handleKeydown)
      if (flashTimer !== null) {
        clearTimeout(flashTimer)
        flashTimer = null
      }
      activeKeyId.value = null
    })
  }

  return { expression, currentValue, error, press, activeKeyId, memory, hasMemory }
}
