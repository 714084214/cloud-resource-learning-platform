import {useState} from 'react';
import './oracle-learning-lab.css';

type State={phase:'idle'|'changed'|'committed'|'crashed'|'recovered';buffer:number|null;disk:number;undo:boolean;redo:'none'|'memory'|'durable'|'commit';scn:number;queryScn:number|null;result:number|null;note:string;committed:boolean};
type Action='start'|'read'|'finish'|'update'|'flush'|'write'|'commit'|'crash'|'recover';
const initial:State={phase:'idle',buffer:100,disk:100,undo:false,redo:'none',scn:10,queryScn:null,result:null,note:'初始余额 100，示意 SCN 10。先开始 B 的长查询，然后让 A 修改同一行。',committed:false};
function allowed(s:State,a:Action){
 if(s.phase==='crashed')return a==='recover';
 if(a==='recover')return false;
 if(a==='start')return s.queryScn===null;
 if(a==='read'||a==='finish')return s.queryScn!==null;
 if(a==='update')return s.phase==='idle';
 if(a==='flush')return s.phase==='changed'&&s.redo==='memory';
 if(a==='write')return ['changed','committed'].includes(s.phase)&&s.redo!=='memory'&&s.disk!==120;
 if(a==='commit')return s.phase==='changed';
 if(a==='crash')return ['changed','committed'].includes(s.phase);
 return false;
}
function change(s:State,a:Action):State{
 if(!allowed(s,a))return s;
 switch(a){
  case 'start':return {...s,queryScn:s.scn,result:null,note:'会话 B 开始一次普通 SELECT，固定其语句读一致性时间点 SCN '+s.scn+'。本例模拟默认 READ COMMITTED 的单条长查询。'};
  case 'read':{
   const same=s.queryScn===10,value=same?100:120;
   return {...s,result:value,note:same&&s.buffer===120?'B 的查询 SCN 10 早于修改提交点（或修改仍未提交）。Oracle 通过 undo 重建一致读版本，返回 100，而当前缓存块为 120。': 'B 按语句快照 SCN '+s.queryScn+' 读取 '+value+'；不是读取任意最新未提交值。'};
  }
  case 'finish':return {...s,queryScn:null,note:'B 的这条查询结束。再次开始普通查询时会取得新的语句快照（默认 READ COMMITTED）。'};
  case 'update':return {...s,phase:'changed',buffer:120,undo:true,redo:'memory',note:'A 在数据缓冲区修改行 100 → 120，同时生成 undo（旧版本/回滚信息）以及 redo（变更记录）。事务尚未提交，其他普通查询仍读旧值。'};
  case 'flush':return {...s,redo:'durable',note:'LGWR 可在提交前就把 redo 日志缓冲区中的相关记录写入在线重做日志；这不代表事务提交。简化假设 undo 所需相关 redo 同样被保护。'};
  case 'write':return {...s,disk:120,note:'DBWn 把脏数据块写入数据文件。Oracle 先保证相应 redo 已持久化，未提交行也可能出现在数据文件中。数据文件的数值本身并非提交标记。'};
  case 'commit':return {...s,phase:'committed',scn:11,committed:true,redo:'commit',note:'A 提交，获得本例 SCN 11；假设普通同步提交且存储兑现写入保证，LGWR 将提交相关 redo 持久化后确认客户端。DBWn 不必此刻刷完数据文件。'};
  case 'crash':return {...s,phase:'crashed',buffer:null,queryScn:null,result:null,undo:s.redo!=='memory'&&s.undo,redo:s.redo==='memory'?'none':s.redo,note:'模拟实例停止，内存及 B 的进行中查询丢失。保留本实验已持久化的在线 redo 和数据文件，假设存储介质完好。'};
  case 'recover':return {...s,phase:'recovered',buffer:s.committed?120:100,queryScn:null,result:null,note:s.committed?'实例恢复重放必要 redo，使已提交数据可见为 120；后续正常刷页负责数据文件更新。':'实例恢复重放已持久化变更，再利用 undo 撤销未提交事务；如果变更尚未持久化，原值本就保留。恢复后可见余额 100。'};
 }
}
const actions:{id:Action;label:string;hint:string}[]=[{id:'start',label:'B 启动查询',hint:'获得语句 SCN'},{id:'read',label:'B 读取当前行',hint:'按旧或新快照读取'},{id:'finish',label:'B 结束查询',hint:'释放示意快照'},{id:'update',label:'A 更新 +20',hint:'当前块、undo、redo'},{id:'flush',label:'LGWR 提前刷 redo',hint:'不等同提交'},{id:'write',label:'DBWn 刷数据块',hint:'需满足 redo 先写'},{id:'commit',label:'A COMMIT',hint:'普通同步提交'},{id:'crash',label:'模拟实例崩溃',hint:'内存丢失'},{id:'recover',label:'实例恢复',hint:'redo 重放 + undo 回滚'}];
export default function OracleLearningLab(){
 const [s,setS]=useState<State>(initial),[guess,setGuess]=useState('');
 return <section className="ora-lab" data-testid="oracle-learning-lab" aria-label="Oracle SCN 一致读和事务恢复实验">
 <p className="ora-lab-tag">数据库原理 / Oracle Database 19c 概念</p><h3>同一行为什么同时读到 100 与 120？</h3><p>Oracle Database 是数据库引擎；RDS 是一类托管服务概念，支持哪些引擎依厂商而异。本实验只讲 Oracle 的一致读和写入机制，不把 MySQL binlog 或 PostgreSQL WAL 配置直接搬进来。</p>
 <div className="ora-lab-suggest"><strong>推荐操作</strong><p>B 启动查询 → A 更新 → B 读取 → A 提交 → B 再读仍为 100 → B 结束并开启新查询，读取 120。也可在提交前后模拟崩溃。</p></div>
 <div className="ora-lab-grid">
 <div className="ora-lab-card" data-active={s.phase==='changed'}><strong>A · 当前缓冲块</strong><b data-testid="ora-lab-buffer">{s.buffer??'丢失'}</b><small>当前块值，不等于其他会话快照可见值</small></div>
 <div className="ora-lab-card" data-active={s.queryScn!==null}><strong>B · 一致读快照</strong><b data-testid="ora-lab-snapshot">{s.queryScn===null?'未查询':'SCN '+s.queryScn}</b><small>上次读值：<b data-testid="ora-lab-result">{s.result??'—'}</b></small></div>
 <div className="ora-lab-card" data-active={s.undo}><strong>Undo · 一致读/回滚</strong><b data-testid="ora-lab-undo">{s.undo?'旧值 100':'—'}</b><small>真实 undo 保留受空间与配置等影响</small></div>
 <div className="ora-lab-card" data-active={s.redo==='durable'||s.redo==='commit'}><strong>Redo · LGWR 在线重做日志</strong><b data-testid="ora-lab-redo">{({none:'无',memory:'缓冲中',durable:'已刷盘（未提交）',commit:'含提交记录'})[s.redo]}</b><small>变更记录支持实例恢复</small></div>
 <div className="ora-lab-card" data-active={s.disk!==100}><strong>数据文件 · DBWn</strong><b data-testid="ora-lab-disk">{s.disk}</b><small>页值与提交状态是两件事</small></div>
 <div className="ora-lab-card" data-active={s.committed}><strong>当前提交点</strong><b data-testid="ora-lab-scn">SCN {s.scn}</b><small data-testid="ora-lab-commit-state">{s.committed?'A 已提交':'A 未提交'}</small></div>
 </div>
 <div className="ora-lab-actions">{actions.map(a=><button key={a.id} type="button" data-testid={'ora-lab-'+a.id} disabled={!allowed(s,a.id)} onClick={()=>setS(change(s,a.id))}>{a.label}<small>{a.hint}</small></button>)}<button type="button" data-testid="ora-lab-reset" onClick={()=>{setS(initial);setGuess('');}}>重置</button></div>
 <div className="ora-lab-status" data-testid="ora-lab-status" data-phase={s.phase} aria-live="polite"><p>{s.note}</p></div>
 <div className="ora-lab-quiz"><label>预测：A 已修改未提交，但 redo 已刷盘，DBWn 也已写出 120；此刻崩溃恢复后正确余额是什么？<select data-testid="ora-lab-guess" value={guess} onChange={e=>setGuess(e.target.value)}><option value="">先预测</option><option value="100">100</option><option value="120">120</option></select></label>{guess&&<p role="status">{guess==='100'?'正确！':'再想想。'}未提交事务在恢复时仍须回滚。刷盘数据块不等于提交成功。</p>}</div>
 <details><summary>概念边界、指标与诊断方法</summary><p>SCN 是 Oracle 的逻辑时间标记，不是毫秒。本例仅用 10、11 表示语句快照与提交先后；真实 SCN 生成更复杂。普通查询按语句快照读；事务隔离级别及锁定读有不同规则。当前块用于修改等操作，一致读可构造 CR 副本，并非在数据文件里另存完整历史版本。Undo 不保证无限期保留，长查询可能遇到快照过旧。</p><p>LGWR 写在线 redo，DBWn 写脏数据块；检查点有助缩小恢复范围，不等于提交，也不是立即刷完所有块。实例恢复使用当前数据文件、在线 redo 并撤销未提交事务；若介质损坏，需评估备份及介质恢复。ARCHIVELOG 模式下归档日志可支持介质恢复，FRA 是恢复文件管理区域，并非所有数据文件、redo 的唯一存放处。</p><p>只读观察：log file sync 等待上升（ms）表示提交相关等待增多，但仍需结合提交频率、日志写延迟与调度判断；undo 空间与快照过旧相关现象需结合长查询及保留配置；归档失败或 FRA 空间接近耗尽需检查归档目标、保留策略、Data Guard 及恢复需求。不要直接删除日志或调整持久化参数。</p><a href="https://docs.oracle.com/en/database/oracle/oracle-database/19/cncpt/oracle-database-instance.html">Oracle 实例与恢复</a> · <a href="https://docs.oracle.com/en/database/oracle/oracle-database/19/cncpt/data-concurrency-and-consistency.html">Oracle 并发与一致性</a></details>
 </section>;
}
