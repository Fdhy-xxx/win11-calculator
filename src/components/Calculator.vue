<script setup>
import { useCalculator } from '../composables/useCalculator.js'
import CalcDisplay from './CalcDisplay.vue'
import CalcKeypad from './CalcKeypad.vue'

/**
 * 计算器整体容器。
 *
 * 负责三块区域的纵向排布，并把 useCalculator 暴露的 4 个契约项接到视图上：
 * expression / value / error 单向流入显示屏，press 接收键盘区上抛的 keyId。
 */
const { expression, value, error, press } = useCalculator()
</script>

<template>
  <div class="calculator">
    <header class="calculator__titlebar">
      <span class="calculator__title">标准</span>
    </header>
    <CalcDisplay :expression="expression" :value="value" :error="error" />
    <CalcKeypad @press="press" />
  </div>
</template>

<style scoped>
.calculator {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 320px;
  padding: 8px;
  border: 1px solid #999;
}

.calculator__titlebar {
  border: 1px solid #999;
  padding: 6px 12px;
}

.calculator__title {
  font-size: 14px;
  text-align: left;
}
</style>
