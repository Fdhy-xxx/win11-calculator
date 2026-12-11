/**
 * 计算器核心状态机（Composable）。
 *
 * 视图层只负责渲染与事件绑定，所有状态与运算逻辑集中在此。
 * 对外只暴露 4 个契约项：expression / value / error / press。
 *
 * 运算一律走 utils/decimal.js，避免浮点误差直接暴露给用户。
 */
import { ref } from 'vue'
import {
  MAX_SIGNIFICANT,
  add,
  subtract,
  multiply,
  divide,
  formatResult,
} from '../utils/decimal.js'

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

/** Part 2 才实现的键位，Part 1 阶段为空实现。 */
const PART_TWO_KEYS = ['percent', 'negate', 'reciprocal', 'square', 'squareRoot']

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
 * @return {{expression: import('vue').Ref<string>, value: import('vue').Ref<string>, error: import('vue').Ref<string>, press: (keyId: string) => void}}
 *     只包含 4 个契约项，内部状态不外泄
 */
export function useCalculator() {
  /** 顶部历史表达式，如 '12 +'、'12 + 3 ='、''。 */
  const expression = ref('')
  /** 底部主数值字符串，如 '0'、'12.5'。 */
  const value = ref('0')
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
   * 全量复位内部状态与显示（C 键语义，同时用于错误态下的自动复位）。
   *
   * @return {void}
   */
  function resetAll() {
    expression.value = ''
    value.value = '0'
    error.value = ''
    firstOperand = null
    pendingOperator = null
    waitingForOperand = false
    lastOperator = null
    lastOperand = null
  }

  /**
   * 进入错误态：显示文案、清空悬挂的运算状态，并让下一个数字重新开始。
   *
   * @param {string} message 错误文案
   * @return {void}
   */
  function enterErrorState(message) {
    error.value = message
    value.value = message
    firstOperand = null
    pendingOperator = null
    lastOperator = null
    lastOperand = null
    waitingForOperand = true
  }

  /**
   * 输入一个数字字符。
   *
   * @param {string} digit 单个数字字符 '0'-'9'
   * @return {void}
   */
  function inputDigit(digit) {
    if (error.value) resetAll()

    if (waitingForOperand) {
      // 结算完毕或错误复位后开始全新输入，历史表达式应清空；
      // 但刚按完运算符时 pendingOperator 不为 null（如 '12 +' 后按 5），必须保留上下文
      if (pendingOperator === null) expression.value = ''
      value.value = digit
      waitingForOperand = false
      return
    }

    if (value.value === '0') {
      value.value = digit
      return
    }

    // 负数零（如 '-0'）后追加数字时保留负号
    if (value.value === '-0') {
      value.value = `-${digit}`
      return
    }

    if (countSignificantDigits(value.value) >= MAX_SIGNIFICANT) return

    value.value += digit
  }

  /**
   * 输入小数点，已存在小数点时忽略。
   *
   * @return {void}
   */
  function inputDecimal() {
    if (error.value) resetAll()

    if (waitingForOperand) {
      // 与 inputDigit 同款语义：仅在无挂起运算符（即结算完毕/错误复位）时清空历史
      if (pendingOperator === null) expression.value = ''
      value.value = '0.'
      waitingForOperand = false
      return
    }

    if (value.value.includes('.')) return

    value.value += '.'
  }

  /**
   * 退格：删除末位字符；删空或只剩负号时回到 '0'。错误态下忽略。
   *
   * @return {void}
   */
  function backspace() {
    if (error.value) return

    const next = value.value.slice(0, -1)
    if (next === '' || next === '-' || next === '-0') {
      value.value = '0'
      return
    }

    value.value = next
  }

  /**
   * CE：只清除当前输入，保留已挂起的运算与历史表达式。
   *
   * @return {void}
   */
  function clearEntry() {
    value.value = '0'
    waitingForOperand = false
    error.value = ''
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

    // 连续按运算符：只替换符号，不重复结算，value 保持不变
    if (pendingOperator !== null && waitingForOperand) {
      pendingOperator = operatorId
      expression.value = `${formatResult(firstOperand)} ${symbol}`
      return
    }

    let left

    if (pendingOperator !== null) {
      // 链式运算：先结算挂起的那一步，例如 1 + 2 + → 按下第二个 + 时先得 3
      const right = Number(value.value)
      const result = calculate(pendingOperator, firstOperand, right)
      if (!Number.isFinite(result)) {
        // 结算失败也要先把算式补全再进错误态，否则历史表达式会停在 '2 ÷'
        expression.value = `${formatResult(firstOperand)} ${OPERATOR_SYMBOLS[pendingOperator]} ${formatResult(right)} =`
        enterErrorState(DIVIDE_BY_ZERO_MESSAGE)
        return
      }
      value.value = formatResult(result)
      left = result
    } else {
      left = Number(value.value)
    }

    firstOperand = left
    pendingOperator = operatorId
    waitingForOperand = true
    lastOperator = null
    lastOperand = null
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
      // 刚按完运算符就按等号：右操作数取左操作数，例如 5 + = → 10
      right = waitingForOperand ? firstOperand : Number(value.value)
    } else if (lastOperator !== null) {
      // 连续等号：以当前显示值作为左操作数，重复上一次运算
      operator = lastOperator
      left = Number(value.value)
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

    value.value = formatResult(result)

    firstOperand = null
    pendingOperator = null
    lastOperator = operator
    lastOperand = right
    waitingForOperand = true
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
      default:
        break
    }

    if (PART_TWO_KEYS.includes(keyId)) {
      // TODO(Part 2)：百分比 / 正负号 / 倒数 / 平方 / 开方 在逻辑阶段 Part 2 实现
      return
    }
  }

  return { expression, value, error, press }
}
