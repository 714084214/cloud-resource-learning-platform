import React,{useEffect,useId,useState} from 'react';
import './jvm-gc-learning-lab.css';

type ObjectId='A'|'B'|'C'|'D'|'E'|'F'|'G'|'H';
type Edge=[ObjectId,ObjectId];
type Phase='idle'|'mark'|'sweep'|'done';
export type Heap={objects:ObjectId[];roots:ObjectId[];edges:Edge[];marked:ObjectId[];queue:ObjectId[];phase:Phase;reclaimed:ObjectId[];events:string[]};
const ids:ObjectId[]=['A','B','C','D','E','F','G','H'];
const positions:Record<ObjectId,[number,number]>={A:[65,94],B:[205,94],C:[345,94],D:[65,207],E:[425,94],F:[205,207],G:[345,207],H:[425,207]};
export const initHeap=():Heap=>({objects:['A','B','C','D','E','F'],roots:['A','E'],edges:[['A','B'],['B','C'],['C','B'],['D','F'],['F','D']],marked:[],queue:[],phase:'idle',reclaimed:[],events:['已初始化 6 个对象；D 与 F 互相引用，但没有根可达路径。']});
const append=(events:string[],msg:string)=>[...events,msg];
const mutable=(h:Heap)=>h.phase==='idle'||h.phase==='done';
const clearCycle=(h:Heap,msg:string):Heap=>({...h,marked:[],queue:[],phase:'idle',reclaimed:[],events:append(h.events,msg)});
export function toggleRoot(h:Heap,id:ObjectId):Heap{if(!mutable(h)||!h.objects.includes(id))return h;const has=h.roots.includes(id);return clearCycle({...h,roots:has?h.roots.filter(r=>r!==id):[...h.roots,id]},has?'断开根 → '+id+'；对象仍占用堆，等待 GC。':'重新连接根 → '+id)}
export function toggleEdge(h:Heap,from:ObjectId,to:ObjectId):Heap{if(!mutable(h)||!h.objects.includes(from)||!h.objects.includes(to))return h;const has=h.edges.some(e=>e[0]===from&&e[1]===to);return clearCycle({...h,edges:has?h.edges.filter(e=>!(e[0]===from&&e[1]===to)):[...h.edges,[from,to]]},(has?'断开 ':'恢复 ')+from+' → '+to+' 引用。')}
export function allocate(h:Heap):Heap{if(!mutable(h))return h;const id=ids.find(x=>!h.objects.includes(x));if(!id)return h;return clearCycle({...h,objects:[...h.objects,id]},'分配新对象 '+id+'；在本轮示例的采样时刻临时引用已消失，尚未回收。')}
export function startGc(h:Heap):Heap{if(!mutable(h))return h;return {...h,phase:'mark',marked:[],queue:h.roots.filter(id=>h.objects.includes(id)),reclaimed:[],events:append(h.events,'开始 GC：以当前 GC Roots 为起点，建立待扫描队列。')}}
export function stepGc(h:Heap):Heap{
 if(h.phase==='mark'){
  if(!h.queue.length)return {...h,phase:'sweep',events:append(h.events,'标记完成：没有根可达路径的对象可以回收，包括孤立引用环。')};
  const [id,...remain]=h.queue;const marked=[...h.marked,id];const children=h.edges.filter(e=>e[0]===id).map(e=>e[1]).filter(x=>h.objects.includes(x)&&!marked.includes(x)&&!remain.includes(x));return {...h,marked,queue:[...remain,...new Set(children)],events:append(h.events,'标记 '+id+' 为可达'+(children.length?'；把 '+children.join('、')+' 加入待扫描队列。':'；没有新的待扫描对象。'))}
 }
 if(h.phase==='sweep'){
  const candidate=h.objects.find(id=>!h.marked.includes(id));
  if(!candidate)return {...h,phase:'done',events:append(h.events,'回收结束：保留 '+h.objects.length+' 个可达对象，本轮释放 '+h.reclaimed.length*10+' 教学内存单位。')};
  return {...h,objects:h.objects.filter(id=>id!==candidate),roots:h.roots.filter(id=>id!==candidate),edges:h.edges.filter(e=>!e.includes(candidate)),reclaimed:[...h.reclaimed,candidate],events:append(h.events,'回收未标记对象 '+candidate+'；空闲堆空间 +10。')}
 }
 return h
}
const phaseName:Record<Phase,string>={idle:'等待收集',mark:'标记可达对象',sweep:'清除不可达对象',done:'本轮回收结束'};
const pos=(id:ObjectId)=>positions[id];
function arrow(a:[number,number],b:[number,number],curve=0,r1=22,r2=25){const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d;const x=a[0]+ux*r1,y=a[1]+uy*r1,tx=b[0]-ux*r2,ty=b[1]-uy*r2;return `M ${x} ${y} Q ${(x+tx)/2-uy*curve} ${(y+ty)/2+ux*curve} ${tx} ${ty}`}
export default function JvmGcLearningLab(){
 const [h,H]=useState<Heap>(initHeap),[running,R]=useState(false),[prediction,P]=useState('');const marker=useId().replace(/:/g,'');const busy=h.phase==='mark'||h.phase==='sweep';const edit=(fn:(x:Heap)=>Heap)=>{R(false);P('');H(fn)};
 useEffect(()=>{if(!running||!busy)return;const timer=setTimeout(()=>H(stepGc),650);return()=>clearTimeout(timer)},[running,busy,h]);
 useEffect(()=>{if(h.phase==='done')R(false)},[h.phase]);
 const begin=()=>{R(false);if(h.phase==='done')P('');H(startGc)};
 const reset=()=>{R(false);P('');H(initHeap())};
 return <section className="jvm-gc-lab" data-testid="jvm-gc-lab" aria-labelledby="jvm-gc-title">
 <div className="jvm-gc-kicker">JAVA · JVM HEAP</div><h2 id="jvm-gc-title">垃圾回收：什么时候对象才会被清除？</h2>
 <p>把堆想象成一张对象关系图。GC Roots 是追踪的起点；只要沿强引用能抵达对象，它在这个模型中就必须保留。对象互相引用也不等于一定存活。</p>
 <div className="jvm-gc-gauges"><div><small>已占用 / 示例堆容量</small><b data-testid="jvm-gc-used">{h.objects.length*10} / 80</b><progress value={h.objects.length*10} max={80}/></div><div><small>已标记可达</small><b data-testid="jvm-gc-marked">{h.marked.length} 个</b></div><div><small>本轮已回收</small><b data-testid="jvm-gc-reclaimed">{h.reclaimed.length*10}</b></div></div>
 <div className="jvm-gc-phase" data-testid="jvm-gc-phase" data-phase={h.phase}><b>{phaseName[h.phase]}</b><span>{busy?'教学演示期间暂时冻结对象关系变更':h.phase==='done'?'可调整引用或再次分配对象':'调整引用，再开始回收'}</span></div>
 <div className="jvm-gc-graph"><svg viewBox="0 0 480 260" role="img" aria-label={"GC 根与对象引用图。当前根："+h.roots.join("、")+"；当前引用："+h.edges.map(e=>e.join("→")).join("、")}>
 <defs><marker id={marker+'normal'} markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#799086"/></marker><marker id={marker+'active'} markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#217b5b"/></marker></defs>
 <rect x="12" y="55" width="456" height="192" rx="12" fill="#eef4f1" stroke="#c5d8cd" strokeDasharray="5 4"/><text x="224" y="69" fontSize="12" fill="#638274">教学堆 · 8 个槽位</text>
 <rect x="30" y="9" width="70" height="24" rx="6" fill="#265d52"/><text x="65" y="25" textAnchor="middle" fontSize="12" fill="white">GC Root 1</text><rect x="390" y="8" width="70" height="24" rx="6" fill="#265d52"/><text x="425" y="24" textAnchor="middle" fontSize="12" fill="white">GC Root 2</text>
 {h.roots.map(id=>{const src:[number,number]=id==='A'?[65,32]:[425,32];return <path data-jvm-root={id} key={id} d={arrow(src,pos(id),0,0,24)} fill="none" stroke="#267954" strokeWidth="2.3" markerEnd={'url(#'+marker+'active)'}/>})}
 {h.edges.map(([a,b])=>{const reverse=h.edges.some(([x,y])=>x===b&&y===a),marked=h.marked.includes(a)&&h.marked.includes(b);return <path key={a+b} data-jvm-edge={a+'-'+b} d={arrow(pos(a),pos(b),reverse?29:0)} fill="none" stroke={marked?'#217b5b':'#799086'} strokeWidth={marked?2.7:1.8} markerEnd={'url(#'+marker+(marked?'active':'normal')+')'}/>})}
 {ids.map(id=>{const [x,y]=pos(id),present=h.objects.includes(id),marked=h.marked.includes(id),queued=h.queue.includes(id),state=!present?'free':marked?'marked':queued?'queued':h.phase==='sweep'?'unreachable':'unmarked';return <g key={id} data-jvm-node={id} data-node-state={state}><rect x={x-23} y={y-21} width="46" height="42" rx="8" fill={state==='marked'?'#b6e5ca':state==='queued'?'#f8e6b7':state==='unreachable'?'#f7cfbd':state==='free'?'#f7faf8':'#ffffff'} stroke={state==='marked'?'#248052':state==='queued'?'#bf8d2d':state==='free'?'#b8ccc1':'#7c9b8e'} strokeWidth="1.5" strokeDasharray={state==='free'?'3 3':undefined}/><text x={x} y={y-1} fontSize="15" fontWeight="700" textAnchor="middle" fill={state==='free'?'#859b92':'#204b3b'}>{id}</text><text x={x} y={y+12} fontSize="9" textAnchor="middle" fill="#587568">{state==='free'?'空闲':state==='marked'?'已标记':state==='queued'?'待扫描':state==='unreachable'?'不可达':'对象'}</text></g>})}
 </svg><div className="jvm-gc-legend"><span><i className="jvm-green"/>已标记</span><span><i className="jvm-amber"/>待扫描</span><span><i className="jvm-red"/>不可达（标记结束）</span><span><i className="jvm-white"/>空闲</span></div></div>
 <div className="jvm-gc-pills" role="group" aria-label="调整引用"><button data-testid="jvm-gc-root-a" aria-pressed={h.roots.includes('A')} disabled={busy||!h.objects.includes('A')} onClick={()=>edit(x=>toggleRoot(x,'A'))}>根 → A {h.roots.includes('A')?'已连接':'已断开'}</button><button data-testid="jvm-gc-root-e" aria-pressed={h.roots.includes('E')} disabled={busy||!h.objects.includes('E')} onClick={()=>edit(x=>toggleRoot(x,'E'))}>根 → E {h.roots.includes('E')?'已连接':'已断开'}</button><button data-testid="jvm-gc-edge-ab" aria-pressed={h.edges.some(e=>e[0]==='A'&&e[1]==='B')} disabled={busy||!h.objects.includes('A')||!h.objects.includes('B')} onClick={()=>edit(x=>toggleEdge(x,'A','B'))}>切换 A → B</button><button data-testid="jvm-gc-allocate" disabled={busy||h.objects.length===8} onClick={()=>edit(allocate)}>分配一个临时对象 +10</button></div>
 {!busy&&h.phase==='idle'&&<div className="jvm-gc-prediction"><label>先预测：收集结束后能回收多少个对象？
 <select data-testid="jvm-gc-prediction" value={prediction} onChange={e=>P(e.target.value)}><option value="">我先观察</option>{Array.from({length:h.objects.length+1},(_,i)=><option key={i} value={i}>{i} 个</option>)}</select></label></div>}
 <div className="jvm-gc-controls">{busy?<><button data-testid="jvm-gc-next" disabled={running} className="jvm-gc-primary" onClick={()=>H(stepGc)}>下一步</button><button data-testid="jvm-gc-play" aria-pressed={running} onClick={()=>R(v=>!v)}>{running?'暂停':'自动演示'}</button></>:<button className="jvm-gc-primary" data-testid="jvm-gc-start" onClick={begin}>开始模拟 GC</button>}<button data-testid="jvm-gc-reset" onClick={reset}>重置实验</button></div>
 <div data-testid="jvm-gc-event" className="jvm-gc-event" aria-live="polite">{h.events[h.events.length-1]}{h.phase==='done'&&prediction!==''&&<div data-testid="jvm-gc-prediction-result"><b>{Number(prediction)===h.reclaimed.length?'预测正确！':'实际回收 '+h.reclaimed.length+' 个。'}</b> 对象是否能回收由根的可达性决定，而不是引用计数。</div>}</div>
 <details><summary>逐步事件记录（{h.events.length} 条）</summary><ol>{h.events.map((e,i)=><li key={i}>{e}</li>)}</ol></details>
 <details open><summary>详细原理 · 标记与清除</summary><p>1. 从 GC Roots（例如活跃栈中的引用、静态引用或 VM 管理的根）沿强引用扫描。2. 标记遇到的对象并继续遍历；遇到已标记对象不重复扫描。3. 标记结束后，未标记对象可以回收，本实验逐个释放槽位。孤立的 D ↔ F 引用环没有任何根路径，所以会被回收。</p><p>这是冻结引用图的教学性 mark/sweep 模型，并非 G1、ZGC 的精确算法。实际 GC 可能有分代、转移、并发标记、读写屏障与短暂停顿，具体取决于收集器和版本；并非所有阶段都暂停整个应用。实际回收时机不保证立刻发生。</p></details>
 <details><summary>关键词解释与常见误区</summary><dl><dt>GC Roots / 可达性</dt><dd>用于寻找仍可能访问的对象的起点；不是“被任一对象引用就永远不能回收”。软、弱、虚引用等语义本模型未处理。</dd><dt>Heap / RSS</dt><dd>堆用于 Java 对象；进程 RSS 还可能包括元空间、线程栈、直接内存、代码缓存等。堆内空间回收不等于操作系统立即收回对应 RSS。</dd><dt>GC Pause / 吞吐</dt><dd>暂停时间和 GC CPU 开销影响请求延迟与吞吐，应结合实际收集器、GC 日志、堆使用趋势判断，不只看瞬时使用率。</dd></dl><p>官方参考：<a href="https://docs.oracle.com/en/java/javase/21/gctuning/" target="_blank" rel="noreferrer">HotSpot GC 指南</a> · <a href="https://docs.oracle.com/en/java/javase/21/gctuning/garbage-first-g1-garbage-collector1.html" target="_blank" rel="noreferrer">G1 收集器</a> · <a href="https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/ref/Reference.html" target="_blank" rel="noreferrer">Java 引用语义</a>。容量均为虚构单位，不是 JVM 调优建议。</p></details>
 </section>
}
