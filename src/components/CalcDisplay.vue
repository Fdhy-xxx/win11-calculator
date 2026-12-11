<script setup>
/**
 * 显示屏组件。
 *
 * 纯展示组件：只接收父级传入的字符串，不做任何格式化、计算或状态管理。
 * 计算逻辑集中在 composables/useCalculator.js。
 */
defineProps({
  /** 顶部历史表达式文本（如 "12 +"），为空时占位高度保持稳定。 */
  expression: {
    type: String,
    default: '',
  },
  /** 底部主数值文本，默认显示 0。 */
  value: {
    type: String,
    default: '0',
  },
  /** 错误文案，非空时主显示区改为展示该文案。 */
  error: {
    type: String,
    default: '',
  },
})
</script>

<template>
  <section class="display">
    <div class="display__expression" aria-label="history expression">{{ expression }}</div>
    <div
      class="display__value"
      :class="{ 'display__value--error': Boolean(error) }"
      aria-label="result"
      aria-live="polite"
    >
      {{ error || value }}
    </div>
  </section>
</template>

<style scoped>
.display {
  border: 1px solid #999;
  padding: 8px 12px;
  text-align: right;
  overflow: hidden;
}

/* 表达式为空时保留占位高度，避免内容切换时整体跳动 */
.display__expression {
  min-height: 20px;
  font-size: 14px;
  overflow: hidden;
}

.display__value {
  font-size: 24px;
  overflow: hidden;
}
</style>
