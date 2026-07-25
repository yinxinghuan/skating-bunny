# 视觉与交互 QA

验证日期：2026-07-26

## 运行结果

- `390 × 844`：通过。启动前未创建引擎对象，未下载 `SkatingBunny` chunk 与 `rabbit6.glb`；幽灵手指产生真实位移与速度；单指点按进入跳跃；5 次碰撞出现积分结算。
- `320 × 568`：通过。HUD、主体、引导、积分、双按钮结算与排行榜均在安全区；触控目标不小于 44px；无横向溢出。
- 胡萝卜生成：两种手机尺寸各随机反投影 `250` 次，越出屏幕安全区均为 `0`；横向范围约 `19%–81%`，纵向范围约 `26%–65%`。
- 玩法闭环：两种尺寸均完成 `5/5`，积分 HUD 与最终积分一致，连击达到 `×5`；外部环境排行榜正确进入 AlterU 下载回退态。
- `?baseline=1`：通过。自动启动原作视觉基线，不显示产品 HUD 与引导。
- 控制台：两种手机尺寸与基线均无脚本错误。
- 可移植性：构建产物未发现 `/` 开头的资源路径；GLB 由 `document.baseURI` 解析。
- 性能：移动端反射与刀痕缓冲均为 `768 × 768`，桌面/基线为 `1024 × 1024`；页面离屏、隐藏或 pagehide 时暂停更新。

## 证据

- `_qa/ui/idle-390x844.png`
- `_qa/ui/ghost-390x844.png`
- `_qa/ui/interaction-390x844.png`
- `_qa/ui/collect-390x844.png`
- `_qa/ui/result-390x844.png`
- `_qa/ui/rank-390x844.png`
- `_qa/ui/idle-320x568.png`
- `_qa/ui/ghost-320x568.png`
- `_qa/ui/interaction-320x568.png`
- `_qa/ui/collect-320x568.png`
- `_qa/ui/result-320x568.png`
- `_qa/ui/rank-320x568.png`
- `_qa/ui/baseline-390x844.png`
- `_qa/ui/state.json`
