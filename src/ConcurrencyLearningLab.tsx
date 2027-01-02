import React,{useState} from 'react'
import './concurrency-learning-lab.css'
type Mode='race'|'lock'|'atomic'
type Id='T1'|'T2'
type Stage='read'|'compute'|'write'|'done'
type Thread={stage:Stage;local:number|null;waiting:boolean}
type Event={id:Id;text:string;count:number;kind:'read'|'compute'|'write'|'wait'|'atomic'}
type Model={count:number;owner:Id|null;threads:Record<Id,Thread>;events:Event[]}
const fresh=():Thread=>({stage:'read',local:null,waiting:false})
const initial=():Model=>({count:0,owner:null,threads:{T1:fresh(),T2:fresh()},events:[]})
const other=(id:Id):Id=>id==='T1'?'T2':'T1'
function advance(m:Model,id:Id,mode:Mode):Model{
 const t=m.threads[id]
 if(t.stage==='done')return m
 let thread={...t},count=m.count,owner=m.owner,text='',kind:Event['kind']='read'
 if(mode==='atomic'){
  count++;thread={stage:'done',local:null,waiting:false};text='一次原子 +1 完成，不能把它拆为可被另一个线程插入的读改写步骤。';kind='atomic'
 }else if(mode==='lock'&&owner!==null&&owner!==id){
  if(thread.waiting)return m
  thread.waiting=true;kind='wait';text='尝试获取互斥锁失败：'+owner+' 持有锁，不能进入临界区。'
 }else if(t.stage==='read'){
  if(mode==='lock')owner=id
  thread={stage:'compute',local:count,waiting:false};text=(mode==='lock'?'获得锁，':'')+'读取共享计数 '+count+' 到本地临时值。';kind='read'
 }else if(t.stage==='compute'){
  thread={stage:'write',local:(t.local??0)+1,waiting:false};text='使用本地旧值计算 +1 = '+thread.local+'；共享计数还未修改。';kind='compute'
 }else{
  count=t.local??count;thread={stage:'done',local:t.local,waiting:false}
  if(mode==='lock')owner=null
  text='把本地结果 '+count+' 写回共享计数。'+(mode==='lock'?'临界区结束并释放锁。':'');kind='write'
 }
 const threads={...m.threads,[id]:thread}
 if(mode==='lock'&&owner===null&&threads[other(id)].waiting)
   threads[other(id)]={...threads[other(id)],waiting:false}
 return {count,owner,threads,events:[...m.events,{id,text,count,kind}]}
}
const titles:Record<Mode,string>={race:'普通读—改—写',lock:'互斥锁保护整个临界区',atomic:'原子自增'}
const stageLabel:Record<Stage,string>={read:'待读取',compute:'待计算',write:'待写回',done:'已完成'}
export default function ConcurrencyLearningLab(){
 const [mode,U]=useState<Mode>('race'),[state,S]=useState<Model>(initial),[prediction,Q]=useState<'one'|'two'|null>(null),[show,V]=useState(false)
 const finished=state.threads.T1.stage==='done'&&state.threads.T2.stage==='done'
 function reset(m:Mode=mode){U(m);S(initial());Q(null);V(false)}
 function preset(){
  let m=initial()
  // Same attempt order across modes; lock can prevent the second reader entering early.
  const order:Id[]=['T1','T2','T1','T2','T1','T2','T2','T2']
  for(const id of order)m=advance(m,id,mode)
  S(m);V(false)
 }
 const card=(id:Id)=>{const t=state.threads[id],blocked=mode==='lock'&&state.owner!==null&&state.owner!==id
  return <article className="conc-lab-thread" data-conc-thread={id} data-stage={t.stage} data-waiting={t.waiting?'yes':'no'}><h4>{id} · 线程</h4><p>{t.waiting?'等待锁':stageLabel[t.stage]}</p><div className="conc-lab-local">本地临时值 <b data-conc-local={id}>{t.local??'—'}</b></div><button type="button" data-conc-step={id} disabled={t.stage==='done'||(blocked&&t.waiting)} onClick={()=>{S(old=>advance(old,id,mode));V(false)}}>{t.stage==='done'?'已完成':blocked?'尝试获取锁':mode==='atomic'?'执行一次原子 +1':t.stage==='read'?(mode==='lock'?'加锁并读取':'读取共享值'):t.stage==='compute'?'计算 +1':'写回'+(mode==='lock'?'并释放锁':'')}</button></article>
 }
 return <section className="conc-lab" data-testid="concurrency-lab" aria-label="共享变量与并发互斥实验">
  <div className="conc-lab-head"><small>操作系统 / 语言运行时 · 并发</small><h3>两个线程都执行 +1，结果为什么可能只有 1？</h3><p>两个线程各执行一次共享计数自增，初始为 0。你控制每一步的执行交错，观察本地临时值、共享状态和锁。</p></div>
  <div className="conc-lab-controls"><label>实现方式 <select value={mode} data-testid="conc-mode" onChange={e=>reset(e.target.value as Mode)}>{(Object.keys(titles) as Mode[]).map(k=><option key={k} value={k}>{titles[k]}</option>)}</select></label><button type="button" data-testid="conc-preset" onClick={preset}>演示相同交错顺序</button><button type="button" data-testid="conc-reset" onClick={()=>reset()}>重置</button></div>
  <div className="conc-lab-shared"><div><strong>共享 counter</strong><b data-testid="conc-counter">{state.count}</b><small>若两个更新都不丢失，预期为 2</small></div><div><strong>互斥锁</strong><b data-testid="conc-lock">{mode!=='lock'?'未使用':state.owner??'空闲'}</b><small>{mode==='lock'?'只有持有者能执行临界区':'普通 / 原子更新不经过此锁'}</small></div></div>
  <div className="conc-lab-threads">{card('T1')}{card('T2')}</div>
  <div className="conc-lab-status" role="status" aria-live="polite" data-testid="conc-status" data-complete={finished?'yes':'no'}>{finished?state.count===2?'完成：两个更新都被保留。':'完成：两个线程都写回，但发生丢失更新，结果 '+state.count+'。':state.events.at(-1)?.text??'分别点击 T1 / T2，试着让两者先读取，再计算和写回。'}</div>
  <div className="conc-lab-timeline"><h4>执行时间线（人为选择交错）</h4>{state.events.length?<ol>{state.events.map((e,i)=><li key={i} data-conc-event={e.kind}><b>{i+1}. {e.id}</b><span>{e.text}</span><small>共享值 {e.count}</small></li>)}</ol>:<p>尚未执行任何一步。</p>}</div>
  <div className="conc-lab-predict"><strong>预测：普通读改写中，两个线程都先读到 0，各自计算 +1，再分别写回，最终值是多少？</strong><div className="conc-lab-controls"><button type="button" data-conc-guess="one" aria-pressed={prediction==='one'} onClick={()=>{Q('one');V(false)}}>1</button><button type="button" data-conc-guess="two" aria-pressed={prediction==='two'} onClick={()=>{Q('two');V(false)}}>2</button><button type="button" data-testid="conc-reveal" disabled={prediction===null} onClick={()=>V(true)}>核对</button></div>{show&&<p data-testid="conc-feedback">{prediction==='one'?'回答正确。':'两次写回不一定意味着累计两次。'} 两个本地计算结果都是 1，第二次写回覆盖第一次结果，故最终为 1。</p>}</div>
  <details><summary>关键词与真实并发模型</summary><p>并发是多个任务在一段时间内交错推进，单核也可能发生；并行则指多个计算在同一时间执行。此实验以顺序交错的玩具模型解释丢失更新，不模拟 CPU 缓存一致性、指令重排或语言未定义行为。实际 data race 的可观察结果取决于语言内存模型，不能仅按本时间线预测。</p><p>互斥锁保护的是完整读改写临界区，而不只是单次写回；它也应满足相应语言的内存可见性规则。原子自增用不可分割的操作完成该计数更新，但不能自动保护多个变量组成的不变量，也不意味着所有实现都是无锁的。死锁是相互等待资源而无法前进的另一种现象；本例只有一个锁，不模拟多锁死锁。</p><p>官方参考（Java 并发教程作为真实机制示例）：<a href="https://docs.oracle.com/javase/tutorial/essential/concurrency/interfere.html">线程干扰</a> · <a href="https://docs.oracle.com/javase/tutorial/essential/concurrency/locksync.html">互斥锁与同步</a> · <a href="https://docs.oracle.com/javase/tutorial/essential/concurrency/atomicvars.html">原子变量</a></p></details>
 </section>
}
