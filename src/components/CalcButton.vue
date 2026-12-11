<script setup>
/**
 * 单个按键组件。
 *
 * 纯展示组件：自身不做任何运算或状态判断，点击时只把 keyId 上抛给父级，
 * 由父级统一交给 useCalculator 的 press() 处理。
 */
defineProps({
  /** 按键命令标识，与 CalcKeypad 中 KEYS[].id 一致。 */
  keyId: {
    type: String,
    required: true,
  },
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

/** 点击时把 keyId 上抛，事件绑定是逻辑阶段才引入的职责。 */
const emit = defineEmits(['press'])
</script>

<template>
  <button
    type="button"
    class="key"
    :data-variant="variant"
    :aria-label="ariaLabel || label"
    @click="emit('press', keyId)"
  >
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
