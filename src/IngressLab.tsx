import React,{useState} from 'react';
import Glyph from './Glyph';
type Path='direct'|'hit'|'miss';
type Node={id:string;title:string;note:string;link?:string;tls?:boolean};
export default function IngressLab({onPick}:{onPick:(id:string)=>void}){
const [path,P]=useState<Path>('direct'),[waf,W]=useState(false),[blocked,B]=useState(false),[active,A]=useState('dns');
const origin=path!=='hit',stop=origin&&waf&&blocked;
const host=path==='direct'?(waf?'WAF 公网代理地址':'ELB 绑定的 EIP'):'CDN 边缘节点地址';
const dnsNote='浏览器（经递归解析器）查询域名，最终得到 '+host+'。可能有 CNAME 与缓存；DNS 查询结束后，才另外建立 HTTP(S) 连接。DNS 不转发网页请求。';
const nodes:Node[]=[{id:'browser',title:'浏览器',note:'用解析结果建立 HTTPS 连接，发送示例静态图片 GET 请求。',link:'user'}];
if(path!=='direct')nodes.push({id:'cdn',title:'CDN 边缘',note:path==='hit'?'边缘终止客户端 TLS；缓存中的静态图片仍有效，直接回响应，不访问源站。':'边缘终止客户端 TLS；缓存未找到对象，需要向配置的源站发起另一条 HTTPS 请求。',link:'cdn',tls:true});
if(origin&&waf)nodes.push({id:'waf',title:'源站代理型 WAF',note:stop?'示例规则拒绝请求，例如返回 403；不再访问后端。':'代理解密本段 HTTPS 请求，检查 HTTP 内容，然后通过新的 HTTPS 连接转发至源站。此图只表示一种独立代理部署。',link:'waf',tls:true});
if(origin&&!stop)nodes.push({id:'eip',title:'EIP / 公网 IP',note:'提供云上入口公网地址，示例绑定 ELB；本身不是 HTTP 代理，不终止 TLS、不提供负载均衡。',link:'eip'},{id:'elb',title:'ELB HTTPS 监听器',note:'终止到达此入口的 TLS 会话，选择健康后端。本例后端使用内网 HTTP；也可按配置重新加密为 HTTPS，或使用四层透传模式。',link:'elb',tls:true},{id:'ecs',title:'ECS / Web 服务',note:'接收本例的内网 HTTP 请求，生成图片响应，沿已有连接返回；DNS 不在响应路径。',link:'ecs1'});
const current=nodes.find(n=>n.id===active);
const setPath=(p:Path)=>{P(p);A('dns')};const reset=()=>{P('direct');W(false);B(false);A('dns')};
return <section className="panel lab-anchor ingress-lab" id="lab-ingress-path" tabIndex={-1} aria-labelledby="ingress-heading"><div className="eyebrow">PUBLIC INGRESS · 条件链路</div><h2 id="ingress-heading">同一个域名，为什么请求链路不同？</h2><p>虚构静态图片访问示例。按配置切换入口路径，点击实际出现的资源观察职责。</p>
<div className="pills" role="group" aria-label="入口类型">{[['direct','直连源站'],['hit','CDN 命中'],['miss','CDN 未命中']].map(([id,label])=><button key={id} data-ingress-path={id} aria-pressed={path===id} onClick={()=>setPath(id as Path)}>{label}</button>)}</div>
<div className="pills" role="group" aria-label="源站代理配置"><button data-ingress-waf aria-pressed={waf} onClick={()=>{W(!waf);B(false);A('dns')}}>{waf?'✓ 源站 WAF 已配置':'配置源站代理型 WAF'}</button>{waf&&<button data-ingress-block disabled={!origin} aria-pressed={blocked} onClick={()=>{B(!blocked);A('dns')}}>{blocked?'规则：拦截':'规则：放行'}</button>}</div>
{!origin&&waf&&<p className="obs-caption">本示例 WAF 部署在源站：CDN 命中不会访问它。如果 WAF 位于 CDN 边缘或与其他产品集成，检查时机可能不同。</p>}
<div className="ingress-phase"><div className="eyebrow">① DNS 查询 · 不是业务转发</div><button className="ingress-lookup" data-ingress-dns aria-pressed={active==='dns'} onClick={()=>{A('dns');onPick('dns')}}><Glyph id="dns"/><span><b>浏览器 ⇄ DNS</b><small>返回 {host}</small></span></button></div>
<div className="ingress-phase"><div className="eyebrow">② HTTP(S) 请求 · 本次实际路径</div><div className="ingress-chain">{nodes.map((n,i)=><React.Fragment key={n.id}>{i>0&&<span aria-hidden="true" className="ingress-arrow">{n.id==='ecs'?'↓ 内网 HTTP':n.id==='elb'?'↓ EIP 绑定入口（不是独立代理）':'↓ '+(nodes[i-1].id==='cdn'||nodes[i-1].id==='waf'?'独立 HTTPS 连接':'HTTPS')}</span>}<button data-ingress-node={n.id} aria-pressed={active===n.id} onClick={()=>{A(n.id);if(n.link)onPick(n.link)}}><Glyph id={n.link||'user'}/><span><b>{n.title}</b>{n.tls&&<small>本段 TLS 终止</small>}</span></button></React.Fragment>)}</div></div>
<div className={'event '+(stop?'warning':'ok')} data-ingress-outcome={stop?'blocked':path==='hit'?'cached':'origin'} aria-live="polite"><b>{stop?'WAF 拦截 · 不回源后端':path==='hit'?'边缘直接响应 · 不访问源站':'源站处理 · 返回响应'}</b><p>{active==='dns'||!current?dnsNote:current.note}</p></div><p className="obs-caption">这里只展示一套可行配置；WAF 可独立代理、集成至负载均衡或部署在 CDN 边缘，HTTPS 也可透传。HTTPS 主机名和证书需匹配对应连接目标，源站协议与客户端连接独立。</p><button className="next" data-ingress-reset onClick={reset}>重置入口实验</button></section>
}
