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
  }
];
