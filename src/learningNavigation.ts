export const labGuides=[
{id:'cloud-3d',mode:'tech',title:'云架构立体拆解',tag:'VPC / AZ / 子网与数据流',resources:['vpc','az','subnet','elb','ecs1','ecs2','rds','redis','user','eip','sg','route','nat']},
{id:'transaction',mode:'tech',title:'事务隔离与行锁',tag:'PostgreSQL RC / RR / MVCC',resources:['rds','app','backup','disk']},
{id:'memory',mode:'tech',title:'虚拟内存与缺页',tag:'页表 / 页框 / 访问权限',resources:['ecs1','ecs2','app','container','k8s','redis']},
{id:'practice',mode:'tech',title:'练习与关键词',tag:'自测 / 复盘 / 词典',resources:[]},
{id:'tcp-steps',mode:'tech',title:'TCP 连接与传输',tag:'握手 / 确认 / 重传',resources:['elb','user','nginx','ecs1']},
{id:'index-path',mode:'tech',title:'一条索引怎样定位到行？',tag:'全表扫描 / B+ 树',resources:['rds','app']},
{id:'pod-control',mode:'tech',title:'Pod 故障后谁来接替？',tag:'控制器 / Service / 就绪',resources:['k8s','container','ecs1']},
{id:'mq-delivery',mode:'tech',title:'消息处理与重复投递',tag:'积压 / 重试 / 幂等',resources:['mq','app']},
{id:'ingress-path',mode:'network',title:'公网入口条件链路',tag:'DNS / CDN / WAF / TLS',resources:['user','dns','cdn','waf','eip','elb','ecs1']},
{id:'topology',mode:'network',title:'VPC 与网络连通',tag:'边界 / 路由 / 安全组',resources:['vpc','az','subnet','route','sg','nat','igw','acl','firewall','eip','elb','ecs1','ecs2']},
{id:'bandwidth',mode:'network',title:'带宽与流量',tag:'估算传输时间',resources:['eip','elb','nat','vpc','obs','cdn']},
{id:'network-quiz',mode:'network',title:'网络小练习',tag:'三道连接与转发题',resources:['vpc','sg','elb','redis']},
{id:'metrics-path',mode:'observe',title:'监控数据链路',tag:'Exporter / VM / Grafana',resources:['app','ecs1','ecs2','cloudmon','prom','grafana','logs','alerts']},
{id:'diagnosis',mode:'observe',title:'指标关联排障',tag:'缓存命中 / 延迟 / 错误率',resources:['app','redis','rds','nginx','elb','cloudmon']},
{id:'connection',mode:'observe',title:'连接数与连接池',tag:'使用率 / 等待 / 拒绝',resources:['rds','app','dds','cloudmon']},
{id:'wal',mode:'observe',title:'WAL 与磁盘压力',tag:'归档 / 复制槽 / 可用空间',resources:['rds','backup','disk']},
{id:'tablespace',mode:'observe',title:'删除数据后的空间回收',tag:'MVCC / VACUUM / 分支对照',resources:['rds','disk','backup']},
{id:'redis-dict',mode:'observe',title:'Redis 查找与删除',tag:'哈希 / 碰撞 / 字典 entry',resources:['redis','app']},
] as const;
export type LabId=typeof labGuides[number]['id'];
export const searchAliases:Record<string,string>={rds:'mysql postgresql pg oracle 关系数据库 数据库 事务 sql',dds:'mongodb mongo 文档 nosql',redis:'cache 缓存 内存数据库',elb:'lb load balancer 负载均衡',ecs1:'主机 虚拟机 vm server',ecs2:'主机 虚拟机 vm server',prom:'prometheus exporter vmagent victoria metrics 时序 指标 抓取',cloudmon:'指标 监控 exporter vmagent victoriametrics vm',grafana:'dashboard 大盘 自建前端',nat:'网关 snat dnat 出网',sg:'security group 防火墙 端口',acl:'access control list 访问控制',disk:'磁盘 存储 块设备',obs:'对象存储 s3 bucket 桶',k8s:'kubernetes kubernetes k8s 容器编排',dns:'域名 解析',eip:'公网ip 弹性ip',backup:'备份 恢复 pitr',logs:'日志 loki',mq:'消息队列 kafka rabbitmq'};
