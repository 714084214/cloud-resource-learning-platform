import { useReducer, useState } from 'react'
import './innodb-delete-learning-lab.css'

type Stage = 'live' | 'marked' | 'committed' | 'purged' | 'reused'
type State = {stage:Stage; snapshot:boolean; note:string; events:string[]; redo:number; binlog:number}
type Action = 'open'|'close'|'delete'|'commit'|'rollback'|'purge'|'insert'|'reset'
const initial=():State=>({stage:'live',snapshot:false,note:'虚构订单 #42 存在于聚簇索引和二级索引中。可以先开启旧读视图，再模拟删除。',events:[],redo:0,binlog:0})
const record=(s:State,patch:Partial<State>,note:string):State=>({...s,...patch,note,events:[note,...s.events].slice(0,5)})
function reduce(s:State,a:Action):State {
  if(a==='reset') return initial()
  if(a==='open' && s.stage==='live'&&!s.snapshot) return record(s,{snapshot:true},'旧一致性读快照已建立，会保留此刻可见的订单 #42。')
  if(a==='close'&&s.snapshot) return record(s,{snapshot:false},'旧读视图结束；若删除已提交，且不存在其他需要旧版本的读视图，才可继续 purge。')
  if(a==='delete'&&s.stage==='live') return record(s,{stage:'marked',redo:s.redo+1},'DELETE 事务未提交：将聚簇记录与对应二级索引记录标记删除，保留 undo 信息。删除者自己看不到旧订单，其他会话的普通一致性读仍看到已提交版本。')
  if(a==='commit'&&s.stage==='marked') return record(s,{stage:'committed',binlog:s.binlog+1},'提交删除后，新读视图不再看到订单 #42。若已存在旧视图，它仍可能借助 undo 读取旧版本；提交并不立即 purge。')
  if(a==='rollback'&&s.stage==='marked') return record(s,{stage:'live',redo:s.redo+1},'删除事务回滚，undo 用于撤销删除标记。旧订单恢复可见。这次未产生已提交的 DELETE binlog 示例事件。')
  if(a==='purge'&&s.stage==='committed') {
    if(s.snapshot)return record(s,{},'purge 暂不能清除此记录：旧读视图仍可能需要历史版本。先结束旧快照，再观察。')
    return record(s,{stage:'purged',redo:s.redo+1},'模拟 purge 清除不再需要的删除标记记录和旧版本，使页内插槽具备复用机会。表空间文件示例大小仍为 100 MiB。')
  }
  if(a==='insert'&&s.stage==='purged')return record(s,{stage:'reused',redo:s.redo+1,binlog:s.binlog+1},'模拟新订单 #86 一次已提交插入，恰好复用空闲插槽。累计分配文件空间仍不变；真实复用取决于数据与索引页位置及大小。')
  return s
}
export default function InnoDBDeleteLearningLab() {
  const [s,act]=useReducer(reduce,undefined,initial)
  const [guess,G]=useState<number|null>(null)
  const mark=s.stage==='marked'||s.stage==='committed', purged=s.stage==='purged', reused=s.stage==='reused'
  const visible=s.stage==='live'||reused, old=s.snapshot?'可读旧订单 #42':'未开启旧读视图'
  const state=purged?'空闲插槽':reused?'有效：#86':mark?'删除标记：#42':'有效：#42'
  const undo=mark?'保留旧记录版本所需信息':s.stage==='purged'||reused?'删除相关历史不再需要':'无本例待清理的删除历史'
  const remaining=purged?1:0
  function reset(){act('reset');G(null)}
  return <section className="inno-del-lab" data-testid="inno-del-lab" aria-labelledby="inno-del-title">
    <div className="inno-del-lab-head"><small>MySQL / InnoDB · MVCC 与页内回收</small><h2 id="inno-del-title">执行 DELETE 之后，索引、undo 和磁盘分别发生什么？</h2><p>用一条订单的简化示例比较逻辑删除、事务提交、旧快照、purge 与空间复用。只模拟常见的普通一致性读和独立表空间，不发送任何数据库命令。</p></div>
    <div className="inno-del-lab-controls" role="group" aria-label="旧读视图"><button type="button" data-testid="inno-old-open" disabled={s.stage!=='live'||s.snapshot} onClick={()=>act('open')}>开启旧读视图</button><button type="button" data-testid="inno-old-close" disabled={!s.snapshot} onClick={()=>act('close')}>结束旧读视图</button><button type="button" data-testid="inno-reset" onClick={reset}>重置实验</button></div>
    <div className="inno-del-lab-read"><div><span>当前操作事务（自身可见）</span><strong data-testid="inno-current">{s.stage==='marked'?'旧订单不可见（未提交）':visible?(reused?'可见 #86':'可见 #42'):'旧订单不可见'}</strong></div><div><span>另一会话 · 新的一致性读</span><strong data-testid="inno-new">{s.stage==='marked'||s.stage==='live'?'可见 #42':reused?'可见 #86':'查不到 #42'}</strong></div><div><span>早先开启并保留的读视图</span><strong data-testid="inno-old">{old}</strong></div></div>
    <div className="inno-del-lab-path"><div className="inno-del-lab-pane"><h3>聚簇索引叶子</h3><p>完整行与版本信息（教学模型）</p><div className="inno-del-lab-slot">{purged?'空闲槽位':reused?'主键 #86 · 金额 50':'主键 #42 · 金额 80'}<strong data-testid="inno-cluster" data-state={s.stage}>{state}</strong></div></div><div className="inno-del-lab-pane"><h3>二级索引叶子</h3><p>订单状态 + 主键</p><div className="inno-del-lab-slot">{purged?'空闲槽位':reused?'待处理 → #86':'待处理 → #42'}<strong data-testid="inno-secondary" data-state={s.stage}>{state}</strong></div></div><div className="inno-del-lab-pane"><h3>undo 历史</h3><p>用于回滚和构造一致性读旧版本</p><div className="inno-del-lab-slot" data-testid="inno-undo">{undo}</div></div></div>
    <div className="inno-del-lab-controls" role="group" aria-label="删除与回收操作"><button data-testid="inno-delete" type="button" disabled={s.stage!=='live'} onClick={()=>act('delete')}>① DELETE 标记</button><button data-testid="inno-commit" type="button" disabled={s.stage!=='marked'} onClick={()=>act('commit')}>② COMMIT</button><button data-testid="inno-rollback" type="button" disabled={s.stage!=='marked'} onClick={()=>act('rollback')}>② ROLLBACK</button><button data-testid="inno-purge" type="button" disabled={s.stage!=='committed'} onClick={()=>act('purge')}>③ 尝试 purge</button><button data-testid="inno-insert" type="button" disabled={!purged} onClick={()=>act('insert')}>④ INSERT 复用</button></div>
    <p role="status" className="inno-del-lab-feedback" data-testid="inno-feedback">{s.note}</p>
    <div className="inno-del-lab-read"><div><span>示意已分配 .ibd</span><strong data-testid="inno-size">100 MiB</strong></div><div><span>可复用示意插槽</span><strong data-testid="inno-reuse">{remaining}</strong></div><div><span>Redo 变更阶段（非字节）</span><strong data-testid="inno-redo">{s.redo}</strong></div><div><span>已提交 binlog 业务阶段</span><strong data-testid="inno-binlog">{s.binlog}</strong></div></div>
    <details><summary>详细原理：三种日志的职责</summary><p><b>Undo</b> 保存回滚、版本构造所需信息；删除标记与相关历史并不随 COMMIT 无条件立刻清理。<b>Redo</b> 记录引擎恢复所需变化，崩溃后支持重做；回滚、purge 也可能产生内部变化。<b>Binlog</b> 在启用时记录已提交业务事务供复制或基于备份的时间点恢复，具体格式和持久性受配置影响。本实验仅统计示意阶段，不表示真实日志条数、容量或精确写入时机。</p></details>
    <details><summary>表空间为什么不立即缩小？</summary><p>DELETE、COMMIT、purge 是不同阶段；purge 后释放的内部空间通常可供相同表空间后续分配，不自动退回文件系统。本例假设 file-per-table 和 100 MiB 已分配页，数据和索引页复用位置被简化。共享系统或通用表空间中的空间释放规则不同，不能当成每表独占 .ibd。表重建有时能减少独立表文件大小，但可能需要额外磁盘空间、日志及锁/维护窗口；是否在线与具体版本、算法、表结构有关。生产环境应先读状态、确认快照、磁盘、备份恢复及审批。</p><p>官方资料：<a href="https://dev.mysql.com/doc/refman/8.4/en/innodb-multi-versioning.html" target="_blank" rel="noreferrer">InnoDB 多版本机制</a> · <a href="https://dev.mysql.com/doc/refman/8.4/en/innodb-purge-configuration.html" target="_blank" rel="noreferrer">Purge</a> · <a href="https://dev.mysql.com/doc/refman/8.4/en/innodb-file-per-table-tablespaces.html" target="_blank" rel="noreferrer">独立表空间</a> · <a href="https://dev.mysql.com/doc/refman/8.4/en/innodb-redo-log.html" target="_blank" rel="noreferrer">Redo log</a>。</p></details>
    <details><summary>关键词与自测</summary><p><b>Delete mark</b>：记录删除标记，区别于彻底物理移除。<b>Read view</b>：决定一致性读可见版本的视图。<b>Purge</b>：清理不再需要的旧版本和已删除记录。<b>页内复用</b>：使用已有分配空间而非必然缩小文件。</p><p>删除已提交，但旧快照仍需读取该行。哪项正确？</p><div className="inno-del-lab-controls">{['可以马上清理全部相关历史','旧快照可能阻碍 purge 回收','必须手工删除 undo 文件'].map((t,i)=><button type="button" key={t} aria-pressed={guess===i} onClick={()=>G(i)}>{t}</button>)}</div>{guess!==null&&<p role="status">{guess===1?'正确：先确认旧视图的存在及相关历史是否仍需保留。':'再想想：旧视图可能仍依赖历史版本，提交并不保证历史立即可清理。'}</p>}</details>
    {!!s.events.length&&<details><summary>最近步骤</summary><ol>{s.events.map((e,i)=><li key={i}>{e}</li>)}</ol></details>}
  </section>
}
