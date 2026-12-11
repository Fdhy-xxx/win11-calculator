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
  /**
   * 是否处于「键盘敲击闪现」态。
   * 命名避开 active，以免与 CSS 原生 :active 语义混淆。
   */
  isPressed: {
    type: Boolean,
    default: false,
  },
})

/** 点击时把 keyId 上抛，事件绑定是逻辑阶段才引入的职责。 */
const emit = defineEmits(['press'])
</script>

<template>
  <button
    type="button"
    class="key"
    :class="{ 'key--pressed': isPressed }"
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
    background-color 0.15s ease,
    transform 0.1s ease,
    color 0.15s ease;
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

/*
 * 悬停：按下 / 闪现期间一律不生效，
 * 用 :not(:active):not(.key--pressed) 把优先级让给下方的按下态，
 * 避免 hover 的高优先级把按下视觉吃掉。
 */
.key:not(:disabled):not(:active):not(.key--pressed):hover {
  background: var(--calc-key-hover);
}

.key[data-variant='function']:not(:disabled):not(:active):not(.key--pressed):hover,
.key[data-variant='operator']:not(:disabled):not(:active):not(.key--pressed):hover {
  background: var(--calc-key-hover-alt);
}

.key[data-variant='equals']:not(:disabled):not(:active):not(.key--pressed):hover {
  background: var(--calc-accent-hover);
}

/* 鼠标按下 与 键盘闪现 共用同一组视觉，保证两者完全一致 */
.key:not(:disabled):active,
.key.key--pressed {
  background: var(--calc-key-active);
  transform: scale(0.97);
  transition-duration: 0.04s;
}

/* 等号按下保持强调色加深，不变成灰底 */
.key[data-variant='equals']:not(:disabled):active,
.key[data-variant='equals'].key--pressed {
  background: var(--calc-accent-hover);
}

/* 键盘焦点可见性 */
.key:focus-visible {
  outline: 2px solid var(--calc-accent);
  outline-offset: -2px;
}

/* 禁用态（内存键等）：置灰、无阴影、不响应交互 */
.key:disabled {
  color: var(--calc-text-disabled);
  background: var(--calc-surface-alt);
  cursor: default;
  box-shadow: none;
}

/* 尊重系统「减少动态效果」偏好 */
@media (prefers-reduced-motion: reduce) {
  .key {
    transition: none;
  }

  .key:not(:disabled):active,
  .key.key--pressed {
    transform: none;
  }
}
</style>
