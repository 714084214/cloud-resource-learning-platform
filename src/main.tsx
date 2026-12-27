import React,{useEffect,useMemo,useState} from 'react';
import{createRoot}from'react-dom/client';
import'./style.css';
type Cat='access'|'network'|'compute'|'data'|'storage'|'security'|'ops';
type Res={id:string;name:string;zh:string;cat:Cat;one:string;desc:string;deps?:string[];links?:string[];metrics:string[];fault?:string};
const colors:Record<Cat,string>={access:'#38bdf8',network:'#60a5fa',compute:'#4ade80',data:'#c084fc',storage:'#fb923c',security:'#fb7185',ops:'#facc15'};
const labels:Record<Cat,string>={access:'访问入口',network:'网络基础',compute:'计算资源',data:'数据服务',storage:'存储资源',security:'安全资源',ops:'运维监控'};
const shapeNames:Record<Cat,string>={access:'入口圆形',network:'网络菱形',compute:'服务器矩形',data:'数据库圆柱',storage:'存储桶形',security:'安全盾牌',ops:'监控仪表'};
const shapeClass=(cat:Cat)=>'shape-'+cat;
const core=['user','dns','eip','elb','ecs1','nginx','app','redis','rds'];
const defs:Res[]=[
['user','互联网用户','用户','access','发起网页请求','浏览器输入域名后，从公网发起 HTTPS 请求。',['dns'],['dns'],['请求量','RTT']],
['dns','DNS','域名系统','access','把域名解析成 IP','返回 EIP，让浏览器知道请求发往哪里。',['user'],['eip'],['解析耗时','成功率'],'DNS 解析错误'],
['eip','EIP','弹性公网 IP','network','提供稳定公网门牌号','把互联网流量带入云平台入口。',['dns'],['elb'],['带宽','公网流量'],'EIP 未绑定'],
['elb','ELB','云负载均衡','network','把请求分发到健康后端','监听端口、检查 ECS 健康并选择服务器。',['vpc','eip'],['ecs1','ecs2'],['连接数','健康主机','延迟'],'健康检查失败'],
['vpc','VPC','虚拟私有云','network','隔离并组织云上网络','提供地址空间，容纳子网、路由和安全策略。',[],['subnet','route','sg'],['流量','丢包率']],
['subnet','子网','子网','network','划分公网/内网区域','资源网卡从子网获得私有地址。',['vpc'],['ecs1','rds'],['地址使用率'],'子网没有路由'],
['route','路由表','路由表','network','决定数据包下一跳','匹配目标网段，转发到本地、NAT 或网关。',['vpc'],['nat'],['路由命中','黑洞路由']],
['sg','安全组','虚拟防火墙','security','控制端口访问','按入站/出站规则保护网卡和实例。',['vpc'],['ecs1','rds'],['拒绝数','规则数'],'3306 端口未开放'],
['ecs1','ECS-1','云服务器 1','compute','运行 Nginx 与应用','接收 ELB 流量并执行程序。',['subnet','sg'],['nginx'],['CPU','内存','网络'],'ECS-1 宕机'],
['ecs2','ECS-2','云服务器 2','compute','ECS-1 的备用节点','健康检查失败时接管请求。',['subnet','sg'],['nginx'],['CPU','健康状态']],
['nginx','Nginx','反向代理','compute','转发请求给应用','可做 HTTPS 终止、静态文件和路径路由。',['ecs1'],['app'],['请求数','5xx','延迟']],
['app','应用服务','业务程序','compute','实现业务规则','校验参数、查缓存、查数据库并返回结果。',['nginx'],['redis','rds','dds','obs'],['QPS','错误率','延迟']],
['redis','Redis','内存缓存','data','用速度换低延迟','命中直接返回，未命中再访问 RDS。',['app'],['rds'],['命中率','内存','连接数'],'Redis 不可用'],
['rds','RDS','关系型数据库','data','持久保存表和事务','保存用户、订单、账单等结构化数据。',['subnet','sg'],['app'],['连接数','QPS','慢查询'],'RDS 连接失败'],
['dds','DDS','文档数据库','data','保存灵活 JSON 文档','适合结构经常变化的文档和集合。',['vpc'],['app'],['查询延迟','索引命中']],
['obs','OBS / OSS','对象存储','storage','保存海量文件','保存图片、视频、日志和备份。',['app'],[],['请求数','容量','流量']],
['nat','NAT Gateway','NAT 网关','network','让内网安全出公网','把私网源地址转换成网关公网地址。',['route','vpc'],[],['SNAT连接','出流量'],'NAT 网关异常'],
['cdn','CDN','内容分发网络','access','让静态内容靠近用户','边缘缓存降低源站压力。',['dns'],['elb'],['命中率','边缘延迟']],
['az','可用区','机房单元','network','提供隔离和高可用','跨可用区部署避免单点故障。',['vpc'],['subnet'],['可用区健康','跨区流量']],
['igw','Internet Gateway','互联网网关','network','连接 VPC 与互联网','提供公网流量的入口和出口。',['vpc'],['eip'],['入站流量','出站流量']],
['acl','网络 ACL','子网访问控制','security','在子网边界过滤流量','无状态地控制子网级访问。',['subnet'],['route'],['拒绝数','规则命中']],
['container','容器','容器','compute','打包应用和运行环境','以进程级隔离方式运行应用。',['ecs1'],['k8s'],['重启次数','CPU','内存']],
['k8s','Kubernetes','容器编排','compute','管理容器集群','负责调度、服务发现、发布和扩缩容。',['container'],['app'],['Pod状态','副本数']],
['es','Elasticsearch','搜索引擎','data','搜索和分析文档','用于全文检索和日志分析。',['vpc'],['app'],['查询延迟','分片健康']],
['mq','消息队列','消息队列','data','异步解耦与削峰','生产者和消费者通过消息缓冲。',['vpc'],['app'],['堆积量','消费速率']],
['disk','云硬盘','块存储','storage','提供持久块设备','挂载到 ECS 保存系统和应用数据。',['ecs1'],['ecs1'],['IOPS','吞吐']],
['file','文件存储','共享文件系统','storage','多机共享文件','多台 ECS 可同时挂载。',['vpc'],['ecs1','app'],['吞吐','容量']],
['backup','数据库备份','备份','storage','保留可恢复副本','为 RDS 提供时间点恢复能力。',['rds'],['obs'],['备份成功率','恢复时间']],
['waf','WAF','Web 应用防火墙','security','拦截恶意请求','在应用入口防 SQL 注入和 XSS。',['elb'],['elb'],['拦截数','规则命中']],
['iam','IAM','身份权限管理','security','管理谁能做什么','通过用户、角色和策略控制资源权限。',[],['vpc','rds'],['权限拒绝','登录失败']],
['kms','KMS','密钥管理','security','集中管理加密密钥','为 RDS 和对象存储提供加解密。',['iam'],['rds','obs'],['密钥调用','失败率']],
['firewall','云防火墙','边界防火墙','security','集中执行网络策略','统一过滤南北向和东西向流量。',['vpc'],['elb'],['拦截数','吞吐']],
['cloudmon','云监控','云监控','ops','汇总资源健康状态','采集云资源指标和事件。',[],['prom'],['采集成功率','告警数']],
['prom','Prometheus','指标采集','ops','存储时间序列指标','抓取 Exporter 的 /metrics 并查询。',[],['grafana'],['采集成功率','序列数']],
['grafana','Grafana','监控大盘','ops','把指标变成图表','查询 Prometheus 并展示趋势和告警。',['prom'],[],['面板加载','查询耗时']],
['logs','日志服务','日志平台','ops','集中采集检索日志','汇总应用和资源日志。',['app'],['alerts'],['日志量','检索延迟']],
['alerts','告警系统','告警','ops','异常时通知责任人','根据指标和日志规则发送通知。',['prom','logs'],[],['触发数','通知成功率']]
].map((x:any)=>({id:x[0],name:x[1],zh:x[2],cat:x[3],one:x[4],desc:x[5],deps:x[6]||[],links:x[7]||[],metrics:x[8],fault:x[9]}));
const edges=[['user','dns'],['dns','eip'],['eip','elb'],['elb','ecs1'],['ecs1','nginx'],['nginx','app'],['app','redis'],['redis','rds'],['app','rds']];
const byId=Object.fromEntries(defs.map(r=>[r.id,r]));
function App(){const[mode,setMode]=useState('learn');const[selected,setSelected]=useState('elb');const[step,setStep]=useState(0);const[playing,setPlaying]=useState(false);const[query,setQuery]=useState('');const[filter,setFilter]=useState<Cat|'all'>('all');const active=byId[core[step]]||byId[selected];useEffect(()=>{if(!playing)return;const t=setInterval(()=>setStep(s=>s>=core.length-1?0:s+1),900);return()=>clearInterval(t)},[playing]);const shown=useMemo(()=>defs.filter(r=>(filter==='all'||r.cat===filter)&&((r.name+r.zh+r.one).toLowerCase().includes(query.toLowerCase()))),[query,filter]);const pick=(id:string)=>{setSelected(id);const i=core.indexOf(id);if(i>=0)setStep(i)};return <div className="app"><header><div><b>☁ 云上资源学习平台</b><span>从一次请求理解云计算</span></div><nav>{[['learn','学习路径'],['overview','完整资源总览'],['trace','请求追踪'],['fault','故障实验室']].map(([k,v])=><button className={mode===k?'on':''} onClick={()=>setMode(k)}>{v}</button>)}</nav></header><main><aside><h3>学习目录</h3><p className="progress">阶段 1 / 5 · 已完成 {step} / 37</p><input placeholder="搜索资源" value={query} onChange={e=>setQuery(e.target.value)}/><select value={filter} onChange={e=>setFilter(e.target.value as any)}><option value="all">全部分类</option>{Object.entries(labels).map(([k,v])=><option value={k}>{v}</option>)}</select>{Object.entries(labels).map(([cat,label])=><section><h4 style={{color:colors[cat as Cat]}}>{label}</h4>{shown.filter(r=>r.cat===cat).slice(0,8).map(r=><button className={selected===r.id?'item active':'item'} onClick={()=>pick(r.id)}><i style={{background:colors[r.cat]}}/>{r.name}<small>未学习</small></button>)}</section>)}</aside><article>{mode==='learn'&&<><div className="hero"><div><label>第一阶段 · 访问链路</label><h1>一个用户访问网站时，请求如何到达应用？</h1><p>沿着七个资源逐层学习，不需要先看一张复杂拓扑图。</p><button className="primary" onClick={()=>setMode('trace')}>开始请求追踪 →</button></div><div className="hero-visual"><span className="shape-preview shape-access">用户</span><b>→</b><span className="shape-preview shape-access">DNS</span><b>→</b><span className="shape-preview shape-network">ELB</span><b>→</b><span className="shape-preview shape-compute">应用</span></div></div><div className="cards">{core.slice(0,7).map((id,i)=>{const r=byId[id];return <button className={"resource-card "+shapeClass(r.cat)} onClick={()=>pick(id)} style={{borderTopColor:colors[r.cat]}}><span className="badge" style={{color:colors[r.cat]}}>{String(i+1).padStart(2,'0')} · {labels[r.cat]}</span><h2>{r.name}</h2><strong>{r.zh}</strong><p>{r.one}</p><em>{i<6?'下一步 → '+byId[core[i+1]].name:'学习完成 ✓'}</em></button>})}</div></>}{mode==='overview'&&<><div className="title"><label>资源地图</label><h1>完整资源总览</h1><p>37 个资源按类别分层，点击任意卡片查看专属解释。</p><div className="shape-legend">{Object.entries(labels).map(([k,v])=><span><i className={"legend-shape shape-"+k} style={{background:colors[k as Cat]}}/>{v} · {shapeNames[k as Cat]}</span>)}</div></div><div className="overview">{shown.map(r=><button className={"overview-card "+shapeClass(r.cat)} onClick={()=>pick(r.id)} style={{borderColor:colors[r.cat]}}><span style={{color:colors[r.cat]}}>{labels[r.cat]}</span><h3>{r.name}</h3><b>{r.zh}</b><p>{r.one}</p></button>)}</div></>}{mode==='trace'&&<Trace step={step} setStep={setStep} playing={playing} setPlaying={setPlaying} pick={pick}/>} {mode==='fault'&&<Fault pick={pick}/>}</article><aside className="detail"><div className="detail-head"><span className={"big-icon "+shapeClass(active.cat)} style={{["--icon-color" as any]:colors[active.cat]}}>{active.name.slice(0,1)}</span><div><label style={{color:colors[active.cat]}}>{labels[active.cat]}</label><h2>{active.name}</h2><p>{active.zh}</p></div></div><div className="status">● 正常运行</div><h3>一句话理解</h3><p className="lead">{active.one}</p><h3>它解决什么问题</h3><p>{active.desc}</p><h3>上下游关系</h3><div className="chips">{[...(active.deps||[]),...(active.links||[])].map(id=><button onClick={()=>pick(id)}>{byId[id]?.name||id}</button>)}</div><h3>监控指标</h3><div className="metrics">{active.metrics.map(m=><span>{m}</span>)}</div><h3>常见故障与排查</h3><p>{active.fault||'检查连通性、权限、配置和监控指标。'}</p><div className="tip">💡 {active.name} 不是孤立资源，它通过上下游共同完成一次请求。</div></aside></main></div>}
function Trace(p:any){const r=byId[core[p.step]];return <div className="trace"><div className="title"><label>请求追踪模式</label><h1>一条请求的真实路径</h1><p>中央链路与请求动画使用同一套节点和边。</p></div><div className="trace-board"><div className="flow">{core.map((id,i)=><React.Fragment key={id}><button className={'flow-node '+shapeClass(byId[id].cat)+' '+(i===p.step?'current':'')+(i<p.step?' visited':'')} style={{borderColor:colors[byId[id].cat]}} onClick={()=>p.pick(id)}><span style={{background:colors[byId[id].cat]}}/>{byId[id].name}<small>{byId[id].one}</small></button>{i<core.length-1&&<b className={i<p.step?'edge active':''}>→</b>}</React.Fragment>)}</div><div className="packet" style={{left:(p.step/(core.length-1))*90+'%'}}>●</div><div className="trace-controls"><button onClick={()=>p.setStep(Math.max(0,p.step-1))}>← 上一步</button><button className="primary" onClick={()=>p.setPlaying(!p.playing)}>{p.playing?'暂停':'▶ 开始请求'}</button><button onClick={()=>p.setStep(Math.min(core.length-1,p.step+1))}>下一步 →</button><button onClick={()=>p.setStep(0)}>重播</button></div><div className="step-copy"><b>正在经过 {r.name}</b><p>{r.desc} 当前步骤 {p.step+1} / {core.length}</p></div></div></div>}
function Fault({pick}:any){const fs=defs.filter(r=>r.fault);return <div className="fault"><div className="title"><label>故障实验室</label><h1>主动制造一次故障</h1><p>选择故障，观察请求在哪里中断以及如何排查。</p></div><div className="fault-grid">{fs.map(r=><button onClick={()=>pick(r.id)} className="fault-card"><span style={{color:colors[r.cat]}}>⚠ {r.name}</span><h3>{r.fault}</h3><p>点击查看影响范围、排查顺序和恢复方法。</p></button>)}</div></div>}
createRoot(document.getElementById('root')!).render(<App/>);