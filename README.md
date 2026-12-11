# Windows 11 计算器（Vue 3 + Vite）

用 Vue 3 + Vite 还原 Windows 11 标准模式计算器的界面与交互。**核心计算逻辑全部抽离为 Composable，视图层零业务逻辑**——组件只负责渲染与事件绑定。

![界面截图](docs/screenshot.png)

## 快速开始

```bash
npm install      # 依赖只有 vue / vite / @vitejs/plugin-vue
npm run dev      # 开发预览 http://localhost:5173
npm run build    # 生产构建，产物在 dist/
npm run preview  # 预览构建产物
```

## 功能

**基础运算**
- 四则运算、连续计算、连续等号（`5 + 3 =` 得 8，再按 `=` 得 11）
- 浮点精度修正：`0.1 + 0.2 = 0.3`，`1 ÷ 3` 保留完整 16 位有效数字
- 除零保护：显示 `除数不能为零` 并锁定，按数字或 C / CE 恢复
- 运算符号连续切换（`5 +` 后按 `×` 只替换符号，不触发错误计算）

**输入与清除**
- 数字拼接与前导零替换、小数点防重（算完直接按 `.` 变 `0.`）
- C 全清 / CE 只清当前输入 / `⌫` 退格 / `±` 正负号（保留输入态尾点）

**单目与百分比**
- `1/x`（0 报错）、`x²`（溢出提示）、`√x`（负数提示 `无效输入`）
- 百分比按 Windows 语义：`200 + 10 % = 220`，`200 × 10 % = 20`

**内存寄存器**
- `MC / MR / M+ / M− / MS`，C 与 CE 不清内存，只有 MC 清
- 无存储值时 MC / MR 置灰禁用，有值时高亮可点

**交互还原**
- 悬停浅色高亮、按下轻微缩放 + 背景加深
- 物理键盘全键位支持（数字、`.`、`+ - * /`、`Enter`、`Backspace`、`Escape`），敲击时对应按钮同步闪现按下态
- 显示屏超长数字自动降字号（48 / 38 / 30 / 24px 四档），不溢出
- 卡片固定 320 × 500，小视口自适应收缩

## 架构

```
src/
├── components/          视图层：只渲染 + 事件绑定，零运算逻辑
│   ├── Calculator.vue     卡片外壳与接线
│   ├── CalcDisplay.vue    显示屏（表达式行 + 主数字）
│   ├── CalcMemoryBar.vue  内存键行
│   ├── CalcKeypad.vue     4 × 6 键盘区（24 键）
│   └── CalcButton.vue     单键（三态配色 + 键盘闪现）
├── composables/
│   └── useCalculator.js   核心状态机，唯一入口 press(keyId)
└── utils/                 纯函数，可被 node 直接单测
    ├── decimal.js         十进制安全运算与结果格式化
    └── keyboardMap.js     物理键盘 → 按键 id 映射
```

`useCalculator()` 对外只暴露契约项，内部状态（挂起运算符、等待输入标志等）不外泄：

```js
const { expression, currentValue, error, press, activeKeyId, memory, hasMemory } = useCalculator()
```

## 提交历史

按「初始化 → 布局 → 逻辑 → 样式」分阶段细粒度提交，遵循 Conventional Commits：

| 提交 | 说明 |
|---|---|
| `d507219` | `chore: 初始化 Vue 3 + Vite 项目骨架并建立 src 分层目录` |
| `c6ebf57` | `feat(layout): 搭建计算器布局骨架，实现显示屏与 4×6 标准键盘区` |
| `24da538` | `feat(logic): 实现计算器核心状态机与十进制精度修正` |
| `cf13d3f` | `feat(logic): 补全单目运算、百分比与物理键盘输入` |
| `6581d00` | `style(ui): 还原 Win11 浅色主题计算器视觉` |
| `c2d6dec` | `style(ui): 打磨悬停/按下/键盘闪现交互并补全禁用态内存键行` |
| `734cd9e` | `feat(logic): 实现内存寄存器 MC/MR/M+/M−/MS 与启用禁用态` |
| `15d199a` | `docs: 补充 AI 协作记录与 HR 交付指引` |
| `a97b1a2` | `refactor(logic): 状态命名 value 对齐规格改为 currentValue` |

完整历史见 `git log --graph --oneline`。

## 文档

- [AI 协作记录](docs/AI协作记录.md)：四条逻辑指令的原文与落地对照、完整对话记录、交付说明
