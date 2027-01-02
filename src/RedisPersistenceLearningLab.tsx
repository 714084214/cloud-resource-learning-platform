import {useReducer,useState} from 'react'
import './redis-persistence-learning-lab.css'
type Mode='rdb'|'always'|'everysec'
type Op={kind:'SET';key:string;value:string}|{kind:'DEL';key:string}
type KV=Record<string,string>
type State={mode:Mode;mem:KV;rdb:KV;durable:Op[];buffer:Op[];appends:number;dirty:number;crashed:boolean;note:string;lost:string[]}
type Action={type:'mode';mode:Mode}|{type:'op';op:Op}|{type:'snapshot'|'sync'|'crash'|'restart'|'reset'}
const base=():KV=>({'order:1':'paid','order:2':'pending'})
const initial=(mode:Mode='rdb'):State=>({mode,mem:base(),rdb:base(),durable:[{kind:'SET',key:'order:1',value:'paid'},{kind:'SET',key:'order:2',value:'pending'}],buffer:[],appends:0,dirty:0,crashed:false,note:'示例从两个已有且已持久化的键开始。选择持久化模式，再修改键值。',lost:[]})
function apply(kv:KV,op:Op):KV{
 if(op.kind==='SET')return {...kv,[op.key]:op.value}
 const copy={...kv};delete copy[op.key];return copy
}
const replay=(ops:Op[])=>ops.reduce(apply,{} as KV)
function reduce(s:State,a:Action):State{
 if(a.type==='reset')return initial()
 if(a.type==='mode')return initial(a.mode)
 if(a.type==='restart'&&s.crashed){const mem=s.mode==='rdb'?{...s.rdb}:replay(s.durable);return {...s,mem,crashed:false,dirty:0,note:'模拟重启：从 '+(s.mode==='rdb'?'最后完成的 RDB 快照':'磁盘已同步的 AOF 日志')+' 恢复。未持久化改动没有恢复。'}}
 if(s.crashed)return s
 if(a.type==='op'){
 const mem=apply(s.mem,a.op),buffer=s.mode==='everysec'?[...s.buffer,a.op]:s.buffer,durable=s.mode==='always'?[...s.durable,a.op]:s.durable
 return {...s,mem,buffer,durable,appends:s.appends+(s.mode==='rdb'?0:1),dirty:s.dirty+1,note:(a.op.kind==='SET'?'写入 '+a.op.key+' = '+a.op.value:'删除 '+a.op.key)+'。'+(s.mode==='rdb'?'内存已改变，RDB 尚未产生新快照。':s.mode==='always'?'本模型本次 AOF 追加并同步完成。':'本模型追加至未同步区，等待下一次同步。')}
 }
 if(a.type==='snapshot'&&s.mode==='rdb')return {...s,rdb:{...s.mem},dirty:0,note:'示例快照写入完成，保存当前键值状态。后续写入不会自动补入这个快照。'}
 if(a.type==='sync'&&s.mode==='everysec')return {...s,durable:[...s.durable,...s.buffer],buffer:[],note:'示例同步完成，将此前 AOF 未同步区全部纳入已同步日志。'}
 if(a.type==='crash'){
  const recovered=s.mode==='rdb'?s.rdb:replay(s.durable)
  const lost=Array.from(new Set([...Object.keys(s.mem),...Object.keys(recovered)])).filter(k=>s.mem[k]!==recovered[k])
  return {...s,mem:{},buffer:[],crashed:true,lost,note:'模拟突然断电：内存清空，未同步 AOF 区丢失（故意选择最不利分支）。重新启动才能恢复磁盘已有状态。'}
 }
 return s
}
const modes:Record<Mode,string>={rdb:'仅 RDB 快照',always:'AOF · always',everysec:'AOF · everysec（手动模拟同步）'}
const show=(op:Op)=>op.kind==='SET'?'SET '+op.key+' '+op.value:'DEL '+op.key
export default function RedisPersistenceLearningLab(){
 const [s,act]=useReducer(reduce,undefined,()=>initial()),[guess,G]=useState<number|null>(null)
 const [key,K]=useState('order:1'),[value,V]=useState('shipped')
 const data=s.mode==='rdb'?s.rdb:replay(s.durable)
 function reset(){act({type:'reset'});K('order:1');V('shipped');G(null)}
 function op(kind:'SET'|'DEL'){if(key.trim())act({type:'op',op:kind==='SET'?{kind,key:key.trim(),value}:{kind,key:key.trim()}})}
 const rows=(kv:KV)=>Object.entries(kv).map(([k,v])=><div key={k} data-rpersist-key={k}><b>{k}</b><span>{v}</span></div>)
 return <section className="rpersist-lab" aria-labelledby="rpersist-title" data-testid="rpersist-lab">
  <div className="rpersist-lab-head"><small>Redis · 持久化与恢复</small><h2 id="rpersist-title">内存里明明写成功了，重启为什么可能读到旧值？</h2><p>试试修改键、创建快照、同步 AOF，最后模拟突然断电。所有命令仅作为本页标签，使用虚构数据，不连接真实 Redis。切换模式会重置示例。</p></div>
  <div className="rpersist-lab-controls" role="group" aria-label="持久化模式">{(Object.keys(modes) as Mode[]).map(m=><button key={m} type="button" data-rpersist-mode={m} aria-pressed={s.mode===m} onClick={()=>act({type:'mode',mode:m})}>{modes[m]}</button>)}<button type="button" data-testid="rpersist-reset" onClick={reset}>重置</button></div>
  <div className="rpersist-lab-controls"><label>键 <input data-testid="rpersist-key" maxLength={25} value={key} onChange={e=>K(e.target.value)}/></label><label>值 <input data-testid="rpersist-value" maxLength={30} value={value} onChange={e=>V(e.target.value)}/></label><button data-testid="rpersist-set" disabled={s.crashed||!key.trim()} type="button" onClick={()=>op('SET')}>SET 写入</button><button data-testid="rpersist-del" disabled={s.crashed||!key.trim()} type="button" onClick={()=>op('DEL')}>DEL 删除</button></div>
  <div className="rpersist-lab-panes"><article className="rpersist-lab-pane"><h3>运行中内存</h3><p>{s.crashed?'实例已停，内存丢失。':'当前应用读写状态。'}</p><div data-testid="rpersist-memory">{rows(s.mem)}{Object.keys(s.mem).length===0&&<span>无键</span>}</div></article>
  <article className="rpersist-lab-pane"><h3>{s.mode==='rdb'?'RDB 最后成功快照':'AOF 已同步日志'}</h3><div data-testid="rpersist-durable">{rows(data)}{!Object.keys(data).length&&<span>无键</span>}</div>{s.mode!=='rdb'&&<ol>{s.durable.slice(-6).map((x,i)=><li key={i}>{show(x)}</li>)}</ol>}</article>
  <article className="rpersist-lab-pane"><h3>尚未持久的变化</h3>{s.mode==='everysec'?<><b data-testid="rpersist-buffer">{s.buffer.length} 条未同步追加</b><ol>{s.buffer.slice(-6).map((o,i)=><li key={i}>{show(o)}</li>)}</ol></>:<p data-testid="rpersist-buffer">{s.mode==='rdb'?s.dirty+' 次快照后操作':'0 条未同步追加'}</p>}<p>这些数字是操作阶段计数，不代表字节数、实际 dirty pages 或真实时间。</p></article></div>
  <div className="rpersist-lab-controls"><button data-testid="rpersist-snapshot" type="button" disabled={s.crashed||s.mode!=='rdb'} onClick={()=>act({type:'snapshot'})}>完成一次 RDB 快照</button><button data-testid="rpersist-sync" type="button" disabled={s.crashed||s.mode!=='everysec'||!s.buffer.length} onClick={()=>act({type:'sync'})}>完成一次 AOF 同步</button><button data-testid="rpersist-crash" type="button" disabled={s.crashed} onClick={()=>act({type:'crash'})}>模拟突然断电</button><button data-testid="rpersist-restart" type="button" disabled={!s.crashed} onClick={()=>act({type:'restart'})}>重新启动</button></div>
  <div className="rpersist-lab-note" data-testid="rpersist-feedback" role="status">{s.note}</div>
  <div className="rpersist-lab-stats"><div>内存键数<strong data-testid="rpersist-memory-count">{Object.keys(s.mem).length}</strong></div><div>磁盘可恢复键数<strong>{Object.keys(data).length}</strong></div><div>模拟故障丢失的键状态<strong data-testid="rpersist-lost">{s.lost.join('、')||'无差异'}</strong></div></div>
  <details><summary>详细原理、关键词与模型限制</summary><p><b>RDB</b>：某时点数据集的持久快照，快照之间的更改可能在事故后丢失。<b>AOF</b>：记录改变数据的操作，恢复时重放。<b>fsync</b>：请求将数据同步至存储；always 模式通常每次追加同步，everysec 通常按秒同步。此课用手动按钮模拟一次成功同步，忽略设备写缓存、同步延迟及错误，不测真实丢失秒数。未同步数据即使已进入系统缓存，也不能保证断电保留。</p><p>现代 Redis 可能采用多部分 AOF、RDB preamble 及 AOF rewrite 等方式，实际恢复路径依版本与配置。当启用 RDB 与 AOF 时，Redis 通常使用更完整的 AOF 来重建数据。主从复制是另一种可用性机制，并不是独立备份。删除也可能持久化，误删可传播到副本；备份、恢复演练及保留策略仍必需。</p></details>
  <details><summary>指标与只读排查</summary><p>可查看 INFO persistence 中 RDB 后台保存状态、最后成功时间、距上次保存的写操作数、AOF 缓冲与同步延迟相关字段。具体字段随版本变化；结合磁盘空间、I/O 延迟、错误日志和实例内存。RDB 后台保存及 AOF rewrite 可能产生 fork 和写时复制开销；内存大小不等于持久文件大小。持久化失败时先查权限、磁盘、日志及备份可恢复性，避免手工删除文件。</p><p>官方资料：<a href="https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/" target="_blank" rel="noreferrer">Redis 持久化</a> · <a href="https://redis.io/docs/latest/operate/oss_and_stack/management/replication/" target="_blank" rel="noreferrer">复制</a> · <a href="https://redis.io/docs/latest/commands/info/" target="_blank" rel="noreferrer">INFO 指标</a>。</p></details>
  <details><summary>预测练习</summary><p>仅 RDB 模式中，快照包含 order:1=paid。之后 SET 为 shipped，未生成新快照就突然断电。重启读到什么？</p><div className="rpersist-lab-controls">{['paid','shipped','一定完全丢失这个 key'].map((v,i)=><button key={v} type="button" aria-pressed={guess===i} onClick={()=>G(i)}>{v}</button>)}</div>{guess!==null&&<p role="status">{guess===0?'正确：旧快照中的 paid 得以恢复，但后续 shipped 没有保存。':'再想想：只有最后成功快照中的值可恢复。'}</p>}</details>
 </section>
}
