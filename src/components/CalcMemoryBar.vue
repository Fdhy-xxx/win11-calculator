<script setup>
/**
 * 内存键行（样式阶段）：仅还原 Win11 视觉与禁用态。
 * 内存功能（MC / MR / M+ / M− / MS）不在本期范围，因此全部按钮 disabled，
 * 既不派发事件、也不参与键盘映射。
 */
const MEMORY_KEYS = [
  { id: 'memoryClear', label: 'MC' },
  { id: 'memoryRecall', label: 'MR' },
  { id: 'memoryAdd', label: 'M+' },
  { id: 'memorySubtract', label: 'M−' },
  { id: 'memoryStore', label: 'MS' },
]
</script>

<template>
  <div class="memory-bar">
    <button
      v-for="key in MEMORY_KEYS"
      :key="key.id"
      type="button"
      class="memory-key"
      disabled
      :aria-label="`内存 ${key.label}（暂未实现）`"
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

.memory-key:hover {
  background: transparent;
}
</style>
