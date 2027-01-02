import {useReducer,useState} from 'react'
import './raft-learning-lab.css'
type Entry={name:string;term:number}
type Sim={term:number;leader:'A'|'B';isolated:boolean;logs:Entry[][];commit:number;ack:string[];pending:string|null;note:string;stale:string|null}
type Action='write'|'replicate'|'partition'|'election'|'heal'|'reset'
const initial=():Sim=>({term:1,leader:'A',isolated:false,logs:[[],[],[]],commit:0,ack:[],pending:null,note:'A 是任期 1 的 Leader；三节点可通信，日志为空。',stale:null})
const upd=(s:Sim,patch:Partial<Sim>,note:string):Sim=>({...s,...patch,note})
function reduce(s:Sim,a:Action):Sim{
 if(a==='reset')return initial()
 const lead=s.leader==='A'?0:1
 if(a==='write'&&!s.pending&&!(s.leader==='B'&&s.commit===2)){
  const name=s.leader==='B'?'Z':s.isolated?'Y':'X'
  if(s.leader==='A'&&!s.isolated&&s.commit>0)return s
  const e={name,term:s.term}
  return upd(s,{logs:s.logs.map((l,i)=>i===lead?[...l,e]:l),pending:name,ack:[s.leader]},'客户端写入 '+name+'；Leader 已追加本地日志。只有自己的确认，尚未取得多数。')
 }
 if(a==='replicate'&&s.pending){
  if(s.isolated&&s.leader==='A')return upd(s,{},'A 被隔离，无法获得 B 或 C 的确认。只有 1/3，不能提交 Y；此时客户端可能超时。')
  const dest=s.leader==='A'?1:2
  const log=s.logs[lead]
  return upd(s,{logs:s.logs.map((l,i)=>i===dest?log.map(e=>({...e})):l),pending:null,ack:[s.leader,dest===1?'B':'C'],commit:log.length},'Leader 将日志复制给 '+(dest===1?'B':'C')+'，收到确认后拥有 2/3 多数；提交当前任期的 '+s.pending+'。第三节点或后续提交索引通知可能稍后跟上。')
 }
 if(a==='partition'&&s.term===1&&!s.isolated&&s.commit===1&&!s.pending)return upd(s,{isolated:true,ack:[],note:'链路断开：A 与 B/C 不互通；B、C 仍相连。A 可能尚不知道自己已失去多数。'},'已隔离 A。已提交的 X 保留；如果 A 收到新写入，它无法获得多数确认。')
 if(a==='election'&&s.isolated&&s.leader==='A'){
  const stale=s.pending
  return upd(s,{leader:'B',term:2,ack:[],pending:null,stale},'B 与 C 可通信，B 日志至少含已提交 X，且比 C 更新；C 可投票给 B。任期 2 中 B 成为 Leader，旧 A 的未提交 Y（若有）仍只是孤立日志。')
 }
 if(a==='heal'&&s.isolated&&s.leader==='B'&&!s.pending&&s.commit===2){
  const log=s.logs[1].map(e=>({...e}))
  return upd(s,{isolated:false,logs:[log.map(e=>({...e})),log,log.map(e=>({...e}))],stale:null},'链路恢复；A 看到高任期后退回 Follower。示例中冲突且未提交的 Y 被 Leader 日志覆盖，三个节点最终同步 X、Z；已提交 X 没有丢失。')
 }
 return s
}
export default function RaftLearningLab(){
 const [s,act]=useReducer(reduce,undefined,initial),[g,G]=useState<number|null>(null)
 const canWrite=!s.pending&&(s.leader==='B'?s.commit<2:s.isolated||s.commit===0)
 const leaderCanReach=!s.isolated||s.leader==='B'
 const names=['A','B','C']
 function reset(){act('reset');G(null)}
 return <section className="raft-lab" aria-labelledby="raft-title" data-testid="raft-lab">
  <div className="raft-lab-heading"><small>分布式一致性 · Raft 简化实验</small><h2 id="raft-title">三节点写入为什么需要多数确认？</h2><p>从正常提交 X 开始，再隔离 Leader A，尝试写 Y，最后由多数分区选举 B、提交 Z 并修复孤立日志。本课固定三个投票节点，模拟安全性核心，不连接任何真实集群。</p></div>
  <div className="raft-lab-counters"><div>当前最高任期<strong data-testid="raft-term">{s.term}</strong></div><div>当前教学 Leader<strong data-testid="raft-leader">{s.leader}</strong></div><div>多数门槛<strong>2 / 3</strong></div><div>当前 Leader 多数可达<strong data-testid="raft-reachable">{leaderCanReach?'是':'否'}</strong></div><div>提交日志序号<strong data-testid="raft-commit">{s.commit}</strong></div><div>本次日志确认<strong data-testid="raft-acks">{s.ack.length} / 3</strong></div></div>
  <div className="raft-lab-topology"><div className="raft-lab-network"><b>客户端写入 → {s.leader}</b>{s.isolated?' ｜ A 隔离；B ↔ C':' ｜ A ↔ B ↔ C 全连通'}</div>
   <div className="raft-lab-nodes">{s.logs.map((log,i)=><article key={i} className={'raft-lab-node'+(s.isolated&&i===0?' raft-lab-isolated':'')} data-raft-node={names[i]}><h3>节点 {names[i]}</h3><span>{s.leader===names[i]?'Leader':s.isolated&&i===0&&s.term===2?'旧 Leader（尚不知任期 2）':'Follower'}</span><div className="raft-lab-log">{log.map((e,j)=><div key={j} className={j<s.commit&&e.name!=='Y'?'raft-lab-committed':'raft-lab-tentative'} data-raft-entry={e.name}><b>{j+1}: {e.name}</b><small>任期 {e.term} · {e.name==='Y'?'未提交':j<s.commit?'已提交条目¹':'待提交'}</small></div>)}{!log.length&&<p>日志空</p>}</div></article>)}</div>
  </div>
  <p className="raft-lab-caption">¹ 高亮表示该条目在教学全局视图中已提交，不表示所有 Follower 已收知 commitIndex 或已经应用状态机。</p>
  <div className="raft-lab-controls"><button type="button" data-testid="raft-write" disabled={!canWrite} onClick={()=>act('write')}>追加新写入</button><button type="button" data-testid="raft-replicate" disabled={!s.pending} onClick={()=>act('replicate')}>复制并检查多数确认</button><button type="button" data-testid="raft-partition" disabled={s.isolated||s.term!==1||s.commit!==1||!!s.pending} onClick={()=>act('partition')}>隔离 A</button><button type="button" data-testid="raft-election" disabled={!s.isolated||s.leader!=='A'} onClick={()=>act('election')}>多数分区选举 B</button><button type="button" data-testid="raft-heal" disabled={!s.isolated||s.leader!=='B'||s.commit!==2} onClick={()=>act('heal')}>恢复网络并同步</button><button type="button" data-testid="raft-reset" onClick={reset}>重置实验</button></div>
  <div className="raft-lab-feedback" data-testid="raft-feedback" role="status">{s.note}</div>
  <div className="raft-lab-result"><span>等待多数的写入：<b data-testid="raft-pending">{s.pending||'无'}</b></span><span>当前孤立未提交：<b data-testid="raft-stale">{s.stale||'无'}</b></span></div>
  <details><summary>详细原理与模型边界</summary><p><b>任期 Term</b>：逻辑轮次，节点遇到更高任期更新状态。<b>Leader</b>：接收客户端写入并复制日志。<b>多数派（quorum）</b>：固定三节点需两票，本例提交当前任期条目需要复制至多数。<b>Log / commitIndex</b>：已追加日志不一定已提交；已提交条目才能依据协议推进状态机。</p><p>正常时 A 复制 X 至 B 并获 ACK，因此 X 在多数节点中。隔离后 A 可能保留旧 Leader 身份，追加的 Y 不能提交。B 日志比 C 更新，故演示假设二者选举 B；真实 Raft 包含随机选举超时、投票规则、日志新旧检查、AppendEntries 一致性判断及更复杂故障状态。B 复制当前任期 Z 时，C 同步 X、Z；A 恢复后冲突的未提交 Y 可被截断。本课不处理成员变更、稳定存储故障、精确选举定时或客户端幂等。</p></details>
  <details><summary>异步副本、性能和排障</summary><p>某些异步复制方案可在主节点确认后由副本稍后追赶，因此确认延迟较低，但故障时未复制的最近写入可能不可用或丢失（取决于机制）。本模型需等待多数确认，网络延迟影响提交，失去多数就不能安全继续提交；多数存活也不意味着每台节点都在线。实际产品可按配置提供不同读一致性或选举行为。</p><p>排查宜先查看可达性、当前任期与 Leader 变化、提交/应用日志落后量、写入延迟或超时错误。日志落后与高延迟可能与磁盘同步、网络或节点资源有关，并非只有一种根因。这里所有状态均为虚构，不进行真实集群修改。</p><p>参考：<a href="https://raft.github.io/raft.pdf" target="_blank" rel="noreferrer">Raft 原论文</a> · <a href="https://etcd.io/docs/v3.6/faq/" target="_blank" rel="noreferrer">etcd FAQ</a>。</p></details>
  <details><summary>预测题</summary><p>三节点中 A 被隔离，B/C 仍相连。旧 A 收到 Y 并写入自身日志，但没有其它确认。能确认提交 Y 吗？</p><div className="raft-lab-controls">{['能，只要本地日志存在','不能，只有 1/3 确认','需要三节点同时确认，任何故障都不可用'].map((v,i)=><button key={v} type="button" aria-pressed={g===i} onClick={()=>G(i)}>{v}</button>)}</div>{g!==null&&<p role="status">{g===1?'正确：固定三节点的多数门槛是 2，孤立 A 无法提交。':'再试试：单个节点不是多数，三节点也并不要求全部确认。'}</p>}</details>
 </section>
}
