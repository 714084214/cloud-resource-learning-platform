export type PracticeQuestion = { id:string; topic:string; prompt:string; choices:string[]; answer:number; explanation:string; difficulty:'基础'|'进阶'; source?:string };

export const practiceQuestions: PracticeQuestion[] = [
  {
    "id": "net-dns",
    "topic": "云网络与入口",
    "prompt": "域名刚解析到 EIP。浏览器发送 GET 时，下列哪项描述正确？",
    "choices": [
      "GET 先通过 DNS 再转给 EIP",
      "GET 使用解析结果建立连接，DNS 不转发网页内容",
      "DNS 将 GET 直接转为数据库查询"
    ],
    "answer": 1,
    "explanation": "DNS 提供名称解析结果；浏览器随后另外建立 HTTP(S) 所需连接。DNS 缓存也可能让这一次访问不用重新查询。",
    "difficulty": "基础",
    "source": "https://www.rfc-editor.org/rfc/rfc1034"
  },
  {
    "id": "net-nat",
    "topic": "云网络与入口",
    "prompt": "同 VPC 的 ECS 通过私网连接 RDS，路由与端口已允许。通常还必须额外配置哪项？",
    "choices": [
      "给 RDS 绑定 EIP",
      "通过 NAT 网关转公网再回内网",
      "无需这两项"
    ],
    "answer": 2,
    "explanation": "私网通信不需要公网 IP 或公网 NAT。跨可用区与跨公网不是一回事；具体服务端点和网络策略仍需检查。",
    "difficulty": "基础"
  },
  {
    "id": "net-route",
    "topic": "云网络与入口",
    "prompt": "私网实例配置 NAT 出网。路由表在图中扮演什么角色？",
    "choices": [
      "路由表是一套用于选择下一跳的规则",
      "路由表是接收 HTTP 请求的代理",
      "路由表负责检查 SQL 注入"
    ],
    "answer": 0,
    "explanation": "路由表规定目的网络如何选择下一跳；它是配置而不是独立的应用转发服务器。",
    "difficulty": "基础"
  },
  {
    "id": "net-cdn",
    "topic": "云网络与入口",
    "prompt": "源站代理型 WAF 已配置。CDN 边缘命中一张有效缓存图片，本次会怎样？",
    "choices": [
      "边缘返回缓存，源站 WAF 可以不接到请求",
      "一定先访问源站 WAF 再决定是否返回缓存",
      "一定访问 ECS 以刷新缓存"
    ],
    "answer": 0,
    "explanation": "本实验 WAF 位于源站，CDN 命中无需回源；若 WAF 在 CDN 边缘或一体化部署，检查路径可能不同。",
    "difficulty": "进阶"
  },
  {
    "id": "net-tls",
    "topic": "云网络与入口",
    "prompt": "CDN 终止客户端 TLS，未命中并用 HTTPS 回源。这两段 TLS 关系如何？",
    "choices": [
      "同一次 TLS 会话一路透传到应用",
      "客户端到 CDN 与 CDN 到源站分别建立连接",
      "回源必定明文 HTTP"
    ],
    "answer": 1,
    "explanation": "CDN 作为代理终止前段加密连接，按源站设置创建新的连接；示例回源 HTTPS 不等于一条会话穿过所有代理。",
    "difficulty": "进阶"
  },
  {
    "id": "tcp-syn",
    "topic": "TCP",
    "prompt": "客户端发送 SYN，初始序号 400；服务端应答的 ACK 值是什么？",
    "choices": [
      "400",
      "402",
      "401"
    ],
    "answer": 2,
    "explanation": "SYN 占一个序号，即使没有应用数据，下一期望序号仍为 401。",
    "difficulty": "基础",
    "source": "https://www.rfc-editor.org/rfc/rfc9293"
  },
  {
    "id": "tcp-ack",
    "topic": "TCP",
    "prompt": "一个数据段 seq=201，len=9，接收方此前正等待 201 且连续收到全部数据。累计 ACK 为？",
    "choices": [
      "210",
      "209",
      "202"
    ],
    "answer": 0,
    "explanation": "数据字节序号为 201 到 209，累计 ACK 表示下一个期望字节 210。",
    "difficulty": "基础",
    "source": "https://www.rfc-editor.org/rfc/rfc9293"
  },
  {
    "id": "tcp-loss",
    "topic": "TCP",
    "prompt": "数据已到服务端，但确认未到客户端。客户端超时重传同一段后，服务端 TCP 如何处理？",
    "choices": [
      "把重传字节作为另一段业务输入交付",
      "根据序号识别重复并确认已接收的数据",
      "重置整条连接且删除此前接收的字节"
    ],
    "answer": 1,
    "explanation": "重传复用字节序号，TCP 在连接范围内负责去除重复字节；这不是应用层订单去重机制。",
    "difficulty": "进阶",
    "source": "https://www.rfc-editor.org/rfc/rfc9293"
  },
  {
    "id": "tcp-business",
    "topic": "TCP",
    "prompt": "收到对方 TCP ACK 后，能否断定订单已经入库？",
    "choices": [
      "可以，ACK 是数据库提交证明",
      "可以，但仅限使用 HTTPS",
      "不可以，还需要独立的应用处理结果"
    ],
    "answer": 2,
    "explanation": "TCP ACK 说明字节被对方 TCP 确认，不等于应用成功处理，更不是数据库事务提交确认。",
    "difficulty": "进阶",
    "source": "https://www.rfc-editor.org/rfc/rfc9293"
  },
  {
    "id": "redis-db",
    "topic": "Redis",
    "prompt": "单机 Redis 的两个客户端分别选择 DB 0 和 DB 1，两库都存在 user:5。对 DB 0 执行 DEL user:5 后，DB 1 如何？",
    "choices": [
      "DB 1 的同名键仍存在",
      "DB 1 的同名键也被删除",
      "每次 SELECT 都会创建新的 Redis 进程"
    ],
    "answer": 0,
    "explanation": "普通逻辑 DB 是同实例内不同键空间；命令作用于当前连接选择的库。Redis Cluster 仅使用 DB 0。",
    "difficulty": "基础",
    "source": "https://redis.io/docs/latest/commands/select/"
  },
  {
    "id": "redis-collision",
    "topic": "Redis",
    "prompt": "教学模型中 user:1 和 user:5 落入同一哈希桶，删除后者时应怎样？",
    "choices": [
      "清空整个桶",
      "比较完整 key，移除匹配条目",
      "仅按值对象判断是否相同"
    ],
    "answer": 1,
    "explanation": "桶只是候选位置，冲突并不代表 key 一致。删除必须定位到完整键匹配的条目。教学桶不是 Redis 真实内存结构。",
    "difficulty": "基础",
    "source": "https://redis.io/docs/latest/commands/del/"
  },
  {
    "id": "redis-miss",
    "topic": "Redis",
    "prompt": "cache-aside 中应用 GET 未命中时，哪个步骤负责回源？",
    "choices": [
      "Redis 自动调用 RDS 执行 SQL",
      "数据库读失败后由 DNS 回填",
      "应用查询 RDS，按需 SET 回 Redis"
    ],
    "answer": 2,
    "explanation": "cache-aside 是应用维护缓存的策略；Redis 本身不自动理解并查询业务关系数据库。",
    "difficulty": "基础"
  },
  {
    "id": "redis-ttl",
    "topic": "Redis",
    "prompt": "应用读到过期缓存后重新查询 RDS，此时数据库刚发生写入。哪种方案最准确？",
    "choices": [
      "设计更新/失效策略，并考虑并发竞争",
      "永久删除 TTL 就能保证一致性",
      "把所有 key 放同一个哈希桶即可一致"
    ],
    "answer": 0,
    "explanation": "TTL 限制缓存存活时间但不保证实时一致。更新数据库与缓存失效的顺序、并发回填等都需要设计。",
    "difficulty": "进阶"
  },
  {
    "id": "idx-lookup",
    "topic": "数据库索引与事务",
    "prompt": "InnoDB 通过订单号二级索引查到主键，但要读取不在索引中的 amount，接下来怎样？",
    "choices": [
      "沿二级索引重新全表扫描",
      "按得到的主键导航聚簇索引取整行",
      "直接从 undo log 获取当前金额"
    ],
    "answer": 1,
    "explanation": "二级索引条目含主键；聚簇索引按主键定位完整记录，回表并不等于全表扫描。",
    "difficulty": "基础",
    "source": "https://dev.mysql.com/doc/refman/8.4/en/innodb-index-types.html"
  },
  {
    "id": "idx-cover",
    "topic": "数据库索引与事务",
    "prompt": "表有主键 id 及二级索引 order_no。查询只要 id，且匹配可直接用该索引满足。可能减少哪个步骤？",
    "choices": [
      "索引根页导航",
      "二级索引叶子查找",
      "为获取整行而回表"
    ],
    "answer": 2,
    "explanation": "二级索引已经携带主键，所需列齐全时可覆盖查询，通常不需要为了取列再访问聚簇数据页；可见性等细节依实际执行。",
    "difficulty": "进阶",
    "source": "https://dev.mysql.com/doc/refman/8.4/en/innodb-index-types.html"
  },
  {
    "id": "idx-scan",
    "topic": "数据库索引与事务",
    "prompt": "没有匹配记录的等值查询，在合适 B+ 树索引上通常如何结束？",
    "choices": [
      "定位可能所在叶子并确认没有匹配值",
      "必须遍历所有叶子才能确认无匹配",
      "即使无匹配也必须回表取金额"
    ],
    "answer": 0,
    "explanation": "树的有序分隔键可缩小范围。定位到应在的区域并确认无匹配即可，实际计划仍由优化器决定。",
    "difficulty": "基础",
    "source": "https://dev.mysql.com/doc/refman/8.4/en/innodb-index-types.html"
  },
  {
    "id": "txn-redo",
    "topic": "数据库索引与事务",
    "prompt": "InnoDB 写入在满足持久提交配置下成功，数据页尚在缓冲池中时实例崩溃。哪个机制支持恢复尚未刷盘的修改？",
    "choices": [
      "undo 作为替代备份恢复整个磁盘",
      "redo log 重放所需更改",
      "二级索引重建所有事务记录"
    ],
    "answer": 1,
    "explanation": "先记录 redo 再刷对应数据页的原则支持崩溃恢复；不能把提交后数据页立即刷盘当成唯一持久性路径。",
    "difficulty": "进阶",
    "source": "https://dev.mysql.com/doc/refman/8.4/en/innodb-redo-log.html"
  },
  {
    "id": "wal-soft",
    "topic": "WAL 与空间",
    "prompt": "实验里 max_wal_size=10 GiB，当前 WAL=15 GiB，文件系统还剩 50 GiB。此时应怎样理解？",
    "choices": [
      "只要超过阈值，所有写操作都被拒绝",
      "必须先删除 pg_wal 文件",
      "阈值是检查点软限制，单凭超出不能推断写入失败"
    ],
    "answer": 2,
    "explanation": "WAL 可能因归档停滞等原因超过软阈值。实际可写性需看文件系统和数据库状态，不能人工删除日志文件。",
    "difficulty": "基础",
    "source": "https://www.postgresql.org/docs/16/runtime-config-wal.html"
  },
  {
    "id": "wal-slot",
    "topic": "WAL 与空间",
    "prompt": "归档一直成功，但一个复制槽 restart_lsn 长期不前进。WAL 占用持续上升，下一步最合适？",
    "choices": [
      "核对复制槽对应消费者进度与留存差值",
      "立即清空整个数据库",
      "仅提高 max_wal_size，不再看磁盘"
    ],
    "answer": 0,
    "explanation": "槽可以保留消费者仍需要的 WAL。归档正常并不排除槽造成留存；先确认消费者、容量和业务风险，不随意删除槽。",
    "difficulty": "进阶",
    "source": "https://www.postgresql.org/docs/16/view-pg-replication-slots.html"
  },
  {
    "id": "vac-delete",
    "topic": "WAL 与空间",
    "prompt": "提交 DELETE 后，新快照已读不到删除的数据，但旧快照仍可能访问。普通 VACUUM 此刻能否必然回收这些行版本？",
    "choices": [
      "一定能且立即释放整个表文件",
      "不一定，仍被旧快照需要的版本不能回收",
      "只要做 CHECKPOINT 就一定能"
    ],
    "answer": 1,
    "explanation": "MVCC 保持旧快照的一致视图。旧事务结束后才可能回收不再需要的旧版本；VACUUM 通常为表内部提供复用空间。",
    "difficulty": "基础",
    "source": "https://www.postgresql.org/docs/16/routine-vacuuming.html"
  },
  {
    "id": "vac-reuse",
    "topic": "WAL 与空间",
    "prompt": "表 10 GiB；VACUUM 后有 4 GiB 内部可复用空间，文件系统空闲 20 GiB。假设新插入 2 GiB 恰好复用这些页，不新增其他占用。结果？",
    "choices": [
      "表减为 8 GiB，磁盘空闲增至 22 GiB",
      "表变为 12 GiB，磁盘空闲降至 18 GiB",
      "表仍为 10 GiB，可复用空间降至 2 GiB，磁盘空闲不变"
    ],
    "answer": 2,
    "explanation": "把已有页复用于新数据不会再次增大这些页的分配；教学假设不含索引和日志开销，真实页利用率因工作负载而异。",
    "difficulty": "进阶",
    "source": "https://www.postgresql.org/docs/16/routine-vacuuming.html"
  },
  {
    "id": "k8s-reconcile",
    "topic": "Kubernetes",
    "prompt": "Deployment 期望 3 个副本，其中一个 Pod 被删除。正常控制器如何恢复？",
    "choices": [
      "补建新身份的 Pod，经历调度和就绪过程",
      "直接把旧 Pod 标记为 Ready 即可",
      "Service 提高自己的副本数"
    ],
    "answer": 0,
    "explanation": "Deployment 管理 ReplicaSet，后者维护期望数量。新 Pod 并非立即就绪，需等待调度和启动。",
    "difficulty": "基础",
    "source": "https://kubernetes.io/docs/concepts/workloads/controllers/replicaset/"
  },
  {
    "id": "k8s-ready",
    "topic": "Kubernetes",
    "prompt": "两个运行中的 Pod，一个就绪探针失败但未退出。默认只将就绪端点用于新连接的模型下，哪项正确？",
    "choices": [
      "Service 必须删除该 Pod",
      "不再把新流量给失败端点，Pod 未必需要新增副本",
      "Pod 仍 Ready，探针只用于日志"
    ],
    "answer": 1,
    "explanation": "就绪影响接流量资格，不直接等同于副本缺失；存活探针和期望副本调节是另一类机制。",
    "difficulty": "进阶",
    "source": "https://kubernetes.io/docs/concepts/services-networking/service/"
  },
  {
    "id": "k8s-empty",
    "topic": "Kubernetes",
    "prompt": "Service 名称可解析，但所有后端都未就绪。此时最合理的排查是什么？",
    "choices": [
      "仅增加 DNS TTL",
      "将 Service 名称与数据库密码重置",
      "核对 selector、EndpointSlice、Pod 就绪与目标端口"
    ],
    "answer": 2,
    "explanation": "名称存在不代表有可用后端。确认选择关系及当前端点，再查看探针与目标监听端口。",
    "difficulty": "进阶",
    "source": "https://kubernetes.io/docs/concepts/services-networking/service/"
  },
  {
    "id": "mq-lost",
    "topic": "消息队列",
    "prompt": "消费者已成功写入订单，但 ACK 前断线。Broker 后来重投同 ID，若无去重或幂等设计，什么风险最大？",
    "choices": [
      "第二次处理可能重复产生业务写入",
      "第一笔业务写入一定自动回滚",
      "消息 ID 一定会自动改为新的订单 ID"
    ],
    "answer": 0,
    "explanation": "Broker 是否确认消费与外部业务事务是否提交是两个状态。ACK 丢失可导致重投，至少一次不保证业务只执行一次。",
    "difficulty": "基础",
    "source": "https://www.rabbitmq.com/docs/reliability"
  },
  {
    "id": "mq-ack",
    "topic": "消息队列",
    "prompt": "在手动消费确认模式中，生产者收到了 Broker 的发布确认，能说明什么？",
    "choices": [
      "消费者已经成功扣款",
      "Broker 对该发布的接收负责，不代表消费完成",
      "已经没有任何未确认消息"
    ],
    "answer": 1,
    "explanation": "发布确认和消费确认分别处理生产侧与消费侧的可靠性，不能把前者当作实际业务处理结果。",
    "difficulty": "基础",
    "source": "https://www.rabbitmq.com/docs/confirms"
  },
  {
    "id": "mq-dedup",
    "topic": "消息队列",
    "prompt": "希望同一订单重复投递时只发生一次扣款。哪种设计更可靠？",
    "choices": [
      "每次重试生成随机业务 ID",
      "仅设置队列长度上限",
      "用稳定业务 ID 做幂等，去重记录和业务更新原子完成"
    ],
    "answer": 2,
    "explanation": "稳定 ID 才能识别重投；将去重和更新原子化可避免二者之间崩溃造成不一致。具体机制依数据库与外部调用设计。",
    "difficulty": "进阶",
    "source": "https://www.rabbitmq.com/docs/reliability"
  },
  {
    "id": "obs-role",
    "topic": "监控与排障",
    "prompt": "vmagent 已抓到应用暴露的指标，配置 remote_write 后，谁通常负责长期存储和查询？",
    "choices": [
      "VictoriaMetrics 存储端",
      "Grafana 浏览器前端",
      "业务应用的日志文件"
    ],
    "answer": 0,
    "explanation": "vmagent 抓取并转发样本；VictoriaMetrics 保存并查询时间序列；Grafana 或自研后端查询存储再展示。",
    "difficulty": "基础",
    "source": "https://docs.victoriametrics.com/victoriametrics/vmagent/"
  },
  {
    "id": "obs-cache",
    "topic": "监控与排障",
    "prompt": "RPS 基本稳定，缓存命中率下降、RDS 连接增多、p95 上升。最有价值的第一步？",
    "choices": [
      "仅提高连接上限，直到告警消失",
      "检查缓存 TTL/淘汰及回源压力的时间关系",
      "只重启图表组件"
    ],
    "answer": 1,
    "explanation": "多个信号支持缓存回源压力的假设，但不证明唯一根因。先用只读证据关联，再决定治理。",
    "difficulty": "进阶"
  },
  {
    "id": "obs-ratio",
    "topic": "监控与排障",
    "prompt": "数据库打开连接 72，上限由 100 增至 140；正在运行连接仍为 4，应用等待仍为 0。哪项成立？",
    "choices": [
      "数据库实际少了 20.6 个连接",
      "数据库负载一定下降 20.6%",
      "使用率变为约 51.4%，不能据此断定实际负载下降"
    ],
    "answer": 2,
    "explanation": "分母改变使比例下降，但实际连接数和运行状态没变。仍应关注内存、等待、拒绝、延迟等真实指标。",
    "difficulty": "基础",
    "source": "https://dev.mysql.com/doc/refman/8.4/en/server-status-variables.html"
  },
  {
    "id": "obs-pool",
    "topic": "监控与排障",
    "prompt": "数据库 40/100 个连接，应用连接池 20/20 且有 12 个等待请求。先看哪里？",
    "choices": [
      "应用池借用耗时、长事务、连接归还和慢查询",
      "认定数据库连接已用完，直接提升服务器上限",
      "只检查 CDN 响应缓存"
    ],
    "answer": 0,
    "explanation": "应用池达到自己的上限且存在等待，数据库仍有连接余量。先确定等待为何发生，不直接扩大配额。",
    "difficulty": "进阶",
    "source": "https://dev.mysql.com/doc/refman/8.4/en/server-status-variables.html"
  },
  {
    "id": "txn-rr-read",
    "topic": "数据库索引与事务",
    "prompt": "PostgreSQL RR 仿真实验里，B 首次读余额100。A 提交将余额改成80。B 在同一事务中再次普通 SELECT，读到多少？",
    "choices": [
      "80",
      "100",
      "120"
    ],
    "answer": 1,
    "explanation": "RR 保持 B 已建立的事务快照，普通读取仍看到旧版本。结束 B 的事务并建立新快照后才看到已提交的80。",
    "difficulty": "基础",
    "source": "https://www.postgresql.org/docs/16/transaction-iso.html"
  },
  {
    "id": "txn-write-conflict",
    "topic": "数据库索引与事务",
    "prompt": "在本实验 PostgreSQL RC 中，A 持有同行更新锁且未提交。B 尝试 UPDATE 同一行，一般会怎样？",
    "choices": [
      "一定读取未提交余额并覆盖",
      "一定永久失败",
      "等待 A 结束事务，再按机制检查并更新"
    ],
    "answer": 2,
    "explanation": "普通快照读与冲突写不是同一机制。此例排除超时、死锁等因素；A 结束时 B 可重新检查最新版本再更新。",
    "difficulty": "进阶",
    "source": "https://www.postgresql.org/docs/16/transaction-iso.html"
  },
  {
    "id": "mem-address",
    "topic": "操作系统与内存",
    "prompt": "教学页大小16字节，虚拟地址38 的页表项映射到物理页框6，物理地址是多少？",
    "choices": [
      "102 (0x66)",
      "96 (0x60)",
      "38 (0x26)"
    ],
    "answer": 0,
    "explanation": "38÷16 得页号2和偏移6；实际物理地址为6×16+6=102，页内偏移不改变。",
    "difficulty": "基础",
    "source": "https://docs.kernel.org/mm/page_tables.html"
  },
  {
    "id": "mem-fault",
    "topic": "操作系统与内存",
    "prompt": "进程首次访问合法但尚未分配的匿名页，触发缺页异常。以下何者正确？",
    "choices": [
      "必然从磁盘交换区读入",
      "所有缺页异常都代表非法访存",
      "内核可能直接分配清零页框，更新页表并重试"
    ],
    "answer": 2,
    "explanation": "有些缺页只需内存操作，例如匿名页按需分配。无有效映射或权限不符时才可能无法完成访存。",
    "difficulty": "进阶",
    "source": "https://docs.kernel.org/mm/page_tables.html"
  },
  {
    "id": "sql-estimate",
    "topic": "数据库索引与事务",
    "prompt": "表有索引，但优化器预计读取大部分行时，哪种计划一定正确？",
    "choices": [
      "必须使用索引",
      "可能选择扫描，需结合成本估计与证据",
      "直接把 EXPLAIN 估计成本当毫秒"
    ],
    "answer": 1,
    "explanation": "优化器比较不同路径的估计成本；有索引并不保证最省成本，估计也不等于测得的运行时间。",
    "difficulty": "基础",
    "source": "https://www.postgresql.org/docs/16/using-explain.html"
  },
  {
    "id": "inno-old-view",
    "topic": "数据库索引与事务",
    "prompt": "InnoDB DELETE 已提交，早先一致性读仍需要旧行。Purge 会怎样？",
    "choices": [
      "可以无条件清除所有历史",
      "删除 `.ibd` 即可释放",
      "旧读视图可能阻止这部分历史被清理"
    ],
    "answer": 2,
    "explanation": "旧视图仍可能依赖相关历史，提交、purge 和空间回收是不同阶段。",
    "difficulty": "进阶",
    "source": "https://dev.mysql.com/doc/refman/8.4/en/innodb-purge-configuration.html"
  },
  {
    "id": "binlog-role",
    "topic": "WAL 与空间",
    "prompt": "MySQL 中用于复制及从备份恢复到特定时间点的重要日志是？",
    "choices": [
      "Binlog",
      "Undo log",
      "仅查询慢日志"
    ],
    "answer": 0,
    "explanation": "启用的 binlog 保存变更事件用于复制及时间点恢复；redo 是 InnoDB 崩溃恢复机制，undo 用于撤销和旧版本。",
    "difficulty": "基础",
    "source": "https://dev.mysql.com/doc/refman/8.4/en/binary-log.html"
  },
  {
    "id": "compression-tradeoff",
    "topic": "WAL 与空间",
    "prompt": "数据库数据页启用压缩，保证会发生什么？",
    "choices": [
      "任何数据都固定减少一半空间",
      "CPU 消耗必定更低",
      "压缩收益和额外编码解码成本需要按数据与负载评估"
    ],
    "answer": 2,
    "explanation": "重复数据更可能有较好压缩率；压缩方式、数据内容和 CPU/I/O 负载决定收益，不能假定固定比例。",
    "difficulty": "基础",
    "source": "https://dev.mysql.com/doc/refman/8.4/en/innodb-compression.html"
  },
  {
    "id": "gc-root-path",
    "topic": "编程语言运行机制",
    "prompt": "根引用指向 A，A 又引用 B。B 没有单独根引用。在追踪式GC教学模型中 B 会怎样？",
    "choices": [
      "仍可通过 A 到达，因此保留",
      "一定立即被清扫",
      "只有给 B 分配公网 IP 才能保留"
    ],
    "answer": 0,
    "explanation": "追踪从根出发沿引用边访问对象。没有直接根引用不等于不可达，只要路径仍存在就保留。",
    "difficulty": "基础",
    "source": "https://docs.oracle.com/en/java/javase/21/gctuning/introduction-garbage-collection-tuning.html"
  },
  {
    "id": "python-cycle",
    "topic": "编程语言运行机制",
    "prompt": "CPython 教学图中 C 与 D 相互引用，程序切断最后一条外部根引用。哪项正确？",
    "choices": [
      "两者引用计数可能仍非零，但循环收集器可发现这类不可达循环",
      "计数必然都立刻变为零",
      "循环引用一定永远不能回收"
    ],
    "answer": 0,
    "explanation": "引用链内部维持计数，但两者从根不可达。CPython 除引用计数外还具有循环收集机制；实际释放时间受版本与对象属性影响。",
    "difficulty": "进阶",
    "source": "https://docs.python.org/3/library/gc.html"
  },
  {
    "id": "rip-hop",
    "topic": "网络协议与路由",
    "prompt": "RIPv2 教学模型中，一条路由的跳数指标变成 16，代表什么？",
    "choices": [
      "目的不可达",
      "时延为16毫秒",
      "网络一定有16台健康服务器"
    ],
    "answer": 0,
    "explanation": "RIP 以跳数作为距离指标，16 是不可达标记。它不是实时延迟测量。",
    "difficulty": "基础",
    "source": "https://www.rfc-editor.org/rfc/rfc2453"
  },
  {
    "id": "ospf-cost",
    "topic": "网络协议与路由",
    "prompt": "OSPF 教学网络中，路径甲有两跳开销30，路径乙三跳开销15。若其他条件相同，会选哪条？",
    "choices": [
      "必定甲，跳数少",
      "乙，配置的总开销低",
      "随机"
    ],
    "answer": 1,
    "explanation": "OSPF 根据链路状态和开销计算最短代价路径，不是单纯比较跳数。",
    "difficulty": "基础",
    "source": "https://www.rfc-editor.org/rfc/rfc2328"
  },
  {
    "id": "bgp-policy",
    "topic": "网络协议与路由",
    "prompt": "两个可用 BGP 路径中，较长 AS_PATH 的路线拥有更高本地偏好。能断定永远选较短路线吗？",
    "choices": [
      "可以，AS_PATH 最短是全部规则",
      "任何时候两条都必然转发",
      "不能，本地策略及其他属性会影响选路"
    ],
    "answer": 2,
    "explanation": "BGP 选路是策略驱动的；在本实验优先比较 LOCAL_PREF，再比较 AS 路径长度。真实实现有更多决策条件。",
    "difficulty": "进阶",
    "source": "https://www.rfc-editor.org/rfc/rfc4271"
  },
  {
    "id": "arp-hop",
    "topic": "网络协议与路由",
    "prompt": "主机要向不同 IP 网段的服务发起请求，ARP 通常解析哪个地址？",
    "choices": [
      "本地下一跳网关的 IPv4 地址",
      "远端服务器跨公网的 MAC 地址",
      "DNS 服务器域名"
    ],
    "answer": 0,
    "explanation": "ARP 工作在本地链路；跨网段时，IP 包经路由器转发，当前帧要发给本地下一跳。",
    "difficulty": "基础",
    "source": "https://www.rfc-editor.org/rfc/rfc826"
  },
  {
    "id": "dhcp-lease",
    "topic": "网络协议与路由",
    "prompt": "已有正常 DHCP 租约的客户端发送 HTTP 请求前，还要重新获取 DHCP 地址吗？",
    "choices": [
      "每次 GET 前都需要",
      "通常不用，有效已有配置可继续使用",
      "必须由 ELB 发 DHCP 请求"
    ],
    "answer": 1,
    "explanation": "地址租约获取和续期是主机配置过程，与每次业务请求不同。",
    "difficulty": "基础",
    "source": "https://www.rfc-editor.org/rfc/rfc2131"
  },
  {
    "id": "icmp-service",
    "topic": "网络协议与路由",
    "prompt": "ping 成功，但 HTTPS 请求超时。下一步应怎样？",
    "choices": [
      "断定系统全部健康",
      "立即关闭安全组",
      "检查服务端口、TLS、访问策略和应用日志等"
    ],
    "answer": 2,
    "explanation": "ICMP Echo 只能提供部分连通证据，不能验证 TCP 端口与应用层响应。应进一步只读排查。",
    "difficulty": "基础",
    "source": "https://www.rfc-editor.org/rfc/rfc792"
  },
  {
    "id": "inno-2pc-recovery",
    "topic": "数据库索引与事务",
    "prompt": "在强持久化教学模型里，引擎 redo 已 prepare，且有效 binlog 决策持久化，但响应前崩溃。客户端可断定事务未提交吗？",
    "choices": [
      "不可以，恢复可能决定提交，应核查业务键",
      "可以，没收到成功响应就是未提交",
      "可以，磁盘页看起来旧就是回滚"
    ],
    "answer": 0,
    "explanation": "提交协调的持久化状态影响恢复；客户端不确定是否提交时要核查结果并使用幂等重试。",
    "difficulty": "进阶",
    "source": "https://dev.mysql.com/doc/refman/8.4/en/binary-log.html"
  },
  {
    "id": "prom-rate-order",
    "topic": "监控与排障",
    "prompt": "两台实例的请求 Counter 中一台发生重启。计算总体每秒速率时哪种写法通常更合适？",
    "choices": [
      "先合计原始 Counter，再对合计求速率",
      "sum(rate(counter[1m])) 先分别求速率",
      "读取任意一台当前累计值"
    ],
    "answer": 1,
    "explanation": "先在各时序上识别重置，再聚合速率。先合计原始 Counter 可能掩盖某实例归零。",
    "difficulty": "进阶",
    "source": "https://prometheus.io/docs/prometheus/latest/querying/functions/"
  },
  {
    "id": "mongo-fetch-index",
    "topic": "数据库索引与事务",
    "prompt": "MongoDB 使用 customer.city 索引过滤，但查询返回完整文档。通常还可能发生哪一步？",
    "choices": [
      "不取文档，索引必然包含所有字段",
      "先读取 Redis",
      "通过索引记录定位文档并执行 FETCH"
    ],
    "answer": 2,
    "explanation": "索引通常只包含所索引的键和定位信息。返回所需完整文档可能还需访问底层记录。",
    "difficulty": "基础",
    "source": "https://www.mongodb.com/docs/manual/reference/explain-results/"
  },
  {
    "id": "k8s-dns-endpoint",
    "topic": "Kubernetes",
    "prompt": "Service 域名可以正常解析，但当前没有就绪 Pod。业务请求一定能成功吗？",
    "choices": [
      "不能，名称解析和可用后端是不同环节",
      "一定成功，DNS 已返回地址",
      "EndpointSlice 会自动处理业务"
    ],
    "answer": 0,
    "explanation": "DNS 只能提供访问地址。实际需要转发规则、可用端点、连通性和应用监听条件。",
    "difficulty": "基础",
    "source": "https://kubernetes.io/docs/concepts/services-networking/service/"
  },
  {
    "id": "nginx-wait-event",
    "topic": "网络协议与路由",
    "prompt": "在 Nginx 事件驱动教学模型中，连接 A 等待上游 I/O。Worker 能否服务已经就绪的连接 B？",
    "choices": [
      "不能，每条连接永久独占 Worker",
      "能，示例 Worker 可在等待间隙处理其他就绪连接",
      "只能等 ELB 重启 Nginx"
    ],
    "answer": 1,
    "explanation": "事件循环可在等待 I/O 时维护状态并处理其他就绪事件；实际 CPU 密集或阻塞操作仍可能影响 Worker。",
    "difficulty": "基础",
    "source": "https://nginx.org/en/docs/beginners_guide.html"
  },
  {
    "id": "ora-redo-undo",
    "topic": "WAL 与空间",
    "prompt": "Oracle 实例崩溃，数据文件已有未提交的块变更。恢复时哪种理解正确？",
    "choices": [
      "先用 redo 恢复必要块变化，再用 undo 撤销未提交事务",
      "只读取已写数据页，未提交项自然消失",
      "删掉所有 online redo 后重启"
    ],
    "answer": 0,
    "explanation": "Oracle 实例恢复将 redo 重放，再根据事务状态用 undo 回滚未提交改变。数据文件状态不代表提交状态。",
    "difficulty": "进阶",
    "source": "https://docs.oracle.com/en/database/oracle/oracle-database/19/cncpt/oracle-database-instance.html"
  },
  {
    "id": "es-refresh-visibility",
    "topic": "数据库索引与事务",
    "prompt": "Elasticsearch 成功索引一条文档，但立刻搜索未找到。哪种原因可能成立？",
    "choices": [
      "数据库一定损坏",
      "搜索视图还没 refresh",
      "文档只能通过 Redis 读取"
    ],
    "answer": 1,
    "explanation": "Elasticsearch 搜索是近实时机制，成功索引与刷新后可搜索不必同时发生。",
    "difficulty": "基础",
    "source": "https://www.elastic.co/docs/manage-data/data-store/near-real-time-search"
  },
  {
    "id": "kafka-offset-retry",
    "topic": "消息队列",
    "prompt": "消费者已写入业务数据，但提交下一位点前崩溃。恢复后可能发生什么？",
    "choices": [
      "原记录一定永久删除",
      "分区一定转为空",
      "按已提交位点恢复，可能重复处理同一条记录"
    ],
    "answer": 2,
    "explanation": "业务副作用与位点提交存在故障窗口。至少一次语义下需要幂等或适当协调。",
    "difficulty": "进阶",
    "source": "https://kafka.apache.org/40/javadoc/org/apache/kafka/clients/consumer/KafkaConsumer.html"
  },
  {
    "id": "docker-copy-up-isolate",
    "topic": "Kubernetes",
    "prompt": "容器 A、B 共用一个只读镜像。A 修改镜像中已有的文件，B 通常会看到什么？",
    "choices": [
      "B 继续读自身视图的原始文件",
      "B 立即读到 A 的修改",
      "整个共享镜像被覆盖"
    ],
    "answer": 0,
    "explanation": "OverlayFS 示例中 A 的更改发生在 A 独立可写层，B 的文件视图不因此改变。",
    "difficulty": "基础",
    "source": "https://docs.docker.com/engine/storage/drivers/overlayfs-driver/"
  },
  {
    "id": "tls-cert-identity",
    "topic": "网络协议与路由",
    "prompt": "浏览器收到 TLS 1.3 服务端证书，且主机名不匹配。应该如何理解？",
    "choices": [
      "忽略身份错误，数据加密即可",
      "握手身份验证失败，不应继续当成可信连接",
      "证书等同于 DNS 记录，重启应用就好"
    ],
    "answer": 1,
    "explanation": "加密连接仍需身份认证；客户端验证证书名称等条件，并在错误时停止或警告，不应当作可信服务器。",
    "difficulty": "基础",
    "source": "https://www.rfc-editor.org/rfc/rfc8446.html"
  },
  {
    "id": "pitr-gap",
    "topic": "WAL 与空间",
    "prompt": "PostgreSQL 基础备份有效，但恢复目标前缺少中间一段所需 WAL。能否直接跳过再恢复后续？",
    "choices": [
      "可以，WAL 文件相互独立",
      "可以，任何快照都能补齐",
      "通常不能，此恢复路径需要连续且正确时间线的 WAL"
    ],
    "answer": 2,
    "explanation": "连续归档恢复依赖重放历史，缺失所需日志使目标不可保证可达；需找回正确日志或可用备份路径。",
    "difficulty": "进阶",
    "source": "https://www.postgresql.org/docs/17/continuous-archiving.html"
  },
  {
    "id": "fsync-write",
    "topic": "操作系统与内存",
    "prompt": "普通缓冲 write 返回成功，数据仍在脏页。此时突然断电可能发生什么？",
    "choices": [
      "未持久化数据可能丢失；需要适当同步和错误处理",
      "数据一定安全，因为系统调用成功",
      "写入一定已同步至数据库所有副本"
    ],
    "answer": 0,
    "explanation": "写入返回值与断电持久性是不同保证。脏页可稍后回写，可靠的持久化还依赖同步和设备语义。",
    "difficulty": "进阶",
    "source": "https://man7.org/linux/man-pages/man2/fsync.2.html"
  },
  {
    "id": "raft-majority-write",
    "topic": "消息队列",
    "prompt": "三节点固定成员 Raft 中，leader 只能联系自己，其他两节点断开。能成功提交当前任期的新条目吗？",
    "choices": [
      "可以，leader 永远可以单独提交",
      "不能，它无法获得多数派确认",
      "可以，提交不依赖复制"
    ],
    "answer": 1,
    "explanation": "三节点多数派为两台，单节点不能安全推进当前任期新条目的提交。",
    "difficulty": "基础",
    "source": "https://raft.github.io/raft.pdf"
  }
];
