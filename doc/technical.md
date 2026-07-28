# 技术文档

## 1. 技术栈

Vite 6、原生 JavaScript、Three.js 0.156.1、GSAP 3.13、WebGL 2 / GLSL。

## 2. 目录结构

- `src/main.js`：产品壳、点击启动、HUD、引导、结算和生命周期。
- `src/SkatingBunny.js`：由原作源码移植的 Three.js 场景、运动、着色器与粒子系统。
- `src/style.css`：移动端响应式 UI。
- `public/aigram-bridge.js`：排行榜与跨用户资料跳转的平台通信桥。
- `public/rabbit6.glb`：原作引用的兔子场景资源。
- `public/THIRD_PARTY_NOTICES.txt`：原作者与移植范围说明。

## 3. 核心模块

`SkatingBunny` 管理渲染器、Reflector 冰面、`768/1024` 浮点双缓冲冰痕、弹性运动和冰面平面距离碰撞。胡萝卜生成先从当前相机安全区反投影到冰面，再检查世界边界、兔子距离和最终屏幕投影；收集只比较 X/Z 平面，避免展示高度造成视觉接触却判定失败。`main.js` 只在点击后动态加载引擎，使用 `IntersectionObserver`、`visibilitychange`、`pagehide/pageshow` 控制渲染生命周期，并通过 `onCarrot` 回调同步不封顶的收集数与积分。`onCarrot` 始终返回 `false`，因此粒子爆裂后总会生成下一根胡萝卜；每 5 根只触发非阻塞里程碑。积分由收集间隔、跳跃状态和连续收集倍率组成，每次收集后异步提交当前累计分，平台只保留个人最高分；排行榜他人行可打开资料。幽灵手指调用和玩家相同的目标与跳跃入口。音效使用懒创建的 Web Audio，不发网络请求。

## 4. 扩展点

- 调整里程碑频率：修改 `src/main.js` 的 `carrots % 5` 条件；不要用它终止跑分。
- 调运动手感：修改 `src/SkatingBunny.js` 的加速度与阻尼。
- 调胡萝卜安全区：修改 `src/SkatingBunny.js` 的 `findCarrotSpawnPoint()` 与 `getScreenPosition()`。
- 调积分、连击或排行榜：修改 `src/main.js` 的 `onCarrot()` 和 rank 函数。
- 换模型：替换 `public/rabbit6.glb`，同时保持原作节点命名合同。
- 调冰痕：修改 simulation fragment shader 的 `thickness`、`strength` 与衰减。
