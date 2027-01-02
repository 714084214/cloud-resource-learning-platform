# 云上资源图鉴 · Cloud Atlas

[在线学习](https://714084214.github.io/cloud-resource-learning-platform/)。React + TypeScript + Vite，无后端，不连接真实云资源。

- 学习路径：五个主题、37 个资源；点开看解释、比较、关联和指标。已掌握的资源保存在当前浏览器中。
- 资源总览：按名称、中文用途、分类查找。每种资源有自己的 SVG 图形，不裁剪文字。
- 请求追踪：比较缓存命中和未命中，暂停或点步骤观察 DNS 查询、业务转发、应用回源与返回。
- 故障实验室：十种情境，区分中断、切换与降级。假设 ELB 有健康备用节点、Redis 错误时应用可回源；NAT/路由实验专门模拟私网调用外部 API。
- 网络拆解：可展开 VPC/AZ/子网、配置关系与三种可达性判断，含带宽计算器和小练习。
- 内部原理：ELB、ECS、RDS、Redis 的交互工作步骤；示例指标、单位、故障症状和排查方法。
- 监控排障：Prometheus / VictoriaMetrics 指标流程、仪表盘与日志告警，模拟缓存及数据库异常。
- 总览可展开局部关系图，区分依赖与关联来源，点击向邻接资源探索。
- 指标及状态均为教学说明，不是真实账号监控。学习顺序不等于物理网络跳数。

## 技术原理实验

从学习首页「动手拆解技术原理」，或 ELB、RDS、Kubernetes、消息队列等资源详情的「关联实验」进入。一次只加载一个互动场景：TCP 确认与重传、InnoDB 索引查找、Pod 就绪与调谐、消息重投与幂等。所有数据为教学模拟，无云或数据库连接。

## 本地运行
使用 Node 22：`npm ci`、`npm run dev`。构建：`npm run build`。访问终端输出的地址（部署基路径为 /cloud-resource-learning-platform/）。

## 验证
GitHub Actions 在构建预览和部署后的正式 Pages 用 Chrome 测试 1440px、720px 和 390px：37 个资源、跨章节详情切换、标签布局、请求分支、播放与十种故障。截图保存于 visual-checks artifact。本地可运行 `npm run preview` 后执行 `CHROME_BIN=chromium node scripts/browser-smoke.mjs`。可将已部署 URL 作为脚本参数，并用 ARTIFACT_DIR 指定截图目录。
