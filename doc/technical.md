# 技术文档

## 1. 技术栈

Vite 6、原生 JavaScript、Three.js 0.156.1、GSAP 3.13、WebGL 2 / GLSL。

## 2. 目录结构

- `src/main.js`：产品壳、点击启动、HUD、引导、结算和生命周期。
- `src/SkatingBunny.js`：由原作源码移植的 Three.js 场景、运动、着色器与粒子系统。
- `src/style.css`：移动端响应式 UI。
- `public/rabbit6.glb`：原作引用的兔子场景资源。
- `public/THIRD_PARTY_NOTICES.txt`：原作者与移植范围说明。

## 3. 核心模块

`SkatingBunny` 管理渲染器、Reflector 冰面、`768/1024` 浮点双缓冲冰痕、弹性运动和距离碰撞。`main.js` 只在点击后动态加载引擎，使用 `IntersectionObserver`、`visibilitychange`、`pagehide/pageshow` 控制渲染生命周期，并通过 `onCarrot` / `onCompleteEffect` 回调同步局内状态。幽灵手指调用和玩家相同的目标与跳跃入口。音效使用懒创建的 Web Audio，不发网络请求。

## 4. 扩展点

- 改局长或目标数：修改 `src/main.js` 的 `TARGET_CARROTS`。
- 调运动手感：修改 `src/SkatingBunny.js` 的加速度与阻尼。
- 换模型：替换 `public/rabbit6.glb`，同时保持原作节点命名合同。
- 调冰痕：修改 simulation fragment shader 的 `thickness`、`strength` 与衰减。
