<script setup>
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
    <!-- 退格用内联 SVG：U+232B 在部分字体缺字形会显示成方框叉 -->
    <svg
      v-if="keyId === 'backspace'"
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      stroke-width="1.6"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path
        d="M21 6H9.5a2 2 0 0 0-1.4.6l-4.7 4.7a1 1 0 0 0 0 1.4l4.7 4.7A2 2 0 0 0 9.5 18H21a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1Z"
      />
      <path d="m13 9.5 5 5m0-5-5 5" />
    </svg>
    <template v-else>{{ label }}</template>
  </button>
</template>

<style scoped>
/* 键帽基样式：数字键为默认分组，其余分组按 variant 覆盖 */
.key {
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--calc-radius-key);
  font-size: 18px;
  font-weight: 400;
  color: var(--calc-text);
  background: var(--calc-surface-alt);
  box-shadow: var(--calc-shadow-key);
  transition:
    background-color 0.12s ease,
    transform 0.06s ease;
  user-select: none;
  min-height: 0;
  overflow: hidden;
}

.key[data-variant='number'] {
  background: var(--calc-surface);
  font-size: 18px;
}

/* 1/x、x²、√x、CE 等文字更长，字号小一档 */
.key[data-variant='function'] {
  background: var(--calc-surface-alt);
  font-size: 15px;
}

.key[data-variant='operator'] {
  background: var(--calc-surface-alt);
  font-size: 20px;
}

.key[data-variant='equals'] {
  background: var(--calc-accent);
  color: var(--calc-text-on-accent);
  font-size: 20px;
  font-weight: 600;
}

.key[data-variant='number']:hover:not(:disabled) {
  background: var(--calc-hover-surface);
}

.key[data-variant='function']:hover:not(:disabled),
.key[data-variant='operator']:hover:not(:disabled) {
  background: var(--calc-hover-surface-alt);
}

.key[data-variant='equals']:hover:not(:disabled) {
  background: var(--calc-accent-hover);
}

/* 按下反馈 */
.key:active {
  transform: scale(0.97);
  filter: brightness(0.96);
}

/* 键盘焦点可见性 */
.key:focus-visible {
  outline: 2px solid var(--calc-accent);
  outline-offset: -2px;
}
</style>
