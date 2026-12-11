<script setup>
import { useCalculator } from '../composables/useCalculator.js'
import CalcDisplay from './CalcDisplay.vue'
import CalcKeypad from './CalcKeypad.vue'
import CalcMemoryBar from './CalcMemoryBar.vue'

/**
 * 计算器整体容器。
 *
 * 负责区块的纵向排布，并把 useCalculator 暴露的契约项接到视图上：
 * expression / currentValue / error 单向流入显示屏，press 接收键盘区上抛的 keyId，
 * activeKeyId 供键盘敲击时的按下闪现使用。
 */
const { expression, currentValue, error, press, activeKeyId, hasMemory } = useCalculator()
</script>

<template>
  <div class="calculator">
    <header class="calculator__titlebar">
      <span class="calculator__menu" aria-hidden="true">
        <svg
          viewBox="0 0 24 24"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
        >
          <path d="M3 6h18M3 12h18M3 18h18" />
        </svg>
      </span>
      <span class="calculator__title">标准</span>
    </header>
    <CalcDisplay :expression="expression" :value="currentValue" :error="error" />
    <CalcMemoryBar :has-memory="hasMemory" @press="press" />
    <CalcKeypad :active-key-id="activeKeyId" @press="press" />
  </div>
</template>

<style scoped>
/* 悬浮卡片外壳：固定 320×500，小视口时按视口收缩，绝不倍内容撑开 */
.calculator {
  display: flex;
  flex-direction: column;
  width: 320px;
  max-width: calc(100vw - 32px);
  height: 500px;
  max-height: calc(100vh - 48px);
  background: var(--calc-bg);
  border-radius: var(--calc-radius-card);
  box-shadow: var(--calc-shadow);
  overflow: hidden;
  /* 计算器工具类应用，整卡禁止文本选中 */
  user-select: none;
  -webkit-user-select: none;
}

/* Win11 标题栏：与卡片同底，不加底色与分隔线 */
.calculator__titlebar {
  height: 40px;
  flex: 0 0 40px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 12px;
}

.calculator__menu {
  display: inline-flex;
  align-items: center;
  color: var(--calc-text-secondary);
}

.calculator__title {
  font-size: 12px;
  font-weight: 600;
  color: var(--calc-text);
}
</style>
