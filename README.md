# 云上资源图鉴 · Cloud Atlas

[在线学习](https://714084214.github.io/cloud-resource-learning-platform/)。React + TypeScript + Vite，无后端，不连接真实云资源。

- 首屏 3D 云架构：直接打开为可旋转、拖动和缩放的 CSS 3D 空间模型（非 WebGL），可随时切换 2D 俯视；点击场景资源联动右侧手册。完整 37 项资源仍通过课程目录和资源总览查看。
- 学习路径：五个主题、37 个资源；点开看解释、比较、关联和指标。已掌握的资源保存在当前浏览器中。
- 资源总览：按名称、中文用途、分类查找。每种资源有自己的 SVG 图形，不裁剪文字。
- 请求追踪：比较缓存命中和未命中，暂停或点步骤观察 DNS 查询、业务转发、应用回源与返回。
- 故障实验室：十种情境，区分中断、切换与降级。假设 ELB 有健康备用节点、Redis 错误时应用可回源；NAT/路由实验专门模拟私网调用外部 API。
- 网络拆解：可展开 VPC/AZ/子网、配置关系与三种可达性判断，含带宽计算器和小练习。
- 资源原理：全部 37 个资源均有日常类比、逐步机制图、关键词解释、典型配置、诊断与指标、常见误区、独立自测及官方参考资料。部分无直接指标的概念资源明确说明替代观测对象。ELB、ECS、RDS、Redis 仍保留进阶工作图。
- 监控排障：Prometheus / VictoriaMetrics 指标流程、仪表盘与日志告警，模拟缓存及数据库异常。
- 总览可展开局部关系图，区分依赖与关联来源，点击向邻接资源探索。
- 指标及状态均为教学说明，不是真实账号监控。学习顺序不等于物理网络跳数。

## 技术原理实验

从学习首页「动手拆解技术原理」，或 ELB、RDS、Kubernetes、消息队列等资源详情的「关联实验」进入。一次只加载一个互动场景，按网络与架构、数据库与系统、分布式、回顾检验组织。包含立体云架构、CIDR 位运算与最长前缀匹配、TCP 确认与重传、负载均衡策略、InnoDB 索引查找、PostgreSQL 事务隔离与行锁及物理流复制、虚拟地址转换与缺页、CPU 调度、Pod 就绪与调谐、消息重投与幂等、自测和词典。资源详情先给出简明解释与类比，再按需展开机制、关键词和排障；测试答题与原来的全站词典/练习相互独立。所有数据为教学模拟，无云或数据库连接。

教学交互参考 [IES WWC 的学习实践指南](https://ies.ed.gov/ncee/wwc/PracticeGuide/1)（图文结合、交替示例与练习、主动回忆）与 [VisuAlgo](https://visualgo.net/en)（可控可重放的可视化示例）；本项目的案例、界面和数据模型独立实现。

## 本地运行
使用 Node 22：`npm ci`、`npm run dev`。构建：`npm run build`（自动校验每个资源的原理数据）。单独检查：`npm run check:principles`。访问终端输出的地址（部署基路径为 /cloud-resource-learning-platform/）。

## 验证
GitHub Actions 在构建预览和部署后的正式 Pages 用 Chrome 测试 1440px、720px 和 390px：37 个资源、跨章节详情切换、标签布局、请求分支、播放与十种故障。截图保存于 visual-checks artifact。本地可运行 `npm run preview` 后执行 `CHROME_BIN=chromium node scripts/browser-smoke.mjs`。可将已部署 URL 作为脚本参数，并用 ARTIFACT_DIR 指定截图目录。
