import { useState } from 'react';
import './transaction-learning-lab.css';

type Iso='rc'|'rr';
type Outcome='commit'|'rollback';
type Mode='read'|'write';
type Frame={a:string;b:string;committed:number;pending:number|null;owner:string;note:string;focus:'a'|'b'|'db';result?:number};
function frames(iso:Iso,outcome:Outcome,mode:Mode):Frame[]{
 const commit=outcome==='commit', next=commit?80:100;
 const f:Frame[]=[
 {a:'BEGIN',b:'尚未开始',committed:100,pending:null,owner:'无',note:'两个独立连接，初始账户余额 100。A 准备扣减 20。',focus:'a'},
 {a:'UPDATE balance = balance - 20',b:'尚未开始',committed:100,pending:80,owner:'A',note:'A 更新行并持有相冲突的行级锁直到事务结束。A 自己可以读到 80，但别人不能读取这个未提交版本。',focus:'a'},
 {a:'等待事务结束',b:'BEGIN; SELECT balance → 100',committed:100,pending:80,owner:'A',note:'B 的普通 SELECT 读取已提交的旧行版本，不需要等待 A 的行锁。在 RR 下本次 SELECT 建立事务快照。',focus:'b',result:100}
 ];
 if(mode==='write')f.push({a:'持有行锁',b:'UPDATE balance = balance + 10 → 等待',committed:100,pending:80,owner:'A',note:'B 尝试修改同一行，会等待 A 结束事务。锁冲突和普通快照读取是不同机制。',focus:'b'});
 f.push({a:commit?'COMMIT':'ROLLBACK',b:mode==='write'?'等待结束，检查行版本':'事务仍打开',committed:next,pending:null,owner:'无',note:commit?'A 提交，新版本 80 对新快照可见；行锁释放。':'A 回滚，未提交版本不再生效；行锁释放，已提交余额仍为 100。',focus:'a'});
 if(mode==='read'){
  const visible=iso==='rr'?100:next;
  f.push({a:'事务已结束',b:'再次 SELECT → '+visible,committed:next,pending:null,owner:'无',note:iso==='rr'?'RR 的普通读取继续使用 B 第一次查询建立的快照，仍然读到 100。':'RC 每条语句建立新快照；第二次读取此时最新已提交的 '+next+'。',focus:'b',result:visible});
  f.push({a:'事务已结束',b:'COMMIT; 新事务 SELECT → '+next,committed:next,pending:null,owner:'无',note:'结束 B 的事务后，新事务此时可读到 '+next+'。',focus:'b',result:next});
 }else if(commit&&iso==='rr'){
  f.push({a:'事务已结束',b:'SQLSTATE 40001 · 事务失败',committed:80,pending:null,owner:'无',note:'PostgreSQL RR 的旧快照下尝试更新已被并发事务提交改变的行，会发生序列化失败。应该结束失败事务并在应用层重新尝试整个事务（本实验未执行重试）。',focus:'b'});
 }else{
  f.push({a:'事务已结束',b:'UPDATE 继续 → '+(next+10),committed:next,pending:next+10,owner:'B',note:'B 在可以继续修改的情况下，将 10 加到当前行值 '+next+'，自己的新值暂未提交。',focus:'b'});
  f.push({a:'事务已结束',b:'COMMIT',committed:next+10,pending:null,owner:'无',note:'B 提交后余额变成 '+(next+10)+'，锁释放。',focus:'b',result:next+10});
 }
 return f;
}
export default function TransactionLearningLab(){
 const [iso,setIso]=useState<Iso>('rc'),[outcome,setOutcome]=useState<Outcome>('commit'),[mode,setMode]=useState<Mode>('read'),[index,setIndex]=useState(0),[guess,setGuess]=useState('');
 const timeline=frames(iso,outcome,mode),f=timeline[index];
 const answer=mode==='read'?(iso==='rr'||outcome==='rollback'?'100':'80'):(iso==='rr'&&outcome==='commit'?'失败':outcome==='commit'?'90':'110');
 function restart(){setIndex(0);setGuess('');}
 function reset(){setIso('rc');setOutcome('commit');setMode('read');restart();}
 return <section className="txn-lab" data-testid="transaction-learning-lab" aria-label="事务隔离实验">
 <p className="txn-lab-tag">数据库原理 / PostgreSQL</p><h3>两个事务抢着读写，谁看得见什么？</h3>
 <p>同一虚构账户，A 扣减 20，B 读取或增加 10。选一种隔离级别，再按时间顺序重放。</p>
 <div className="txn-lab-options">
 <label>会话 B 隔离级别<select data-testid="txn-lab-iso" value={iso} onChange={e=>{setIso(e.target.value as Iso);restart();}}><option value="rc">RC · 读已提交</option><option value="rr">RR · 可重复读</option></select></label>
 <label>A 的结局<select data-testid="txn-lab-outcome" value={outcome} onChange={e=>{setOutcome(e.target.value as Outcome);restart();}}><option value="commit">提交 COMMIT</option><option value="rollback">回滚 ROLLBACK</option></select></label>
 <label>B 的实验<select data-testid="txn-lab-mode" value={mode} onChange={e=>{setMode(e.target.value as Mode);restart();}}><option value="read">重复读取</option><option value="write">同一行竞争写入</option></select></label></div>
 <div className="txn-lab-predict"><label>{mode==='read'?'预测：B 在同一事务第二次 SELECT 得到什么？':'预测：B 的 UPDATE 最终提交后是多少？'}<select data-testid="txn-lab-guess" value={guess} onChange={e=>setGuess(e.target.value)}><option value="">先选择一个答案</option>{(mode==='read'?['80','100']:['90','110','失败']).map(v=><option key={v} value={v}>{v==='失败'?'序列化失败':v}</option>)}</select></label>{index===timeline.length-1&&guess&&<p role="status" data-testid="txn-lab-guess-result">{guess===answer?'预测正确！':'再看看时间线：正确答案是 '+answer+'。'}</p>}</div>
 <div className="txn-lab-diagram" aria-label="会话和数据库状态">
 <div className="txn-lab-session" data-focus={f.focus==='a'}><span>会话 A</span><code>{f.a}</code></div>
 <div className="txn-lab-store"><strong>同一账户行</strong><div className="txn-lab-versions"><div><small>最新已提交值</small><b data-testid="txn-lab-committed">{f.committed}</b></div><div data-pending={f.pending!==null}><small>未提交的新版本</small><b data-testid="txn-lab-pending">{f.pending??'—'}</b></div></div><p>冲突写锁持有者：<b data-testid="txn-lab-lock">{f.owner}</b></p></div>
 <div className="txn-lab-session" data-focus={f.focus==='b'}><span>会话 B · {iso.toUpperCase()}</span><code>{f.b}</code></div>
 </div>
 <div className="txn-lab-note" aria-live="polite" data-testid="txn-lab-status" data-step={index} data-result={f.result??''}><small>步骤 {index+1} / {timeline.length}</small><p>{f.note}</p></div>
 <div className="txn-lab-controls"><button type="button" data-testid="txn-lab-prev" disabled={index===0} onClick={()=>setIndex(index-1)}>上一步</button><button type="button" data-testid="txn-lab-next" disabled={index===timeline.length-1} onClick={()=>setIndex(index+1)}>下一步</button><button type="button" data-testid="txn-lab-reset" onClick={reset}>重置实验</button></div>
 <details><summary>快照与锁，有何不同？</summary><p>这里按 PostgreSQL 的普通 SELECT 和固定主键 UPDATE 规则演示，不涉及 SELECT FOR UPDATE、表锁、死锁、锁超时或真实存储页。最新已提交值并不一定等于 B 的快照所见。</p><p>READ COMMITTED 是 PostgreSQL 默认级别；REPEATABLE READ 的快照从首个非事务控制语句建立，检测到并发更新冲突时可能要求重试整个事务。MySQL/InnoDB 的默认级别和锁定读语义与此不同，不可直接套用本图。</p><a href="https://www.postgresql.org/docs/16/transaction-iso.html">PostgreSQL 16 隔离级别</a> · <a href="https://www.postgresql.org/docs/16/explicit-locking.html">行锁与表锁</a></details>
 </section>;
}
