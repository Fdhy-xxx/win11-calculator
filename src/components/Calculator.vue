<script setup>
import CalcDisplay from './CalcDisplay.vue'
import CalcKeypad from './CalcKeypad.vue'

/**
 * 计算器整体容器（布局阶段）。
 *
 * 仅负责三块区域的纵向排布：标题栏占位 + 显示屏 + 键盘区。
 * 显示数据当前为静态默认值，后续逻辑阶段接入 useCalculator 后再动态注入。
 */
</script>

<template>
  <div class="calculator">
    <header class="calculator__titlebar">
      <span class="calculator__title">标准</span>
    </header>
    <CalcDisplay expression="" value="0" />
    <CalcKeypad />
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
