/**
 * 物理键盘 → 计算器按键 id 的映射。
 *
 * 纯函数模块，不依赖 Vue 与 DOM 类型，可被 node 直接 import 做单元测试。
 * 判定只依赖 KeyboardEvent 上的 key / ctrlKey / metaKey / altKey 三个字段，
 * 因此测试时传普通对象字面量即可。
 */

/**
 * 键盘按键 → 计算器 keyId。
 *
 * 说明：小键盘的数字与运算符在 `event.key` 层面与主键盘一致（'0'-'9'、'+'、'-'、
 * '*'、'/'、'Enter'），因此无需为小键盘单独建表。
 * 本阶段只映射产品需求要求的那批键，不劫持 Delete / F1-F12 / '%' 等键。
 */
export const KEYBOARD_MAP = {
  0: 'zero',
  1: 'one',
  2: 'two',
  3: 'three',
  4: 'four',
  5: 'five',
  6: 'six',
  7: 'seven',
  8: 'eight',
  9: 'nine',
  '.': 'decimal',
  '+': 'add',
  '-': 'subtract',
  '*': 'multiply',
  '/': 'divide',
  Enter: 'equals',
  '=': 'equals',
  Backspace: 'backspace',
  Escape: 'clear',
}

/**
 * 把键盘事件解析为计算器按键 id。
 *
 * 返回 null 的情形：
 * - 事件对象缺失或 `key` 不是字符串
 * - 带 Ctrl / Meta / Alt 修饰键（不劫持 Ctrl+C、Ctrl+V、Alt+Tab 等系统快捷键）
 * - `key` 不在 KEYBOARD_MAP 中
 *
 * @param {{key?: string, ctrlKey?: boolean, metaKey?: boolean, altKey?: boolean}} event 键盘事件
 * @return {string|null} 按键 id，无法识别时为 null
 */
export function resolveKeyId(event) {
  if (!event || typeof event.key !== 'string') return null
  if (event.ctrlKey || event.metaKey || event.altKey) return null

  // 用 hasOwnProperty 守卫，避免 'toString' / 'constructor' 之类原型链键名误命中
  if (!Object.prototype.hasOwnProperty.call(KEYBOARD_MAP, event.key)) return null

  return KEYBOARD_MAP[event.key]
}
