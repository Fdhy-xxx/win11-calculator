/**
 * 十进制安全运算工具。
 *
 * 目的：规避 IEEE-754 双精度浮点在十进制小数上的表示误差，
 * 例如 `0.1 + 0.2 = 0.30000000000000004`、`0.3 / 0.1 = 2.9999999999999996`。
 *
 * 设计要点：
 * - 加/减/乘采用「十进制缩放为整数 → 整数运算 → 缩回小数」的思路，
 *   先把两个操作数都乘以 10^d（d = 两数小数位数的较大值）再用 Math.round 取整，
 *   避免 `1.1 * 10 = 11.000000000000002` 这类放大误差；
 * - 任何一步超出安全整数范围（Number.isSafeInteger 失败）就退化为普通浮点运算，
 *   最后统一由 trimFloatError 收口；
 * - 除法无法用整数缩放表达，直接浮点相除后 trimFloatError 收口（保留 16 位有效数字，
 *   因此 1/3 会得到完整的 0.3333333333333333，而不是被粗暴截断）。
 *
 * 本模块不依赖 Vue、不依赖任何第三方库，可被 node 直接 import。
 */

/** 结果保留的有效数字位数（同时用作输入位数上限）。 */
export const MAX_SIGNIFICANT = 16

/** 非有限值（NaN / ±Infinity）的统一显示文案，与除零语义对应。 */
const NON_FINITE_MESSAGE = '除数不能为零'

/**
 * 统计纯数字文本的小数位数（仅处理整数/小数形态，不含正负号处理）。
 *
 * @param {string} text 形如 "12"、"-0.75"、"1.5" 的文本
 * @return {number} 小数位个数，无小数点时为 0
 */
function fractionLength(text) {
  const dotIndex = text.indexOf('.')
  return dotIndex === -1 ? 0 : text.length - dotIndex - 1
}

/**
 * 计算一个数字在十进制表示下的小数位数，兼容科学计数法形态。
 *
 * 例如：`0.25` → 2，`1e-7` → 7，`1.5e-3` → 4，`1e21` → 0。
 *
 * @param {number} value 待计算的数字
 * @return {number} 小数位数，非有限值返回 0
 */
function decimalPlacesOf(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0

  const text = String(value).toLowerCase()
  const expIndex = text.indexOf('e')

  // 科学计数法：真实小数位 = 尾数小数位 - 指数（不小于 0）
  if (expIndex !== -1) {
    const mantissa = text.slice(0, expIndex)
    const exponent = Number.parseInt(text.slice(expIndex + 1), 10)
    if (!Number.isFinite(exponent)) return 0
    return Math.max(0, fractionLength(mantissa) - exponent)
  }

  return fractionLength(text)
}

/**
 * 把两个数字按较大小数位数对齐成整数，供整数运算使用。
 *
 * @param {number} a 第一个操作数
 * @param {number} b 第二个操作数
 * @return {{left: number, right: number, factor: number}|null}
 *     对齐结果；超出安全整数范围时返回 null，由调用方退化为浮点运算
 */
function alignToIntegers(a, b) {
  const places = Math.max(decimalPlacesOf(a), decimalPlacesOf(b))
  // 10^16 已逼近安全整数边界，再放大无意义，直接交给浮点兜底
  if (places > 15) return null

  const factor = 10 ** places
  const left = Math.round(a * factor)
  const right = Math.round(b * factor)

  if (!Number.isSafeInteger(left) || !Number.isSafeInteger(right)) return null

  return { left, right, factor }
}

/**
 * 把浮点运算结果收敛到 16 位有效数字，并消除 -0。
 *
 * @param {number} n 原始运算结果
 * @return {number} 归一后的结果；非有限值原样返回
 */
export function trimFloatError(n) {
  if (typeof n !== 'number' || !Number.isFinite(n)) return n

  const trimmed = Number(n.toPrecision(MAX_SIGNIFICANT))
  // -0 与 0 在显示和比较上会带来歧义，统一归一为 0
  return Object.is(trimmed, -0) ? 0 : trimmed
}

/**
 * 带符号十进制加法。
 *
 * @param {number} a 加数
 * @param {number} b 加数
 * @return {number} a + b 的十进制精确结果
 */
export function add(a, b) {
  const aligned = alignToIntegers(a, b)
  if (aligned !== null) {
    const sum = aligned.left + aligned.right
    if (Number.isSafeInteger(sum)) return trimFloatError(sum / aligned.factor)
  }
  return trimFloatError(a + b)
}

/**
 * 带符号十进制减法。
 *
 * @param {number} a 被减数
 * @param {number} b 减数
 * @return {number} a - b 的十进制精确结果
 */
export function subtract(a, b) {
  const aligned = alignToIntegers(a, b)
  if (aligned !== null) {
    const difference = aligned.left - aligned.right
    if (Number.isSafeInteger(difference)) {
      return trimFloatError(difference / aligned.factor)
    }
  }
  return trimFloatError(a - b)
}

/**
 * 带符号十进制乘法。
 *
 * @param {number} a 乘数
 * @param {number} b 乘数
 * @return {number} a * b 的十进制精确结果
 */
export function multiply(a, b) {
  const aligned = alignToIntegers(a, b)
  if (aligned !== null) {
    const product = aligned.left * aligned.right
    const scale = aligned.factor * aligned.factor
    if (Number.isSafeInteger(product) && Number.isFinite(scale) && scale > 0) {
      return trimFloatError(product / scale)
    }
  }
  return trimFloatError(a * b)
}

/**
 * 十进制除法。
 *
 * 注意：本函数**不做除零判断**，除零产生的 Infinity / NaN 会原样交给调用方，
 *      由调用方（useCalculator）负责报错与状态复位。
 *
 * @param {number} a 被除数
 * @param {number} b 除数
 * @return {number} a / b 收敛到 16 位有效数字的结果
 */
export function divide(a, b) {
  return trimFloatError(a / b)
}

/**
 * 把数字格式化为显示屏字符串。
 *
 * 规则：
 * - 非有限值（除零 / 溢出）→ '除数不能为零'
 * - 0 与 -0 → '0'
 * - 绝对值 ≥ 1e16 或 非零且绝对值 < 1e-9 → 科学计数法
 * - 其余 → String(n)
 *
 * @param {number} n 待格式化的数字
 * @return {string} 可直接渲染的显示文本
 */
export function formatResult(n) {
  if (typeof n !== 'number' || !Number.isFinite(n)) return NON_FINITE_MESSAGE
  if (n === 0) return '0'

  const abs = Math.abs(n)
  if (abs >= 1e16 || abs < 1e-9) return n.toExponential()

  return String(n)
}
