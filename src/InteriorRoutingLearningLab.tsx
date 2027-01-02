import React,{useState} from 'react';
import './interior-routing-learning-lab.css';

type Node='A'|'B'|'C'|'E'|'D';
type Edge={u:Node;v:Node;cost:number;id:string};
type Entry={cost:number;next:Node|null};
type Table=Record<Node,Entry>;
type Case='normal'|'broken'|'isolated';
const routers:Node[]=['A','B','C','E','D'];
const edges:Edge[]=[{u:'A',v:'B',cost:8,id:'AB'},{u:'B',v:'D',cost:8,id:'BD'},{u:'A',v:'C',cost:1,id:'AC'},{u:'C',v:'E',cost:1,id:'CE'},{u:'E',v:'D',cost:1,id:'ED'}];
const points:Record<Node,[number,number]>={A:[45,116],B:[220,42],C:[148,192],E:[292,192],D:[397,116]};
const modes={normal:'正常拓扑',broken:'B–D 断开',isolated:'D 的两条链路断开'};
const infinity=16;
function failed(s:Case){return s==='normal'?[]:s==='broken'?['BD']:['BD','ED']}
function active(s:Case){return edges.filter(e=>!failed(s).includes(e.id))}
function neighbors(n:Node,links:Edge[]){return links.filter(e=>e.u===n||e.v===n).map(e=>({node:e.u===n?e.v:e.u,cost:e.cost}))}
function dijkstra(root:Node,links:Edge[]){const dist:Record<string,number>=Object.fromEntries(routers.map(n=>[n,Infinity])),prev:Record<string,Node|null>=Object.fromEntries(routers.map(n=>[n,null])),seen=new Set<Node>();dist[root]=0;
 for(let i=0;i<routers.length;i++){const n=routers.filter(n=>!seen.has(n)).sort((a,b)=>dist[a]-dist[b])[0];if(!n||!Number.isFinite(dist[n]))break;seen.add(n);for(const peer of neighbors(n,links)){if(!seen.has(peer.node)&&dist[n]+peer.cost<dist[peer.node]){dist[peer.node]=dist[n]+peer.cost;prev[peer.node]=n}}}
 if(!Number.isFinite(dist.D))return {cost:Infinity,next:null,path:[] as Node[]};
 const path:Node[]=['D'];while(path[0]!==root){const p=prev[path[0]];if(!p)return {cost:Infinity,next:null,path:[] as Node[]};path.unshift(p)}
 return {cost:dist.D+1,next:path[1]??null,path};
}
function initialRip():Table{return Object.fromEntries(routers.map(n=>[n,{cost:n==='D'?1:16,next:null}])) as Table}
function ripStep(before:Table,links:Edge[],poison=true):Table{return Object.fromEntries(routers.map(n=>{if(n==='D')return [n,{cost:1,next:null}];let best:Entry={cost:16,next:null};for(const peer of neighbors(n,links)){const advertised=poison&&before[peer.node].next===n?16:before[peer.node].cost;const cost=Math.min(16,advertised+1);if(cost<best.cost)best={cost,next:peer.node}}return [n,best]})) as Table}
function ripStable(links:Edge[]){let t=initialRip();for(let i=0;i<20;i++)t=ripStep(t,links);return t}
function ripFrames(s:Case,poison:boolean){let t=s==='normal'?initialRip():ripStable(edges);const result:Table[]=[t];for(let i=1;i<=16;i++){t=ripStep(t,active(s),poison);result.push(t)}return result}
function ospfTable(s:Case,step:number):Table{
 // Explicitly simplified LSDB stages: retain old until completed flood+SPF;
 // ordinary startup has no known remote routes until complete SPF.
 if(s==='normal'&&step<3)return Object.fromEntries(routers.map(n=>[n,{cost:n==='D'?1:Infinity,next:null}])) as Table;
 const ls=s==='normal'||step<3?edges:active(s);
 return Object.fromEntries(routers.map(n=>{const p=dijkstra(n,ls);return [n,{cost:p.cost,next:p.next}]})) as Table;
}
function pathFrom(table:Table,links:Edge[]){const path:Node[]=['A'];const seen=new Set<Node>(path);while(path[path.length-1]!=='D'){const here=path[path.length-1],n=table[here].next;if(!n||seen.has(n)||!neighbors(here,links).some(e=>e.node===n))return {path,complete:false};path.push(n);seen.add(n)}return {path,complete:true}}
export default function InteriorRoutingLearningLab(){
 const [proto,P]=useState<'rip'|'ospf'>('rip'),[scene,S]=useState<Case>('normal'),[step,T]=useState(0),[poison,Z]=useState(true),[quiz,Q]=useState<string|null>(null);
 const frames=ripFrames(scene,poison),max=proto==='rip'?16:3,table=proto==='rip'?frames[step]:ospfTable(scene,step),topology=active(scene),path=pathFrom(table,topology),converged=proto==='rip'?step>0&&JSON.stringify(table)===JSON.stringify(frames[step-1]):step===3;
 const metric=(e:Entry)=>proto==='rip'&&e.cost===16?'16（不可达）':!Number.isFinite(e.cost)?'∞（不可达）':String(e.cost);
 const change=(p:'rip'|'ospf')=>{P(p);T(0);Q(null)},scenario=(s:Case)=>{S(s);T(0);Q(null)},reset=()=>{P('rip');S('normal');T(0);Z(true);Q(null)};
 const phase=proto==='ospf'?['初始/旧路由表','链路状态变化被发现','泛洪并同步链路状态数据库','各路由器执行 SPF 并更新路由表'][step]:step===0?(scene==='normal'?'仅 D 知道直连业务网段':'链路故障发生，表仍保留旧值'):'同步教学轮 '+step+'：每台路由器依据上一轮邻居向量重算';
 return <section className="irp-lab" data-testid="irp-lab" aria-label="RIP 与 OSPF 内部路由协议实验">
 <div className="irp-lab-head"><span>网络原理 · 动态路由控制面</span><h3>更短的路，不一定更便宜</h3><p>目标业务网段在 D 后方。RIP 偏好较少的跳数（每跳成本设为 1）；OSPF 在同区域按链路配置的累计代价寻找路径。在此虚构模型中两者都把目标网段接入成本设为 1。</p></div>
 <div className="irp-lab-picks" aria-label="选择协议"><button type="button" data-testid="irp-proto-rip" aria-pressed={proto==='rip'} onClick={()=>change('rip')}>RIP v2</button><button type="button" data-testid="irp-proto-ospf" aria-pressed={proto==='ospf'} onClick={()=>change('ospf')}>OSPF v2</button><button type="button" data-testid="irp-reset" onClick={reset}>全部重置</button></div>
 <div className="irp-lab-picks" aria-label="选择拓扑">{(Object.keys(modes) as Case[]).map(s=><button key={s} type="button" data-testid={'irp-scene-'+s} aria-pressed={scene===s} onClick={()=>scenario(s)}>{modes[s]}</button>)}</div>
 {proto==='rip'&&<label className="irp-lab-check"><input type="checkbox" checked={poison} data-testid="irp-poison" onChange={e=>{Z(e.target.checked);T(0)}}/> 毒化反转教学：不把经某邻居学得的路由作为可用路由反告给它</label>}
 <div className="irp-lab-board"><svg viewBox="0 0 470 235" role="img" aria-label="五个路由器 A B C E D 的拓扑；A-B-D 为较少跳数的高成本路径，A-C-E-D 为较多跳数的低成本路径">
 <defs><marker id="irp-lab-arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6Z" fill="#13694f"/></marker></defs>
 {edges.map(e=>{const [x,y]=points[e.u],[dx,dy]=points[e.v],down=failed(scene).includes(e.id),on=path.path.some((n,i)=>i>0&&((path.path[i-1]===e.u&&n===e.v)||(path.path[i-1]===e.v&&n===e.u)));return <g key={e.id}><line x1={x} y1={y} x2={dx} y2={dy} stroke={down?'#b84b49':on?'#16856a':'#a9becb'} strokeWidth={on?5:3} strokeDasharray={down?'7 4':undefined}/><text x={(x+dx)/2} y={(y+dy)/2-9} fill={down?'#9e3142':'#3a5b70'} fontSize="15" fontWeight="600" textAnchor="middle">{down?'断开':proto==='rip'?'1':e.cost}</text></g>})}
 {path.path.slice(1).map((n,i)=>{const [x,y]=points[path.path[i]],[xx,yy]=points[n],len=Math.hypot(xx-x,yy-y),a=(xx-x)/len,b=(yy-y)/len;return <line key={i} x1={x+21*a} y1={y+21*b} x2={xx-27*a} y2={yy-27*b} markerEnd="url(#irp-lab-arrow)" stroke="#13694f" strokeWidth="2.5"/>})}
 {routers.map(n=>{const [x,y]=points[n];return <g key={n}><circle cx={x} cy={y} r={22} fill={n==='A'?'#286b9e':n==='D'?'#8764ae':'#5a8399'} stroke="#fff" strokeWidth="2"/><text x={x} y={y+5} fill="#fff" fontSize="16" fontWeight="bold" textAnchor="middle">{n}</text></g>})}
 <line x1="419" y1="116" x2="445" y2="116" stroke="#8764ae" strokeWidth="2"/><rect x="436" y="94" width="32" height="44" rx="5" fill="#ede4f6" stroke="#8764ae"/><text x="452" y="112" fontSize="11" textAnchor="middle" fill="#60447d">业务</text><text x="452" y="125" fontSize="11" textAnchor="middle" fill="#60447d">网段</text></svg>
 <div className="irp-lab-legend"><span>绿实线：按当前表推导的路径</span><span>红虚线：故障链路</span><span>数字：当前协议链路度量</span></div></div>
 <div className="irp-lab-stage"><strong data-testid="irp-phase">{phase}</strong><div className="irp-lab-picks"><button type="button" data-testid="irp-prev" disabled={!step} onClick={()=>T(v=>Math.max(0,v-1))}>上一步</button><button type="button" data-testid="irp-next" disabled={step===max} onClick={()=>T(v=>Math.min(max,v+1))}>下一步</button><button type="button" data-testid="irp-final" onClick={()=>T(max)}>看最终结果</button></div><p>步骤 {step}/{max} · {converged?'本教学表已稳定':step===max?'演示轮数结束':'尚在学习或收敛'}。步数不是实际秒数。</p></div>
 <div className="irp-lab-path"><span>从 A 推导的当前实际可走路径</span><strong data-testid="irp-path">{path.path.join(' → ')}{path.complete?' → 业务网段':' · 未走通'}</strong><p data-testid="irp-a-cost">A 的路由度量：{metric(table.A)}。若当前表仍引用已断链，无法完成路径。</p></div>
 <div className="irp-lab-table" role="table" aria-label="至 D 后方业务网段的各路由器条目"><div role="row" className="irp-lab-th"><span role="columnheader">路由器</span><span role="columnheader">度量</span><span role="columnheader">下一跳</span></div>{routers.map(n=><div role="row" key={n} data-testid={'irp-entry-'+n} data-cost={Number.isFinite(table[n].cost)?table[n].cost:'infinity'} data-next={table[n].next||''}><span role="cell">{n}</span><span role="cell">{metric(table[n])}</span><span role="cell">{n==='D'?'直连业务网段':table[n].next||'—'}</span></div>)}</div>
 <section className="irp-lab-quiz"><h4>预测正常拓扑：RIP 与 OSPF 的 A 出口相同吗？</h4><div className="irp-lab-picks">{[['same','相同'],['different','不同']].map(([id,label])=><button type="button" key={id} data-testid={'irp-guess-'+id} aria-pressed={quiz===id} onClick={()=>Q(id)}>{label}</button>)}</div><p aria-live="polite" data-testid="irp-feedback">{quiz===null?'先猜再切换协议看最终路径。':quiz==='different'?'正确。RIP：A-B-D，度量 3（含目标网段）；OSPF：A-C-E-D，度量 4（1+1+1+接入1）。应比较各自协议内部度量，而非直接比较不同协议的数字。':'不相同。较少跳数的路径未必配置成本最低。'}</p></section>
 <details className="irp-lab-note"><summary>协议原理与模型边界</summary><p>RIP 是距离向量协议，示例中每轮读取邻居的上一轮度量并加一，16 表示不可达；实际 RIP 还有定时、触发更新、路由失效、同度量选择、水平分割等机制。毒化反转可减少部分循环，但不能保证所有复杂拓扑永远无环。OSPF 使用链路状态通告及数据库，路由器据此执行 SPF；本例以发现、泛洪、同步、计算四个阶段示意，不模拟实际邻接、LSA 报文或逐路由器泛洪时序。真实收敛速度需测量，不能直接比较这里的 16 轮与 3 步。控制面学习和下发路由，数据面才转发实际报文；绿箭头仅根据当前表验证路径，不是协议自身发出的业务包。假设链路双向等价、同一区域、单路径、无其他路由来源；成本不必等于时延。没有配置真实设备或发网络包。</p><a href="https://www.rfc-editor.org/rfc/rfc2453.html" target="_blank" rel="noreferrer">RFC 2453 · RIP v2</a> · <a href="https://www.rfc-editor.org/rfc/rfc2328.html" target="_blank" rel="noreferrer">RFC 2328 · OSPF v2</a></details>
 </section>
}
