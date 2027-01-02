import React,{useState} from 'react'
import './language-gc-learning-lab.css'
type Id='A'|'B'|'C'|'D'|'E'
type Root='A'|'C'|'E'
type Heap=Id[]
type Roots=Root[]
const ids:Id[]=['A','B','C','D','E']
const rootsStart:Roots=['A','C','E']
const edges:Record<Id,Id[]>={A:['B'],B:[],C:['D'],D:['C'],E:[]}
const names:Record<Id,string>={A:'订单对象',B:'明细对象',C:'节点一',D:'节点二',E:'会话对象'}
const refCount=(id:Id,heap:Heap,roots:Roots)=>heap.includes(id)?roots.filter(r=>r===id).length+heap.filter(from=>edges[from].includes(id)).length:0
function reachable(heap:Heap,roots:Roots):Set<Id>{
 const seen=new Set<Id>(),todo:Id[]=[...roots]
 while(todo.length){const n=todo.pop()!;if(seen.has(n)||!heap.includes(n))continue;seen.add(n);todo.push(...edges[n])}
 return seen
}
function releaseZeros(heap:Heap,roots:Roots):Heap{
 let alive=[...heap],changed=true
 while(changed){const next=alive.filter(id=>refCount(id,alive,roots)>0);changed=next.length!==alive.length;alive=next}
 return alive
}
const rootNames:Record<Root,string>={A:'链式引用',C:'循环引用',E:'保活引用'}
const fmt=(set:Iterable<Id>)=>Array.from(set).sort().join('、')||'无'
export default function LanguageGcLearningLab(){
 const [roots,R]=useState<Roots>([...rootsStart]),[py,P]=useState<Heap>([...ids]),[go,G]=useState<Heap>([...ids]),[marked,M]=useState<Id[]|null>(null),[guess,Q]=useState<number|null>(null),[answer,A]=useState<number|null>(null),[note,N]=useState('先观察三个根引用及对象间的边，再删除一个根。')
 const live=reachable(ids,roots)
 const removed=ids.length-live.size
 const reset=()=>{R([...rootsStart]);P([...ids]);G([...ids]);M(null);Q(null);A(null);N('已重置两个运行时的示例堆。')}
 function remove(root:Root){
  const next=roots.filter(r=>r!==root),after=releaseZeros(py,next)
  R(next);P(after);Q(null);A(null)
  N('根 → '+root+' 已移除。CPython 模型立即释放引用归零的对象：'+fmt(py.filter(id=>!after.includes(id)))+'。Go 模型等待下一轮追踪。')
 }
 function collectPy(){
  const keep=reachable(py,roots),next=py.filter(id=>keep.has(id))
  P(next);N('CPython 循环收集器：回收本例中不可达的受跟踪对象 '+fmt(py.filter(id=>!next.includes(id)))+'。')
 }
 function markGo(){
  const next=Array.from(reachable(go,roots))
  M(next);N('Go 追踪标记：从根出发找到可达对象 '+fmt(next)+'。教学上暂时冻结引用图，下一步清扫。')
 }
 function sweepGo(){
  if(marked===null)return
  const next=go.filter(id=>marked.includes(id))
  G(next);M(null);N('Go 清扫：回收未标记的对象 '+fmt(go.filter(id=>!next.includes(id)))+'，已标记的继续保留。')
 }
 const graph=(lang:'py'|'go',heap:Heap)=><article className="lang-gc-lab-runtime" data-gc-runtime={lang}>
  <h4>{lang==='py'?'CPython · 引用计数 + 循环收集':'Go · 追踪式垃圾回收'}</h4>
  <p data-gc-alive={lang}>堆中对象 {heap.length}/5 · 已回收 {ids.length-heap.length}</p>
  <div className="lang-gc-lab-objects">
   {ids.map(id=>{const alive=heap.includes(id),reach=live.has(id),count=refCount(id,heap,roots),isMarked=lang==='go'&&marked?.includes(id)
    return <div key={id} data-gc-object={lang+'-'+id} data-state={!alive?'freed':reach?'reachable':'unreachable'} data-refcount={count} data-marked={isMarked?'yes':'no'} className={'lang-gc-lab-object '+(!alive?'lang-gc-lab-freed':reach?'lang-gc-lab-live':'lang-gc-lab-garbage')}>
      <strong>{id} · {names[id]}</strong><small>{!alive?'已回收':reach?'从根可达':'从根不可达'}{isMarked?' · 已标记':''}</small>
      {alive&&<><span>{lang==='py'?'引用数（示意）：'+count:'引用边数（仅对照）：'+count}</span><small>{edges[id].length?'指向 '+edges[id].join('、'):'无对象出边'}</small></>}
     </div>
   })}
  </div>
  <div className="lang-gc-lab-runtime-actions">{lang==='py'?<button type="button" data-testid="gc-py-collect" onClick={collectPy}>运行一次循环收集</button>:<><button type="button" data-testid="gc-go-mark" disabled={marked!==null} onClick={markGo}>① 标记可达对象</button><button type="button" data-testid="gc-go-sweep" disabled={marked===null} onClick={sweepGo}>② 清扫未标记对象</button></>}</div>
 </article>
 return <section className="lang-gc-lab" aria-label="CPython 与 Go 垃圾回收实验" data-testid="language-gc-lab">
  <div className="lang-gc-lab-head"><small>语言运行时 · 内存回收</small><h3>对象相互引用，为什么还可能被回收？</h3><p>同一组对象分别交给 CPython 和 Go 的教学模型。尝试删除变量的根引用，比较两种回收思路和发生的时机。</p></div>
  <div className="lang-gc-lab-roots"><h4>① 一张共同引用图</h4><div className="lang-gc-lab-rootcards">{(['A','C','E'] as Root[]).map(root=><div key={root} data-gc-root={root} className={roots.includes(root)?'':'lang-gc-lab-root-off'}><strong>{rootNames[root]}</strong><p>根 → {root}{root==='A'?' → B':root==='C'?' ⇄ D':''}</p><button type="button" data-gc-remove={root} disabled={!roots.includes(root)||marked!==null} onClick={()=>remove(root)}>{roots.includes(root)?'移除根 → '+root:'根已移除'}</button></div>)}</div><small>根表示可从运行中的程序直接找到的引用；A→B 和 C⇄D 是对象内部的引用边。删除根不等于直接删除对象。</small></div>
  <div className="lang-gc-lab-quiz"><strong>预测：当前图中从根不可达的对象共几个？（包括已经回收的对象）</strong><div className="lang-gc-lab-controls">{[0,1,2,3,4,5].map(n=><button type="button" key={n} data-gc-guess={n} aria-pressed={guess===n} onClick={()=>{Q(n);A(null)}}>{n}</button>)}<button type="button" data-testid="gc-reveal" disabled={guess===null} onClick={()=>A(removed)}>验证预测</button></div>{answer!==null&&<p data-testid="gc-prediction">{guess===answer?'预测正确。':'再对照根与引用边。'} 不可达：{fmt(ids.filter(id=>!live.has(id)))}（{answer} 个）。</p>}</div>
  <div className="lang-gc-lab-compare">{graph('py',py)}{graph('go',go)}</div>
  <div className="lang-gc-lab-note" role="status" aria-live="polite" data-testid="gc-status">{note}</div><button type="button" data-testid="gc-reset" onClick={reset}>重置示例堆</button>
  <details><summary>真实运行时的区别和限制</summary><p>CPython 通常以引用计数管理对象生命周期，另有追踪容器引用关系的循环收集器；互相引用但不再可达的对象可由后者发现。实际释放时机受版本、实现、扩展、自由线程构建、终结器、隐藏引用等影响；其他 Python 解释器未必使用同一机制。这里操作的是示意强引用，不等于 sys.getrefcount 的真实值（它可能包含临时引用等）。</p><p>Go 使用追踪思路识别可达对象，现代实现通常包含与应用并发执行的标记阶段、短暂停顿以及清扫；具体阶段、调度和屏障随版本变化。这里将标记和清扫拆成两步并固定引用图，不模拟写屏障。实际 GC 不保证立即运行，也不保证局部变量总是按源码作用域存活。</p><p>对象成为不可达、堆分配器可复用内存和操作系统看到的 RSS 下降，是三个不同概念。实验不表示真实进程内存会立即下降。</p><p>官方参考：<a href="https://docs.python.org/3/library/gc.html">Python gc</a> · <a href="https://docs.python.org/3/library/sys.html#sys.getrefcount">Python sys.getrefcount</a> · <a href="https://go.dev/doc/gc-guide">Go GC Guide</a></p></details>
 </section>
}
