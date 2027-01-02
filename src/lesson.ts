import raw from './data/resources.json';import scenarios from './data/faults.json';
export const resources=raw, faults=scenarios, byId=Object.fromEntries(resources.map(r=>[r.id,r]));
export type Resource=typeof resources[number];export type Tick={id:string;note:string;state:'ok'|'warning'|'error'};
export const cats:Record<string,[string,string]>={access:['访问入口','#287493'],network:['网络','#1658b3'],compute:['计算','#087a55'],data:['数据','#8242b5'],storage:['存储','#ab5508'],security:['安全','#bc394e'],ops:['监控','#866513']};
export const chapters=['请求如何进入系统？','网络边界如何配合？','应用到底跑在哪里？','数据放在哪里？','如何观测与保护系统？'];
export const lessons=[['user','dns','eip','elb','ecs1','nginx','app','cdn','waf'],['vpc','az','subnet','route','sg','nat','igw','acl','firewall'],['ecs1','ecs2','nginx','app','container','k8s','disk'],['rds','redis','dds','es','mq','obs','file','backup'],['iam','kms','cloudmon','prom','grafana','logs','alerts']];
export const comparisons:Record<string,string>={elb:'ELB 是云厂商托管的入口，选择健康后端；Nginx 是你运行并维护的软件，两者可以串联。',nginx:'Nginx 根据 URL 将请求转给应用；它不是云厂商托管的 ELB。',vpc:'VPC 是地址与隔离边界；子网分配地址，路由表决定下一跳，安全组决定放不放行。',subnet:'划分地址段不等于决定可达性；还需要路由以及允许访问的安全规则。',route:'路由回答“往哪里走”，安全组回答“可不可以走”。',sg:'安全组按来源、协议、端口放行，不会替代路由，也不决定目标地址。',rds:'RDS 保存结构化订单和事务；DDS 保存灵活文档；Redis 缓存常读数据。',redis:'缓存未命中不是缓存故障。查询 RDS 的是应用，不是 Redis。',dds:'文档可嵌套且结构灵活；需要跨表关联与约束时，更常用关系型数据库。',nat:'本例 NAT 服务私网主动出网；EIP + ELB 负责公网请求进入。',prom:'Prometheus 抓取并保存指标，Grafana 查询指标并绘图。',grafana:'仪表盘是呈现层；指标历史通常仍在 Prometheus 等数据源。'};
comparisons.eip='EIP 是公网地址，可以绑定入口；NAT 是地址转换服务。私网出网可以使用 NAT，共享公网地址，但不等于直接开放入站。';
comparisons.acl='安全组通常由网卡关联、具有状态；网络 ACL 通常在子网边界按双向规则处理，无状态。各云厂商具体行为需核对。';
comparisons.ecs1='ELB 选择后端、ECS 提供运行环境。ECS 里可以运行 Nginx、Java 进程或容器。';
export const parts:Record<string,string[]>={vpc:['地址空间 / CIDR','可用区 A：公网与私网子网','可用区 B：公网与私网子网','相关配置：路由表、安全组'],elb:['HTTPS 监听器','TLS 证书','健康检查','后端组 / ECS-1、ECS-2','调度算法'],ecs1:['虚拟网卡与私有 IP','安全组','操作系统与云硬盘','Nginx','订单服务'],rds:['实例与连接地址','主节点与备用节点','数据库账号','备份与监控']};
export function simulate(cache:string,fault=''):Tick[]{const out:Tick[]=[];const add=(id:string,note:string,state:Tick['state']='ok')=>out.push({id,note,state});const fail=(id:string)=>{const f=faults.find(x=>x.id===fault);if(f?.kind==='stop'&&f.resource===id){add(id,f.effect,'error');return true}return false};
if(['route','nat'].includes(fault)){add('app','场景切换：私网订单服务主动调用外部 API。');if(fail('route'))return out;add('route','默认路由将出网流量指向 NAT。');fail('nat');return out}
add('user','浏览器准备访问订单网站，先查询域名。');if(fail('dns'))return out;add('dns','递归解析器返回域名对应的 EIP。');add('user','浏览器得到 IP。DNS 查询结束，新的 HTTPS 请求从这里发出。');if(fail('eip'))return out;add('eip','数据包到达绑定在入口上的公网地址。');if(fail('elb'))return out;add('elb','监听器接收 HTTPS；从健康后端中选择实例。');
if(fault==='ecs'){add('ecs1','健康探测发现 ECS-1 离线；这是探测事件，不是转发用户请求。','warning');add('elb','从可用后端中剔除 ECS-1，重新选择 ECS-2。');add('ecs2','ECS-2 承接新请求。')}else add('ecs1','本次请求进入 ECS-1 的网络接口。');
if(fail('nginx'))return out;add('nginx','反向代理按 /orders 路径转发订单服务。');add('app','读取订单 1024，首先尝试缓存。');if(fault==='redis'){add('redis','连接缓存失败，触发应用的降级策略。','warning')}else add('redis',cache==='hit'?'命中订单缓存，直接返回给应用。':'未找到这个键，将未命中结果返回给应用。');
if(cache==='hit'&&fault!=='redis'){add('app','应用用缓存中的订单生成响应，不访问 RDS。')}else{add('app','由应用发起数据库查询，而不是由 Redis 查询 RDS。');if(fail('sg')||fail('rds'))return out;add('rds','执行订单查询，返回结构化记录。');add('app','收到数据库记录。');if(fault!=='redis'){add('redis','应用将结果写入缓存并设置过期时间。');add('app','缓存已回填，生成本次响应。')}}
add('nginx','代理收到应用响应，沿已有连接返回。');add('elb','入口把响应转回客户端连接。');add('user','浏览器收到订单。响应不需要再次查询 DNS。');return out}
