<script setup>
/**
 * 内存键行：MC / MR / M+ / M− / MS。
 *
 * 只负责派发 keyId，内存读写逻辑全部在 composables/useCalculator.js。
 * MC / MR 需要已有存储值才可用（requiresMemory），M+ / M− / MS 始终可用。
 */
defineProps({
  /** 内存寄存器是否已有值，用于启用与高亮 MC/MR。 */
  hasMemory: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['press'])

const MEMORY_KEYS = [
  { id: 'memoryClear', label: 'MC', ariaLabel: 'MC 清除内存', requiresMemory: true },
  { id: 'memoryRecall', label: 'MR', ariaLabel: 'MR 读取内存', requiresMemory: true },
  { id: 'memoryAdd', label: 'M+', ariaLabel: 'M+ 内存加', requiresMemory: false },
  { id: 'memorySubtract', label: 'M−', ariaLabel: 'M− 内存减', requiresMemory: false },
  { id: 'memoryStore', label: 'MS', ariaLabel: 'MS 存入内存', requiresMemory: false },
]
</script>

<template>
  <div class="memory-bar">
    <button
      v-for="key in MEMORY_KEYS"
      :key="key.id"
      type="button"
      class="memory-key"
      :class="{ 'memory-key--active': key.requiresMemory && hasMemory }"
      :disabled="key.requiresMemory && !hasMemory"
      :aria-label="key.ariaLabel"
      @click="emit('press', key.id)"
    >
      {{ key.label }}
    </button>
  </div>
</template>

<style scoped>
/* 5 列等宽，高度固定 32px，与上方显示屏、下方键盘区无缝衔接 */
.memory-bar {
  flex: 0 0 32px;
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 3px;
  padding: 0 6px 2px;
}

.memory-key {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  font-size: 12px;
  font-weight: 400;
  border-radius: var(--calc-radius-key);
  background: transparent;
  color: var(--calc-text-disabled);
  cursor: default;
  user-select: none;
}

/* 禁用态：直接用置灰色变量，不整体降透明度；禁用态不响应 hover */
.memory-key:disabled {
  color: var(--calc-text-disabled);
  background: transparent;
  cursor: default;
}

/* 可点击时文字回到正常深色（有存储值的 MC/MR 由 --active 覆盖为强调蓝） */
.memory-key:not(:disabled) {
  cursor: pointer;
}

.memory-key:not(:disabled):not(.memory-key--active) {
  color: var(--calc-text);
}

.memory-key:not(:disabled):hover {
  background: var(--calc-key-hover);
}

.memory-key:not(:disabled):active {
  background: var(--calc-key-active);
  transform: scale(0.97);
}

/* 已有存储值：MC/MR 用强调蓝 + 加粗提示可读内存 */
.memory-key--active {
  color: var(--calc-accent);
  font-weight: 600;
}
</style>
