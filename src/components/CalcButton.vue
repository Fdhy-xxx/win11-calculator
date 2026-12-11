<script setup>
/**
 * 单个按键组件（布局阶段）。
 *
 * 纯展示组件：不绑定任何点击事件、不向外派发事件。
 * 点击行为与命令分发由后续「逻辑阶段」在父级统一绑定。
 */
defineProps({
  /** 按键显示文本，如 "7"、"÷"、"⌫"。 */
  label: {
    type: String,
    required: true,
  },
  /** 按键视觉分组，供样式阶段区分配色。 */
  variant: {
    type: String,
    default: 'number',
    validator: (value) => ['number', 'function', 'operator', 'equals'].includes(value),
  },
  /** 无障碍读屏文案，留空时回退为按键文本本身。 */
  ariaLabel: {
    type: String,
    default: '',
  },
})
</script>

<template>
  <button type="button" class="key" :data-variant="variant" :aria-label="ariaLabel || label">
    {{ label }}
  </button>
</template>

<style scoped>
.key {
  padding: 12px 0;
  border: 1px solid #999;
  font-size: 16px;
  text-align: center;
}
</style>
