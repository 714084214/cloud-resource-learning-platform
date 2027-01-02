// Fictional examples only. Units and baseline notes describe the teaching scenario, not universal vendor thresholds.
export type FlowKind='lookup'|'request'|'response'|'async'|'control'|'telemetry'|'storage';
export type EnterpriseStep={from:string;to:string;kind:FlowKind;note:string};
export type EnterpriseMetric={name:string;unit:string;sample:string;meaning:string;baseline:string};
export type EnterpriseNode={id:string;label:string;group:string;role:string;metrics:EnterpriseMetric[];symptom:string;checks:string[];recovery:string;source?:string};
export type EnterpriseScenario={id:string;title:string;description:string;steps:EnterpriseStep[]};
export type EnterpriseFault={id:string;label:string;nodeId:string;scenarioId:string;atStep:number;outcome:'blocked'|'degraded'|'rerouted';note:string;replacementSteps?:EnterpriseStep[]};
// Steps represent typed relationships, not universally sequential packets. Fault replacementSteps are COMPLETE alternate paths including unchanged prefix.
export const enterpriseNodes:EnterpriseNode[] = [
  {
    "id": "user",
    "label": "互联网用户",
    "group": "访问入口",
    "role": "虚构商城顾客，访问网页、读取订单或请求上传凭证。",
    "metrics": [
      {
        "name": "网页加载 p95",
        "unit": "ms",
        "sample": "850",
        "meaning": "客户端 95 分位加载耗时",
        "baseline": "与同地区、终端、时段基线比较，持续上升需拆解 DNS/TLS/服务器/下载。"
      }
    ],
    "symptom": "网页转圈或报错",
    "checks": [
      "浏览器 Network/Timing 中区分失败阶段",
      "查看请求 ID 与 HTTP 状态码"
    ],
    "recovery": "定位具体阶段后交相应负责人，避免反复提交非幂等订单。"
  },
  {
    "id": "dns",
    "label": "DNS",
    "group": "访问入口",
    "role": "递归解析服务，返回商城 CDN 或 API 域名的地址，不转发 HTTP。",
    "metrics": [
      {
        "name": "DNS 成功率",
        "unit": "%",
        "sample": "99.8",
        "meaning": "探测获得预期解析结果比例（派生）",
        "baseline": "与地区和运营商基线比较，区分 NXDOMAIN 与超时。"
      }
    ],
    "symptom": "域名解析失败",
    "checks": [
      "检查权威记录与 TTL",
      "用独立地区只读解析探测对比"
    ],
    "recovery": "确认变更错误后恢复经过验证的记录并考虑缓存生效时间。"
  },
  {
    "id": "eip",
    "label": "EIP",
    "group": "访问入口",
    "role": "在本架构中是 API ELB 的公网端点地址绑定；不是独立 HTTP 代理。",
    "metrics": [
      {
        "name": "关联状态",
        "unit": "布尔",
        "sample": "已绑定",
        "meaning": "控制台可核查的配置状态，非流量指标",
        "baseline": "应绑定预期公网入口；未绑定或错误目标需核实。"
      }
    ],
    "symptom": "外网到不了 API",
    "checks": [
      "核对地址绑定对象和监听端口",
      "与 DNS 返回端点及可达性对照"
    ],
    "recovery": "核实预期关联并通过变更流程恢复绑定。",
    "source": "https://docs.aws.amazon.com/vpc/latest/userguide/infrastructure-security.html"
  },
  {
    "id": "cdn",
    "label": "CDN",
    "group": "访问入口",
    "role": "静态商品图片和网页资源缓存边缘，命中时不访问源站。",
    "metrics": [
      {
        "name": "缓存命中率",
        "unit": "%",
        "sample": "88",
        "meaning": "可缓存请求中命中比例",
        "baseline": "与缓存策略和流量结构比较；下降可能意味着频繁回源。"
      },
      {
        "name": "回源 p95",
        "unit": "ms",
        "sample": "190",
        "meaning": "未命中请求从源站得到响应的延时分位",
        "baseline": "上涨检查源站与回源连接。"
      }
    ],
    "symptom": "静态页面访问变慢",
    "checks": [
      "检查缓存键与 TTL",
      "比较命中和回源耗时"
    ],
    "recovery": "确认缓存规则变更时恢复经过验证的策略，避免整站盲目清缓存。",
    "source": "https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/viewing-cloudfront-metrics.html"
  },
  {
    "id": "waf",
    "label": "WAF",
    "group": "访问入口",
    "role": "本商城 API 的 HTTP 层防护，检查请求后将允许的请求代理到公网源站；静态 CDN 命中场景不经过。",
    "metrics": [
      {
        "name": "拦截比例",
        "unit": "%",
        "sample": "1.3",
        "meaning": "命中拦截规则的请求占比（派生）",
        "baseline": "突增结合流量组成和规则版本判断误报或攻击。"
      }
    ],
    "symptom": "合法 API 返回 403",
    "checks": [
      "核对请求 ID 对应的命中规则",
      "区分源站 403 与 WAF 拦截"
    ],
    "recovery": "经评审对误报配置最小范围例外；不要关闭整个防护。"
  },
  {
    "id": "elb",
    "label": "ELB",
    "group": "访问入口",
    "role": "统一 API 入口，按监听器与健康状态选择两个可用区中的后端。",
    "metrics": [
      {
        "name": "健康后端",
        "unit": "个",
        "sample": "2",
        "meaning": "被判定为健康的后端数",
        "baseline": "商城预期为 2；下降代表冗余受损。"
      },
      {
        "name": "后端响应 p95",
        "unit": "ms",
        "sample": "160",
        "meaning": "ELB 到后端响应头耗时分位",
        "baseline": "上涨结合目标延迟、错误率和健康状态。"
      }
    ],
    "symptom": "502/503 或部分请求超时",
    "checks": [
      "核对监听器、后端组与健康检查",
      "比较两个目标负载"
    ],
    "recovery": "确认剩余目标容量足够后让健康检查自动摘除故障目标，再修复原实例。",
    "source": "https://docs.aws.amazon.com/elasticloadbalancing/latest/application/load-balancer-cloudwatch-metrics.html"
  },
  {
    "id": "vpc",
    "label": "VPC",
    "group": "网络边界",
    "role": "包含地址空间与子网，隔离商城私有网络。不是请求处理进程。",
    "metrics": [
      {
        "name": "不可达流数",
        "unit": "条/5min",
        "sample": "2",
        "meaning": "流日志或可达性探测派生计数",
        "baseline": "同路径基线升高需识别拒绝或超时。"
      }
    ],
    "symptom": "多个私有服务同时不可达",
    "checks": [
      "查 VPC 地址段是否重叠",
      "查网络配置及流日志"
    ],
    "recovery": "按核准拓扑恢复正确的网络对等、地址或规则。",
    "source": "https://docs.aws.amazon.com/vpc/latest/userguide/infrastructure-security.html"
  },
  {
    "id": "az",
    "label": "可用区",
    "group": "网络边界",
    "role": "A/B 两个可用区承载不同后端；用于故障域隔离。",
    "metrics": [
      {
        "name": "各区健康后端",
        "unit": "个/区",
        "sample": "A:1 B:1",
        "meaning": "跨 ELB/实例状态派生的 AZ 健康分布",
        "baseline": "任一区域变零意味着冗余降低。"
      }
    ],
    "symptom": "单区服务异常",
    "checks": [
      "对比 A/B 的节点、网关和存储健康",
      "核实实例实际 AZ 分布"
    ],
    "recovery": "确认跨区目标和数据一致性满足条件后引流至健康区域。",
    "source": "https://docs.aws.amazon.com/vpc/latest/userguide/infrastructure-security.html"
  },
  {
    "id": "subnet",
    "label": "子网",
    "group": "网络边界",
    "role": "两区分别规划公网入口与私有应用子网，为实例分配私网 IP。",
    "metrics": [
      {
        "name": "可用私网地址",
        "unit": "个",
        "sample": "92",
        "meaning": "由子网地址池统计的剩余可分配数",
        "baseline": "趋势接近部署所需地址数会影响扩容。"
      }
    ],
    "symptom": "新容器或实例无法分配地址",
    "checks": [
      "查看地址池剩余量",
      "检查网卡/Pod IP 用量"
    ],
    "recovery": "评估地址空间和依赖，按计划扩展或增加合适子网。",
    "source": "https://docs.aws.amazon.com/vpc/latest/userguide/infrastructure-security.html"
  },
  {
    "id": "route",
    "label": "路由表",
    "group": "网络边界",
    "role": "按目的地址确定包的下一跳；这里是控制配置，不画成应用代理。",
    "metrics": [
      {
        "name": "关键路径可达性",
        "unit": "%",
        "sample": "100",
        "meaning": "只读探测或路径分析通过率（派生）",
        "baseline": "预期路径失效需找缺失、冲突或黑洞路由。"
      }
    ],
    "symptom": "私网无法访问外部服务",
    "checks": [
      "核对路由表实际关联子网",
      "检查更具体路由及下一跳状态"
    ],
    "recovery": "验证目标和返回路径后恢复正确路由，不盲加默认路由。",
    "source": "https://docs.aws.amazon.com/vpc/latest/userguide/infrastructure-security.html"
  },
  {
    "id": "sg",
    "label": "安全组",
    "group": "网络边界",
    "role": "实例、数据库网卡等的有状态访问策略；允许应用到数据库指定端口。",
    "metrics": [
      {
        "name": "目标端口探测成功率",
        "unit": "%",
        "sample": "100",
        "meaning": "从获授权源进行 TCP 探测的成功率（派生）",
        "baseline": "下降同时结合流日志、服务监听和路由，不直接认定安全组。"
      }
    ],
    "symptom": "应用连接数据库超时",
    "checks": [
      "核对应用源安全组和数据库入站规则",
      "检查数据库确实监听目标端口"
    ],
    "recovery": "通过授权变更按最小来源与端口范围修正规则。",
    "source": "https://docs.aws.amazon.com/vpc/latest/userguide/infrastructure-security.html"
  },
  {
    "id": "acl",
    "label": "网络 ACL",
    "group": "网络边界",
    "role": "子网级网络 ACL；示例使用无状态规则，双向需核对。",
    "metrics": [
      {
        "name": "拒绝流数量",
        "unit": "条/min",
        "sample": "3",
        "meaning": "根据流日志聚合，归因还需对照具体规则",
        "baseline": "异常上涨需查看源、目的、返回路径。"
      }
    ],
    "symptom": "连接建立失败或返包丢失",
    "checks": [
      "检查入站及出站规则顺序",
      "区分安全组、ACL、路由与服务本身"
    ],
    "recovery": "恢复必要最小双向规则；不设全网通行试错。",
    "source": "https://docs.aws.amazon.com/vpc/latest/userguide/infrastructure-security.html"
  },
  {
    "id": "igw",
    "label": "Internet Gateway",
    "group": "网络边界",
    "role": "示例厂商风格的 VPC 公网网关，为公网端点和 NAT 提供互联网路径。",
    "metrics": [
      {
        "name": "外网路径探测成功率",
        "unit": "%",
        "sample": "100",
        "meaning": "探测派生，不代表所有厂商有同名指标",
        "baseline": "与公网目的地探测和路由状态比较。"
      }
    ],
    "symptom": "公网路径整体异常",
    "checks": [
      "核对网关附着与公网路由",
      "区分公网地址关联与安全策略问题"
    ],
    "recovery": "经验证恢复正确网关和路由关联。",
    "source": "https://docs.aws.amazon.com/vpc/latest/userguide/VPC_Internet_Gateway.html"
  },
  {
    "id": "nat",
    "label": "NAT Gateway",
    "group": "网络边界",
    "role": "私网应用主动访问外部 API 时转换源地址；不是公网入站服务入口。",
    "metrics": [
      {
        "name": "连接分配失败",
        "unit": "次/min",
        "sample": "0",
        "meaning": "NAT 地址/端口资源不足导致的新流失败（产品口径不同）",
        "baseline": "非零时结合并发、目标分布与故障日志。"
      }
    ],
    "symptom": "出网超时但内网正常",
    "checks": [
      "看 NAT 连接量与失败计数",
      "检查私网默认路由和公网网关"
    ],
    "recovery": "核实瓶颈后评估 NAT 容量、连接复用或产品支持的多地址方案。",
    "source": "https://docs.aws.amazon.com/vpc/latest/userguide/infrastructure-security.html"
  },
  {
    "id": "firewall",
    "label": "云防火墙",
    "group": "网络边界",
    "role": "商城出网集中防火墙，按网络流和策略审核允许的付款网关访问。",
    "metrics": [
      {
        "name": "拒绝连接",
        "unit": "次/min",
        "sample": "4",
        "meaning": "防火墙策略日志聚合",
        "baseline": "异常增长应分辨合法业务误拦截和非预期访问。"
      }
    ],
    "symptom": "外部 API 访问被拒绝",
    "checks": [
      "核对策略命中日志",
      "检查目的地址与端口是否变更"
    ],
    "recovery": "业务批准后精准调整所需目的地规则；避免放开整个出网网段。",
    "source": "https://docs.aws.amazon.com/vpc/latest/userguide/infrastructure-security.html"
  },
  {
    "id": "ecs1",
    "label": "ECS-1",
    "group": "计算与应用",
    "role": "A 区计算实例，运行 Nginx 与容器化应用。",
    "metrics": [
      {
        "name": "CPU 利用率",
        "unit": "%",
        "sample": "43",
        "meaning": "主机 CPU 忙碌比例",
        "baseline": "与时段、负载基线配合；持续高且延迟上升才需深入。"
      },
      {
        "name": "可用内存",
        "unit": "MiB",
        "sample": "2200",
        "meaning": "主机可供分配的估计内存",
        "baseline": "持续降低结合 OOM、缓存与进程观察。"
      }
    ],
    "symptom": "ELB 将 A 区后端判为不健康",
    "checks": [
      "查看探活路径与主机资源",
      "核对应用进程、日志和近期部署"
    ],
    "recovery": "先保持健康实例承载；确认原因后回滚部署或修复并复查。"
  },
  {
    "id": "ecs2",
    "label": "ECS-2",
    "group": "计算与应用",
    "role": "B 区冗余计算实例，承载相同逻辑应用服务。",
    "metrics": [
      {
        "name": "请求 p95",
        "unit": "ms",
        "sample": "145",
        "meaning": "该实例应用请求耗时分位",
        "baseline": "与 A 区及自身基线比较；单区恶化提示局部问题。"
      }
    ],
    "symptom": "故障转移后负载增加",
    "checks": [
      "核对 ELB 后端分布",
      "检查应用资源和错误率"
    ],
    "recovery": "如有容量风险，按评估扩展健康实例并修复故障实例。",
    "source": "https://docs.aws.amazon.com/elasticloadbalancing/latest/application/load-balancer-cloudwatch-metrics.html"
  },
  {
    "id": "nginx",
    "label": "Nginx",
    "group": "计算与应用",
    "role": "实例中的反向代理，将 HTTP 请求交给本机应用容器，负责路径匹配等。",
    "metrics": [
      {
        "name": "上游响应 p95",
        "unit": "ms",
        "sample": "120",
        "meaning": "Nginx 访问应用上游的延迟分位（日志派生）",
        "baseline": "持续升高检查应用，若连接失败则查上游地址及监听。"
      }
    ],
    "symptom": "502 上游失败",
    "checks": [
      "查错误日志中的 connect/refused/timeout",
      "核对配置目标与进程监听"
    ],
    "recovery": "审核并恢复正确上游配置或修复应用。"
  },
  {
    "id": "container",
    "label": "容器",
    "group": "计算与应用",
    "role": "封装商城 API 进程的容器；逻辑应用运行在这里。",
    "metrics": [
      {
        "name": "重启次数",
        "unit": "次/15min",
        "sample": "0",
        "meaning": "容器重启计数增量",
        "baseline": "持续上升时查退出原因、OOM、探针。"
      }
    ],
    "symptom": "实例正常但 API 不可用",
    "checks": [
      "查看容器退出原因及事件",
      "查看资源限制与启动日志"
    ],
    "recovery": "依据证据回滚镜像或修正资源/探针配置。",
    "source": "https://kubernetes.io/docs/concepts/"
  },
  {
    "id": "k8s",
    "label": "Kubernetes",
    "group": "计算与应用",
    "role": "负责部署、调度、就绪管理；控制面不承载每个用户 HTTP 请求。",
    "metrics": [
      {
        "name": "就绪副本",
        "unit": "个",
        "sample": "2/2",
        "meaning": "可提供服务的副本数相对期望副本数",
        "baseline": "低于期望时检查调度、探针、镜像。"
      }
    ],
    "symptom": "Pod 无法调度或未就绪",
    "checks": [
      "核对工作负载状态与事件",
      "核对资源、探针及镜像"
    ],
    "recovery": "在预案下修正资源/部署配置或回滚有问题的变更。",
    "source": "https://kubernetes.io/docs/concepts/"
  },
  {
    "id": "app",
    "label": "应用服务",
    "group": "计算与应用",
    "role": "商城业务 API 与后台消费者的逻辑组件；负责授权、缓存策略、事务、消息幂等。",
    "metrics": [
      {
        "name": "API p95",
        "unit": "ms",
        "sample": "130",
        "meaning": "应用处理耗时分位",
        "baseline": "结合 QPS、错误率、依赖链路分析。"
      },
      {
        "name": "错误率",
        "unit": "%",
        "sample": "0.4",
        "meaning": "失败请求占比",
        "baseline": "上升需按端点和错误码拆解。"
      }
    ],
    "symptom": "订单页面慢或重复通知",
    "checks": [
      "按请求 ID 查调用链",
      "比较缓存、数据库、消息和应用日志"
    ],
    "recovery": "依据证据恢复依赖、回滚变更或执行经批准的降级预案。"
  },
  {
    "id": "redis",
    "label": "Redis",
    "group": "数据与消息",
    "role": "订单详情缓存；未命中由应用查询 RDS 并回填。",
    "metrics": [
      {
        "name": "命中率",
        "unit": "%",
        "sample": "91",
        "meaning": "同窗口缓存命中占比",
        "baseline": "下降可能与 TTL、淘汰或流量结构变化相关。"
      }
    ],
    "symptom": "命中率下降导致数据库压力",
    "checks": [
      "查看命中/未命中、过期、淘汰计数",
      "检查热点、TTL 与回填策略"
    ],
    "recovery": "确认数据库容量后按预案保护回源；修复缓存策略再逐步恢复。",
    "source": "https://redis.io/docs/latest/develop/use/keyspace/"
  },
  {
    "id": "rds",
    "label": "RDS",
    "group": "数据与消息",
    "role": "订单、支付状态及库存事务的托管关系型数据库。",
    "metrics": [
      {
        "name": "连接占比",
        "unit": "%",
        "sample": "48",
        "meaning": "已连接数与配置上限的比值",
        "baseline": "上涨时分辨活跃请求、连接池与空闲连接。"
      },
      {
        "name": "查询 p95",
        "unit": "ms",
        "sample": "32",
        "meaning": "查询延时分位",
        "baseline": "和锁等待、资源、计划变化比较。"
      }
    ],
    "symptom": "订单读取或写入超时",
    "checks": [
      "核对服务端活跃连接、应用池等待",
      "查看慢查询和等待、存储余量"
    ],
    "recovery": "根据根因调整应用池、查询、容量；遵循变更审批和回滚计划。",
    "source": "https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Welcome.html"
  },
  {
    "id": "dds",
    "label": "DDS",
    "group": "数据与消息",
    "role": "文档库，存储不同品类规格和嵌套商品属性，订单事务仍在 RDS。",
    "metrics": [
      {
        "name": "复制延迟",
        "unit": "s",
        "sample": "0.3",
        "meaning": "从副本相对主进展的时延",
        "baseline": "与一致性要求比较，持续上涨可能影响副本读取。"
      }
    ],
    "symptom": "商品属性旧或查询变慢",
    "checks": [
      "检查读偏好、复制延迟",
      "查看查询计划的扫描量"
    ],
    "recovery": "确认读取一致性要求后选择合适节点，评估索引及容量。",
    "source": "https://www.mongodb.com/docs/manual/replication/"
  },
  {
    "id": "es",
    "label": "Elasticsearch",
    "group": "数据与消息",
    "role": "商品关键词搜索索引；商品源数据来自业务库异步同步。",
    "metrics": [
      {
        "name": "搜索 p95",
        "unit": "ms",
        "sample": "90",
        "meaning": "搜索请求响应耗时分位",
        "baseline": "上涨需区分索引量、分片、查询和资源。"
      },
      {
        "name": "未分配分片",
        "unit": "个",
        "sample": "0",
        "meaning": "未分配主或副本数量",
        "baseline": "主分片未分配影响访问；副本未分配降低冗余。"
      }
    ],
    "symptom": "订单后商品搜索未更新",
    "checks": [
      "检查同步队列与消费日志",
      "查看索引刷新、分片状态和查询字段"
    ],
    "recovery": "修复同步后按预案补偿，避免破坏原始业务数据。",
    "source": "https://www.elastic.co/docs/manage-data/data-store/index-basics"
  },
  {
    "id": "mq",
    "label": "消息队列",
    "group": "数据与消息",
    "role": "业务事件队列；订单成功后由事务出站表发布，消费者负责通知、索引更新等。",
    "metrics": [
      {
        "name": "积压",
        "unit": "条",
        "sample": "18",
        "meaning": "待处理消息量",
        "baseline": "结合生产/消费速率；持续增加提示处理跟不上。"
      },
      {
        "name": "最老消息年龄",
        "unit": "s",
        "sample": "4",
        "meaning": "未完成处理消息的最大等待时长（派生）",
        "baseline": "超过业务延迟目标需识别瓶颈与失败重试。"
      }
    ],
    "symptom": "订单已提交但通知迟迟不到",
    "checks": [
      "核对出站记录、生产确认与消费进度",
      "检查消费者错误率和重试"
    ],
    "recovery": "修复消费者后按幂等设计补偿处理，避免重复扣款或丢消息。",
    "source": "https://www.rabbitmq.com/docs/reliability"
  },
  {
    "id": "obs",
    "label": "OBS / OSS",
    "group": "存储与恢复",
    "role": "存放商品图片与上传对象，客户端用限时、限定对象的上传凭证直传。",
    "metrics": [
      {
        "name": "PUT 成功率",
        "unit": "%",
        "sample": "99.7",
        "meaning": "对象上传成功占比（派生）",
        "baseline": "下降检查鉴权、网络、对象限制。"
      },
      {
        "name": "对象使用空间",
        "unit": "GiB",
        "sample": "540",
        "meaning": "对象及适用历史版本占用",
        "baseline": "结合生命周期和版本增长趋势。"
      }
    ],
    "symptom": "上传返回 403 或超时",
    "checks": [
      "核对签名时间、方法、对象键及权限",
      "检查错误码及分段上传状态"
    ],
    "recovery": "通过安全 API 重新发放限时凭证或恢复所需精确权限。",
    "source": "https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html"
  },
  {
    "id": "disk",
    "label": "云硬盘",
    "group": "存储与恢复",
    "role": "实例块设备，承载操作系统与运行时存储；数据库服务自身存储由产品托管。",
    "metrics": [
      {
        "name": "I/O p95",
        "unit": "ms",
        "sample": "3.1",
        "meaning": "块设备操作延迟分位",
        "baseline": "上涨伴随队列、吞吐或 IOPS 受限时需调查。"
      }
    ],
    "symptom": "主机读写慢",
    "checks": [
      "核对块设备、文件系统与挂载点余量",
      "对照 IOPS、队列和主机限制"
    ],
    "recovery": "核实性能或容量瓶颈后按可回滚方案调整卷和文件系统。",
    "source": "https://docs.aws.amazon.com/ebs/latest/userguide/ebs-volumes.html"
  },
  {
    "id": "file",
    "label": "文件存储",
    "group": "存储与恢复",
    "role": "共享文件系统用于两个实例的受控报表模板和批处理文件。",
    "metrics": [
      {
        "name": "文件读取 p95",
        "unit": "ms",
        "sample": "12",
        "meaning": "文件操作时延分位",
        "baseline": "与网络、元数据操作和吞吐基线对比。"
      }
    ],
    "symptom": "共享模板读取失败",
    "checks": [
      "检查挂载状态、权限、网络与协议",
      "检查文件服务健康"
    ],
    "recovery": "恢复预期挂载和最小权限，确认文件一致性。",
    "source": "https://docs.aws.amazon.com/efs/latest/ug/how-it-works.html"
  },
  {
    "id": "backup",
    "label": "数据库备份",
    "group": "存储与恢复",
    "role": "独立保留数据库历史备份与可用日志；不作为请求链路中的实时存储。",
    "metrics": [
      {
        "name": "最近可恢复点年龄",
        "unit": "min",
        "sample": "8",
        "meaning": "当前时刻至最近已验证可恢复点间隔",
        "baseline": "与 RPO 目标比较，备份成功不等于恢复成功。"
      }
    ],
    "symptom": "可恢复点过旧或恢复演练失败",
    "checks": [
      "检查备份任务与日志连续性",
      "核实恢复权限、版本兼容及演练结果"
    ],
    "recovery": "修复备份链后隔离恢复演练，验证数据完整性；不覆盖生产。",
    "source": "https://www.postgresql.org/docs/16/continuous-archiving.html"
  },
  {
    "id": "iam",
    "label": "IAM",
    "group": "安全控制",
    "role": "应用角色及管理员权限系统，API 获取短期访问凭证。",
    "metrics": [
      {
        "name": "拒绝授权率",
        "unit": "%",
        "sample": "0.6",
        "meaning": "访问被拒绝的调用比例（审计派生）",
        "baseline": "异常升高时检查角色、身份、策略变动。"
      }
    ],
    "symptom": "应用突然没有访问对象存储权限",
    "checks": [
      "核对实际调用身份、策略和审计日志",
      "检查凭证过期与角色关联"
    ],
    "recovery": "通过审批恢复最小必需权限，避免使用全权限长期凭证。"
  },
  {
    "id": "kms",
    "label": "KMS",
    "group": "安全控制",
    "role": "托管密钥用于 RDS、对象和备份加密；经身份授权使用密钥，不在每个 HTTP 包里转发。",
    "metrics": [
      {
        "name": "密钥操作失败率",
        "unit": "%",
        "sample": "0.1",
        "meaning": "加/解密或数据密钥请求失败占比",
        "baseline": "与密钥状态、授权及调用量基线比较。"
      }
    ],
    "symptom": "加密备份无法恢复",
    "checks": [
      "核对密钥状态和主体授权",
      "检查错误码与审计记录"
    ],
    "recovery": "确认授权后恢复正确密钥访问；不得随意删除或替换旧密钥。"
  },
  {
    "id": "cloudmon",
    "label": "云监控",
    "group": "可观测性",
    "role": "收集厂商资源层指标，提供主机、ELB、数据库等监控查询。",
    "metrics": [
      {
        "name": "采样新鲜度",
        "unit": "s",
        "sample": "45",
        "meaning": "最新采样时间距离当前时间",
        "baseline": "持续超过采样与写入延迟预期需检查采集。"
      }
    ],
    "symptom": "监控图表空白",
    "checks": [
      "区分无新样本和数值为零",
      "核对采集状态、时间范围与权限"
    ],
    "recovery": "恢复采集或查询配置并核验连续样本。"
  },
  {
    "id": "prom",
    "label": "Prometheus",
    "group": "可观测性",
    "role": "Prometheus 抓取应用和容器的暴露指标，按标签存储时间序列。",
    "metrics": [
      {
        "name": "抓取成功率",
        "unit": "%",
        "sample": "99.6",
        "meaning": "up 聚合派生的成功抓取比例",
        "baseline": "下降核对目标服务、认证及发现配置。"
      }
    ],
    "symptom": "应用指标突然中断",
    "checks": [
      "看 target 状态和抓取错误",
      "检查网络、指标端点及服务发现"
    ],
    "recovery": "恢复可访问的端点或授权采集配置。",
    "source": "https://prometheus.io/docs/introduction/overview/"
  },
  {
    "id": "grafana",
    "label": "Grafana",
    "group": "可观测性",
    "role": "仪表板读取 Prometheus 或厂商监控源，不参与业务请求处理。",
    "metrics": [
      {
        "name": "面板查询 p95",
        "unit": "ms",
        "sample": "320",
        "meaning": "仪表板数据源查询耗时分位",
        "baseline": "对比数据源延迟、时间范围及查询复杂度。"
      }
    ],
    "symptom": "仪表板查询超时",
    "checks": [
      "检查数据源健康与权限",
      "检查查询范围及高基数标签"
    ],
    "recovery": "按证据修正查询或数据源配置，而非修改业务数据。"
  },
  {
    "id": "logs",
    "label": "日志服务",
    "group": "可观测性",
    "role": "汇总应用、代理、审计和网络等独立日志，供定位请求与事件。",
    "metrics": [
      {
        "name": "采集延迟",
        "unit": "s",
        "sample": "18",
        "meaning": "事件发生到日志可检索的估计延迟",
        "baseline": "与正常采集窗口比较；延迟不代表业务一定失效。"
      }
    ],
    "symptom": "错误日志缺失",
    "checks": [
      "核对采集配置、源日志与时间戳",
      "检查丢弃/解析错误/限流"
    ],
    "recovery": "修复采集或解析后验证日志完整性。"
  },
  {
    "id": "alerts",
    "label": "告警系统",
    "group": "可观测性",
    "role": "针对指标或日志规则评估条件，通知值班人员。",
    "metrics": [
      {
        "name": "通知延迟",
        "unit": "s",
        "sample": "35",
        "meaning": "规则触发到通知送达的时间（派生）",
        "baseline": "超过值班响应目标则核对规则到通知链路。"
      }
    ],
    "symptom": "异常发生但无告警",
    "checks": [
      "检查采样是否缺失、规则窗口与阈值",
      "检查静默、抑制和通知记录"
    ],
    "recovery": "修复采集或规则/通知配置，测试告警而非随意调低阈值。"
  }
];

export const enterpriseScenarios:EnterpriseScenario[] = [
  {
    "id": "browse",
    "title": "浏览商品 · CDN 命中",
    "description": "顾客浏览静态页面及图片，边缘命中，不会回源或访问数据库。",
    "steps": [
      {
        "from": "user",
        "to": "dns",
        "kind": "lookup",
        "note": "查静态域名。"
      },
      {
        "from": "dns",
        "to": "user",
        "kind": "response",
        "note": "DNS 返回 CDN 边缘地址，不转发网页数据。"
      },
      {
        "from": "user",
        "to": "cdn",
        "kind": "request",
        "note": "浏览器请求静态资源。"
      },
      {
        "from": "cdn",
        "to": "user",
        "kind": "response",
        "note": "缓存命中，直接返回对象，不访问 OBS 源站。"
      }
    ]
  },
  {
    "id": "order-read",
    "title": "查看订单 · Redis 未命中",
    "description": "通过 API 查询订单，应用自行回源 RDS 并写回 Redis，数据库不访问缓存。",
    "steps": [
      {
        "from": "user",
        "to": "dns",
        "kind": "lookup",
        "note": "查询 API 域名；这是独立 DNS 查询。"
      },
      {
        "from": "dns",
        "to": "user",
        "kind": "response",
        "note": "返回示例 API WAF 入口地址，用户随后建立 HTTPS。"
      },
      {
        "from": "user",
        "to": "waf",
        "kind": "request",
        "note": "HTTPS 到独立反向代理 WAF，检查应用层请求。"
      },
      {
        "from": "waf",
        "to": "elb",
        "kind": "request",
        "note": "允许后，WAF 建立独立源站连接，目的为绑定 EIP 的 ELB；EIP 是关联地址而非应用服务。"
      },
      {
        "from": "elb",
        "to": "ecs1",
        "kind": "request",
        "note": "按健康检查选择 A 区后端，私网连接进入计算实例。"
      },
      {
        "from": "ecs1",
        "to": "nginx",
        "kind": "request",
        "note": "目标实例上的 Nginx 监听端口收到请求。"
      },
      {
        "from": "nginx",
        "to": "container",
        "kind": "request",
        "note": "根据路径把 HTTP 转发至本机健康容器。"
      },
      {
        "from": "container",
        "to": "app",
        "kind": "request",
        "note": "容器内商城业务进程处理请求。"
      },
      {
        "from": "app",
        "to": "redis",
        "kind": "request",
        "note": "按订单 ID 查找缓存。"
      },
      {
        "from": "redis",
        "to": "app",
        "kind": "response",
        "note": "未命中；应用选择回源。"
      },
      {
        "from": "app",
        "to": "rds",
        "kind": "request",
        "note": "通过连接池按订单主键读取事务数据。"
      },
      {
        "from": "rds",
        "to": "app",
        "kind": "response",
        "note": "返回订单状态。"
      },
      {
        "from": "app",
        "to": "redis",
        "kind": "request",
        "note": "按缓存策略写回订单数据和 TTL。"
      },
      {
        "from": "redis",
        "to": "app",
        "kind": "response",
        "note": "回填操作确认。"
      },
      {
        "from": "app",
        "to": "container",
        "kind": "response",
        "note": "返回应用计算结果。"
      },
      {
        "from": "container",
        "to": "nginx",
        "kind": "response",
        "note": "返回上游 HTTP 响应。"
      },
      {
        "from": "nginx",
        "to": "ecs1",
        "kind": "response",
        "note": "从该实例的代理处理返回。"
      },
      {
        "from": "ecs1",
        "to": "elb",
        "kind": "response",
        "note": "后端连接响应至负载均衡。"
      },
      {
        "from": "elb",
        "to": "waf",
        "kind": "response",
        "note": "源站连接返回防护代理。"
      },
      {
        "from": "waf",
        "to": "user",
        "kind": "response",
        "note": "WAF 返回客户端响应。"
      }
    ]
  },
  {
    "id": "order-write",
    "title": "提交订单 · 事务和异步通知",
    "description": "事务保存订单与 outbox 记录，立即回应客户端；后台异步发布、消费、更新检索视图。异步阶段不阻塞用户响应。",
    "steps": [
      {
        "from": "user",
        "to": "dns",
        "kind": "lookup",
        "note": "查询 API 域名；这是独立 DNS 查询。"
      },
      {
        "from": "dns",
        "to": "user",
        "kind": "response",
        "note": "返回示例 API WAF 入口地址，用户随后建立 HTTPS。"
      },
      {
        "from": "user",
        "to": "waf",
        "kind": "request",
        "note": "HTTPS 到独立反向代理 WAF，检查应用层请求。"
      },
      {
        "from": "waf",
        "to": "elb",
        "kind": "request",
        "note": "允许后，WAF 建立独立源站连接，目的为绑定 EIP 的 ELB；EIP 是关联地址而非应用服务。"
      },
      {
        "from": "elb",
        "to": "ecs1",
        "kind": "request",
        "note": "按健康检查选择 A 区后端，私网连接进入计算实例。"
      },
      {
        "from": "ecs1",
        "to": "nginx",
        "kind": "request",
        "note": "目标实例上的 Nginx 监听端口收到请求。"
      },
      {
        "from": "nginx",
        "to": "container",
        "kind": "request",
        "note": "根据路径把 HTTP 转发至本机健康容器。"
      },
      {
        "from": "container",
        "to": "app",
        "kind": "request",
        "note": "容器内商城业务进程处理请求。"
      },
      {
        "from": "app",
        "to": "rds",
        "kind": "request",
        "note": "同一数据库事务写入订单和待发布事件记录，提交前不声称成功。"
      },
      {
        "from": "rds",
        "to": "app",
        "kind": "response",
        "note": "事务提交确认；返回订单编号。"
      },
      {
        "from": "app",
        "to": "container",
        "kind": "response",
        "note": "返回应用计算结果。"
      },
      {
        "from": "container",
        "to": "nginx",
        "kind": "response",
        "note": "返回上游 HTTP 响应。"
      },
      {
        "from": "nginx",
        "to": "ecs1",
        "kind": "response",
        "note": "从该实例的代理处理返回。"
      },
      {
        "from": "ecs1",
        "to": "elb",
        "kind": "response",
        "note": "后端连接响应至负载均衡。"
      },
      {
        "from": "elb",
        "to": "waf",
        "kind": "response",
        "note": "源站连接返回防护代理。"
      },
      {
        "from": "waf",
        "to": "user",
        "kind": "response",
        "note": "WAF 返回客户端响应。"
      },
      {
        "from": "app",
        "to": "rds",
        "kind": "async",
        "note": "后台发布组件扫描已提交的待发布事件。"
      },
      {
        "from": "rds",
        "to": "app",
        "kind": "response",
        "note": "返回待发布事件及唯一 ID。"
      },
      {
        "from": "app",
        "to": "mq",
        "kind": "async",
        "note": "发布订单事件，处理重复确认与重试。"
      },
      {
        "from": "mq",
        "to": "app",
        "kind": "response",
        "note": "Broker 发布确认不等于消费完成。"
      },
      {
        "from": "mq",
        "to": "app",
        "kind": "async",
        "note": "后台消费者获取事件，按事件 ID 幂等处理。"
      },
      {
        "from": "app",
        "to": "es",
        "kind": "async",
        "note": "更新订单或商品的检索视图（可能近实时）。"
      },
      {
        "from": "app",
        "to": "mq",
        "kind": "control",
        "note": "业务处理完成后确认消费；失败按重试策略处理。"
      }
    ]
  },
  {
    "id": "media-upload",
    "title": "上传图片 · 对象直传",
    "description": "先让 API 校验用户上传权限并获取限定对象的短期签名；真实文件数据随后绕过业务 API，直接进入对象存储。",
    "steps": [
      {
        "from": "user",
        "to": "dns",
        "kind": "lookup",
        "note": "查询 API 域名；这是独立 DNS 查询。"
      },
      {
        "from": "dns",
        "to": "user",
        "kind": "response",
        "note": "返回示例 API WAF 入口地址，用户随后建立 HTTPS。"
      },
      {
        "from": "user",
        "to": "waf",
        "kind": "request",
        "note": "HTTPS 到独立反向代理 WAF，检查应用层请求。"
      },
      {
        "from": "waf",
        "to": "elb",
        "kind": "request",
        "note": "允许后，WAF 建立独立源站连接，目的为绑定 EIP 的 ELB；EIP 是关联地址而非应用服务。"
      },
      {
        "from": "elb",
        "to": "ecs1",
        "kind": "request",
        "note": "按健康检查选择 A 区后端，私网连接进入计算实例。"
      },
      {
        "from": "ecs1",
        "to": "nginx",
        "kind": "request",
        "note": "目标实例上的 Nginx 监听端口收到请求。"
      },
      {
        "from": "nginx",
        "to": "container",
        "kind": "request",
        "note": "根据路径把 HTTP 转发至本机健康容器。"
      },
      {
        "from": "container",
        "to": "app",
        "kind": "request",
        "note": "容器内商城业务进程处理请求。"
      },
      {
        "from": "app",
        "to": "iam",
        "kind": "control",
        "note": "应用的服务角色获得限定对象写入权限或短期凭证；不是 HTTP 请求必经节点。"
      },
      {
        "from": "iam",
        "to": "app",
        "kind": "response",
        "note": "授权成功，仅允许规定动作。"
      },
      {
        "from": "app",
        "to": "obs",
        "kind": "control",
        "note": "生成/验证受限的对象上传条件（本例签名由应用 SDK 基于授权凭证生成）。"
      },
      {
        "from": "app",
        "to": "container",
        "kind": "response",
        "note": "返回应用计算结果。"
      },
      {
        "from": "container",
        "to": "nginx",
        "kind": "response",
        "note": "返回上游 HTTP 响应。"
      },
      {
        "from": "nginx",
        "to": "ecs1",
        "kind": "response",
        "note": "从该实例的代理处理返回。"
      },
      {
        "from": "ecs1",
        "to": "elb",
        "kind": "response",
        "note": "后端连接响应至负载均衡。"
      },
      {
        "from": "elb",
        "to": "waf",
        "kind": "response",
        "note": "源站连接返回防护代理。"
      },
      {
        "from": "waf",
        "to": "user",
        "kind": "response",
        "note": "WAF 返回客户端响应。"
      },
      {
        "from": "user",
        "to": "obs",
        "kind": "request",
        "note": "浏览器按短期凭证直传指定对象。"
      },
      {
        "from": "obs",
        "to": "user",
        "kind": "response",
        "note": "返回上传结果。"
      },
      {
        "from": "obs",
        "to": "mq",
        "kind": "async",
        "note": "若配置事件通知，发布对象上传事件。"
      },
      {
        "from": "mq",
        "to": "app",
        "kind": "async",
        "note": "后台消费者校验对象后更新业务状态。"
      }
    ]
  },
  {
    "id": "search",
    "title": "搜索商品 · 全文检索",
    "description": "用户搜索商品名，应用查询 Elasticsearch 的商品索引，不把全文搜索请求穿过所有数据库。",
    "steps": [
      {
        "from": "user",
        "to": "dns",
        "kind": "lookup",
        "note": "查询 API 域名；这是独立 DNS 查询。"
      },
      {
        "from": "dns",
        "to": "user",
        "kind": "response",
        "note": "返回示例 API WAF 入口地址，用户随后建立 HTTPS。"
      },
      {
        "from": "user",
        "to": "waf",
        "kind": "request",
        "note": "HTTPS 到独立反向代理 WAF，检查应用层请求。"
      },
      {
        "from": "waf",
        "to": "elb",
        "kind": "request",
        "note": "允许后，WAF 建立独立源站连接，目的为绑定 EIP 的 ELB；EIP 是关联地址而非应用服务。"
      },
      {
        "from": "elb",
        "to": "ecs1",
        "kind": "request",
        "note": "按健康检查选择 A 区后端，私网连接进入计算实例。"
      },
      {
        "from": "ecs1",
        "to": "nginx",
        "kind": "request",
        "note": "目标实例上的 Nginx 监听端口收到请求。"
      },
      {
        "from": "nginx",
        "to": "container",
        "kind": "request",
        "note": "根据路径把 HTTP 转发至本机健康容器。"
      },
      {
        "from": "container",
        "to": "app",
        "kind": "request",
        "note": "容器内商城业务进程处理请求。"
      },
      {
        "from": "app",
        "to": "es",
        "kind": "request",
        "note": "按照关键词、分页和过滤条件查询索引。"
      },
      {
        "from": "es",
        "to": "app",
        "kind": "response",
        "note": "归并分片结果返回匹配商品摘要。"
      },
      {
        "from": "app",
        "to": "container",
        "kind": "response",
        "note": "返回应用计算结果。"
      },
      {
        "from": "container",
        "to": "nginx",
        "kind": "response",
        "note": "返回上游 HTTP 响应。"
      },
      {
        "from": "nginx",
        "to": "ecs1",
        "kind": "response",
        "note": "从该实例的代理处理返回。"
      },
      {
        "from": "ecs1",
        "to": "elb",
        "kind": "response",
        "note": "后端连接响应至负载均衡。"
      },
      {
        "from": "elb",
        "to": "waf",
        "kind": "response",
        "note": "源站连接返回防护代理。"
      },
      {
        "from": "waf",
        "to": "user",
        "kind": "response",
        "note": "WAF 返回客户端响应。"
      }
    ]
  },
  {
    "id": "product-detail",
    "title": "商品详情 · 灵活文档",
    "description": "用户读取不同品类的嵌套规格，DDS 存储可变属性，SQL 订单与库存事务仍独立。",
    "steps": [
      {
        "from": "user",
        "to": "dns",
        "kind": "lookup",
        "note": "查询 API 域名；这是独立 DNS 查询。"
      },
      {
        "from": "dns",
        "to": "user",
        "kind": "response",
        "note": "返回示例 API WAF 入口地址，用户随后建立 HTTPS。"
      },
      {
        "from": "user",
        "to": "waf",
        "kind": "request",
        "note": "HTTPS 到独立反向代理 WAF，检查应用层请求。"
      },
      {
        "from": "waf",
        "to": "elb",
        "kind": "request",
        "note": "允许后，WAF 建立独立源站连接，目的为绑定 EIP 的 ELB；EIP 是关联地址而非应用服务。"
      },
      {
        "from": "elb",
        "to": "ecs1",
        "kind": "request",
        "note": "按健康检查选择 A 区后端，私网连接进入计算实例。"
      },
      {
        "from": "ecs1",
        "to": "nginx",
        "kind": "request",
        "note": "目标实例上的 Nginx 监听端口收到请求。"
      },
      {
        "from": "nginx",
        "to": "container",
        "kind": "request",
        "note": "根据路径把 HTTP 转发至本机健康容器。"
      },
      {
        "from": "container",
        "to": "app",
        "kind": "request",
        "note": "容器内商城业务进程处理请求。"
      },
      {
        "from": "app",
        "to": "dds",
        "kind": "request",
        "note": "按商品 ID 读取嵌套规格文档。"
      },
      {
        "from": "dds",
        "to": "app",
        "kind": "response",
        "note": "返回文档与属性。"
      },
      {
        "from": "app",
        "to": "container",
        "kind": "response",
        "note": "返回应用计算结果。"
      },
      {
        "from": "container",
        "to": "nginx",
        "kind": "response",
        "note": "返回上游 HTTP 响应。"
      },
      {
        "from": "nginx",
        "to": "ecs1",
        "kind": "response",
        "note": "从该实例的代理处理返回。"
      },
      {
        "from": "ecs1",
        "to": "elb",
        "kind": "response",
        "note": "后端连接响应至负载均衡。"
      },
      {
        "from": "elb",
        "to": "waf",
        "kind": "response",
        "note": "源站连接返回防护代理。"
      },
      {
        "from": "waf",
        "to": "user",
        "kind": "response",
        "note": "WAF 返回客户端响应。"
      },
      {
        "from": "user",
        "to": "cdn",
        "kind": "request",
        "note": "浏览器随后加载页面所需商品图片。"
      },
      {
        "from": "cdn",
        "to": "obs",
        "kind": "request",
        "note": "图片未命中时，CDN 通过配置的安全源站访问对象。"
      },
      {
        "from": "obs",
        "to": "cdn",
        "kind": "response",
        "note": "返回对象数据，CDN 可依据策略缓存。"
      },
      {
        "from": "cdn",
        "to": "user",
        "kind": "response",
        "note": "向浏览器提供图片。"
      }
    ]
  },
  {
    "id": "outbound",
    "title": "私网服务 · 调用外部 API",
    "description": "后台应用调用虚构支付 API，流经已配置出网策略、NAT 和互联网网关。外部付款系统不在平台资源 ID 中；终点停在公网网关边界。",
    "steps": [
      {
        "from": "app",
        "to": "firewall",
        "kind": "request",
        "note": "私网应用通过出网路由到防火墙执行网络策略。"
      },
      {
        "from": "firewall",
        "to": "nat",
        "kind": "request",
        "note": "批准的外部服务连接转发至 NAT，转换源地址。"
      },
      {
        "from": "nat",
        "to": "igw",
        "kind": "request",
        "note": "经公网网关发送至互联网；外部 API 位于图外。"
      },
      {
        "from": "igw",
        "to": "nat",
        "kind": "response",
        "note": "外部 API 响应经互联网网关回到 NAT。"
      },
      {
        "from": "nat",
        "to": "firewall",
        "kind": "response",
        "note": "NAT 根据已有连接映射还原私有地址。"
      },
      {
        "from": "firewall",
        "to": "app",
        "kind": "response",
        "note": "策略允许的返回流量到应用。"
      }
    ]
  },
  {
    "id": "topology",
    "title": "资源部署 · 网络与运行边界",
    "description": "单独展示控制关系、包含关系和存储依赖，而非 HTTP 时序。A/B 两区、子网、路由、ACL、SG 和控制面协同定义部署。",
    "steps": [
      {
        "from": "vpc",
        "to": "az",
        "kind": "control",
        "note": "商城跨 A/B 两个可用区布置；AZ 是区域内故障域，与 VPC 是部署关系而非 VPC 中的转发服务。"
      },
      {
        "from": "az",
        "to": "subnet",
        "kind": "control",
        "note": "每区有对应子网；本图合并展示。"
      },
      {
        "from": "vpc",
        "to": "subnet",
        "kind": "control",
        "note": "VPC 地址范围包含子网地址段。"
      },
      {
        "from": "subnet",
        "to": "route",
        "kind": "control",
        "note": "子网关联路由表，决定网络目的的下一跳。"
      },
      {
        "from": "subnet",
        "to": "acl",
        "kind": "control",
        "note": "关联网络 ACL 定义子网边界规则。"
      },
      {
        "from": "subnet",
        "to": "ecs1",
        "kind": "control",
        "note": "A 区实例在私有子网内。"
      },
      {
        "from": "subnet",
        "to": "ecs2",
        "kind": "control",
        "note": "B 区实例在另一区的私有子网内。"
      },
      {
        "from": "sg",
        "to": "ecs1",
        "kind": "control",
        "note": "实例网卡关联安全组。"
      },
      {
        "from": "sg",
        "to": "ecs2",
        "kind": "control",
        "note": "另一区实例关联同等最小访问策略。"
      },
      {
        "from": "sg",
        "to": "rds",
        "kind": "control",
        "note": "数据库入站只允许授权的应用来源和端口。"
      },
      {
        "from": "vpc",
        "to": "igw",
        "kind": "control",
        "note": "VPC 关联公网网关（本架构采用该产品抽象）。"
      },
      {
        "from": "eip",
        "to": "elb",
        "kind": "control",
        "note": "公网地址绑定 API ELB；不是前置应用代理。"
      },
      {
        "from": "route",
        "to": "nat",
        "kind": "control",
        "note": "私有应用子网的外部地址路由指向 NAT。"
      },
      {
        "from": "k8s",
        "to": "ecs1",
        "kind": "control",
        "note": "编排部署将工作负载调度至 A 区工作节点。"
      },
      {
        "from": "k8s",
        "to": "ecs2",
        "kind": "control",
        "note": "部署跨 B 区保留健康副本。"
      },
      {
        "from": "ecs1",
        "to": "container",
        "kind": "control",
        "note": "实例运行容器；容器是业务进程的运行环境。"
      },
      {
        "from": "ecs1",
        "to": "disk",
        "kind": "storage",
        "note": "系统盘和运行时块设备连接至实例。"
      },
      {
        "from": "ecs2",
        "to": "disk",
        "kind": "storage",
        "note": "B 区实例使用自己的云盘；同一图标表示同类型资源，不暗示共用同一块卷。"
      },
      {
        "from": "ecs1",
        "to": "file",
        "kind": "storage",
        "note": "通过网络挂载共享报表模板文件系统。"
      },
      {
        "from": "ecs2",
        "to": "file",
        "kind": "storage",
        "note": "通过文件协议访问同一逻辑共享文件。"
      }
    ]
  },
  {
    "id": "protection",
    "title": "权限与恢复 · 加密备份",
    "description": "隔离后台控制流：最小权限、密钥授权、独立历史备份及恢复演练。此场景不执行真实管理操作。",
    "steps": [
      {
        "from": "app",
        "to": "iam",
        "kind": "control",
        "note": "运维自动化身份申请备份操作所需最小角色。"
      },
      {
        "from": "iam",
        "to": "kms",
        "kind": "control",
        "note": "密钥策略授权指定主体对规定资源使用密钥。"
      },
      {
        "from": "rds",
        "to": "kms",
        "kind": "control",
        "note": "托管数据库用已授权密钥保护静态数据（具体集成随平台）。"
      },
      {
        "from": "rds",
        "to": "backup",
        "kind": "storage",
        "note": "按计划生成一致性备份并保留恢复所需日志。"
      },
      {
        "from": "backup",
        "to": "kms",
        "kind": "control",
        "note": "加密备份需独立的正确密钥授权。"
      },
      {
        "from": "backup",
        "to": "rds",
        "kind": "storage",
        "note": "恢复演练目标是隔离的新实例而不是覆盖原库；本图 RDS 为资源类型。"
      },
      {
        "from": "app",
        "to": "obs",
        "kind": "storage",
        "note": "保存经过授权的报表或演练验证产物，不将任意数据库目录直接当作一致性备份。"
      }
    ]
  },
  {
    "id": "observability",
    "title": "观测链路 · 指标和日志",
    "description": "另一路监控数据：厂商指标、应用 Prometheus 抓取、日志采集、图表和告警；不插入用户请求关键路径。",
    "steps": [
      {
        "from": "prom",
        "to": "app",
        "kind": "telemetry",
        "note": "Prometheus 定时抓取应用暴露的 /metrics；这是监控请求。"
      },
      {
        "from": "app",
        "to": "prom",
        "kind": "telemetry",
        "note": "返回指标样本，Prometheus 存储时间序列。"
      },
      {
        "from": "ecs1",
        "to": "cloudmon",
        "kind": "telemetry",
        "note": "实例平台层指标进入厂商监控。"
      },
      {
        "from": "elb",
        "to": "cloudmon",
        "kind": "telemetry",
        "note": "负载均衡上报健康后端、流量等指标。"
      },
      {
        "from": "rds",
        "to": "cloudmon",
        "kind": "telemetry",
        "note": "数据库托管指标进入云监控。"
      },
      {
        "from": "nginx",
        "to": "logs",
        "kind": "telemetry",
        "note": "代理访问与错误日志由日志采集器汇聚。"
      },
      {
        "from": "app",
        "to": "logs",
        "kind": "telemetry",
        "note": "业务日志携带请求 ID，敏感字段应脱敏。"
      },
      {
        "from": "grafana",
        "to": "prom",
        "kind": "telemetry",
        "note": "仪表板查询 Prometheus 时间序列。"
      },
      {
        "from": "grafana",
        "to": "cloudmon",
        "kind": "telemetry",
        "note": "仪表板按授权插件查询云监控资源指标。"
      },
      {
        "from": "grafana",
        "to": "logs",
        "kind": "telemetry",
        "note": "日志查询数据源允许按请求关联排查。"
      },
      {
        "from": "prom",
        "to": "alerts",
        "kind": "telemetry",
        "note": "指标规则评估结果进入告警通知系统。"
      },
      {
        "from": "cloudmon",
        "to": "alerts",
        "kind": "telemetry",
        "note": "云资源监控触发对应规则。"
      },
      {
        "from": "logs",
        "to": "alerts",
        "kind": "telemetry",
        "note": "配置日志规则时可对明确错误模式告警。"
      },
      {
        "from": "alerts",
        "to": "app",
        "kind": "telemetry",
        "note": "通知应用值班负责人（图中用应用节点表示负责团队），不是调用业务接口。"
      }
    ]
  },
  {
    "id": "order-read-hit",
    "title": "查看订单 · Redis 命中",
    "description": "同一订单读取请求的缓存命中对照：应用得到可信的已缓存订单，直接响应用户，不访问 RDS；失效与一致性仍由业务设计负责。",
    "steps": [
      {
        "from": "user",
        "to": "dns",
        "kind": "lookup",
        "note": "查询 API 域名；这是独立 DNS 查询。"
      },
      {
        "from": "dns",
        "to": "user",
        "kind": "response",
        "note": "返回示例 API WAF 入口地址，用户随后建立 HTTPS。"
      },
      {
        "from": "user",
        "to": "waf",
        "kind": "request",
        "note": "HTTPS 到独立反向代理 WAF，检查应用层请求。"
      },
      {
        "from": "waf",
        "to": "elb",
        "kind": "request",
        "note": "允许后，WAF 建立独立源站连接，目的为绑定 EIP 的 ELB；EIP 是关联地址而非应用服务。"
      },
      {
        "from": "elb",
        "to": "ecs1",
        "kind": "request",
        "note": "按健康检查选择 A 区后端，私网连接进入计算实例。"
      },
      {
        "from": "ecs1",
        "to": "nginx",
        "kind": "request",
        "note": "目标实例上的 Nginx 监听端口收到请求。"
      },
      {
        "from": "nginx",
        "to": "container",
        "kind": "request",
        "note": "根据路径把 HTTP 转发至本机健康容器。"
      },
      {
        "from": "container",
        "to": "app",
        "kind": "request",
        "note": "容器内商城业务进程处理请求。"
      },
      {
        "from": "app",
        "to": "redis",
        "kind": "request",
        "note": "按订单 ID 查找缓存。"
      },
      {
        "from": "redis",
        "to": "app",
        "kind": "response",
        "note": "命中有效订单缓存；应用按业务一致性策略使用缓存内容，本次不回源 RDS。"
      },
      {
        "from": "app",
        "to": "container",
        "kind": "response",
        "note": "返回应用计算结果。"
      },
      {
        "from": "container",
        "to": "nginx",
        "kind": "response",
        "note": "返回上游 HTTP 响应。"
      },
      {
        "from": "nginx",
        "to": "ecs1",
        "kind": "response",
        "note": "从该实例的代理处理返回。"
      },
      {
        "from": "ecs1",
        "to": "elb",
        "kind": "response",
        "note": "后端连接响应至负载均衡。"
      },
      {
        "from": "elb",
        "to": "waf",
        "kind": "response",
        "note": "源站连接返回防护代理。"
      },
      {
        "from": "waf",
        "to": "user",
        "kind": "response",
        "note": "WAF 返回客户端响应。"
      }
    ]
  }
];

export const enterpriseFaults:EnterpriseFault[] = [
  {
    "id": "dns-fail",
    "label": "DNS 解析失败",
    "nodeId": "dns",
    "scenarioId": "browse",
    "atStep": 1,
    "outcome": "blocked",
    "note": "DNS 未返回可用地址，浏览器无法开始 HTTPS，请核对权威记录、解析响应和 TTL。"
  },
  {
    "id": "waf-block",
    "label": "WAF 误拦截",
    "nodeId": "waf",
    "scenarioId": "order-read",
    "atStep": 3,
    "outcome": "blocked",
    "note": "WAF 返回阻断响应，不发起源站连接；查看命中规则与请求 ID，再评估最小例外。"
  },
  {
    "id": "ecs-down",
    "label": "ECS-1 宕机",
    "nodeId": "ecs1",
    "scenarioId": "order-read",
    "atStep": 4,
    "outcome": "rerouted",
    "note": "ELB 健康检查已摘除 A 区目标，以 B 区健康且容量足够为前提，流量转发 ECS-2。",
    "replacementSteps": [
      {
        "from": "user",
        "to": "dns",
        "kind": "lookup",
        "note": "查询 API 域名；这是独立 DNS 查询。"
      },
      {
        "from": "dns",
        "to": "user",
        "kind": "response",
        "note": "返回示例 API WAF 入口地址，用户随后建立 HTTPS。"
      },
      {
        "from": "user",
        "to": "waf",
        "kind": "request",
        "note": "HTTPS 到独立反向代理 WAF，检查应用层请求。"
      },
      {
        "from": "waf",
        "to": "elb",
        "kind": "request",
        "note": "允许后，WAF 建立独立源站连接，目的为绑定 EIP 的 ELB；EIP 是关联地址而非应用服务。"
      },
      {
        "from": "elb",
        "to": "ecs2",
        "kind": "request",
        "note": "按健康检查选择 B 区后端，私网连接进入计算实例。"
      },
      {
        "from": "ecs2",
        "to": "nginx",
        "kind": "request",
        "note": "目标实例上的 Nginx 监听端口收到请求。"
      },
      {
        "from": "nginx",
        "to": "container",
        "kind": "request",
        "note": "根据路径把 HTTP 转发至本机健康容器。"
      },
      {
        "from": "container",
        "to": "app",
        "kind": "request",
        "note": "容器内商城业务进程处理请求。"
      },
      {
        "from": "app",
        "to": "redis",
        "kind": "request",
        "note": "按订单 ID 查找缓存。"
      },
      {
        "from": "redis",
        "to": "app",
        "kind": "response",
        "note": "未命中；应用选择回源。"
      },
      {
        "from": "app",
        "to": "rds",
        "kind": "request",
        "note": "通过连接池按订单主键读取事务数据。"
      },
      {
        "from": "rds",
        "to": "app",
        "kind": "response",
        "note": "返回订单状态。"
      },
      {
        "from": "app",
        "to": "redis",
        "kind": "request",
        "note": "按缓存策略写回订单数据和 TTL。"
      },
      {
        "from": "redis",
        "to": "app",
        "kind": "response",
        "note": "回填操作确认。"
      },
      {
        "from": "app",
        "to": "container",
        "kind": "response",
        "note": "返回应用计算结果。"
      },
      {
        "from": "container",
        "to": "nginx",
        "kind": "response",
        "note": "返回上游 HTTP 响应。"
      },
      {
        "from": "nginx",
        "to": "ecs2",
        "kind": "response",
        "note": "从该实例的代理处理返回。"
      },
      {
        "from": "ecs2",
        "to": "elb",
        "kind": "response",
        "note": "后端连接响应至负载均衡。"
      },
      {
        "from": "elb",
        "to": "waf",
        "kind": "response",
        "note": "源站连接返回防护代理。"
      },
      {
        "from": "waf",
        "to": "user",
        "kind": "response",
        "note": "WAF 返回客户端响应。"
      }
    ]
  },
  {
    "id": "cache-down",
    "label": "Redis 不可用",
    "nodeId": "redis",
    "scenarioId": "order-read",
    "atStep": 8,
    "outcome": "degraded",
    "note": "缓存调用失败，若应用具备受控回源与容量保护且数据库有余量，则跳过缓存回填，响应可能变慢。",
    "replacementSteps": [
      {
        "from": "user",
        "to": "dns",
        "kind": "lookup",
        "note": "查询 API 域名；这是独立 DNS 查询。"
      },
      {
        "from": "dns",
        "to": "user",
        "kind": "response",
        "note": "返回示例 API WAF 入口地址，用户随后建立 HTTPS。"
      },
      {
        "from": "user",
        "to": "waf",
        "kind": "request",
        "note": "HTTPS 到独立反向代理 WAF，检查应用层请求。"
      },
      {
        "from": "waf",
        "to": "elb",
        "kind": "request",
        "note": "允许后，WAF 建立独立源站连接，目的为绑定 EIP 的 ELB；EIP 是关联地址而非应用服务。"
      },
      {
        "from": "elb",
        "to": "ecs1",
        "kind": "request",
        "note": "按健康检查选择 A 区后端，私网连接进入计算实例。"
      },
      {
        "from": "ecs1",
        "to": "nginx",
        "kind": "request",
        "note": "目标实例上的 Nginx 监听端口收到请求。"
      },
      {
        "from": "nginx",
        "to": "container",
        "kind": "request",
        "note": "根据路径把 HTTP 转发至本机健康容器。"
      },
      {
        "from": "container",
        "to": "app",
        "kind": "request",
        "note": "容器内商城业务进程处理请求。"
      },
      {
        "from": "app",
        "to": "rds",
        "kind": "request",
        "note": "缓存超时后使用降级回源策略，并限制回源压力；不进行失败的缓存回填。"
      },
      {
        "from": "rds",
        "to": "app",
        "kind": "response",
        "note": "数据库在本模拟容量条件下正常返回。"
      },
      {
        "from": "app",
        "to": "container",
        "kind": "response",
        "note": "返回应用计算结果。"
      },
      {
        "from": "container",
        "to": "nginx",
        "kind": "response",
        "note": "返回上游 HTTP 响应。"
      },
      {
        "from": "nginx",
        "to": "ecs1",
        "kind": "response",
        "note": "从该实例的代理处理返回。"
      },
      {
        "from": "ecs1",
        "to": "elb",
        "kind": "response",
        "note": "后端连接响应至负载均衡。"
      },
      {
        "from": "elb",
        "to": "waf",
        "kind": "response",
        "note": "源站连接返回防护代理。"
      },
      {
        "from": "waf",
        "to": "user",
        "kind": "response",
        "note": "WAF 返回客户端响应。"
      }
    ]
  },
  {
    "id": "rds-timeout",
    "label": "RDS 查询超时",
    "nodeId": "rds",
    "scenarioId": "order-read",
    "atStep": 10,
    "outcome": "blocked",
    "note": "回源数据库未及时响应，模拟请求停止在此；应用应返回受控错误而非宣称缓存数据正确，先检查连接池和 DB 等待。"
  },
  {
    "id": "sg-block",
    "label": "数据库安全组规则错误",
    "nodeId": "sg",
    "scenarioId": "order-read",
    "atStep": 10,
    "outcome": "blocked",
    "note": "数据库 TCP 连接被策略阻断，图上显示在同一数据库请求边，不把安全组伪装为独立 HTTP 跳点。"
  },
  {
    "id": "mq-backlog",
    "label": "消息积压",
    "nodeId": "mq",
    "scenarioId": "order-write",
    "atStep": 20,
    "outcome": "degraded",
    "note": "订单已提交并返回成功，异步事件积压导致通知或索引延迟；示例在消费者恢复后补偿处理，不修改已成功的订单。",
    "replacementSteps": [
      {
        "from": "user",
        "to": "dns",
        "kind": "lookup",
        "note": "查询 API 域名；这是独立 DNS 查询。"
      },
      {
        "from": "dns",
        "to": "user",
        "kind": "response",
        "note": "返回示例 API WAF 入口地址，用户随后建立 HTTPS。"
      },
      {
        "from": "user",
        "to": "waf",
        "kind": "request",
        "note": "HTTPS 到独立反向代理 WAF，检查应用层请求。"
      },
      {
        "from": "waf",
        "to": "elb",
        "kind": "request",
        "note": "允许后，WAF 建立独立源站连接，目的为绑定 EIP 的 ELB；EIP 是关联地址而非应用服务。"
      },
      {
        "from": "elb",
        "to": "ecs1",
        "kind": "request",
        "note": "按健康检查选择 A 区后端，私网连接进入计算实例。"
      },
      {
        "from": "ecs1",
        "to": "nginx",
        "kind": "request",
        "note": "目标实例上的 Nginx 监听端口收到请求。"
      },
      {
        "from": "nginx",
        "to": "container",
        "kind": "request",
        "note": "根据路径把 HTTP 转发至本机健康容器。"
      },
      {
        "from": "container",
        "to": "app",
        "kind": "request",
        "note": "容器内商城业务进程处理请求。"
      },
      {
        "from": "app",
        "to": "rds",
        "kind": "request",
        "note": "同一数据库事务写入订单和待发布事件记录，提交前不声称成功。"
      },
      {
        "from": "rds",
        "to": "app",
        "kind": "response",
        "note": "事务提交确认；返回订单编号。"
      },
      {
        "from": "app",
        "to": "container",
        "kind": "response",
        "note": "返回应用计算结果。"
      },
      {
        "from": "container",
        "to": "nginx",
        "kind": "response",
        "note": "返回上游 HTTP 响应。"
      },
      {
        "from": "nginx",
        "to": "ecs1",
        "kind": "response",
        "note": "从该实例的代理处理返回。"
      },
      {
        "from": "ecs1",
        "to": "elb",
        "kind": "response",
        "note": "后端连接响应至负载均衡。"
      },
      {
        "from": "elb",
        "to": "waf",
        "kind": "response",
        "note": "源站连接返回防护代理。"
      },
      {
        "from": "waf",
        "to": "user",
        "kind": "response",
        "note": "WAF 返回客户端响应。"
      },
      {
        "from": "app",
        "to": "rds",
        "kind": "async",
        "note": "后台发布组件扫描已提交的待发布事件。"
      },
      {
        "from": "rds",
        "to": "app",
        "kind": "response",
        "note": "返回待发布事件及唯一 ID。"
      },
      {
        "from": "app",
        "to": "mq",
        "kind": "async",
        "note": "发布订单事件，处理重复确认与重试。"
      },
      {
        "from": "mq",
        "to": "app",
        "kind": "response",
        "note": "Broker 发布确认不等于消费完成。"
      },
      {
        "from": "mq",
        "to": "app",
        "kind": "async",
        "note": "积压后消费者容量恢复，延迟获取事件并按事件 ID 幂等处理；客户端订单响应早已完成。"
      },
      {
        "from": "app",
        "to": "es",
        "kind": "async",
        "note": "更新订单或商品的检索视图（可能近实时）。"
      },
      {
        "from": "app",
        "to": "mq",
        "kind": "control",
        "note": "业务处理完成后确认消费；失败按重试策略处理。"
      }
    ]
  },
  {
    "id": "nat-down",
    "label": "NAT 出网异常",
    "nodeId": "nat",
    "scenarioId": "outbound",
    "atStep": 1,
    "outcome": "blocked",
    "note": "出网路径无法建立，外部调用超时；首先检查网关健康、路由和连接分配失败。"
  },
  {
    "id": "obs-denied",
    "label": "对象直传权限失败",
    "nodeId": "obs",
    "scenarioId": "media-upload",
    "atStep": 17,
    "outcome": "blocked",
    "note": "客户端上传在对象存储鉴权处失败；检查签名范围、时效、方法及策略。此前申请凭证的 API 可能已成功。"
  }
];
