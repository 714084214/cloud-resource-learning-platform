import React,{useState} from 'react'
import './k8s-networking-learning-lab.css'
type Scenario='internal'|'ingress'|'lb'
type Fault='normal'|'dns'|'no-endpoint'|'policy'|'one-unready'
type Kind='lookup'|'control'|'data'|'check'|'blocked'
type Stage={title:string;note:string;kind:Kind;from:string;to:string;signal:string;metric:string;diagnostic:string;end?:'ok'|'fail'}
type Context={client:string;dns:string;name:string;address:string;entry:string;entryNote:string}
const contexts:Record<Scenario,Context>={
 internal:{client:'app-client Pod',dns:'CoreDNS（集群 DNS）',name:'orders.default.svc.cluster.local',address:'10.96.0.30',entry:'orders Service / ClusterIP',entryNote:'应用以解析获得的 ClusterIP:80 为目标发送 TCP/HTTP 请求。'},
 ingress:{client:'外部浏览器',dns:'公网 DNS',name:'orders.example.com',address:'203.0.113.20',entry:'入口 LoadBalancer + Ingress controller',entryNote:'本例公网入口先将连接交给已部署的 Ingress controller，controller 根据 Host/path 选择 orders Service。'},
 lb:{client:'外部客户端',dns:'公网 DNS',name:'orders.example.com',address:'203.0.113.20',entry:'LoadBalancer 类型 Service',entryNote:'本例云负载均衡器把流量交给服务的数据平面；云实现也可能直接使用 Pod IP 或其他后端机制。'}
}
const faults:Record<Fault,string>={normal:'正常',dns:'DNS 解析失败','no-endpoint':'没有可用端点',policy:'NetworkPolicy 拒绝','one-unready':'Pod-A 未就绪，Pod-B 可用'}
const s=(title:string,note:string,kind:Kind,from:string,to:string,signal:string,metric:string,diagnostic:string,end?:Stage['end']):Stage=>({title,note,kind,from,to,signal,metric,diagnostic,end})
function buildPath(mode:Scenario,fault:Fault):Stage[]{
 const c=contexts[mode],stages:Stage[]=[]
 stages.push(s('发起 DNS 查询',mode==='internal'?'Pod 按 DNS 策略查询普通 Service DNS 记录。此查询只用于获得地址。':'外部客户端向公网 DNS 查询已配置的域名；它不会先访问集群 CoreDNS。','lookup','client','dns',c.name,'DNS 查询 +1',mode==='internal'?'查看 Pod 的 DNS 配置与 CoreDNS 健康、服务名称和命名空间。':'检查域名解析记录、目标地址与解析错误。'))
 if(fault==='dns'){stages.push(s('解析失败，停止 HTTP 发送','本例 DNS 查询失败且没有缓存地址，应用未获得目的地址。没有向 Service 或入口发送本次 HTTP。','blocked','dns','client','DNS error','解析失败 +1 / HTTP 未发出','先核对解析错误，再看 DNS 服务与查询配置，不要先认为 Pod 故障。','fail'));return stages}
 stages.push(s('收到地址',mode==='internal'?'普通 ClusterIP Service 的 DNS 记录返回 Service 地址，不保证后端已经 Ready。':'公网 DNS 返回配置的公网入口地址；不是 Pod 的集群内地址。','lookup','dns','client',c.address,'DNS 成功 +1','比较解析结果与预期 Service 或公网入口地址。'))
 stages.push(s('发送 HTTPS/HTTP 或 TCP 请求',c.entryNote+' DNS 查询已完成，应用数据包不经过 DNS 服务器。','data','client','entry',mode==='internal'?'TCP/HTTP → ClusterIP':'TCP/HTTPS → 公网入口','新连接 +1','核对客户端目标地址、端口与入口可达性。'))
 if(mode==='ingress')stages.push(s('Ingress controller 匹配规则','此示例由已部署的代理 controller 匹配 Host 与 /api，通过 Service ClusterIP 转发；其他 controller 可能直接使用 EndpointSlice。Ingress 对象本身不是一个转发进程。','data','entry','service','Host/path 匹配','规则命中 +1','只读查看 Ingress、控制器、监听端口和匹配的 Service 设置。'))
 else if(mode==='lb')stages.push(s('进入服务的数据平面','本例云 LB 先把连接交给节点上的服务数据平面，不代表每种 LoadBalancer 实现都按此路径。','data','entry','service','LB → 服务数据平面','入口连接 +1','检查外部入口状态、云负载均衡健康和后端类型。'))
 else stages.push(s('ClusterIP 到服务规则','ClusterIP 为稳定虚拟访问入口；本例数据平面按照已同步的 Service 规则处理，不要求独立 Service 代理进程。','data','entry','service','匹配服务地址 / 端口','匹配服务 +1','查看 Service port 与 targetPort、数据平面状态。'))
 stages.push(s('检查可用端点状态','EndpointSlice 控制器记录端点及条件；数据平面通常遵循已同步的就绪后端列表。这里展示配置/控制关系，不是每个请求都调用 API。','control','endpoints','service',fault==='no-endpoint'?'0 个 Ready':fault==='one-unready'?'仅 Pod-B Ready':'Pod-A / Pod-B Ready',fault==='no-endpoint'?'就绪端点 0':fault==='one-unready'?'就绪端点 1':'就绪端点 2','查看 Service selector 与 EndpointSlice 地址、端口及 ready 条件。'))
 if(fault==='no-endpoint'){stages.push(s('无可选后端','没有可用端点，连接或请求失败。可能超时、拒绝或代理返回 503，具体取决于实现。DNS 地址仍正确。','blocked','service','podA','无可用端点','成功后端 = 0','检查 selector 是否匹配 Pod，Pod readiness 以及 EndpointSlice 是否已反映变化。','fail'));return stages}
 const target=fault==='one-unready'?'podB':'podA'
 stages.push(s('向选定 Pod IP 转发',fault==='one-unready'?'就绪状态已同步，本例避开 Pod-A，从余下的 Pod-B 接收新连接。已有连接处理方式依实现而定。':'本例选择 Pod-A。Service 数据平面实现可能使用 kube-proxy 的 iptables、IPVS、nftables 或其他方案，也可能由网络插件提供 eBPF 实现。','data','service',target,fault==='one-unready'?'10.244.2.8:8080':'10.244.1.7:8080','新连接选择 1 个后端','核对选定 Pod IP、端口、节点网络可达性和 CNI 数据平面。'))
 if(fault==='policy'){stages.push(s('NetworkPolicy 拒绝连接','本例示意支持 NetworkPolicy 的网络插件执行策略，目的 Pod 入站未允许该路径的来源；真实策略需考虑源地址是否被转换，也需查看源端出站策略。','blocked','policy',target,'入站未允许','应用收到请求 = 0','检查命名空间与 Pod 标签、Ingress/Egress 策略、网络插件是否支持执行，及实际可见源地址。','fail'));return stages}
 stages.push(s('应用接收并返回响应','Pod 上的应用处理请求并沿网络路径返回，代理、LB 或数据平面是否参与回程取决于连接类型和实现。','data',target,'client','200 OK（模拟）','成功响应 +1','检查目标 Pod 监听端口、应用日志和请求耗时。','ok'))
 return stages
}
export default function K8sNetworkingLearningLab(){
 const [mode,U]=useState<Scenario>('internal'),[fault,F]=useState<Fault>('normal'),[index,I]=useState(0),[guess,G]=useState<'dns'|'entry'|null>(null),[reveal,V]=useState(false)
 const ctx=contexts[mode],path=buildPath(mode,fault),current=path[index],finished=index===path.length-1
 function change(m:Scenario,f:Fault){U(m);F(f);I(0);G(null);V(false)}
 const readyA=fault!=='one-unready'&&fault!=='no-endpoint',readyB=fault!=='no-endpoint'
 const node=(id:string,label:string,sub:string)=><div key={id} data-k8s-net-node={id} data-k8s-net-active={current.to===id||current.from===id?'yes':'no'} className={'k8s-net-lab-node '+(current.to===id||current.from===id?'k8s-net-lab-active':'')}><strong>{label}</strong><small>{sub}</small></div>
 return <section className="k8s-net-lab" data-testid="k8s-networking-lab" aria-label="Kubernetes 网络请求路径实验">
 <div className="k8s-net-lab-head"><small>容器编排 · 网络数据平面</small><h3>请求怎样从服务名称找到一个可用的 Pod？</h3><p>选择内部调用、HTTP 入口或云 LoadBalancer，观察 DNS、Service、EndpointSlice 与 Pod 的实际分工。</p></div>
 <div className="k8s-net-lab-controls"><label>访问场景 <select data-testid="k8s-net-scenario" value={mode} onChange={e=>change(e.target.value as Scenario,fault)}><option value="internal">集群内 Pod 调用</option><option value="ingress">公网 HTTP Ingress</option><option value="lb">公网 LoadBalancer Service</option></select></label><label>注入故障 <select data-testid="k8s-net-fault" value={fault} onChange={e=>change(mode,e.target.value as Fault)}>{(Object.keys(faults) as Fault[]).map(f=><option key={f} value={f}>{faults[f]}</option>)}</select></label><button type="button" data-testid="k8s-net-reset" onClick={()=>change('internal','normal')}>重置实验</button></div>
 <div className="k8s-net-lab-prediction"><strong>小问题：名称解析成功后，HTTP 数据包先发到谁？</strong><div className="k8s-net-lab-controls"><button type="button" data-k8s-net-guess="dns" aria-pressed={guess==='dns'} onClick={()=>{G('dns');V(false)}}>DNS 服务器</button><button type="button" data-k8s-net-guess="entry" aria-pressed={guess==='entry'} onClick={()=>{G('entry');V(false)}}>解析得到的服务 / 入口地址</button><button type="button" data-testid="k8s-net-reveal" disabled={guess===null} onClick={()=>V(true)}>核对</button></div>{reveal&&<p data-testid="k8s-net-feedback">{guess==='entry'?'回答正确。':'DNS 并不代理 HTTP。'} 客户端得到目的地址后，自行建立后续连接。</p>}</div>
 <div className="k8s-net-lab-map"><h4>三种关系不能画成一条串行线</h4><div className="k8s-net-lab-lane"><small>DNS 查询 / 应答（虚线）</small><div className="k8s-net-lab-row">{node('client',ctx.client,'发起请求') }<span className="k8s-net-lab-lookup">⇄</span>{node('dns',ctx.dns,ctx.name)}</div></div>
 <div className="k8s-net-lab-lane"><small>实际连接（实线，从同一客户端出发）</small><div className="k8s-net-lab-row">{node('client',ctx.client,'HTTP / TCP')}<span>→</span>{node('entry',ctx.entry,ctx.address)}<span>→</span>{node('service','Service 数据平面','转发到选中后端')}</div><div className="k8s-net-lab-branches">{node('podA','Pod-A',readyA?'Ready · 10.244.1.7':'NotReady · 不选新连接')}{node('podB','Pod-B',readyB?'Ready · 10.244.2.8':'NotReady · 不选新连接')}</div></div>
 <div className="k8s-net-lab-lane"><small>控制与策略（非请求必经服务器）</small><div className="k8s-net-lab-row">{node('endpoints','EndpointSlice',String(Number(readyA)+Number(readyB))+' 个就绪端点')}<span>⇢</span>{node('service','Service 转发状态','控制器异步同步') }{node('policy','NetworkPolicy',fault==='policy'?'示意拒绝入站':'本例允许')}</div></div></div>
 <div className="k8s-net-lab-controls"><button type="button" data-testid="k8s-net-next" disabled={finished} onClick={()=>I(i=>Math.min(i+1,path.length-1))}>推进一步</button><button type="button" data-testid="k8s-net-prev" disabled={!index} onClick={()=>I(i=>Math.max(0,i-1))}>上一步</button><button type="button" data-testid="k8s-net-finish" disabled={finished} onClick={()=>I(path.length-1)}>完成追踪</button><button type="button" data-testid="k8s-net-replay" onClick={()=>I(0)}>重新播放</button></div>
 <div className="k8s-net-lab-event" data-kind={current.kind} data-result={current.end??'pending'} role="status" aria-live="polite" data-testid="k8s-net-status"><h4>{index+1}/{path.length} · {current.title}</h4><div className="k8s-net-lab-signal" data-testid="k8s-net-signal">{current.kind==='lookup'?'DNS':current.kind==='control'?'控制状态':current.kind==='blocked'?'中断':'数据'} · {current.signal}</div><p>{current.note}</p><p><strong>模拟观测：</strong>{current.metric}</p><p><strong>首个只读检查：</strong>{current.diagnostic}</p></div>
 <ol className="k8s-net-lab-step-list">{path.map((st,i)=><li key={i}><button type="button" data-k8s-net-step={i} aria-current={index===i?'step':undefined} onClick={()=>I(i)}>{i+1}. {st.title}</button></li>)}</ol>
 <details><summary>真实集群还有哪些差异？</summary><p>ClusterIP Service 与 Headless Service 的 DNS 行为不同，后者可以返回后端地址。ClusterIP、LoadBalancer 和 Ingress 不保证每个集群走相同底层实现。CoreDNS 不是数据代理，Service 是稳定访问抽象，EndpointSlice 是控制面上的后端信息，网络插件/数据平面实施路由或转发。没有配置支持的 Ingress controller 时，单独 Ingress 对象不自动建立可工作的入口。</p><p>网络策略是否执行由实际网络插件决定；标准 NetworkPolicy 针对 Pod 连接规则，通常不是 Web URL 防火墙。示例只选择一个新连接，不模拟定时器、NAT 细节、会话保持、滚动更新中的终止端点或真实探测周期。所有地址、状态和指标是教学模型。</p><p>官方参考：<a href="https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/">Service DNS</a> · <a href="https://kubernetes.io/docs/concepts/services-networking/service/">Service</a> · <a href="https://kubernetes.io/docs/concepts/services-networking/ingress/">Ingress</a> · <a href="https://kubernetes.io/docs/concepts/services-networking/network-policies/">NetworkPolicy</a></p></details>
 </section>
}
