<script setup>
import CalcButton from './CalcButton.vue'

defineProps({
  /** 物理键盘刚触发的按键 id，用于让对应键帽闪现按下态。 */
  activeKeyId: {
    type: String,
    default: null,
  },
})

/**
 * 标准模式键盘区：4 列 × 6 行共 24 键。
 *
 * KEYS 是界面结构描述数据（谁在第几位、叫什么、什么分组），
 * 不含任何运算/状态逻辑；按键行为统一下抛给 Calculator 转交 useCalculator。
 */
const KEYS = [
  // 第 1 行：功能键
  { id: 'percent', label: '%', variant: 'function', ariaLabel: '百分比' },
  { id: 'clearEntry', label: 'CE', variant: 'function', ariaLabel: '清除当前输入' },
  { id: 'clear', label: 'C', variant: 'function', ariaLabel: '全部清除' },
  { id: 'backspace', label: '⌫', variant: 'function', ariaLabel: '退格' },
  // 第 2 行：一元运算 + 除
  { id: 'reciprocal', label: '1/x', variant: 'function', ariaLabel: '倒数' },
  { id: 'square', label: 'x²', variant: 'function', ariaLabel: '平方' },
  { id: 'squareRoot', label: '√x', variant: 'function', ariaLabel: '平方根' },
  { id: 'divide', label: '÷', variant: 'operator', ariaLabel: '除' },
  // 第 3 行：数字 7-9 + 乘
  { id: 'seven', label: '7', variant: 'number', ariaLabel: '数字 7' },
  { id: 'eight', label: '8', variant: 'number', ariaLabel: '数字 8' },
  { id: 'nine', label: '9', variant: 'number', ariaLabel: '数字 9' },
  { id: 'multiply', label: '×', variant: 'operator', ariaLabel: '乘' },
  // 第 4 行：数字 4-6 + 减
  { id: 'four', label: '4', variant: 'number', ariaLabel: '数字 4' },
  { id: 'five', label: '5', variant: 'number', ariaLabel: '数字 5' },
  { id: 'six', label: '6', variant: 'number', ariaLabel: '数字 6' },
  { id: 'subtract', label: '−', variant: 'operator', ariaLabel: '减' },
  // 第 5 行：数字 1-3 + 加
  { id: 'one', label: '1', variant: 'number', ariaLabel: '数字 1' },
  { id: 'two', label: '2', variant: 'number', ariaLabel: '数字 2' },
  { id: 'three', label: '3', variant: 'number', ariaLabel: '数字 3' },
  { id: 'add', label: '+', variant: 'operator', ariaLabel: '加' },
  // 第 6 行：正负号、0、小数点、等号
  { id: 'negate', label: '±', variant: 'function', ariaLabel: '正负号' },
  { id: 'zero', label: '0', variant: 'number', ariaLabel: '数字 0' },
  { id: 'decimal', label: '.', variant: 'number', ariaLabel: '小数点' },
  { id: 'equals', label: '=', variant: 'equals', ariaLabel: '等于' },
]

/** 把按键的 keyId 继续上抛，键盘区自身不处理任何业务。 */
const emit = defineEmits(['press'])
</script>

<template>
  <div class="keypad">
    <CalcButton
      v-for="key in KEYS"
      :key="key.id"
      :key-id="key.id"
      :label="key.label"
      :variant="key.variant"
      :aria-label="key.ariaLabel"
      :is-pressed="activeKeyId === key.id"
      @press="emit('press', key.id)"
    />
  </div>
</template>

<style scoped>
/* 4 列 × 6 行等宽等高网格，占满卡片剩余高度；min-height:0 允许其被压缩 */
.keypad {
  flex: 1 1 auto;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  grid-template-rows: repeat(6, 1fr);
  gap: 3px;
  padding: 0 6px 6px;
  min-height: 0;
}
</style>
