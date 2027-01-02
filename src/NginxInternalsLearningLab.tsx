import {useEffect,useId,useRef,useState} from 'react'
import './nginx-internals-learning-lab.css'

type Route={path:string,match:string,mode:'static'|'proxy'|'return',target:string}
type Fault='none'|'refused'|'timeout'
type NodeId='browser'|'socket'|'worker'|'local'|'upstream'
type Connection={id:'A'|'B'|'C',state:string,phase:'ready'|'busy'|'waiting'|'idle'|'done'|'error',description:string}
type Frame={title:string,caption:string,active:string[],edge?:[NodeId,NodeId],signal?:string,connections:Connection[],status:string,time:string,log:string}
const rules=[
 {match:'= /healthz',path:'/healthz',mode:'return',target:'return 200'},
 {match:'/api/orders/',path:'/api/orders/',mode:'proxy',target:'订单服务 · :8080'},
 {match:'/api/',path:'/api/',mode:'proxy',target:'通用 API · :8081'},
 {match:'/static/',path:'/static/',mode:'static',target:'静态目录'},
 {match:'/',path:'/',mode:'static',target:'网站目录'}
] as const
export function matchToyLocation(uri:string):Route{
 // Only literal normalized paths in this model; regular expressions, rewrite,
 // variable proxy_pass and nested locations intentionally excluded.
 const path=uri.split('?')[0]
 const exact=rules.find(rule=>rule.match.startsWith('= ')&&rule.path===path)
 const prefix=rules.filter(rule=>!rule.match.startsWith('= ')&&path.startsWith(rule.path)).sort((a,b)=>b.path.length-a.path.length)[0]
 const matched=exact||prefix||rules[rules.length-1]
 return {path,match:matched.match,mode:matched.mode,target:matched.target}
}
const conn=(id:Connection['id'],state:string,phase:Connection['phase'],description:string):Connection=>({id,state,phase,description})
const otherReady=conn('B','可读事件','ready','GET /static/logo.svg 已到达')
const otherDone=conn('B','已响应','done','worker 处理 B 的静态请求，未等待 A')
const idle=conn('C','Keepalive 空闲','idle','客户端连接保留，等待下一个请求')
const defaultLog='请求尚未结束，access log 未生成'
export function buildNginxFrames(uri:string,fault:Fault,reuse:boolean):Frame[]{
 const route=matchToyLocation(uri),proxy=route.mode==='proxy'
 const upstreamFault=proxy?fault:'none'
 const useReuse=proxy&&reuse&&upstreamFault!=='refused'
 const start=conn('A','等待接收','ready','选中的 HTTP/1.1 请求')
 const read=conn('A','已可读','ready','请求头已进入 socket 接收缓冲区')
 const parse=conn('A','解析与路由','busy','worker 正在执行当前短任务')
 const waiting=conn('A','等待上游 I/O','waiting','仍保留连接与请求状态，不占用专属线程')
 const served=conn('A','完成后空闲','idle','响应已发送，可复用客户端连接')
 const failed=conn('A','请求失败','error','此请求失败；连接处置由协议和配置决定')
 const common=(a:Connection,b=otherReady)=>[a,b,idle]
 const frames:Frame[]=[
  {title:'Master 准备监听与 Worker',caption:'回看启动时的控制过程：Master 读取配置，建立监听 socket 并管理 worker。真正处理请求的是 worker。下面三条连接是随后运行期间的状态快照，本模型展示一个 worker；实际可有多个 worker 进程。',active:['master','worker','socket'],connections:[start,otherReady,idle],status:'未响应',time:'—',log:'配置生效，监听 :80（教学简化）'},
  {title:'OS 网络栈接收连接',caption:'客户端（可能是 ELB）与 Nginx 的监听端建立 TCP 连接；内核维护连接和 socket 缓冲。worker 响应可读事件并 accept 新连接，具体监听策略依系统和配置。',active:['browser','socket','worker'],edge:['browser','socket'],signal:'TCP / HTTP 字节',connections:common(read),status:'未响应',time:'—',log:defaultLog},
  {title:'事件循环接收并解析 HTTP',caption:'一个 worker 可以用 OS 事件通知（如 Linux epoll）管理很多连接。读取请求行、headers 后进入 HTTP 请求处理，而非给每个请求新建线程。',active:['socket','worker'],edge:['socket','worker'],signal:'可读通知 + 请求数据',connections:common(parse),status:'未响应',time:'—',log:defaultLog},
  {title:'选择 location：'+route.match,caption:'根据已选 server 中的 URI 匹配规则决定处理方式。这里仅模拟精确匹配优先、否则最长普通前缀；真实规则还有 ^~、正则、嵌套、内部重定向等。',active:['worker'],connections:common(parse),status:'未响应',time:'—',log:route.path+' → '+route.target}
 ]
 if(proxy){
  frames.push({title:useReuse?'复用空闲上游连接':'建立独立上游连接',caption:useReuse?'本模型假设存在可复用的空闲上游 HTTP 连接，worker 从自己的缓存中取用；这是和客户端 keepalive 不同的连接。':'worker 为反向代理请求建立到上游的独立连接。实际可按版本、协议、配置和空闲连接状态选择复用。',active:['worker','upstream'],edge:['worker','upstream'],signal:useReuse?'复用 socket + HTTP 请求':'连接尝试 / HTTP 转发',connections:common(waiting),status:'未响应',time:'等待中',log:defaultLog})
  if(upstreamFault==='refused'){
    frames.push({title:'连接被拒绝：无需等待完整超时',caption:'本例上游没有进程监听目标端口，连接立即被拒绝。没有其他可重试目标，Nginx 返回 502 Bad Gateway。502 也可能由异常上游响应、提前断开等触发，须结合日志定位。',active:['worker','upstream'],edge:['worker','upstream'],signal:'连接被拒绝',connections:common(failed),status:'502',time:'—',log:'示例 error log：connect() failed (Connection refused) while connecting to upstream'})
  }else{
    frames.push({title:'A 等上游时，Worker 继续响应 B',caption:'A 正在等待上游返回，不是让整个 worker 阻塞。B 的 socket 已可读，worker 继续处理 B 的静态请求；C 是空闲 keepalive。这里省略了事件调度和发送细节。',active:['worker','local'],edge:['worker','local'],signal:'B 的静态文件',connections:common(waiting,otherDone),status:'未响应',time:'等待中',log:defaultLog})
    if(upstreamFault==='timeout'){
      frames.push({title:'上游无响应达到读超时',caption:'上游已连接但迟迟未发送响应头，超过本例 2 秒的读超时。proxy_read_timeout 是两次读操作间隔，不是完整响应总时长。本例无重试且尚未发送响应头，返回 504 Gateway Timeout。',active:['worker','upstream'],edge:['worker','upstream'],signal:'等待超时，无响应头',connections:common(failed,otherDone),status:'504',time:'2.000 s',log:'示例 error log：upstream timed out while reading response header from upstream'})
    }else{
      frames.push({title:'上游可读，接收响应',caption:'worker 收到新可读事件，读取并解析上游 HTTP 响应，按代理配置缓冲或转发。等待期间其他连接仍可被处理。',active:['upstream','worker'],edge:['upstream','worker'],signal:'200 + JSON',connections:common(conn('A','发送响应','busy','准备向客户端返回'),otherDone),status:'200',time:'0.085 s',log:defaultLog})
    }
  }
 }else{
  frames.push({title:route.mode==='return'?'本地直接返回健康结果':'读取并发送静态内容',caption:(route.mode==='return'?'本例命中精确 /healthz，直接生成 200，无须访问业务上游。':'worker 按 root 等配置定位文件，借助 OS 文件缓存/文件 I/O 和发送机制返回内容。真实磁盘 I/O 或阻塞模块仍可能阻塞 worker，事件模型并不保证任何操作都非阻塞。')+(fault!=='none'?' 当前注入的是业务上游故障，而该路径不访问上游，因此不受该故障直接影响。':''),active:route.mode==='return'?['worker']:['worker','local'],edge:route.mode==='static'?['local','worker']:undefined,signal:route.mode==='static'?'静态文件内容':undefined,connections:common(conn('A','发送响应','busy','本地处理完成')),status:'200',time:'—',log:defaultLog})
 }
 const status=upstreamFault==='refused'?'502':upstreamFault==='timeout'?'504':'200'
 frames.push({title:status==='200'?'响应完成，连接可空闲复用':'将网关错误返回客户端',caption:status==='200'?'本例客户端 HTTP/1.1 连接启用 keepalive，响应后可以空闲等待下一条请求。空闲连接仍占用文件描述符等资源，但一般不持续占用 CPU。上游连接是否复用是另一组配置。':'本例 Nginx 生成错误响应，客户端拿到 '+status+'。已有重试、上游错误页、提前输出响应头等条件可能改变最终表现。',active:['worker','socket','browser'],edge:['worker','browser'],signal:status+' HTTP 响应',connections:common(status==='200'?served:failed,upstreamFault==='refused'||!proxy?otherReady:otherDone),status,time:proxy?(upstreamFault==='refused'?'—':upstreamFault==='timeout'?'2.000 s':'0.085 s'):'—',log:`示意 access log：GET ${route.path} → ${status}；upstream_response_time=${proxy?(upstreamFault==='refused'?'-':upstreamFault==='timeout'?'2.000':'0.085'):'-'}`})
 return frames
}

const routes=['/api/orders/42','/api/profile','/static/logo.svg','/healthz','/']
const nodeLabels:Record<NodeId,{title:string,sub:string,icon:string}>={browser:{title:'客户端',sub:'TCP / HTTP',icon:'▣'},socket:{title:'OS 网络栈',sub:'listen / accept',icon:'◉'},worker:{title:'Worker',sub:'事件循环',icon:'⚙'},local:{title:'本地文件 / return',sub:'静态或直接响应',icon:'▤'},upstream:{title:'业务上游',sub:'独立连接',icon:'▥'}}
const phases={ready:'就绪',busy:'处理中',waiting:'I/O 等待',idle:'空闲',done:'完成',error:'失败'}
function NginxDiagram({frame,playing,speed}:{frame:Frame,playing:boolean,speed:number}){
 const nodes:NodeId[]=['browser','socket','worker','local','upstream']
 const ref=useRef<HTMLDivElement>(null),[narrow,setNarrow]=useState(false)
 useEffect(()=>{const el=ref.current;if(!el)return;const update=()=>setNarrow(el.clientWidth<500);update();if(typeof ResizeObserver==='undefined'){window.addEventListener('resize',update);return()=>window.removeEventListener('resize',update)}const observer=new ResizeObserver(update);observer.observe(el);return()=>observer.disconnect()},[])
 const positions:Record<NodeId,[number,number]>=narrow?{browser:[70,50],socket:[236,50],worker:[154,137],local:[70,236],upstream:[236,236]}:{browser:[61,70],socket:[205,70],worker:[349,70],local:[493,36],upstream:[493,125]}
 const uid=useId().replace(/[^a-zA-Z0-9_-]/g,'')
 const edges:[NodeId,NodeId][]=[['browser','socket'],['socket','worker'],['worker','local'],['worker','upstream']]
 const path=(from:NodeId,to:NodeId)=>{
  const [ax,ay]=positions[from],[bx,by]=positions[to],dx=bx-ax,dy=by-ay,ratio=1/Math.max(Math.abs(dx)/44,Math.abs(dy)/28)
  if(from==='worker'&&to==='browser'){const [sx,sy]=positions.socket;return `M ${ax} ${ay} L ${sx} ${sy} L ${bx} ${by}`}
  return `M ${ax+dx*ratio} ${ay+dy*ratio} L ${bx-dx*ratio} ${by-dy*ratio}`
 }
 const blocked=frame.edge?.[1]==='upstream'&&(frame.status==='502'||frame.status==='504')
 return <div className="ngx-graph-wrap" ref={ref}><svg className="ngx-graph" viewBox={narrow?"0 0 306 303":"0 0 554 190"} role="img" aria-label={'当前阶段：'+frame.title}>
  <defs><marker id={uid+'-arrow'} markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto"><path d="M 0 0 L 7 3.5 L 0 7 Z" fill="#138da0"/></marker></defs>
  {edges.map(([a,b])=><path key={a+b} d={path(a,b)} stroke="#b3c8cf" strokeWidth="2" strokeDasharray="4 4" fill="none"/>)}
  {frame.edge&&<g><path d={path(...frame.edge)} stroke={blocked?"#c23d51":"#138da0"} strokeWidth="3.5" strokeDasharray={blocked?"5 4":undefined} markerEnd={blocked?undefined:`url(#${uid}-arrow)`} fill="none"/>{playing&&<circle r="6" stroke="#fff" strokeWidth="2" fill={blocked?"#c23d51":"#0b9c9c"} data-testid="ngx-packet"><animateMotion path={path(...frame.edge)} dur={`${1.4/speed}s`} repeatCount="indefinite" calcMode="linear" keyPoints={blocked?"0;0.5;0.5":undefined} keyTimes={blocked?"0;0.65;1":undefined}/></circle>}</g>}
  {nodes.map(node=>{const [x,y]=positions[node];const active=frame.active.includes(node);return <g key={node} transform={`translate(${x} ${y})`} data-ngx-node={node} data-active={active}>
   <rect x="-43" y="-27" width="86" height="54" rx={node==='socket'?25:node==='worker'?9:5} fill={active?'#e0f5f2':'#f6f9fa'} stroke={active?'#128778':'#c5d5dc'} strokeWidth={active?2.2:1}/>
   <text y="-9" fontSize="21" textAnchor="middle" fill={active?'#137768':'#6b8a97'}>{nodeLabels[node].icon}</text>
   <text y="11" fontSize="11" textAnchor="middle" fontWeight="700" fill="#253e4a">{node==='local'?'文件 / return':nodeLabels[node].title}</text>
   <text y="22" fontSize="9" textAnchor="middle" fill="#56747e">{nodeLabels[node].sub}</text>
  </g>})}
  <text x={narrow?153:277} y={narrow?290:179} fontSize="12" textAnchor="middle" fill="#40636d">{frame.signal||'控制与状态变化，本步不传输数据'}</text>
 </svg></div>
}

export default function NginxInternalsLearningLab(){
 const [uri,setUri]=useState(routes[0]),[fault,setFault]=useState<Fault>('none'),[reuse,setReuse]=useState(false),[step,setStep]=useState(0),[playing,setPlaying]=useState(false),[speed,setSpeed]=useState(1),[reduced,setReduced]=useState(false)
 const frames=buildNginxFrames(uri,fault,reuse),frame=frames[Math.min(step,frames.length-1)],route=matchToyLocation(uri)
 useEffect(()=>{if(typeof window.matchMedia!=='function')return;const m=window.matchMedia('(prefers-reduced-motion: reduce)');const update=()=>setReduced(m.matches);update();m.addEventListener?.('change',update);return()=>m.removeEventListener?.('change',update)},[])
 useEffect(()=>{if(!playing)return;const timer=window.setTimeout(()=>{if(step>=frames.length-1)setPlaying(false);else setStep(s=>s+1)},2600/speed);return()=>window.clearTimeout(timer)},[step,playing,speed,frames.length])
 const go=(n:number)=>{setPlaying(false);setStep(Math.max(0,Math.min(frames.length-1,n)))}
 const reset=()=>{setStep(0);setPlaying(false)}
 const play=()=>{if(playing){setPlaying(false);return}if(step>=frames.length-1)setStep(0);setPlaying(true)}
 const finalFault=route.mode==='proxy'?fault:'none'
 return <section className="ngx-lab" data-testid="ngx-lab">
  <header className="ngx-hero"><span>应用层网络 · 机制实验</span><h2>Nginx 内部：一个 Worker 怎样服务多个请求？</h2><p>从连接进入内核，到事件循环、location 匹配、静态文件和上游代理。选择请求与故障，观察 A、B、C 三条连接的真实角色差异。全部为教学模型。</p></header>
  <div className="ngx-inputs"><label>选中请求 A<select data-testid="ngx-route" value={uri} onChange={e=>{setUri(e.target.value);reset()}}>{routes.map(r=><option key={r}>{r}</option>)}</select></label>
    <label>上游实验<select data-testid="ngx-fault" value={fault} onChange={e=>{setFault(e.target.value as Fault);reset()}}><option value="none">正常返回 200</option><option value="refused">连接拒绝 → 502</option><option value="timeout">连接后读超时 → 504</option></select></label>
    <label className="ngx-reuse"><input data-testid="ngx-reuse" type="checkbox" checked={reuse} disabled={route.mode!=='proxy'||fault==='refused'} onChange={e=>{setReuse(e.target.checked);reset()}}/>假设可复用空闲上游连接</label></div>
  <div className="ngx-rule" data-testid="ngx-match"><b>location {route.match}</b><span>{route.target}</span><em>{route.mode==='proxy'?'反向代理':route.mode==='static'?'静态内容':'本地直接返回'}</em></div>
  <div className="ngx-stage" data-testid="ngx-frame" data-step={step}>
   <div className="ngx-master" data-active={frame.active.includes('master')}><b>Master 进程</b><span>读取配置 · 监听 socket · 管理 worker 生命周期</span><i aria-hidden="true">↓</i><strong>Worker 进程：处理实际请求</strong></div>
   <div className="ngx-frame-title"><span>{step+1} / {frames.length}</span><h3 aria-live="polite">{frame.title}</h3></div>
   <NginxDiagram frame={frame} playing={playing&&!reduced} speed={speed}/>
   <div className="ngx-controls"><button data-testid="ngx-prev" disabled={!step} onClick={()=>go(step-1)} type="button">← 上一步</button><button data-testid="ngx-play" className="ngx-primary" onClick={play} type="button">{playing?'Ⅱ 暂停':'▶ 播放'}</button><button data-testid="ngx-next" disabled={step===frames.length-1} onClick={()=>go(step+1)} type="button">下一步 →</button><button data-testid="ngx-reset" onClick={reset} type="button">重置</button><label>速度 <select data-testid="ngx-speed" value={speed} onChange={e=>setSpeed(+e.target.value)}><option value=".5">0.5×</option><option value="1">1×</option><option value="2">2×</option></select></label></div>
   <p className="ngx-caption">{frame.caption}</p>
   <div className="ngx-timeline" role="group" aria-label="动画步骤">{frames.map((f,i)=><button data-testid={'ngx-step-'+i} aria-current={step===i?'step':undefined} key={i} onClick={()=>go(i)} type="button"><b>{i+1}</b><small>{f.title}</small></button>)}</div>
  </div>
  <div className="ngx-loop"><div className="ngx-section-title"><h3>一个 Worker · 三条连接</h3><span>不是三个 Worker，也不是三个专属线程</span></div><div className="ngx-connections">{frame.connections.map(c=><article key={c.id} data-testid={'ngx-connection-'+c.id} data-phase={c.phase}><b>{c.id}</b><div><strong>{c.state}</strong><small>{c.description}</small></div><em>{phases[c.phase]}</em></article>)}</div><p>示意事件循环：监听就绪事件 → 执行短任务 → 保存连接状态 → 继续处理其他就绪事件。实际调度不保证严格先来先服务；阻塞 I/O、CPU 密集或第三方模块可能拖慢同一 worker。</p></div>
  <div className="ngx-metrics"><article><span>示意客户端连接数</span><strong>3</strong><p>A/B/C 在本模型中保持追踪。真实连接计数不等于请求数或线程数。</p></article><article><span>HTTP status</span><strong data-testid="ngx-status" data-error={frame.status==='502'||frame.status==='504'}>{frame.status}</strong><p>当前 A 的响应码；5xx 统计要结合日志与时间段。</p></article><article><span>upstream_response_time</span><strong data-testid="ngx-upstream-time">{frame.time}</strong><p>上游响应耗时（秒，示意）。非代理路径无上游；真实值与代理尝试有关。</p></article></div>
  <section className="ngx-log"><h3>日志 / 只读诊断</h3><code data-testid="ngx-log">{frame.log}</code><p>{finalFault==='refused'?'连接拒绝：先核对 error log、配置中的 upstream 地址与端口，再确认上游监听、进程状态和网络路径。定位后恢复正确监听或目标；不要只提高超时。':finalFault==='timeout'?'读超时：先区分 connect 与 read 阶段，再对照上游耗时、队列、CPU、数据库等证据。优先恢复慢的依赖或容量；超时调整需结合请求预算、重试与并发风险。':'正常链路：对照 access log 的 status、request_time、upstream_connect_time、upstream_response_time 与上游日志。高连接数不一定高 CPU；读写等待、fd、worker_connections 和上游连接都要结合观察。'}</p><small>不执行任何配置或真实请求；数据仅为演示。</small></section>
  <details className="ngx-details" open><summary>关键词与相似资源：ELB ≠ Nginx</summary><div className="ngx-compare" data-testid="ngx-elb-compare"><article><h4>ELB · 云托管负载均衡</h4><p>通常负责入口监听、目标组、健康检查和跨实例分流；四层/七层能力依产品。</p></article><span aria-hidden="true">→</span><article><h4>Nginx · 实例内软件</h4><p>处理应用层连接、HTTP 规则、静态文件、反向代理，也可做负载均衡与 TLS；健康检查取决于版本和配置。</p></article></div><p><b>常见组合：</b>用户 → ELB → 某台 ECS 的 Nginx → 本地或其他应用。两者功能有重叠，不必总是同时使用；ELB 也可能直接连业务应用，Nginx 也可独立作为入口。</p>
   <dl><dt>socket / accept</dt><dd>内核中的连接端点；accept 接受已建立的新连接，Worker 再读写。</dd><dt>事件循环 / epoll</dt><dd>OS 通知就绪的连接；worker 处理短任务，维护多连接状态，不是所有操作都异步。</dd><dt>location / upstream</dt><dd>按 URI 规则选择处理逻辑；upstream 是代理的后端服务或后端组。</dd><dt>Keepalive / timeout</dt><dd>客户端持久连接与上游连接缓存彼此独立；空闲连接超时和上游读超时并非一回事。具体默认值会随版本和配置变化。</dd><dt>502 / 504</dt><dd>502 表示网关收到无效上游响应或代理失败等；504 表示网关等待上游超时。先看具体错误而非仅看状态码。</dd></dl>
   <p className="ngx-sources">官方资料：<a href="https://nginx.org/en/docs/beginners_guide.html" target="_blank" rel="noreferrer">进程与代理</a> · <a href="https://nginx.org/en/docs/http/ngx_http_core_module.html#location" target="_blank" rel="noreferrer">location</a> · <a href="https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_read_timeout" target="_blank" rel="noreferrer">代理超时</a> · <a href="https://nginx.org/en/docs/http/ngx_http_upstream_module.html#keepalive" target="_blank" rel="noreferrer">连接复用</a> · <a href="https://nginx.org/en/docs/http/ngx_http_log_module.html" target="_blank" rel="noreferrer">日志</a></p>
  </details>
 </section>
}
