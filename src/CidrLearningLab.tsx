import React,{useState} from 'react';
import './cidr-learning-lab.css';

type Route={cidr:string;network:string;prefix:number;hop:string;note:string};
const routeList:Route[]=[
{cidr:'0.0.0.0/0',network:'0.0.0.0',prefix:0,hop:'公网 NAT 出口',note:'默认路径：没有更具体的匹配时使用。'},
{cidr:'10.12.0.0/16',network:'10.12.0.0',prefix:16,hop:'互联网络 A',note:'汇总路由，覆盖 10.12.*.*。'},
{cidr:'10.12.8.0/24',network:'10.12.8.0',prefix:24,hop:'专用网段 B',note:'覆盖 10.12.8.*，比 /16 更具体。'},
{cidr:'10.12.8.9/32',network:'10.12.8.9',prefix:32,hop:'专用目标 C',note:'只匹配这一台主机的地址。'}
];
const presets=['10.12.8.9','10.12.8.77','10.12.2.5','203.0.113.15'];
function parseIPv4(s:string):number|null{
 const octets=s.trim().split('.');
 if(octets.length!==4||octets.some(o=>!/^(0|[1-9][0-9]{0,2})$/.test(o)||+o>255))return null;
 return octets.reduce((total,o)=>total*256+Number(o),0);
}
const size=(p:number)=>2**(32-p);
const base=(ip:number,p:number)=>Math.floor(ip/size(p))*size(p);
const toIP=(n:number)=>[24,16,8,0].map(shift=>Math.floor(n/2**shift)%256).join('.');
const bits=(n:number)=>n.toString(2).padStart(32,'0');
function matches(ip:number,r:Route){return base(ip,r.prefix)===parseIPv4(r.network)}
function BitRow({name,binary,prefix}:{name:string;binary:string;prefix:number}){
 return <div className="cidr-lab-bitrow"><strong>{name}</strong><div className="cidr-lab-octets">{Array.from({length:4},(_,o)=><div key={o} className="cidr-lab-octet">{Array.from({length:8},(_,i)=>{const idx=o*8+i;return <span key={i} className={idx<prefix?'cidr-lab-net':'cidr-lab-host'}>{binary[idx]}</span>})}</div>)}</div></div>
}
export default function CidrLearningLab(){
 const [ip,I]=useState(presets[0]),[inspect,P]=useState(24),[guess,G]=useState<number|null>(null),[step,T]=useState(2);
 const n=parseIPv4(ip),ranked=[...routeList].sort((a,b)=>b.prefix-a.prefix),matched=n===null?[]:ranked.filter(r=>matches(n,r)),winner=matched[0],network=n===null?null:base(n,inspect),block=size(inspect);
 const reset=()=>{I(presets[0]);P(24);G(null);T(2)};
 const chooseIP=(v:string)=>{I(v);T(0)};
 return <section className="cidr-lab" data-testid="cidr-lab" aria-label="CIDR 子网与路由匹配">
 <div className="cidr-lab-head"><span>网络基础 · 32 位地址</span><h3>IP 到底会走哪条路？</h3><p>32 位 IPv4 地址由四个十进制字段表示。CIDR 的 /n 规定从左开始固定多少位；路由器选择能匹配目标地址的最长前缀。这是简化路由模型，不发出实际网络请求。</p></div>
 <div className="cidr-lab-input"><label htmlFor="cidr-lab-ip">目的 IP（仅 IPv4）</label><input id="cidr-lab-ip" data-testid="cidr-ip" type="text" inputMode="text" placeholder="如 10.12.8.9" value={ip} onChange={e=>chooseIP(e.target.value)} aria-invalid={n===null} aria-describedby="cidr-lab-input-help"/><button type="button" data-testid="cidr-reset" onClick={reset}>重置</button></div>
 <p id="cidr-lab-input-help" role={n===null?'alert':undefined} className={n===null?'cidr-lab-error':''}>{n===null?'格式不正确：需要四个 0～255 的十进制字段，例如 10.12.8.9；不要添加前导零或前缀。':'选择一个示例，或修改目标地址。'}</p>
 <div className="cidr-lab-presets">{presets.map(v=><button type="button" data-testid={'cidr-preset-'+v} key={v} aria-pressed={ip===v} onClick={()=>chooseIP(v)}>{v}</button>)}</div>
 <div className="cidr-lab-two">
 <section className="cidr-lab-panel"><h4>① 看网络位与主机位</h4><div className="cidr-lab-mask-controls"><label>前缀长度 /{inspect} <input type="range" min="0" max="32" value={inspect} data-testid="cidr-prefix" onChange={e=>P(+e.target.value)}/></label><div>{[0,16,24,32].map(p=><button key={p} type="button" data-testid={'cidr-mask-'+p} onClick={()=>P(p)} aria-pressed={inspect===p}>/{p}</button>)}</div></div>
 <div className="cidr-lab-legend"><span><i/> 网络位（前 {inspect} 位）</span><span><i/> 主机位（后 {32-inspect} 位）</span></div>
 {n!==null&&network!==null?<><div className="cidr-lab-bitboard"><BitRow name="目标 IP" binary={bits(n)} prefix={inspect}/><BitRow name="按位掩码" binary={'1'.repeat(inspect)+'0'.repeat(32-inspect)} prefix={inspect}/><BitRow name="按位与结果" binary={bits(network)} prefix={inspect}/></div>
 <div className="cidr-lab-kpis"><div><span>网络前缀</span><strong data-testid="cidr-network">{toIP(network)}/{inspect}</strong></div><div><span>地址总数</span><strong data-testid="cidr-count">{block.toLocaleString('en-US')}</strong></div><div><span>包含的地址范围</span><strong data-testid="cidr-range">{toIP(network)} – {toIP(network+block-1)}</strong></div></div><p>前缀 /{inspect} 对应 {inspect} 个网络位，地址块大小 = 2^(32−{inspect})。{inspect===0?' /0 意味着全部 IPv4 地址。':inspect===32?' /32 只包含一个地址。':''} 地址块总数不等于可分配主机数：传统网络/广播地址、/31 点对点例外以及云厂商保留地址均须考虑。</p></>:<p className="cidr-lab-error">请先输入有效 IPv4 地址，才能进行位运算。</p>}</section>
 <section className="cidr-lab-panel"><h4>② 查表，再选择最长前缀</h4><div className="cidr-lab-stage-controls" aria-label="路由演示阶段">{['1 · 收到 IP','2 · 比较匹配','3 · 选择下一跳'].map((v,i)=><button key={i} type="button" disabled={n===null} data-testid={'cidr-stage-'+i} aria-pressed={step===i} onClick={()=>T(i)}>{v}</button>)}</div>
 <div className="cidr-lab-routes" role="table" aria-label="教学路由表"><div role="row" className="cidr-lab-route-head"><span role="columnheader">目标前缀</span><span role="columnheader">下一跳</span><span role="columnheader">结果</span></div>{ranked.map(r=>{const matchedNow=n!==null&&matches(n,r),selected=step===2&&winner?.cidr===r.cidr;return <div key={r.cidr} role="row" data-testid={'cidr-route-'+r.prefix} data-match={n!==null&&step>0?matchedNow?'yes':'no':'pending'} data-winner={selected?'yes':'no'} className={'cidr-lab-route'+(selected?' cidr-lab-win':'')}><span role="cell"><strong>{r.cidr}</strong><small>{r.note}</small></span><span role="cell">{r.hop}</span><span role="cell">{step===0||n===null?'等待':selected?'✓ 选中':matchedNow?'匹配':'不匹配'}</span></div>})}</div>
 <div className="cidr-lab-result" aria-live="polite" data-testid="cidr-result">{n===null?'地址无效，无法查表。':step===0?'先确定目标 IP：'+ip.trim():step===1?`共匹配 ${matched.length} 项，按前缀长度从长到短排列。`:`选中 ${winner.cidr} → ${winner.hop}`}</div>
 <p>目的前缀是判断范围，下一跳是转发目标。匹配不代表访问成功；返回路由、ACL、安全组、目标监听和连接状态仍须满足。实际云产品另有同长度路由优先级与边界限制。</p></section></div>
 <section className="cidr-lab-quiz"><h4>练习：10.12.8.77 会选择哪条路？</h4><p>假设四条教学路由均有效，先选一个再看解释。</p><div>{[16,24,32].map(p=><button type="button" key={p} data-testid={'cidr-guess-'+p} aria-pressed={guess===p} onClick={()=>G(p)}>/{p}</button>)}</div><p aria-live="polite" data-testid="cidr-quiz-feedback">{guess===null?'请选择。':guess===24?'正确！它匹配 /16 与 /24，且 /24 更具体；/32 只匹配尾号 9。':'再想一下：/32 只覆盖 10.12.8.9，而 /24 比 /16 更具体。'}</p></section>
 <details className="cidr-lab-note"><summary>术语与参考资料</summary><p>子网掩码：将前缀长度写成从最高位连续的 1 和其余 0。网络地址：IP 与掩码按位与。路由表：前缀和下一跳组成的规则。最长前缀匹配：在所有匹配规则中挑固定网络位最多者。以上网络和下一跳完全虚构，不对应任何厂商实际可建路由配置。</p><a href="https://www.rfc-editor.org/rfc/rfc4632.html" target="_blank" rel="noreferrer">RFC 4632</a> · <a href="https://docs.aws.amazon.com/vpc/latest/userguide/route-tables-priority.html" target="_blank" rel="noreferrer">AWS 路由优先级</a></details>
 </section>
}
