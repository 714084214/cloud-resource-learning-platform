import {useState} from 'react';
import './innodb-write-learning-lab.css';

type Phase='idle'|'updated'|'prepared'|'binlogged'|'committed'|'crashed'|'recovered';
type State={phase:Phase;buffer:number|null;disk:number;undo:boolean;redo:'none'|'volatile'|'prepared'|'committed';binlog:boolean;outcome:'none'|'committed'|'rolledback';note:string};
type Action='update'|'prepare'|'binlog'|'commit'|'checkpoint'|'crash'|'recover';
const initial:State={phase:'idle',buffer:100,disk:100,undo:false,redo:'none',binlog:false,outcome:'none',note:'初始数据页余额 100。选择更新，观察各日志和数据页的先后关系。'};
function allowed(s:State,a:Action):boolean{
 if(a==='update')return s.phase==='idle';
 if(a==='prepare')return s.phase==='updated';
 if(a==='binlog')return s.phase==='prepared';
 if(a==='commit')return s.phase==='binlogged';
 if(a==='checkpoint')return ['prepared','binlogged','committed'].includes(s.phase)&&s.disk!==120;
 if(a==='crash')return ['updated','prepared','binlogged','committed'].includes(s.phase);
 return a==='recover'&&s.phase==='crashed';
}
function transition(s:State,a:Action):State{
 if(!allowed(s,a))return s;
 switch(a){
 case 'update':return {...s,phase:'updated',buffer:120,undo:true,redo:'volatile',note:'事务更新余额 100 → 120：缓冲池中的页已变脏；undo 记录旧值供回滚等使用；redo 记录页的修改。此例暂不强制刷日志。'};
 case 'prepare':return {...s,phase:'prepared',redo:'prepared',note:'引擎进入 prepare。示例假设相关 redo（包括恢复 undo 所需变更）已持久化；事务尚未提交。'};
 case 'binlog':return {...s,phase:'binlogged',binlog:true,note:'Server 层把本事务事件与完成标识 XID 写入 binlog 并同步至持久介质。此时若崩溃，两阶段提交恢复可根据有效 binlog 决定该 prepared 事务应提交。客户端还没有获得成功响应。'};
 case 'commit':return {...s,phase:'committed',redo:'committed',outcome:'committed',note:'InnoDB 完成提交，客户端收到成功响应。示例强持久化配置下，即使脏数据页尚未落盘，也可通过 redo 恢复提交效果。'};
 case 'checkpoint':return {...s,disk:120,note:'示意将此脏页写入表空间，并推进可满足条件的检查点。WAL 要求页的相关 redo 先持久化；即使事务未提交，页也可能落盘，仍需 undo 维持逻辑正确性。真实检查点涉及全库，不是单页按钮。'};
 case 'crash':return {...s,phase:'crashed',buffer:null,undo:s.redo!=='volatile'&&s.undo,redo:s.redo==='volatile'?'none':s.redo,note:'模拟进程与 OS 故障，内存丢失。保留本实验已持久化的 redo、binlog 和表空间；主机存储介质损坏不在范围。'};
 case 'recover':{
 const committed=s.redo==='committed'||(s.redo==='prepared'&&s.binlog),v=committed?120:100;
 return {...s,phase:'recovered',buffer:v,disk:s.disk,outcome:committed?'committed':'rolledback',note:committed?'恢复重放必要 redo，已提交/有效 binlog 决定提交的事务保留 120；恢复后的缓冲池最终可见值为 120。表空间最终一致性还需后续刷页。':'若有持久化的未提交变更，恢复先重放必要 redo 再借助 undo 回滚它；本事务最终余额 100。若相关日志根本未持久化，原始页本就保留 100。'};
 }
 }
}
const buttons:{id:Action;label:string;hint:string}[]=[{id:'update',label:'事务 UPDATE',hint:'生成 undo + redo，修改缓冲页'},{id:'prepare',label:'引擎 PREPARE',hint:'示意持久化 redo'},{id:'binlog',label:'Server 写入并同步 binlog',hint:'提交决策记录'},{id:'commit',label:'完成 COMMIT',hint:'引擎提交并返回成功'},{id:'checkpoint',label:'刷脏页 / checkpoint',hint:'仅当 redo 已持久化'},{id:'crash',label:'模拟崩溃',hint:'丢失内存，保留已持久化介质'},{id:'recover',label:'重启并恢复',hint:'重放与回滚/完成提交'}];
export default function InnoDBWriteLearningLab(){
 const [s,setS]=useState<State>(initial),[prediction,setPrediction]=useState('');
 const crashed=s.phase==='crashed',recovered=s.phase==='recovered';
 const choose=(a:Action)=>setS(previous=>transition(previous,a));
 const expected=s.outcome==='committed'?'120':'100';
 return <section className="inno-write-lab" data-testid="innodb-write-learning-lab" aria-label="InnoDB 事务写入与恢复实验">
 <p className="inno-write-lab-tag">数据库原理 / MySQL 8.4 · InnoDB</p><h3>UPDATE 已写下去了吗？COMMIT 成功后为何还能有脏页？</h3><p>虚构单笔事务，余额 100 → 120。可在不同阶段模拟崩溃、恢复，并观察 redo、undo 和 binlog 的职责分离。</p>
 <div className="inno-write-lab-assumption"><strong>本实验假设</strong><p>启用 binlog；innodb_flush_log_at_trx_commit=1、sync_binlog=1，存储正确兑现同步请求；单事务、简化两阶段提交。模拟的强持久化配置不是所有产品默认保证，也不涵盖磁盘损坏或复制延迟。undo 本身的页变更也通过 redo 保护。</p></div>
 <div className="inno-write-lab-stages" aria-label="事务阶段">
 {(['idle','updated','prepared','binlogged','committed'] as const).map((p,i)=><div key={p} data-active={s.phase===p}><small>{i+1}</small><b>{['初始','更新','Prepare','Binlog 同步','Commit'][i]}</b></div>)}
 </div>
 <div className="inno-write-lab-diagram">
 <div className="inno-write-lab-box" data-active={s.phase==='updated'}><strong>缓冲池 · 数据页</strong><b data-testid="inno-write-lab-buffer">{s.buffer??'丢失'}</b><small>{s.buffer===null?'崩溃清空内存':s.buffer===s.disk?'与示意表空间值相等':'脏页（内存值与磁盘不同）'}</small></div>
 <div className="inno-write-lab-box" data-active={s.phase==='updated'}><strong>Undo · 旧版本</strong><b data-testid="inno-write-lab-undo">{s.undo?'100':'—'}</b><small>回滚及 MVCC 所需；不等同备份</small></div>
 <div className="inno-write-lab-box" data-active={s.phase==='prepared'}><strong>Redo · WAL</strong><b data-testid="inno-write-lab-redo">{({none:'无',volatile:'内存',prepared:'持久化 Prepare',committed:'已提交记录'})[s.redo]}</b><small>记录修改与恢复所需状态</small></div>
 <div className="inno-write-lab-box" data-active={s.phase==='binlogged'}><strong>Binlog · Server 层</strong><b data-testid="inno-write-lab-binlog">{s.binlog?'持久化 XID':'无'}</b><small>复制、时间点恢复及提交协调</small></div>
 <div className="inno-write-lab-box" data-active={s.disk===120}><strong>表空间 · 磁盘页</strong><b data-testid="inno-write-lab-disk">{s.disk}</b><small>数据页值不代表事务已提交</small></div>
 <div className="inno-write-lab-box" data-active={s.phase==='committed'||recovered}><strong>事务最终结果</strong><b data-testid="inno-write-lab-outcome">{s.outcome==='committed'?'已提交':s.outcome==='rolledback'?'已回滚':'未定'}</b><small>{recovered?'恢复后逻辑结果':s.outcome==='committed'?'崩溃前或当前已返回成功':'尚未向客户端确认完成'}</small></div>
 </div>
 <div className="inno-write-lab-actions">{buttons.map(b=><button key={b.id} type="button" data-testid={'inno-write-lab-'+(b.id==='binlog'?'action-binlog':b.id)} title={b.hint} disabled={!allowed(s,b.id)} onClick={()=>choose(b.id)}>{b.label}<small>{b.hint}</small></button>)}<button type="button" data-testid="inno-write-lab-reset" onClick={()=>{setS(initial);setPrediction('');}}>重置实验</button></div>
 <div className="inno-write-lab-status" data-testid="inno-write-lab-status" data-phase={s.phase} aria-live="polite"><strong>{crashed?'模拟停机':recovered?'恢复完成':'当前操作'}</strong><p>{s.note}</p></div>
 <div className="inno-write-lab-quiz"><label>预测：如果现在崩溃并恢复，最终余额是什么？<select data-testid="inno-write-lab-prediction" value={prediction} onChange={e=>setPrediction(e.target.value)} disabled={recovered}><option value="">先预测</option><option value="100">100（回滚）</option><option value="120">120（保留提交）</option></select></label>{recovered&&prediction&&<p data-testid="inno-write-lab-feedback">{prediction===expected?'预测正确！':'正确答案是 '+expected+'。'}最终结果取决于已持久化的事务决策，而非磁盘页看起来是 100 还是 120。</p>}</div>
 <details><summary>真正的日志顺序、指标与安全诊断</summary><p>实际 InnoDB 的日志记录更复杂。两阶段提交为引擎与 Server binlog 协调的一种方式；group commit 允许多个事务共享刷盘工作，本示例只展开一笔事务的关键顺序。崩溃后客户端没有确认也不能武断认定事务未提交，应用需按唯一业务键核查并幂等重试。</p><p>只读观察：结合 Innodb_log_waits 的窗口增量、redo 写入/刷盘进度、检查点年龄、磁盘 I/O 延迟和脏页比例定位写入抖动；不要靠直接删 redo、undo 或 binlog 文件解决磁盘问题。binlog 可供复制与备份后的时间点恢复；保留策略须考虑副本进度和恢复目标。</p><p>PostgreSQL 的 WAL 与 MVCC 实现和 MySQL undo/redo/binlog 的分层不同，不可照搬配置。弱化同步持久化会改变丢失风险，示例不提供这类生产调参建议。</p><a href="https://dev.mysql.com/doc/refman/8.4/en/innodb-recovery.html">InnoDB 恢复</a> · <a href="https://dev.mysql.com/doc/refman/8.4/en/binary-log.html">Binary Log 与提交</a> · <a href="https://dev.mysql.com/doc/refman/8.4/en/replication-options-binary-log.html">Binlog 配置</a></details>
 </section>;
}
