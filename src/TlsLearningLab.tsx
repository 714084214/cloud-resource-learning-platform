import React,{useEffect,useState} from 'react';
import './tls-learning-lab.css';

type Scenario='ok'|'hostname'|'expired'|'untrusted'|'protocol';
type Topology='direct'|'http'|'https';
type Frame={title:string;sender:string;kind:'plain'|'secure'|'local'|'blocked';note:string;at:number;state:string};
const names:Record<Scenario,string>={ok:'正常握手',hostname:'域名不匹配',expired:'证书已过期',untrusted:'不受信任证书链',protocol:'无共同协议版本'};
const cert=(s:Scenario)=>({domain:s==='hostname'?'other.example.test':'shop.example.test',expires:s==='expired'?'2026-12-31':'2027-12-31',ca:s==='untrusted'?'未知根 CA':'客户端信任的演示根 CA'});
function frames(s:Scenario):Frame[]{
 const hello:Frame={title:'ClientHello',sender:'客户端 → 服务器',kind:'plain',note:'浏览器提出支持的 TLS 版本、加密参数和客户端公开密钥份额。此普通握手未启用 ECH；ClientHello 并不包含 HTTP 订单数据。',at:0,state:'协商'};
 if(s==='protocol')return [hello,{title:'服务端发现无共同 TLS 版本',sender:'服务器 · 本地判断',kind:'local',note:'模拟客户端只允许 TLS 1.3，服务器仅启用 TLS 1.2，双方无共同版本。未协商出握手密钥。',at:15,state:'协商失败'},{title:'握手告警并终止',sender:'服务器 → 客户端',kind:'blocked',note:'服务端发送协议告警（示例为明文阶段），连接被终止，没有发送业务 HTTP 请求。排查两端版本策略的实际配置。',at:30,state:'失败'}];
 const base:Frame[]=[hello,{title:'ServerHello',sender:'服务器 → 客户端',kind:'plain',note:'服务端选择 TLS 1.3 和兼容参数，返回公开密钥份额。双方使用自己的秘密与对方公开份额分别导出共同的握手密钥；不会把私钥或共享秘密直接传过去。',at:15,state:'协商握手密钥'},{title:'服务端加密握手消息',sender:'服务器 → 客户端',kind:'secure',note:'ServerHello 之后的 EncryptedExtensions、Certificate、CertificateVerify、Finished 进入加密握手。证书提供身份，CertificateVerify 签名证明私钥控制，Finished 绑定握手记录与密钥。',at:30,state:'待验证服务端'}];
 if(s!=='ok'){
 const reasons:Record<string,string>={hostname:'证书 SAN 中的 other.example.test 不匹配访问的 shop.example.test。',expired:'示例客户端时间 2027-01-10，而证书有效期已于 2026-12-31 结束。',untrusted:'示例证书链无法连接到客户端受信任根 CA。'};
 return [...base,{title:'客户端证书校验失败',sender:'客户端 · 本地判断',kind:'local',note:reasons[s]+' 客户端不会接受这个服务器身份。密钥协商完成并不等于身份校验成功。',at:30,state:'身份校验失败'},{title:'客户端终止握手',sender:'客户端 → 服务器',kind:'blocked',note:'示例握手在身份校验阶段中止，发送加密握手阶段告警，不继续发应用数据。定位证书/主机名/有效期/信任链配置；不能把禁用证书验证作为解决办法。',at:30,state:'失败'}];
 }
 return [...base,{title:'验证服务器身份及握手完整性',sender:'客户端 · 本地判断',kind:'local',note:'检查证书链、与请求域名匹配的 SAN、有效期、CertificateVerify 签名和 Finished。系统的信任策略等也可能影响结果；本例校验全部通过。',at:30,state:'验证成功'},{title:'客户端 Finished',sender:'客户端 → 服务器',kind:'secure',note:'客户端以加密握手消息证明握手完整性，服务器在收到并验证后完成其侧握手。TLS 1.3 全握手通常可在客户端等待一个网络往返后发出应用数据，此处不模拟 0-RTT、重试或双向认证。',at:45,state:'双端握手完成'},{title:'发送加密 HTTP 请求',sender:'客户端 → 服务器',kind:'secure',note:'应用数据使用派生的应用流量密钥加密并进行完整性保护。HTTP 方法、路径、请求头和正文属于受保护内容；网络端点和某些握手元数据仍可能可见。',at:45,state:'加密应用传输'},{title:'返回加密响应',sender:'服务器 → 客户端',kind:'secure',note:'响应也使用相应方向的应用流量密钥保护。服务器收到请求后仍需业务鉴权；TLS 成功不证明用户有权限访问订单。',at:60,state:'收到响应'}];
}
const typeLabels={plain:'握手明文 · 公开参数',secure:'TLS 记录 · 加密',local:'端点本地判断 · 不发包',blocked:'失败告警 / 终止'};
const topologyLabels={direct:'直接 HTTPS',http:'ELB 终止 + HTTP 回源',https:'ELB 终止 + HTTPS 回源'};
export default function TlsLearningLab(){
 const [scenario,C]=useState<Scenario>('ok'),[topology,O]=useState<Topology>('direct'),[step,S]=useState(0),[play,P]=useState(false),[answer,A]=useState<string|null>(null);
 const list=frames(scenario),frame=list[step],data=cert(scenario),isFailure=step===list.length-1&&scenario!=='ok';
 const right=topology==='direct'?'应用 HTTPS 端点':'ELB HTTPS 监听器';
 useEffect(()=>{if(!play)return;if(step>=list.length-1){P(false);return}const timer=setTimeout(()=>S(v=>v+1),950);return()=>clearTimeout(timer)},[play,step,list.length]);
 function choose(s:Scenario){C(s);S(0);P(false);A(null)}
 function chooseTopology(v:Topology){O(v);S(0);P(false)}
 function reset(){choose('ok');O('direct')}
 return <section className="tls-lab" data-testid="tls-lab" aria-label="TLS 1.3 握手原理实验">
 <div className="tls-lab-head"><span>网络安全 · TLS 1.3</span><h3>浏览器为什么先验证证书，才发送订单？</h3><p>跟随 ClientHello、ServerHello、加密握手、证书验证及应用数据。假设 TCP 已建立，使用普通 TLS 1.3 服务器认证全握手（无恢复、无 ECH），不连接外部站点。</p></div>
 <div className="tls-lab-picks" aria-label="选择连接拓扑">{(Object.keys(topologyLabels) as Topology[]).map(t=><button key={t} type="button" data-testid={'tls-topology-'+t} aria-pressed={topology===t} onClick={()=>chooseTopology(t)}>{topologyLabels[t]}</button>)}</div>
 <div className="tls-lab-picks" aria-label="选择握手情境">{(Object.keys(names) as Scenario[]).map(t=><button key={t} type="button" data-testid={'tls-scenario-'+t} aria-pressed={scenario===t} onClick={()=>choose(t)}>{names[t]}</button>)}</div>
 <div className="tls-lab-board" data-testid="tls-frame" data-step={step} data-kind={frame.kind}>
 <div className="tls-lab-actors"><div><strong>客户端</strong><small>shop.example.test</small></div><div><strong>{right}</strong><small>示例 TLS 端点</small></div></div>
 <div className={'tls-lab-track tls-lab-'+frame.kind+(frame.sender.startsWith('服务器')?' tls-lab-reverse':'')} aria-hidden="true"><div className="tls-lab-wave"/><i key={scenario+step+topology}/></div>
 <div className="tls-lab-framecopy"><span>{frame.sender} · {typeLabels[frame.kind]}</span><h4 data-testid="tls-title">{frame.title}</h4><p>{frame.note}</p><b data-testid="tls-state">{frame.state}</b></div>
 <div className="tls-lab-kpis"><div><span>阶段</span><strong>{step+1}/{list.length}</strong></div><div><span>演示时间轴</span><strong>{frame.at} ms</strong></div><div><span>本次终态</span><strong data-testid="tls-result">{isFailure?'失败':scenario==='ok'&&step===list.length-1?'成功':'进行中'}</strong></div></div>
 <p>教学假设网络单程 15 ms、处理时间忽略，时间轴不含 DNS/TCP。图示 30 ms 为客户端收到服务端完整握手飞行的往返时间；服务端收到客户端 Finished 为 45 ms。真实握手时延需分别明确端点、测量边界和采样。</p>
 </div>
 <div className="tls-lab-picks"><button type="button" data-testid="tls-prev" disabled={!step} onClick={()=>{P(false);S(v=>Math.max(0,v-1))}}>上一步</button><button type="button" data-testid="tls-next" disabled={step===list.length-1} onClick={()=>{P(false);S(v=>Math.min(list.length-1,v+1))}}>下一步</button><button type="button" data-testid="tls-play" disabled={step===list.length-1} onClick={()=>P(v=>!v)}>{play?'暂停':'自动播放'}</button><button type="button" data-testid="tls-reset" onClick={reset}>全部重置</button></div>
 <div className="tls-lab-grid"><section className="tls-lab-card"><h4>证书检查 · 教学数据</h4><p>这里显示端点证书的虚构字段（不是说这些字段在网络上一定以明文传输）。客户端访问 shop.example.test，模拟日期 2027-01-10。</p>
 <div className="tls-lab-cert"><div><span>证书 SAN 域名</span><strong data-testid="tls-cert-domain">{data.domain}</strong><small>{scenario==='hostname'?'✕ 不匹配':'✓ 匹配'}</small></div><div><span>有效期结束日</span><strong data-testid="tls-cert-expiry">{data.expires}</strong><small>{scenario==='expired'?'✕ 已过期':'✓ 有效'}</small></div><div><span>信任链</span><strong>{data.ca}</strong><small>{scenario==='untrusted'?'✕ 无受信任路径':'✓ 受信任'}</small></div><div><span>协商版本</span><strong>{scenario==='protocol'?'客户端 1.3 / 服务端仅 1.2':'共同 TLS 1.3'}</strong><small>{scenario==='protocol'?'✕ 不兼容':'✓ 兼容'}</small></div></div><p>链签名、域名、时间、协议及密钥证明均是检查环节；浏览器也可能要求其他策略。遇到异常应核对监听器、证书链/名称/有效期、客户端信任策略与实际日志，而不是绕过验证。</p></section>
 <section className="tls-lab-card"><h4>TLS 终止 vs 回源 TLS</h4><div className="tls-lab-topomap" data-testid="tls-topomap" data-topology={topology}><strong>浏览器</strong><span className="tls-lab-sec">HTTPS · 会话 A</span><strong>{topology==='direct'?'应用': 'ELB'}</strong>{topology!=='direct'&&<><span className={topology==='https'?'tls-lab-sec':'tls-lab-clear'} data-testid="tls-upstream">{topology==='https'?'HTTPS · 独立会话 B':'HTTP · 无 TLS'}</span><strong>后端服务</strong></>}</div><p>{topology==='direct'?'连接直接结束于应用端点。本示例仅演示此 TLS 会话。':topology==='http'?'ELB 使用前端证书终止并解密会话 A，再通过 HTTP 转发到后端。公网客户端显示 HTTPS 不代表回源同样加密。':'ELB 终止前端会话 A，作为独立连接客户端发起后端 TLS 会话 B。前端证书/密钥与后端不共享会话，后端验证策略取决于产品；例如 AWS ALB 对 HTTPS 目标证书有特定验证行为。'}</p><p>本次握手模拟只演示会话 A；独立回源链路未逐帧模拟。TCP 透传和代理终止是不同入口设计。</p></section></div>
 <div className="tls-lab-card"><h4>监控与读证据</h4><div className="tls-lab-kpis"><div><span>模拟客户端完成时延</span><strong data-testid="tls-latency">{scenario==='ok'&&step>=4?'30 ms':'—'}</strong></div><div><span>教学握手失败 / 次尝试</span><strong data-testid="tls-failure">{isFailure?'1 / 1':scenario==='ok'&&step>=4?'0 / 1':'—'}</strong></div></div><p>读检查：浏览器或 TLS 客户端的错误类型、监听器证书与有效期、SNI/域名、协议版本安全策略、服务端协商日志。高握手时延可能来自网络 RTT、服务负载或证书链大小等，先区分 TCP 连通、TLS 协商、应用响应；统计指标口径以厂商为准。</p></div>
 <section className="tls-lab-quiz"><h4>练习：浏览器 HTTPS 到 ELB，ELB 用 HTTP 回源。后端链路是否受 TLS 保护？</h4><div className="tls-lab-picks">{[['yes','受保护'],['no','不受 TLS 保护'],['same','与前端同一个密钥']].map(([id,label])=><button type="button" key={id} data-testid={'tls-quiz-'+id} aria-pressed={answer===id} onClick={()=>A(id)}>{label}</button>)}</div><p aria-live="polite" data-testid="tls-feedback">{answer===null?'请选择。':answer==='no'?'正确。会话 A 在 ELB 终止，HTTP 回源没有 TLS；如果配置独立 HTTPS 回源，才存在会话 B。':'前端 TLS 不会自动延伸到独立后端连接。'}</p></section>
 <details className="tls-lab-note"><summary>官方依据与模型范围</summary><p>图不模拟真实密码学、完整证书校验、HelloRetryRequest、PSK、会话恢复、0-RTT、客户端证书或所有 TLS 告警。没有发送数据包、访问证书服务、设置安全策略或读取私钥。</p><a href="https://www.rfc-editor.org/rfc/rfc8446.html" target="_blank" rel="noreferrer">RFC 8446 · TLS 1.3</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Transport_Layer_Security" target="_blank" rel="noreferrer">MDN TLS</a> · <a href="https://docs.aws.amazon.com/elasticloadbalancing/latest/application/create-https-listener.html" target="_blank" rel="noreferrer">AWS HTTPS 监听器</a> · <a href="https://docs.aws.amazon.com/elasticloadbalancing/latest/application/load-balancer-target-groups.html" target="_blank" rel="noreferrer">目标组配置</a></details>
 </section>
}
