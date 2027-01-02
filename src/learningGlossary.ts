export type GlossaryTerm = {id:string;term:string;topic:string;brief:string;detail:string;misconception:string;source?:string};

export const learningGlossary: GlossaryTerm[] = [
  {
    "id": "dns",
    "term": "DNS",
    "topic": "云网络与入口",
    "brief": "用域名寻找目标地址的系统。",
    "detail": "递归解析器问缓存或权威服务器，从 A/AAAA/CNAME 等记录获得解析信息；应用随后才建立连接。TTL 控制记录缓存寿命。",
    "misconception": "DNS 不代理网页流量，能解析也不保证业务连通。",
    "source": "https://www.rfc-editor.org/rfc/rfc1034"
  },
  {
    "id": "route",
    "term": "路由表",
    "topic": "云网络与入口",
    "brief": "决定目的地址从哪里出去的规则。",
    "detail": "根据目标地址匹配前缀，并按服务实现选择下一跳，比如本地网络、对等连接、NAT。实际数据包由网络设备转发。",
    "misconception": "路由表不是独立接收 HTTP 请求的代理。"
  },
  {
    "id": "sg",
    "term": "安全组",
    "topic": "云网络与入口",
    "brief": "对网络访问进行允许或限制的策略。",
    "detail": "通常在实例网卡或虚拟网络层针对方向、地址、协议、端口匹配；常见安全组有状态，具体能力依厂商。",
    "misconception": "开通安全组并不保证路由、服务监听和应用认证均正常。"
  },
  {
    "id": "cdn",
    "term": "CDN 缓存",
    "topic": "云网络与入口",
    "brief": "在靠近访问者的边缘节点复用内容。",
    "detail": "根据缓存键和有效性判断决定返回副本或向源站发请求；边缘可终止客户端 TLS，并独立建立回源连接。",
    "misconception": "不是所有请求都会命中，也不是命中后仍必经源站。"
  },
  {
    "id": "seq",
    "term": "TCP 序号 Seq",
    "topic": "TCP",
    "brief": "标识同一连接方向中数据所占的字节位置。",
    "detail": "每个方向选择独立初始序号，SYN/FIN 各占一个位置，数据按字节长度占序号；重发保持原字节序号。",
    "misconception": "序号不是数据包数量，也不是订单编号。",
    "source": "https://www.rfc-editor.org/rfc/rfc9293"
  },
  {
    "id": "tcp-ack",
    "term": "TCP ACK",
    "topic": "TCP",
    "brief": "告诉发送方下一期望收到的字节位置。",
    "detail": "在连续接收数据时累积确认序号范围；确认丢失可能促使发送方重传，接收端根据序号识别重复数据。",
    "misconception": "收到 ACK 不等于应用完成订单或数据库提交。",
    "source": "https://www.rfc-editor.org/rfc/rfc9293"
  },
  {
    "id": "db",
    "term": "Redis 逻辑数据库",
    "topic": "Redis",
    "brief": "同一实例内彼此分开的键空间。",
    "detail": "普通单机连接通过 SELECT 选择库编号。不同库可存在同名键，但命令按当前连接选中的库执行；Redis Cluster 限制为 DB 0。",
    "misconception": "每个逻辑库并不是一个新的 redisServer。",
    "source": "https://redis.io/docs/latest/commands/select/"
  },
  {
    "id": "bucket",
    "term": "哈希桶",
    "topic": "Redis",
    "brief": "根据 key 的哈希值快速缩小所在范围。",
    "detail": "教学模型把哈希值取模得到桶，碰撞时再比较完整键，删除仅摘除匹配条目。真实 Redis 的布局与哈希算法可能随版本改变。",
    "misconception": "同桶不代表同 key，也不代表需要删除整个桶。"
  },
  {
    "id": "cache",
    "term": "Cache-aside（旁路缓存）",
    "topic": "Redis",
    "brief": "应用先读缓存，未命中再查数据库。",
    "detail": "应用 GET，未命中时读取数据库并按策略回填；更新数据库后通常处理缓存更新或失效，并设计并发行为。",
    "misconception": "Redis 不会自己理解业务 SQL 或自动查询 RDS。"
  },
  {
    "id": "bplus",
    "term": "B+ 树与索引页",
    "topic": "数据库索引与事务",
    "brief": "用有序分隔键逐级导航到目标数据区域。",
    "detail": "根或内部节点指向子页，叶子包含索引键和记录信息。等值查询沿分支缩小范围；范围查询可沿叶子访问相邻区间。",
    "misconception": "有索引不代表查询必然更快，优化器可选择其他计划。",
    "source": "https://dev.mysql.com/doc/refman/8.4/en/innodb-index-types.html"
  },
  {
    "id": "clustered",
    "term": "聚簇索引与回表",
    "topic": "数据库索引与事务",
    "brief": "InnoDB 聚簇索引叶子含完整行。",
    "detail": "通过二级索引找到主键后，如果请求列未由该索引覆盖，可用主键导航聚簇索引取行。",
    "misconception": "回表不等于重新扫描整个表。",
    "source": "https://dev.mysql.com/doc/refman/8.4/en/innodb-index-types.html"
  },
  {
    "id": "redo",
    "term": "Redo Log",
    "topic": "数据库索引与事务",
    "brief": "InnoDB 崩溃恢复所用的重做日志。",
    "detail": "数据页修改可先留在缓冲池，redo 记录修改并按配置持久化；崩溃后重放恢复所需变化。",
    "misconception": "redo 不是 undo，也不是用于复制和时间点恢复的 binlog。",
    "source": "https://dev.mysql.com/doc/refman/8.4/en/innodb-redo-log.html"
  },
  {
    "id": "wal",
    "term": "WAL / max_wal_size",
    "topic": "WAL 与空间",
    "brief": "PostgreSQL 的预写日志及检查点软阈值。",
    "detail": "先记录 WAL 再保证相关数据页落盘顺序，检查点策略会考虑 WAL 量；归档失败、复制槽保留等可让 WAL 超过 max_wal_size。",
    "misconception": "超软阈值不等于磁盘已经写满，更不应直接手工清理 pg_wal。",
    "source": "https://www.postgresql.org/docs/16/runtime-config-wal.html"
  },
  {
    "id": "slot",
    "term": "复制槽",
    "topic": "WAL 与空间",
    "brief": "跟踪复制消费者需要的日志位置的机制。",
    "detail": "槽通过 restart_lsn 等字段反映可能需保留的 WAL。消费者停滞时保留量可能不断增长，需结合容量、配置及复制状态排查。",
    "misconception": "有复制槽不等于 WAL 可以无限安全保留。",
    "source": "https://www.postgresql.org/docs/16/view-pg-replication-slots.html"
  },
  {
    "id": "vacuum",
    "term": "VACUUM / 空间复用",
    "topic": "WAL 与空间",
    "brief": "让不再需要的旧版本占用空间可供复用。",
    "detail": "普通 VACUUM 检查旧版本是否仍被快照需要；释放后通常仍在同一表文件内，只有满足条件的空尾页有时能截断。表重写有额外空间与锁开销。",
    "misconception": "删除行或普通 VACUUM 成功不代表文件系统空闲空间立即变多。",
    "source": "https://www.postgresql.org/docs/16/routine-vacuuming.html"
  },
  {
    "id": "replica",
    "term": "ReplicaSet",
    "topic": "Kubernetes",
    "brief": "维持指定数量 Pod 的控制器。",
    "detail": "根据期望数量与匹配的 Pod 状态协调增减；Deployment 常借 ReplicaSet 管理滚动更新。新 Pod 还需调度、启动与就绪。",
    "misconception": "Pod 被创建不代表已经可接收请求。",
    "source": "https://kubernetes.io/docs/concepts/workloads/controllers/replicaset/"
  },
  {
    "id": "endpoint",
    "term": "Service / EndpointSlice",
    "topic": "Kubernetes",
    "brief": "稳定的服务访问方式与对应后端端点信息。",
    "detail": "典型 Service 用 selector 关联 Pod，EndpointSlice 记录端点及条件，数据面根据就绪等策略转发。",
    "misconception": "能解析 Service 名称不代表一定存在健康可用的后端。",
    "source": "https://kubernetes.io/docs/concepts/services-networking/service/"
  },
  {
    "id": "broker",
    "term": "Broker",
    "topic": "消息队列",
    "brief": "中间承接生产与消费的消息服务。",
    "detail": "按产品的持久、路由、投递和确认机制保存或转发消息；消费者处理速度落后生产时，待处理工作可能增长。",
    "misconception": "Broker 收到消息不等于业务消费完成。",
    "source": "https://www.rabbitmq.com/docs/confirms"
  },
  {
    "id": "consumer-ack",
    "term": "消费 ACK / NACK",
    "topic": "消息队列",
    "brief": "消费者向 Broker 表达已完成或未完成处理。",
    "detail": "手动 ACK 表明该投递可被确认；失败处理可按具体策略重排、拒绝或进入死信流程。断线前 ACK 没有到达也可能触发重投。",
    "misconception": "消费 ACK 不同于 TCP ACK，也不同于生产者发布确认。",
    "source": "https://www.rabbitmq.com/docs/confirms"
  },
  {
    "id": "idempotence",
    "term": "幂等消费",
    "topic": "消息队列",
    "brief": "同一业务消息重复处理不再产生重复副作用。",
    "detail": "使用稳定业务标识去重，并将记录与业务更新以事务或等价机制原子化。外部系统需要对应幂等接口或补偿设计。",
    "misconception": "至少一次投递并不能自动保证业务只执行一次。",
    "source": "https://www.rabbitmq.com/docs/reliability"
  },
  {
    "id": "exporter",
    "term": "Exporter / vmagent",
    "topic": "监控与排障",
    "brief": "前者暴露指标，后者抓取与转发。",
    "detail": "例如 Exporter 将指标提供给抓取端，vmagent 按配置 remote_write 到 VictoriaMetrics；Grafana 或后端再查询时间序列。",
    "misconception": "vmagent 通常不承担长期指标查询存储，Grafana 也不替代采集组件。",
    "source": "https://docs.victoriametrics.com/victoriametrics/vmagent/"
  },
  {
    "id": "pool",
    "term": "应用连接池",
    "topic": "监控与排障",
    "brief": "在应用进程内复用并限制数据库连接。",
    "detail": "请求借用连接、执行 SQL、归还；池上限与数据库 max_connections 属不同层次。借用等待会因长事务、慢 SQL 或连接归还问题等增长。",
    "misconception": "池满不代表数据库服务器已经没有连接余量。",
    "source": "https://dev.mysql.com/doc/refman/8.4/en/server-status-variables.html"
  },
  {
    "id": "mvcc-snapshot",
    "term": "MVCC / 快照",
    "topic": "数据库索引与事务",
    "brief": "让并发事务按自己的可见性规则读取行版本。",
    "detail": "PostgreSQL 的普通 SELECT 根据快照判断哪些行版本可见；并发更新未提交时，可以读到快照可见的旧版本。更新同行仍可能发生锁冲突。",
    "misconception": "多版本并不等于写入永远不等待，也不等于没有行锁。",
    "source": "https://www.postgresql.org/docs/16/transaction-iso.html"
  },
  {
    "id": "rc-rr",
    "term": "RC / RR 隔离级别",
    "topic": "数据库索引与事务",
    "brief": "决定同一事务内不同语句能看到哪些已提交数据。",
    "detail": "在 PostgreSQL 中 RC 的普通查询每条语句获得快照，RR 在事务首条非事务控制语句建立快照，普通查询继续看到同一快照。并发写入可能要求重试。",
    "misconception": "不能将 PostgreSQL 的所有 RR 更新行为直接套用到 MySQL/InnoDB。",
    "source": "https://www.postgresql.org/docs/16/transaction-iso.html"
  },
  {
    "id": "vpn-pfn",
    "term": "虚拟页号 / 物理页框",
    "topic": "操作系统与内存",
    "brief": "通过页表把虚拟地址定位到实际页框。",
    "detail": "教学模型每页 16 字节。地址 38 对应虚拟页号 2、页内偏移 6；若映射到物理页框 6，物理地址为 6×16+6=102。实际系统常用多级页表与 TLB。",
    "misconception": "虚拟地址不是物理地址，转换页框后页内偏移不变。",
    "source": "https://docs.kernel.org/mm/page_tables.html"
  },
  {
    "id": "page-fault",
    "term": "缺页异常",
    "topic": "操作系统与内存",
    "brief": "CPU 无法按当前页表状态直接完成内存访问时触发的异常。",
    "detail": "内核根据映射与权限判定能否处理，例如按需分配匿名页、写时复制；非法访问则可能通知进程错误。",
    "misconception": "缺页不一定意味着需要从磁盘读入数据，也不一定是 OOM。",
    "source": "https://docs.kernel.org/mm/page_tables.html"
  },
  {
    "id": "execution-plan",
    "term": "执行计划 / EXPLAIN",
    "topic": "数据库索引与事务",
    "brief": "数据库执行 SQL 时采用的访问与处理步骤。",
    "detail": "优化器根据统计信息、可用索引、谓词及成本模型选择计划。普通 EXPLAIN 常用于查看计划和估计；实际执行分析的命令可能真的执行语句，须分清产品与语句类型。",
    "misconception": "有索引不代表必然使用索引，估计成本也不是实际毫秒数。",
    "source": "https://www.postgresql.org/docs/16/using-explain.html"
  },
  {
    "id": "inno-purge",
    "term": "InnoDB Purge",
    "topic": "数据库索引与事务",
    "brief": "清理不再被活跃读视图需要的旧历史与已删除记录。",
    "detail": "DELETE 提交后，新视图不再读取对应记录；旧一致性读可能仍依赖历史版本。Purge 等待相关历史不再需要，释放内部可复用空间。",
    "misconception": "Purge 不等于文件系统空间马上减少；不能手工删除 undo 文件。",
    "source": "https://dev.mysql.com/doc/refman/8.4/en/innodb-purge-configuration.html"
  },
  {
    "id": "undo-log",
    "term": "Undo Log",
    "topic": "数据库索引与事务",
    "brief": "记录撤销修改和构造一致性读旧版本所需的信息。",
    "detail": "事务回滚或其他读视图读取旧版本时可能利用 undo。旧版本仍被需要时，历史保留会持续；实际 undo 表空间清理与回收还有独立机制。",
    "misconception": "Undo 不是 redo，也不是用于复制的 binlog。",
    "source": "https://dev.mysql.com/doc/refman/8.4/en/innodb-undo-logs.html"
  },
  {
    "id": "binary-log",
    "term": "MySQL Binlog",
    "topic": "WAL 与空间",
    "brief": "服务端保存数据库变更事件的二进制日志。",
    "detail": "启用时，可用于复制或从备份恢复到某个时间点。清理应评估所有副本消费位置、恢复所需时段与保留政策，再使用数据库支持的方式。",
    "misconception": "不能用二进制日志冒充 InnoDB 崩溃恢复 redo；删除文件也可能破坏恢复或复制。",
    "source": "https://dev.mysql.com/doc/refman/8.4/en/binary-log.html"
  },
  {
    "id": "lossless-compression",
    "term": "无损压缩",
    "topic": "WAL 与空间",
    "brief": "减少表示数据所需的字节，同时能够完全还原原始数据。",
    "detail": "压缩利用重复信息或统计规律。数据库具体压缩方案依引擎；减少 I/O 和存储的收益要与编码解码 CPU、页布局及工作负载一并评估。",
    "misconception": "压缩比例不是固定值，已压缩或随机数据可能收益很小，甚至出现额外开销。",
    "source": "https://dev.mysql.com/doc/refman/8.4/en/innodb-compression.html"
  },
  {
    "id": "gc-roots",
    "term": "GC Roots / 可达性",
    "topic": "编程语言运行机制",
    "brief": "追踪式 GC 从根引用出发判断对象是否仍可达。",
    "detail": "对象可从根沿引用链访问时，追踪式模型会保留。断开最后一条根路径后才具备回收条件，实际时间与收集器、线程和配置有关。",
    "misconception": "对象不可达并不保证立即回收，也不保证进程 RSS 立即下降。",
    "source": "https://docs.oracle.com/en/java/javase/21/gctuning/introduction-garbage-collection-tuning.html"
  },
  {
    "id": "reference-count",
    "term": "引用计数与循环引用",
    "topic": "编程语言运行机制",
    "brief": "引用计数记录对象当前被引用的情况，循环可让计数一直非零。",
    "detail": "CPython 通常以引用计数管理对象，并辅以循环收集器发现特定不可达循环。其他 Python 实现和不同构建可有差异。",
    "misconception": "互相引用但根不可达的对象不一定永久泄漏，不能把计数等同所有语言的回收策略。",
    "source": "https://docs.python.org/3/library/gc.html"
  },
  {
    "id": "rip",
    "term": "RIP / 距离向量",
    "topic": "网络协议与路由",
    "brief": "通过邻居交换到各目标网络的距离信息。",
    "detail": "RIPv2 常以跳数衡量路径；1–15 表示可达距离，16 表示不可达。邻居通告及本地链路变化使路由逐步更新，可能需要时间收敛。",
    "misconception": "RIP 不测量实时毫秒延迟，不代表每个云 VPC 都内部运行 RIP。",
    "source": "https://www.rfc-editor.org/rfc/rfc2453"
  },
  {
    "id": "ospf",
    "term": "OSPF / 链路状态",
    "topic": "网络协议与路由",
    "brief": "交换链路状态并据此计算到目标的路径。",
    "detail": "在教学单区域中，路由器形成链路状态数据库，依据配置的链路开销运行最短路径算法。真实 OSPF 有区域、邻接和其他规则。",
    "misconception": "路径开销最低不一定经过最少路由器，也不必等于实时带宽最大。",
    "source": "https://www.rfc-editor.org/rfc/rfc2328"
  },
  {
    "id": "bgp",
    "term": "BGP / AS_PATH / LOCAL_PREF",
    "topic": "网络协议与路由",
    "brief": "依据策略交换自治系统间的可达前缀。",
    "detail": "BGP 路径包含属性。AS_PATH 用于携带自治系统路径并帮助避免环路，LOCAL_PREF 可表达本地偏好。选路还涉及策略及其他属性。",
    "misconception": "BGP 并不总选 AS_PATH 最短的路线，且不是每一业务数据包都进行 BGP 会话。",
    "source": "https://www.rfc-editor.org/rfc/rfc4271"
  },
  {
    "id": "arp",
    "term": "ARP / 下一跳 MAC",
    "topic": "网络协议与路由",
    "brief": "在本地 IPv4 链路解析下一跳对应的硬件地址。",
    "detail": "若目标在本地链路，可能直接解析目标地址；跨网段则按路由选择网关，在本链路解析网关地址。已有有效缓存时可跳过重新查询。",
    "misconception": "ARP 不查询远端服务器的公网 MAC；IPv6 使用不同的邻居发现机制。",
    "source": "https://www.rfc-editor.org/rfc/rfc826"
  },
  {
    "id": "dhcp",
    "term": "DHCP / 地址租约",
    "topic": "网络协议与路由",
    "brief": "为主机提供 IP 地址和网络配置。",
    "detail": "示例 IPv4 客户端初次获取配置时经历发现、提供、请求、确认。服务可分配地址、掩码、网关等信息，并通过租约管理有效时间。",
    "misconception": "每次 HTTP 请求不需要重新完成 DHCP；静态IP或已有租约是不同情况。",
    "source": "https://www.rfc-editor.org/rfc/rfc2131"
  },
  {
    "id": "icmp",
    "term": "ICMP / Echo 探测",
    "topic": "网络协议与路由",
    "brief": "用于 IP 层错误信息和网络控制消息，常用于 ping。",
    "detail": "Echo 请求与应答可作为部分网络连通性的证据，但规则可能限制某些 ICMP 消息；TCP 端口、TLS、HTTP 和应用处理仍需单独验证。",
    "misconception": "ping 成功不等于业务接口成功；ping 失败也不能单凭此断定服务器宕机。",
    "source": "https://www.rfc-editor.org/rfc/rfc792"
  },
  {
    "id": "inno-2pc",
    "term": "InnoDB / Binlog 两阶段提交",
    "topic": "数据库索引与事务",
    "brief": "协调存储引擎事务状态与 Server 层二进制日志。",
    "detail": "在启用 binlog 且示例强持久化配置下，事务先进入 prepare，然后持久化有效 binlog 决策，再完成引擎提交。恢复可能依据已持久化记录决定 prepared 事务应提交或回滚。真实 group commit、同步配置与故障类型影响保证。",
    "misconception": "客户端未收到成功响应不等于事务一定未提交；需用业务键核查并幂等处理重试。",
    "source": "https://dev.mysql.com/doc/refman/8.4/en/binary-log.html"
  },
  {
    "id": "prom-rate",
    "term": "Counter 与 rate()",
    "topic": "监控与排障",
    "brief": "Counter 累计增长，rate 估算其时间窗口内每秒增加速率。",
    "detail": "PromQL rate 处理 Counter 的重置和时间窗口边界；多条 Counter 时序通常分别求 rate 再聚合，使各自重启可被识别。Gauge 自由升降，不适用 Counter 归零规则。标签组合决定时序身份，高基数增加资源压力。",
    "misconception": "抓取失败时没有该次业务样本，不是将 Counter 填为零；教学手算不是完整 PromQL。",
    "source": "https://prometheus.io/docs/prometheus/latest/querying/functions/"
  },
  {
    "id": "mongo-fetch",
    "term": "MongoDB IXSCAN / FETCH",
    "topic": "数据库索引与事务",
    "brief": "先读匹配索引键，再按需取文档的访问路径。",
    "detail": "索引能减少候选范围；若需要索引未包含的字段，执行计划可能读取文档（FETCH）。执行统计应区分检查索引键与检查文档数量；是否使用索引由优化器与查询决定。",
    "misconception": "有某个字段索引不等于无需读完整文档，也不表示从节点读一定最新。",
    "source": "https://www.mongodb.com/docs/manual/reference/explain-results/"
  },
  {
    "id": "k8s-dataplane",
    "term": "Kubernetes Service 数据平面",
    "topic": "Kubernetes",
    "brief": "根据后端信息把服务地址的连接转送到可用端点。",
    "detail": "Service 提供稳定访问抽象，EndpointSlice 记录后端地址与条件。实际转发可能由 kube-proxy 或其他网络插件实现；控制状态同步与实际网络传输是不同关系。",
    "misconception": "EndpointSlice 不是业务代理，DNS 解析成功也不等于有可用后端。",
    "source": "https://kubernetes.io/docs/concepts/services-networking/service/"
  },
  {
    "id": "nginx-worker",
    "term": "Nginx Worker / 事件循环",
    "topic": "网络协议与路由",
    "brief": "Worker 通过事件驱动方式管理多条连接的读写和处理状态。",
    "detail": "Master 管理配置与 Worker 生命周期；Worker 可在某上游 I/O 等待间隙处理其他就绪连接。HTTP location 决定静态文件、直接响应或代理等处理路径。真实阻塞任务、CPU 与模块行为可能影响延迟。",
    "misconception": "一个连接并不等于一个专属 Worker 或线程，ELB 与 Nginx 可以组合但不是同一资源。",
    "source": "https://nginx.org/en/docs/beginners_guide.html"
  },
  {
    "id": "oracle-instance-recovery",
    "term": "Oracle 实例恢复 / SCN",
    "topic": "WAL 与空间",
    "brief": "根据 redo 将数据库推进到一致的恢复状态，并撤销未提交事务。",
    "detail": "实例崩溃后先根据 online redo 重做必要的块变更（包括对 undo 的变更），再用 undo 撤销未提交事务。SCN 是数据库逻辑顺序标识；检查点记录恢复起始位置等信息。提交时日志可先持久化，数据页由 DBWR 后续写出。",
    "misconception": "实例恢复不等于介质恢复。数据文件丢失通常需备份及可用 redo；不能将 redo/归档当成可任意删除的缓存。",
    "source": "https://docs.oracle.com/en/database/oracle/oracle-database/19/cncpt/oracle-database-instance.html"
  },
  {
    "id": "es-refresh",
    "term": "Elasticsearch Refresh / Segment",
    "topic": "数据库索引与事务",
    "brief": "让新索引操作进入可供搜索的段视图。",
    "detail": "写入后数据在刷新前可能无法通过搜索看到。Refresh 使新增变更对搜索可见；合并段与持久化提交是不同机制。刷新策略影响可见延迟、索引和查询成本。",
    "misconception": "Refresh 不是事务提交、备份或立即释放磁盘；正常写入成功不保证同一时刻搜索已经命中。",
    "source": "https://www.elastic.co/docs/manage-data/data-store/near-real-time-search"
  },
  {
    "id": "kafka-offset",
    "term": "Kafka Offset / Consumer Group",
    "topic": "消息队列",
    "brief": "Offset 标识分区内记录位置；组位点记录消费进度。",
    "detail": "一个消费组内通常由一个消费者处理某个分区，但一个消费者可负责多个分区。提交下一消费位置用于重启恢复；分区内顺序与跨分区全局顺序不同。",
    "misconception": "先处理再提交位点仍可能因故障重复处理，业务需要幂等；提交位点也不等同于从日志删除消息。",
    "source": "https://kafka.apache.org/40/javadoc/org/apache/kafka/clients/consumer/KafkaConsumer.html"
  },
  {
    "id": "docker-copy-up",
    "term": "Docker OverlayFS / Copy-up",
    "topic": "Kubernetes",
    "brief": "容器首次修改只读镜像层文件时，复制到容器可写层再修改。",
    "detail": "多个容器可共享只读镜像层，各自拥有独立可写层。OverlayFS 以 merged 视图展示层叠结果；容器删除后其可写层数据通常消失。独立 volume 可保留应用数据。",
    "misconception": "删除容器中的镜像层文件不等于修改共享镜像；volume 与容器可写层生命周期也不同。",
    "source": "https://docs.docker.com/engine/storage/drivers/overlayfs-driver/"
  },
  {
    "id": "tls-handshake",
    "term": "TLS 1.3 / CertificateVerify",
    "topic": "网络协议与路由",
    "brief": "TLS 握手协商会话密钥，并通过证书和签名验证通信对端身份。",
    "detail": "本例常规基于证书的完整握手中，ClientHello 与 ServerHello 交换参数和临时公钥，导出握手密钥；服务器证书与 CertificateVerify 用于身份认证，Finished 验证握手记录及密钥。客户端应验证证书身份与有效性。",
    "misconception": "证书不是用于直接加密所有 HTTPS 内容的密钥；TLS 建立后使用协商出的对称会话密钥保护记录。",
    "source": "https://www.rfc-editor.org/rfc/rfc8446.html"
  },
  {
    "id": "pitr-restore",
    "term": "PITR / 基础备份与 WAL 归档",
    "topic": "WAL 与空间",
    "brief": "恢复到指定时间点需要可用基础备份和连续、对应时间线的 WAL。",
    "detail": "PostgreSQL 在独立恢复环境加载基础备份，然后依序重放 WAL 直至设定恢复目标；归档日志断档可能使目标不可达。必须验证备份、日志完整性、时间线和目标边界，避免恢复过头。",
    "misconception": "单独一个逻辑导出不自动支持以 WAL 重放实现物理 PITR；生产恢复须验证目标与切换决策，不能直接删除原日志。",
    "source": "https://www.postgresql.org/docs/17/continuous-archiving.html"
  },
  {
    "id": "fsync-durability",
    "term": "Page Cache / fsync",
    "topic": "操作系统与内存",
    "brief": "页缓存可先响应写入；fsync 将相关文件修改及必要元数据同步到存储。",
    "detail": "普通缓冲写先修改内存缓存，脏页可能稍后回写。成功 fsync 表示系统完成对应文件的数据和所需元数据同步，但目录项持久化可能还需目录 fsync；实际保证依赖文件系统、设备正确兑现同步和错误处理。",
    "misconception": "write 成功不等于断电后必定存在，direct I/O 也不能单独保证存储设备持久化。",
    "source": "https://man7.org/linux/man-pages/man2/fsync.2.html"
  },
  {
    "id": "raft-majority",
    "term": "Raft Term / Majority",
    "topic": "消息队列",
    "brief": "Raft 通过任期、选举和多数派确认维持复制日志一致性。",
    "detail": "固定成员集内，候选者须获得多数票并符合日志新旧规则才可成为 leader。leader 可在其当前任期的条目复制到多数成员后推进提交索引；其他旧任期条目不能只按副本数直接提交。",
    "misconception": "五节点多数派是至少三台；失去多数派的旧 leader 无法确认新提交。Raft 适用于例如 etcd 的复制日志或 Kafka KRaft 元数据层，不等于所有消息队列的数据分区复制机制。",
    "source": "https://raft.github.io/raft.pdf"
  }
];
