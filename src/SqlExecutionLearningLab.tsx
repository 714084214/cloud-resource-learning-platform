import {useState} from 'react';
import './sql-execution-learning-lab.css';
type Index='none'|'basic'|'cover';
type Customer='rare'|'popular'|'missing';
type Phase='client'|'parse'|'rewrite'|'plan'|'execute'|'result';
const rows=Array.from({length:40},(_,i)=>({id:i+1,customer:i===0||i===20?'rare':i%2===0?'popular':'other',amount:100+i}));
const names:Record<Customer,string>={rare:'C-001（少量）',popular:'C-002（常见）',missing:'C-999（不存在）'};
const keys:Record<Customer,string>={rare:'C-001',popular:'C-002',missing:'C-999'};
const phases:{id:Phase;title:string;subtitle:string}[]=[{id:'client',title:'客户端',subtitle:'连接与绑定参数'},{id:'parse',title:'解析与分析',subtitle:'语法、表、字段与类型'},{id:'rewrite',title:'重写',subtitle:'视图与规则'},{id:'plan',title:'优化器',subtitle:'统计估计与计划选择'},{id:'execute',title:'执行器',subtitle:'索引、堆表、缓冲池'},{id:'result',title:'返回结果',subtitle:'协议与客户端'}];
const page=(id:number)=>Math.floor((id-1)/5);
function simulate(customer:Customer,index:Index,stale:boolean,visible:boolean,warm:boolean){
 const matches=rows.filter(r=>r.customer===customer),actual=matches.length,estimated=stale?(customer==='rare'?18:customer==='popular'?2:1):actual;
 const seqCost=12, idxCost=3+estimated*1.6, onlyCost=3+estimated*(visible ? 0.4 : 1.55);
 const candidates=[{id:'seq',name:'Seq Scan',cost:seqCost,eligible:true},{id:'index',name:'Index Scan',cost:idxCost,eligible:index!=='none'},{id:'only',name:'Index Only Scan',cost:onlyCost,eligible:index==='cover'}];
 const chosen=candidates.filter(c=>c.eligible).reduce((a,b)=>b.cost<a.cost?b:a);
 const fetchHeap=chosen.id!=='only'||!visible;
 const heap=chosen.id==='seq'?Array.from({length:8},(_,i)=>i):fetchHeap?[...new Set(matches.map(r=>page(r.id)))].sort((a,b)=>a-b):[];
 const idx=chosen.id==='seq'?0:2+(actual>10?1:0);
 // toy distinct-page reads; warm cache contains index pages and even heap pages
 const hits=warm?idx+heap.filter(p=>p%2===0).length:0;
 return {matches,actual,estimated,candidates,chosen,heap,idx,hits,reads:idx+heap.length-hits,vm:chosen.id==='only'};
}
export default function SqlExecutionLearningLab(){
 const [customer,setCustomer]=useState<Customer>('rare'),[index,setIndex]=useState<Index>('basic'),[stale,setStale]=useState(false),[visible,setVisible]=useState(true),[warm,setWarm]=useState(false),[step,setStep]=useState(0),[guess,setGuess]=useState('');
 const m=simulate(customer,index,stale,visible,warm), current=phases[step];
 function restart(){setStep(0);setGuess('');}
 function reset(){setCustomer('rare');setIndex('basic');setStale(false);setVisible(true);setWarm(false);restart();}
 const notes:Record<Phase,string>={
 client:'连接建立且身份和权限条件满足后，客户端传入 SQL 与绑定参数。这里不建立实际连接。',
 parse:'把 SQL 转成内部语法树，再解析 orders、customer_id、amount 的名称和类型；绑定值与参数类型一致。列名写错会在分析阶段报错，而不是先扫描表。',
 rewrite:'PostgreSQL 根据系统目录规则重写查询；本例无视图或规则，所以保持查询树不变。',
 plan:'用统计估计候选计划代价。示意选择 '+m.chosen.name+'，估算输出 '+m.estimated+' 行；看到索引并不意味着一定选择索引。',
 execute:'执行访问计划并判断快照可见性。'+(m.chosen.id==='seq'?'顺序检查整个表的 8 页。':m.chosen.id==='only'?'从覆盖索引取列；'+(visible?'可见性位已设置，无需访问堆表。':'可见性位未设置，仍需访问堆元组。'):'索引定位候选行，再根据位置访问堆表拿数据并检查可见性。')+'缓冲命中不等于访问物理磁盘。',
 result:'执行器实际输出 '+m.actual+' 行，返回客户端。计划 rows 是估计输出行，不是实际扫描行数；代价也不是毫秒。'
 };
 return <section className="sqlx-lab" aria-label="SQL 执行过程可视化" data-testid="sql-execution-learning-lab">
 <p className="sqlx-lab-tag">数据库原理 / PostgreSQL 16 示例</p><h3>一条 SELECT 从客户端到磁盘，经过什么？</h3><p>40 条虚构订单分布在 8 个堆页中。选择查询条件和索引，查看优化器为什么会改变访问路径。</p>
 <div className="sqlx-lab-options">
 <label>客户条件<select data-testid="sqlx-lab-customer" value={customer} onChange={e=>{setCustomer(e.target.value as Customer);restart();}}>{Object.entries(names).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
 <label>索引<select data-testid="sqlx-lab-index" value={index} onChange={e=>{setIndex(e.target.value as Index);restart();}}><option value="none">无合适索引</option><option value="basic">customer_id</option><option value="cover">customer_id INCLUDE (amount)</option></select></label>
 <label>统计信息<select data-testid="sqlx-lab-stats" value={stale?'stale':'fresh'} onChange={e=>{setStale(e.target.value==='stale');restart();}}><option value="fresh">接近实际分布</option><option value="stale">陈旧且偏差较大</option></select></label>
 <label>堆页可见性<select data-testid="sqlx-lab-visibility" value={visible?'all':'not-all'} onChange={e=>{setVisible(e.target.value==='all');restart();}}><option value="all">可见性位均已设置</option><option value="not-all">可见性位均未设置</option></select></label>
 <label>缓冲池<select data-testid="sqlx-lab-cache" value={warm?'warm':'cold'} onChange={e=>{setWarm(e.target.value==='warm');restart();}}><option value="cold">示意冷缓存</option><option value="warm">示意部分缓存</option></select></label></div>
 <code className="sqlx-lab-query">SELECT amount FROM orders WHERE customer_id = $1;<br/>绑定参数 $1 = '{keys[customer]}'</code>
 <div className="sqlx-lab-flow" aria-label="SQL 执行阶段">{phases.map((p,i)=><div key={p.id} data-stage={p.id} data-state={i===step?'current':i<step?'done':'idle'}><small>{i+1}</small><b>{p.title}</b><span>{p.subtitle}</span></div>)}</div>
 <div className="sqlx-lab-work">
 <div className="sqlx-lab-panel"><strong>计划候选 · 示例代价</strong>{step<3?<p>到达优化器后显示估计及选择。</p>:<><p>估计输出 <b data-testid="sqlx-lab-estimated">{m.estimated}</b> 行</p>{m.candidates.map(c=><div key={c.id} className="sqlx-lab-plan" data-selected={m.chosen.id===c.id}><b>{c.name}</b><span>{c.eligible?c.cost.toFixed(1):'不可用'}</span></div>)}<p data-testid="sqlx-lab-plan">选择：{m.chosen.name}</p></>}</div>
 <div className="sqlx-lab-panel"><strong>堆页与缓冲池</strong><div className="sqlx-lab-pages">{Array.from({length:8},(_,i)=><div key={i} data-page={i} data-read={step>=4&&m.heap.includes(i)} data-hit={step>=4&&warm&&m.heap.includes(i)&&i%2===0}>P{i+1}<small>{step>=4&&m.heap.includes(i)?warm&&i%2===0?'命中':'读取':'未访问'}</small></div>)}</div>
 {step>=4?<div className="sqlx-lab-counts"><span>索引页：<b data-testid="sqlx-lab-index-pages">{m.idx}</b></span><span>堆页：<b data-testid="sqlx-lab-heap-pages">{m.heap.length}</b></span><span>示意缓冲命中：<b data-testid="sqlx-lab-hits">{m.hits}</b></span><span>示意缓冲读取：<b data-testid="sqlx-lab-reads">{m.reads}</b></span></div>:<p>到达执行器后高亮访问的页。</p>}</div></div>
 <div className="sqlx-lab-note" data-testid="sqlx-lab-status" data-stage={current.id} aria-live="polite"><small>步骤 {step+1}/{phases.length}</small><p>{notes[current.id]}</p>{step===5&&<strong>实际返回：<span data-testid="sqlx-lab-actual">{m.actual}</span> 行 {m.actual>0?' · 示例金额：'+m.matches.slice(0,4).map(r=>r.amount).join('、'):' · 无记录'}</strong>}</div>
 <div className="sqlx-lab-actions"><button type="button" data-testid="sqlx-lab-prev" disabled={step===0} onClick={()=>setStep(step-1)}>上一步</button><button type="button" data-testid="sqlx-lab-next" disabled={step===5} onClick={()=>setStep(step+1)}>下一步</button><button type="button" data-testid="sqlx-lab-reset" onClick={reset}>重置</button></div>
 <div className="sqlx-lab-quiz"><label>预测：即使存在索引，如果很多行符合条件，优化器是否可能选择顺序扫描？<select data-testid="sqlx-lab-guess" value={guess} onChange={e=>setGuess(e.target.value)}><option value="">选一个答案</option><option value="yes">可能</option><option value="no">不可能</option></select></label>{guess&&<p>{guess==='yes'?'正确！':'再想想。'}索引定位后访问大量分散堆页可能更贵；计划选择还取决于统计、成本参数和实际环境。</p>}</div>
 <details><summary>示意模型边界、关键词与安全排查</summary><p>本实验代价公式仅作教学：顺序扫描固定 12，普通索引 3+估计行数×1.6；覆盖索引为 3+估计行数×0.4（可见性位已设置）或 3+估计行数×1.55（未设置，假设仍可节省少量列提取工作）。真实 PostgreSQL 可能采用 Bitmap Heap Scan、并行扫描等更多路径，代价不等于执行耗时。计划比较假设固定，缓冲池开关仅改变示意执行读数，不反馈到优化器。</p><p>页访问按示例中不同页计，省略可见性映射页和重复读。缓冲读取不保证真实设备 I/O（还可能命中 OS 缓存）。覆盖索引存储所需列；MVCC 还需要确认行可见性，所以 Index Only Scan 不保证 Heap Fetches 一定为零。</p><p>真实排查先用 EXPLAIN 查看计划和估计；EXPLAIN ANALYZE 会实际执行语句，可能产生负载和修改数据，不宜把该命令当成纯只读检查。查看实际结果需获得相应授权和安全环境。MySQL/InnoDB 的聚簇索引结构与 PostgreSQL 堆表不同。</p><a href="https://www.postgresql.org/docs/16/query-path.html">查询执行路径</a> · <a href="https://www.postgresql.org/docs/16/using-explain.html">EXPLAIN 使用</a> · <a href="https://www.postgresql.org/docs/16/indexes-index-only-scans.html">覆盖索引与可见性映射</a></details>
 </section>;
}
