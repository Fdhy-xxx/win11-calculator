<script setup>
// 项目初始化阶段的空壳页面：仅验证构建与挂载链路可用。
// 布局、计算逻辑、Win11 视觉样式由后续独立阶段实现。
</script>

<template>
  <div class="app">
    <div class="calculator">
      <p class="app__placeholder">Windows Calculator</p>
    </div>
  </div>
</template>

<style scoped>
.app {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
}

.calculator {
  padding: 24px;
}

.app__placeholder {
  font-size: 16px;
}
</style>
