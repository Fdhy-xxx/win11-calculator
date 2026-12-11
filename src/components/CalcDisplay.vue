<script setup>
import { computed } from 'vue'

/**
 * 显示屏组件。
 *
 * 纯展示组件：只接收父级传入的字符串，不做任何格式化、计算或状态管理。
 * 计算逻辑集中在 composables/useCalculator.js。
 */
const props = defineProps({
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

/**
 * 仅根据显示文本的字符长度挑选尺寸修饰类，保证长数字不溢出。
 *
 * 纯展示逻辑：只看长度，不解析数值、不做运算，逻辑层零参与。
 */
const sizeClass = computed(() => {
  const text = props.error || props.value
  const len = text.length
  if (len <= 9) return 'display__value--lg'
  if (len <= 12) return 'display__value--md'
  if (len <= 16) return 'display__value--sm'
  return 'display__value--xs'
})
</script>

<template>
  <section class="display">
    <div class="display__expression" aria-label="history expression">{{ expression }}</div>
    <div
      class="display__value"
      :class="[sizeClass, { 'display__value--error': Boolean(error) }]"
      aria-label="result"
      aria-live="polite"
    >
      {{ error || value }}
    </div>
  </section>
</template>

<style scoped>
/* 固定高度，内容底部对齐，右侧留白 */
.display {
  flex: 0 0 104px;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: 6px;
  padding: 0 16px 12px;
  text-align: right;
  overflow: hidden;
}

/* 表达式为空时保留占位高度，避免内容切换时整体跳动 */
.display__expression {
  font-size: 13px;
  color: var(--calc-text-secondary);
  min-height: 18px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.display__value {
  font-weight: 600;
  color: var(--calc-text);
  line-height: 1.1;
  white-space: nowrap;
  overflow: hidden;
  font-variant-numeric: tabular-nums;
}

/* 按显示长度分档的字号 */
.display__value--lg {
  font-size: 48px;
}

.display__value--md {
  font-size: 38px;
}

.display__value--sm {
  font-size: 30px;
}

.display__value--xs {
  font-size: 24px;
}

/* Win11 错误红，字号收到固定档位 */
.display__value--error {
  color: var(--calc-error);
  font-size: 20px !important;
  font-weight: 400;
}
</style>
