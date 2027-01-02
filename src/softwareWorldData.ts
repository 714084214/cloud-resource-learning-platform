import type {LabId} from './learningNavigation';
export type District={id:string;title:string;short:string;en:string;color:string;x:number;z:number;kind:string;question:string;intro:string;labs:LabId[]};
export const districts:District[]=[
{id:'web',title:'全栈 Web',short:'Web',en:'WEB PORT',color:'#54dbc3',x:-108,z:18,kind:'terminal',question:'网页上的一个按钮，怎样查到数据库里的订单？',intro:'把页面、HTTP、应用与数据库放进同一条请求，分清前端和后端分别负责哪一步。',labs:['http-versions','nginx-internals','sql-execution']},
{id:'cloud',title:'云原生与交付',short:'云原生',en:'CLOUD DOCK',color:'#67b4fa',x:4,z:-87,kind:'containers',question:'镜像已经推送，为什么新版本还没接到流量？',intro:'沿镜像、Pod、就绪检查与 Service 理解发布。运行容器，不等于它已经可以接单。',labs:['docker-layers','pod-control','k8s-networking']},
{id:'data',title:'数据库与 DBA',short:'DBA',en:'DATA VAULT',color:'#cbabff',x:118,z:-30,kind:'database',question:'删除已经提交，为什么磁盘使用率还没降？',intro:'分清行的可见性、数据库内部可复用空间、文件系统可用空间，再比较 PostgreSQL 和 InnoDB。',labs:['tablespace','innodb-delete','deadlock','pitr']},
{id:'network',title:'网络与云架构',short:'网络',en:'NETWORK SPIRE',color:'#76ceff',x:-112,z:-78,kind:'tower',question:'DNS 找到了地址，为什么请求仍然超时？',intro:'从域名解析走到路由、安全边界和负载均衡，看每一跳能证明什么。',labs:['cloud-3d','network-protocols','load-balancing']},
{id:'runtime',title:'系统与语言',short:'系统',en:'RUNTIME CORE',color:'#ffb277',x:-10,z:22,kind:'chip',question:'两次加一，为什么最终可能只加了一？',intro:'追到线程调度、共享内存和垃圾回收层，把“同时执行”拆成可以单步检查的动作。',labs:['concurrency','language-gc','filesystem-cache']},
{id:'distributed',title:'缓存与消息',short:'中间件',en:'MESSAGE YARD',color:'#f59bd0',x:101,z:78,kind:'silos',question:'服务回复成功，为什么重启后刚写的值不见了？',intro:'对照缓存、持久化、复制与消息位点。一次成功响应并不能替所有系统做相同的保证。',labs:['redis-persistence','kafka','raft']},
{id:'observe',title:'监控与排障',short:'观察站',en:'SIGNAL POST',color:'#f2d16b',x:-65,z:106,kind:'observatory',question:'延迟变高，先看哪一个指标才有用？',intro:'从用户现象反推指标，区分连接池等待、服务器连接和慢查询，再验证原因。',labs:['diagnosis','prometheus','connection','practice']},
{id:'devops',title:'DevOps 与发布',short:'交付',en:'DELIVERY GATE',color:'#e4af74',x:65,z:-107,kind:'gate',question:'流水线是绿色，为什么线上仍然是旧代码？',intro:'把 Git 提交、GitHub Actions / Jenkins 执行、镜像仓库与部署目标连起来，找到最后实际成功的一步。',labs:['delivery-pipeline','docker-layers','pod-control']},
{id:'mlops',title:'MLOps 与模型交付',short:'模型',en:'MODEL WORKS',color:'#9bc59b',x:28,z:117,kind:'mill',question:'训练结束、评估通过、已注册、已上线，分别意味着什么？',intro:'用可回放的模型交付看数据版本、评估门槛、模型注册与灰度监控；本例不运行真实训练。',labs:['model-pipeline','prometheus']},
];
export type Frame={zone:string;label:string;detail:string;signal:string};
export const routes:{id:string;title:string;summary:string;source:[string,string][];steps:Frame[]}[]=[
{id:'web',title:'打开订单页',summary:'从输入地址，到浏览器画出订单金额',source:[['MDN · 网站如何工作','https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Web_standards/How_the_web_works']],steps:[
{zone:'web',label:'打开页面',detail:'浏览器准备访问订单页。先要知道主机地址，稍后还要分别请求页面文件和订单数据。',signal:'地址栏 → 域名'},
{zone:'network',label:'找到入口',detail:'DNS 返回入口地址，并不代替浏览器转发网页。浏览器连接该地址，协商 HTTPS。',signal:'DNS 结果 ≠ 页面内容'},
{zone:'cloud',label:'返回页面文件',detail:'本例中入口将请求交给 Web 服务。服务器返回 HTML；浏览器据此获取需要的 CSS 和 JavaScript。',signal:'GET /orders → HTML'},
{zone:'web',label:'发出 API 请求',detail:'HTML 定义结构，CSS 决定样式。前端脚本在页面上显示加载状态，向后端请求订单详情。',signal:'fetch → GET /api/orders/42'},
{zone:'runtime',label:'验证并执行业务',detail:'后端验证身份及订单的访问权限，再调用数据访问层。浏览器不直接持有数据库凭据。',signal:'已验证用户 → 订单服务'},
{zone:'distributed',label:'查询缓存',detail:'本例缓存未命中。Redis 返回没有该键，由应用决定去数据库读取；不是 Redis 主动访问数据库。',signal:'GET order:42 → miss'},
{zone:'data',label:'查询数据库',detail:'数据库执行带参数的订单查询，返回这一行。应用组织响应，并可按策略写回缓存。',signal:'索引 → 记录 → 订单对象'},
{zone:'web',label:'渲染订单',detail:'接口返回 JSON。前端结束加载状态、更新页面，浏览器布局并绘制金额。HTML 响应与 JSON 响应是两次不同的请求。',signal:'200 · JSON → DOM → 屏幕'}]},
{id:'disk',title:'删数据，磁盘没降',summary:'区分提交删除、回收行版本与归还磁盘',source:[['PostgreSQL · VACUUM','https://www.postgresql.org/docs/current/routine-vacuuming.html'],['MySQL · InnoDB 空间管理','https://dev.mysql.com/doc/refman/8.4/en/innodb-file-space.html']],steps:[
{zone:'observe',label:'定位占用',detail:'先区分表、索引、事务日志和其他文件。整盘使用率不等于一张表的数据量。',signal:'文件系统 → 各项占用'},
{zone:'web',label:'提交删除',detail:'应用提交删除；对之后开始的普通查询，符合条件的记录已不可见。较早的快照可能仍需看到旧版本。',signal:'DELETE + COMMIT'},
{zone:'data',label:'回收旧版本',detail:'PostgreSQL 的 VACUUM 在旧版本不再被需要后回收可复用空间。InnoDB 先做删除标记，随后由 purge 清理不再需要的旧记录。',signal:'旧快照结束 → 允许清理'},
{zone:'runtime',label:'区分两层空间',detail:'表中腾出的空间通常留给后续写入，并不一定缩小数据文件。普通 VACUUM 在特定条件下可截去文件尾部空页。',signal:'库内可复用 ≠ 文件变小'},
{zone:'data',label:'评估是否重写',detail:'若必须把容量还给操作系统，再评估表空间布局、锁、额外临时空间、备份和窗口。PG 重写和 InnoDB 独立表空间重建不能当作通用的一键修复。',signal:'锁 + 临时空间 + 维护窗口'},
{zone:'observe',label:'验证结果',detail:'再次对比表文件、日志与文件系统的可用字节。日志或其他表增长，可能抵消本次回收。',signal:'前后同口径测量'}]},
{id:'ship',title:'发布一个新版本',summary:'从代码提交，到新 Pod 真正开始接单',source:[['Kubernetes · Deployment','https://kubernetes.io/docs/concepts/workloads/controllers/deployment/']],steps:[
{zone:'web',label:'提交代码',detail:'变更进入版本库；交付流水线绑定当前提交，避免把不同构建混在一起。',signal:'提交 → 构建任务'},
{zone:'runtime',label:'测试与构建',detail:'先运行自动化测试，再构建前后端产物并打出镜像。测试通过只说明覆盖到的行为符合预期。',signal:'测试 → 版本化镜像'},
{zone:'cloud',label:'滚动更新',detail:'更新 Deployment 的镜像后，控制器逐步创建新副本。调度器选择节点，节点拉取镜像并启动容器。',signal:'Deployment → ReplicaSet → Pod'},
{zone:'network',label:'接入服务',detail:'就绪检查通过后，Service 对应的 EndpointSlice 将该端点标记为可用。新流量才应被分到新实例。',signal:'Ready → 可用端点'},
{zone:'observe',label:'验证发布',detail:'观察错误率、延迟以及新旧副本数，再完成或暂停滚动发布。容器存活不等于新版本业务正确。',signal:'错误率 + 延迟 + 副本数'}]},
];
