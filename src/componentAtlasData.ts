import {labGuides,type LabId} from './learningNavigation.ts';
export type CourseComponent={id:string;family:string;name:string;why:string;metrics:string;diagnosis:string;labs:LabId[]};
type Row=[string,string,string,string,string,string,LabId[]];
const rows:Record<string,Row[]>={
web:[
['browser','前端','浏览器与页面','HTML、CSS、脚本和像素不是同一层：修改一个颜色与修改尺寸，渲染成本不同。','布局次数、绘制时间（ms）、长任务占用时间','先确定慢在网络等待还是主线程；用性能时间线查看样式、布局与绘制。',['browser-render','http-versions']],
['api','后端','HTTP API 与应用','接口拿到请求后还要校验、执行业务、访问数据，最后返回可渲染的结果。','服务端延迟（ms）、5xx 比例、连接池等待数','先拆分浏览器、网关、业务和数据库耗时；分清 HTTP 状态与业务错误码。',['rpc-deadline','sql-execution','connection']],
['webproxy','接入','Nginx 与反向代理','入口把不同 URL 的请求送给对应服务，应用无需直接暴露自己的端口。','请求耗时与 upstream 响应时间（秒）、502/504 数量','先区分 URI 匹配与上游失效；对照请求日志的路径、上游地址和状态。',['nginx-internals','ingress-path']]],
cloud:[
['docker','容器','Docker','镜像的只读层可共享，容器修改文件用可写层，卷有不同的持久化边界。','镜像层大小（字节）、容器可写层大小、卷使用量','确认改动在镜像层、可写层还是卷；不要把容器重建当作卷清理。',['docker-layers']],
['kubernetes','编排','Kubernetes','声明期望状态后，由控制器、副本、调度和节点协作；就绪后才应接流量。','期望/可用副本数、重启次数、就绪端点数','先看 Pod 的调度和就绪，再看 Service、EndpointSlice 和入口规则。',['pod-control','k8s-networking','raft']],
['release','发布','服务上线与发现','启动进程、注册实例、健康检查以及切换流量可以在不同时间完成。','健康实例数、发布错误率、延迟分位数','检查新实例是否进入健康列表，再判断旧地址是否仍被缓存。',['service-discovery','load-balancing']]],
data:[
['mysql','关系数据库','MySQL / InnoDB','存储引擎在内存和页文件之间协调 B+ 树、事务与日志。','行锁等待（秒）、历史版本积压、表空间大小（字节）','区分 SQL 慢、行锁等待、清理落后和文件未缩小；先验证备份、快照与可用空间。',['sql-execution','index-path','innodb-write','innodb-delete','deadlock','compression']],
['postgres','关系数据库','PostgreSQL','MVCC、WAL、检查点与空间重用解决不同问题，不能把 DELETE 等同于缩文件。','死元组估计、WAL 保留量、复制延迟、文件系统可用字节','先分清数据、索引与 WAL；检查长事务、归档、复制槽和清理进度。',['tablespace','transaction','wal','pitr','replication']],
['oracle','关系数据库','Oracle','一致读、撤销与重做分别影响查询和实例恢复。','归档目的地可用空间、日志切换频率、读延迟','先判断是归档停滞、日志写入瓶颈还是历史版本不足，不用单个告警代替诊断。',['oracle']],
['mongo','文档数据库','MongoDB / DDS','文档、索引与副本分别决定查询路径和可见时间。','扫描文档数 / 返回数、副本滞后（秒）','检查索引及实际扫描量，再看读偏好、复制滞后是否符合预期。',['mongo']]],
network:[
['tcp','传输层','TCP','先建立双端连接；ACK 是对字节序列的确认，不是业务处理完成。','建连耗时（ms）、重传次数、连接状态数量','先确认握手在哪一方等待，再区分丢包、拥塞与应用迟迟不读写。',['tcp-steps']],
['http','应用层','HTTP/1.1、HTTP/2、HTTP/3','比较本例一条连接承载多个资源时，丢包会阻塞哪些流。','请求并发数、TTFB（ms）、各资源完成时间','先区分 DNS、建连、服务端等待与响应体传输；不要把“多路复用”看作永不阻塞。',['http-versions']],
['tls','安全传输','HTTPS / TLS','握手验证对端身份并协商保护后续通信的参数；不代替 HTTP 路由。','握手耗时（ms）、证书到期时间、握手失败数','分清域名解析、TCP 连通、证书域名/证书链/有效期和应用错误。',['tls']],
['ip','寻址与路由','IP、子网、RIP / OSPF / BGP','先有地址、前缀和路由，再谈跨网段到达。不同路由协议学习路径的方式不同。','路由条数、邻居状态、收敛时间（秒）','先看本机地址和下一跳，再查路由通告及安全策略。',['cidr','interior-routing','bgp','topology']],
['dns','本地与公网','DNS、ARP、DHCP、ICMP','域名解析、局域网邻居发现和地址分配是三件不同的事。','DNS 解析耗时、租约有效期、邻居状态、丢包比例','先查解析结果和 TTL，再对照地址/网关/邻居状态；不把 ICMP 失败直接当成应用故障。',['network-protocols','ingress-path','network-quiz']],
['entry','云网络','EIP、ELB 与 VPC','公网入口、托管分发、私网边界和带宽计量分属不同层。','健康后端数、活跃连接数、吞吐（bit/s）、流量（字节）','从绑定和监听器到健康检查再到网卡/安全组；核对方向和采样间隔。',['cloud-3d','load-balancing','bandwidth']]],
runtime:[
['memory','操作系统','内存与文件系统','页表负责地址映射；文件页缓存改善 I/O，但写进内存不等于已经落盘。','缺页次数、脏页大小、写回与 fsync 延迟','先分清虚拟地址、物理内存、缓存与磁盘；区分写入返回和持久化完成。',['memory','filesystem-cache']],
['sched','并发','调度与线程','线程会交错；读取、运算、写回三个动作不自动成为一次原子更新。','等待时间、上下文切换、锁等待时长','重放同样的交错顺序，比较未保护读写、锁和原子操作。',['scheduling','concurrency']],
['language','语言运行时','JVM、Go、CPython','对象不可达、内存被复用和操作系统 RSS 下降不是同一个时刻。','堆使用量、回收频率、暂停时长（ms）','先按运行时区分回收机制，再比对存活对象、堆和 RSS，而非只看一个数。',['language-gc','jvm-gc']]],
distributed:[
['redis','缓存','Redis','内存键值、持久化与重启恢复有不同保证。','命中率、已用内存、待写 AOF 与持久化状态','先判断键是否过期/删除，再根据 RDB 快照或 AOF 刷盘时点重放故障。',['redis-dict','redis-persistence']],
['rabbitmq','消息队列','RabbitMQ','生产者确认与消费者 ACK 是两段独立的承诺；业务成功后、ACK 前仍可能重复投递。','ready / unacked 消息数、重投递次数、消费速率','对照确认时点与业务幂等标识；先判断积压是等待消费还是交付后未确认。',['rabbitmq-ack','mq-delivery']],
['kafka','消息队列','Kafka','分区追加顺序、消费者组与提交的 offset 决定恢复时从哪里读。','分区 lag（条）、提交位点、再均衡次数','按分区区分生产快、消费慢和位点未提交；聚合平均值可能掩盖热点。',['kafka']],
['nginx','网关','Nginx / ELB','两者都能分发请求；托管入口与自己运维的反向代理软件职责不同。','健康后端数、upstream 响应时间、网关错误数','先确定谁终止 TLS 和匹配路径，再看被选后端以及它是否就绪。',['nginx-internals','load-balancing','ingress-path']],
['search','搜索','Elasticsearch','倒排索引按词项找文档；写入已确认与搜索可见不是同一保证。','refresh 时长、段数、查询延迟（ms）','先确认分词、检索字段与刷新时点，再定位索引是否满足查询。',['elasticsearch']],
['registry','服务注册与发现','Consul / 服务目录','服务名不是固定机器地址；目录记录实例，健康检查和客户端缓存影响实际选择。','已注册与健康实例数、缓存剩余 TTL、失败调用数','分别核对注册目录、健康结果与客户端缓存，避免只查其中一个。',['service-discovery','raft']],
['rpc','远程调用','gRPC / RPC','一次方法调用跨越网络和进程。截止时间限制等待，并不自动回滚另一端已经提交的工作。','调用延迟（ms）、DEADLINE_EXCEEDED 数、剩余时间预算','分解网络与服务端处理耗时，验证取消是否被应用处理；重试写请求先考虑幂等。',['rpc-deadline']]],
devops:[
['gitflow','版本与流水线','GitHub Actions / Jenkins','提交触发任务，执行机运行检查并产生制品。仓库、流水线和部署环境不是同一个东西。','排队时间、构建时长、失败阶段、发布后错误率','从提交到运行编号、不可变制品、预发布和生产逐级核对。',['delivery-pipeline']],
['runtime-release','制品与交付','容器镜像、发布和回退','制品标识让不同环境获得同一个构建；控制器和就绪判断决定何时接到流量。','镜像摘要、可用副本数、发布耗时','对照部署引用与制品，定位错误版本、拉取失败和就绪失败。',['docker-layers','pod-control','k8s-networking']]],
mlops:[
['tracking','训练与版本','数据版本与模型注册','训练代码、数据版本、参数、模型文件和评估结果共同构成可追溯的实验。','离线评估指标、训练时长、样本范围','先核对数据切分与预处理拟合边界，再核对模型版本和运行记录。',['model-pipeline']],
['serving','模型交付','模型服务与灰度观测','模型版本登记与线上部署分离。灰度验证延迟、错误和实际预测表现。','推理耗时、灰度流量占比、输入漂移','按模型版本分段观测；离线指标与真实线上效果不能直接画等号。',['model-pipeline','prometheus']]],
observe:[
['metrics','指标','Prometheus、Exporter、Grafana','暴露指标、采集保存和可视化由不同组件完成。','抓取成功率、时序数量、counter 增速、gauge 当前值','先确认指标类型、单位与采集标签，再定位断点在导出、采集、存储还是展示。',['prometheus','metrics-path']],
['incident','排障','应用、连接池与存储告警','用请求现象提出假设，再用指标验证；连接多不一定意味着同时执行的查询多。','池内等待数、活跃查询、数据库连接总数、磁盘可用量','对齐同一时间窗，从用户错误或延迟切入，比较多个相关指标。',['diagnosis','connection','wal']],
['review','验证','术语与自测','在场景中预测结果，用实验观察验证并修正误区。','自测正确数、已掌握资源数','不会的题返回同主题实验，先说明因果，再复测。',['practice']]],
};
export const components:Record<string,CourseComponent[]>=Object.fromEntries(Object.entries(rows).map(([zone,items])=>[zone,items.map(([id,family,name,why,metrics,diagnosis,labs])=>({id,family,name,why,metrics,diagnosis,labs}))]));
export const guideById=Object.fromEntries(labGuides.map(l=>[l.id,l])) as Record<LabId,typeof labGuides[number]>;
