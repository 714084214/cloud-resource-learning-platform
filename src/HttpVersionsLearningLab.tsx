import React,{useEffect,useState} from 'react';
import './http-versions-learning-lab.css';

type Version='h1'|'h2'|'h3';
type Asset='css'|'js'|'image';
type Status='wait'|'flight'|'blocked'|'done';
const assets:Asset[]=['css','js','image'];
const names:Record<Asset,string>={css:'CSS 样式',js:'JS 脚本',image:'图片'};
const versions:Record<Version,string>={h1:'HTTP/1.1',h2:'HTTP/2',h3:'HTTP/3'};
const statusNames:Record<Status,string>={wait:'等待请求',flight:'传输中',blocked:'等待丢失数据恢复',done:'已交付应用'};
function timings(v:Version,loss:boolean){
 const starts=v==='h1'?(loss?[0,50,70]:[0,20,40]):[0,0,0];
 const ends=v==='h1'?(loss?[50,70,90]:[20,40,60]):v==='h2'&&loss?[50,50,50]:[loss?50:20,30,40];
 return {starts,ends,end:Math.max(...ends)};
}
function status(v:Version,loss:boolean,time:number,index:number):Status{
 const {starts,ends}=timings(v,loss);
 if(time<starts[index])return 'wait';
 if(time>=ends[index])return 'done';
 if(loss&&time>=20&&time<50&&(index===0||v==='h2'&&time>=(index===1?30:40)))return 'blocked';
 return 'flight';
}
function explanation(v:Version,loss:boolean,t:number){
 const {end}=timings(v,loss);
 if(t===0)return v==='h1'?'已复用一条 HTTP/1.1 连接；此模型禁用 pipelining，一次发一个请求。':'已建立同一连接，在独立流上提出三个资源请求；未计入 DNS、连接与 TLS 建立。';
 if(loss&&t===20)return 'CSS 的一批传输数据丢失；以教学模型固定 t=50ms 恢复该数据。';
 if(loss&&t>20&&t<50)return v==='h1'?'CSS 尚未完整交付，因此下一条请求仍未发出。':v==='h2'?'即使后续 HTTP/2 帧到达网络，同一 TCP 字节流也可能因前面缺口而不能向 HTTP 层交付。':'QUIC 单流偏移使独立且完整的流可继续向 HTTP/3 交付；假设此例其他流的数据在不同包内且有足够拥塞窗口。';
 if(loss&&t===50)return v==='h2'?'TCP 缺口恢复，先前已收到的后续字节可被依序交付。':v==='h3'?'CSS 所需流字节恢复，其他已完成流不需要等待此缺口。':'CSS 响应完成，开始请求 JS。';
 if(t===end)return '三个资源在此模型均已交付浏览器，不包括 JavaScript 执行、样式计算与绘图。';
 return v==='h1'?'一条连接的请求与响应在本场景依次完成。':'多个逻辑流并行推进；多路复用不等于无限带宽，仍需共享连接资源。';
}
const descriptions={
 h1:'HTTP/1.1：本示例为单条持久连接，不使用 pipelining。客户端收到上一响应后再请求下一资源。真实浏览器可使用多条并行连接。',
 h2:'HTTP/2：在一条 TCP 连接上复用多个逻辑 HTTP 流。HTTP 层可交错发送帧，但 TCP 负责向上提供有序字节序列。',
 h3:'HTTP/3：使用基于 UDP 的 QUIC 连接，QUIC 提供各流独立的有序字节交付；同一连接仍共享拥塞控制、流量控制或关键控制依赖等约束。'
};
export default function HttpVersionsLearningLab(){
 const [version,V]=useState<Version>('h2'),[loss,L]=useState(false),[time,T]=useState(0),[play,P]=useState(false),[answer,A]=useState<string|null>(null);
 const {starts,ends,end}=timings(version,loss),done=assets.filter((_,i)=>status(version,loss,time,i)==='done').length;
 useEffect(()=>{if(!play)return;if(time>=end){P(false);return}const timer=setTimeout(()=>T(v=>Math.min(end,v+10)),650);return()=>clearTimeout(timer)},[play,time,end]);
 const choose=(v:Version)=>{V(v);T(0);P(false)},toggle=(f:boolean)=>{L(f);T(0);P(false)},reset=()=>{V('h2');L(false);T(0);P(false);A(null)};
 return <section className="httpv-lab" data-testid="httpv-lab" aria-label="HTTP 协议版本与队头阻塞实验">
 <div className="httpv-lab-head"><span>网络传输 · HTTP/1.1、2、3</span><h3>都是三个资源，谁必须等谁？</h3><p>假设浏览器已知道三个资源 URL、没有缓存、连接已经建立。比较示例中的顺序请求、多路复用以及丢包后的交付阻塞。</p></div>
 <div className="httpv-lab-controls" aria-label="选择 HTTP 版本">{(Object.keys(versions) as Version[]).map(v=><button key={v} type="button" data-testid={'httpv-'+v} aria-pressed={version===v} onClick={()=>choose(v)}>{versions[v]}</button>)}</div>
 <div className="httpv-lab-controls" aria-label="故障情形"><button type="button" data-testid="httpv-normal" aria-pressed={!loss} onClick={()=>toggle(false)}>正常</button><button type="button" data-testid="httpv-loss" aria-pressed={loss} onClick={()=>toggle(true)}>CSS 数据丢失</button><button type="button" data-testid="httpv-reset" onClick={reset}>全部重置</button></div>
 <p className="httpv-lab-note">{descriptions[version]}</p>
 <div className="httpv-lab-board" data-testid="httpv-board" data-time={time}>
 <svg viewBox="0 0 440 192" role="img" aria-label="时间线：横轴为教学模型毫秒数，三个资源的传输、阻塞及交付状态">
 <rect x="90" y="22" width="330" height="137" rx="7" fill="#f5f9fc" stroke="#cddde6"/>
 {Array.from({length:10},(_,i)=>i*10).map(t=><g key={t}><line x1={90+t*330/90} x2={90+t*330/90} y1="22" y2="159" stroke="#dce7ed" strokeDasharray="2 4"/><text x={90+t*330/90} y="174" textAnchor="middle" fontSize="10" fill="#527181">{t}</text></g>)}
 {assets.map((asset,i)=>{const y=35+i*42,st=starts[i],finish=ends[i],blockStart=i===0?20:i===1?30:40;return <g key={asset}><text x="6" y={y+18} fontSize="13" fill="#36576c">{names[asset]}</text><rect x={90+st*330/90} y={y} width={(finish-st)*330/90} height="26" fill="#d8e8f3" rx="4"/>{loss&&(i===0||version==='h2')&&<rect x={90+blockStart*330/90} y={y} width={(50-blockStart)*330/90} height="26" fill="#f5ca82" rx="3"/>}<rect x={90+st*330/90} y={y+21} width={Math.max(0,Math.min(time,finish)-st)*330/90} height="5" fill={time>=finish?'#16836e':'#3b819f'} rx="4"/>{time>=finish&&<text x={90+finish*330/90-3} y={y+17} fontSize="12" fontWeight="700" textAnchor="end" fill="#165b4c">✓</text>}</g>})}
 <line x1={90+time*330/90} x2={90+time*330/90} y1="17" y2="159" stroke="#583c86" strokeWidth="2.5"/><text x={90+time*330/90} y="13" textAnchor="middle" fontWeight="bold" fontSize="11" fill="#583c86">{time}ms</text><text x="417" y="188" fontSize="10" textAnchor="end" fill="#527181">ms</text></svg>
 <div className="httpv-lab-legend"><span>■ 计划传输</span><span>■ 丢包等待</span><span>■ 已交付</span><span>│ 当前时间</span></div>
 <div className="httpv-lab-states">{assets.map((asset,i)=>{const s=status(version,loss,time,i);return <div key={asset} data-testid={'httpv-asset-'+asset} data-status={s} className={'httpv-lab-state httpv-lab-'+s}><strong>{names[asset]}</strong><span>{statusNames[s]}</span>{s==='done'&&<small>交付 t={ends[i]} ms</small>}</div>})}</div>
 <div className="httpv-lab-caption" aria-live="polite"><strong>t={time} ms</strong><p>{explanation(version,loss,time)}</p></div>
 <div className="httpv-lab-kpis"><div><span>已交付资源</span><strong data-testid="httpv-done">{done} / 3</strong></div><div><span>本例恢复事件</span><strong data-testid="httpv-retrans">{loss&&time>=50?1:0} 次</strong></div><div><span>全资源交付时间</span><strong data-testid="httpv-total">{time===end?end+' ms':'—'}</strong></div></div>
 </div>
 <div className="httpv-lab-controls"><button type="button" data-testid="httpv-prev" disabled={!time} onClick={()=>{P(false);T(t=>Math.max(0,t-10))}}>上一步</button><button type="button" data-testid="httpv-next" disabled={time===end} onClick={()=>{P(false);T(t=>Math.min(end,t+10))}}>下一步（10 ms）</button><button type="button" data-testid="httpv-play" disabled={time===end} onClick={()=>P(v=>!v)}>{play?'暂停':'自动播放'}</button><button type="button" data-testid="httpv-final" onClick={()=>{P(false);T(end)}}>最终结果</button></div>
 <div className="httpv-lab-grid"><section className="httpv-lab-card"><h4>同一假设下的完成时间</h4><div className="httpv-lab-compare" role="table" aria-label="正常与丢包的示例完成时间"><div role="row"><span role="columnheader">协议</span><span role="columnheader">正常</span><span role="columnheader">丢包</span></div>{(Object.keys(versions) as Version[]).map(v=><div role="row" key={v}><span role="cell">{versions[v]}</span><span role="cell">{timings(v,false).end} ms</span><span role="cell">{timings(v,true).end} ms</span></div>)}</div><p>这些值是预设教学时间，并非协议性能基准。HTTP/3 在本例可先交付两个独立流，但三个都完成仍需等待 CSS 缺口恢复。真实表现依赖拥塞、带宽、请求依赖、丢包模式、服务端调度与实现。</p></section>
 <section className="httpv-lab-card"><h4>协议层与排查线索</h4><p><strong>HTTP</strong> 定义请求/响应语义与其传输映射，<strong>TLS</strong> 提供认证、加密及完整性保护，TCP 或 QUIC 提供传输能力。常见浏览器 HTTPS 的 HTTP/1.1/2 经 TLS+TCP；HTTP/3 使用结合 TLS 1.3 的 QUIC，底层 UDP，并非无可靠性控制。</p><p>先从浏览器 Network 面板查看协议版本、瀑布图与连接计时，再结合客户端或服务端已有日志、RTT、重传/丢包及网络状态。不要只看页面总耗时就判定协议队头阻塞，TLS 握手异常需另外排查。</p></section></div>
 <section className="httpv-lab-quiz"><h4>思考：HTTP/2 将三个逻辑流放在一条 TCP 连接中，前面的 TCP 字节丢失，后续流是否一定马上交付？</h4><div className="httpv-lab-controls">{[['yes','一定马上交付'],['no','可能等待丢失字节恢复']].map(([id,label])=><button key={id} type="button" data-testid={'httpv-quiz-'+id} aria-pressed={answer===id} onClick={()=>A(id)}>{label}</button>)}</div><p data-testid="httpv-feedback" aria-live="polite">{answer===null?'请选择。':answer==='no'?'正确。HTTP/2 的逻辑流复用不消除 TCP 有序字节交付产生的阻塞。':'HTTP 层并发并不意味着 TCP 可以跳过缺口交付后面字节。'}</p></section>
 <details className="httpv-lab-note"><summary>模型边界与官方协议</summary><p>假设单连接、三资源互不依赖、固定网络时间与固定恢复时刻；不模拟真实 TCP/QUIC 拥塞控制、HTTP/3 QPACK 依赖、数据包打包、ACK、重试或 TLS 建立。现实中 HTTP/1.1 可开多个连接，HTTP/2/3 有流量和调度限制；QUIC 的独立流不保证任何场景都更快。恢复事件计数是示例不是实际重传包数。</p><a href="https://www.rfc-editor.org/rfc/rfc9112.html" target="_blank" rel="noreferrer">RFC 9112 · HTTP/1.1</a> · <a href="https://www.rfc-editor.org/rfc/rfc9113.html" target="_blank" rel="noreferrer">RFC 9113 · HTTP/2</a> · <a href="https://www.rfc-editor.org/rfc/rfc9114.html" target="_blank" rel="noreferrer">RFC 9114 · HTTP/3</a> · <a href="https://www.rfc-editor.org/rfc/rfc9000.html" target="_blank" rel="noreferrer">RFC 9000 · QUIC</a></details>
 </section>
}
