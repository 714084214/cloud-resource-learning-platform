import {useState} from 'react';
import './deadlock-learning-lab.css';
type Mode='opposite'|'same';
type Owner='T1'|'T2'|'—';
type Edge='12'|'21';
type Frame={title:string;note:string;action1:string;action2:string;a:Owner;b:Owner;committed:[number,number];pending:[number|null,number|null];edges:Edge[];deadlocks:number;waitTicks:number};
function build(mode:Mode):Frame[]{
 const f:Frame[]=[];
 function add(title:string,note:string,action1:string,action2:string,a:Owner,b:Owner,committed:[number,number],pending:[number|null,number|null],edges:Edge[],deadlocks:number,waitTicks:number){f.push({title,note,action1,action2,a,b,committed,pending,edges,deadlocks,waitTicks});}
 add('初始状态','两个已存在的主键记录 A 和 B 都是 100。T1 要分别加 10，T2 要分别加 20；每笔事务须两条都完成后才提交。','准备开始','准备开始','—','—',[100,100],[null,null],[],0,0);
 add('T1 先锁记录 A','T1 按既定顺序更新 A，获得互斥记录锁。未提交的 110 不代表公开的已提交值。','UPDATE A +10','等待调度','T1','—',[100,100],[110,null],[],0,0);
 if(mode==='opposite'){
 add('T2 先锁 B','T2 选择相反的锁顺序，获得 B 的互斥记录锁。此时尚没有等待环。','持有 A','UPDATE B +20','T1','T2',[100,100],[110,120],[],0,0);
 add('T1 等待 B','T1 请求 B，被 T2 阻塞。等待图 T1 → T2；这里只有一条边，还不是死锁。','等待 UPDATE B','持有 B','T1','T2',[100,100],[110,120],['12'],0,1);
 add('T2 又等待 A，闭环','T2 请求 A，需要 T1 释放；T1 又等 T2。形成等待环。真实检测可能立即选择受害者，本帧为了教学暂停显示环。','等待 B','等待 UPDATE A','T1','T2',[100,100],[110,120],['12','21'],1,2);
 add('检测死锁：回滚 T2','例子假定检测器选择 T2 为受害者，整个 T2 事务回滚，B 的未提交 +20 被撤销，释放锁。真实受害者选择并非固定。','等待结束','回滚：1213（示意）','T1','—',[100,100],[110,null],[],1,2);
 add('T1 获得 B','T1 在锁释放后继续，用当前可更新记录值 100 加 10。','UPDATE B +10','等待重试','T1','T1',[100,100],[110,110],[],1,2);
 add('T1 提交并释放锁','T1 的两项更新一起提交，最终 A/B 均为 110。','COMMIT','准备完整重试','—','—',[110,110],[null,null],[],1,2);
 add('T2 整体重试：先 A','本例重试改为统一锁顺序 A → B。实际应用需验证幂等和重试边界，不能只补跑失败的第二条。','已提交','重试 UPDATE A +20','T2','—',[110,110],[130,null],[],1,2);
 add('T2 再锁 B','B 无冲突，T2 获得第二把记录锁。','已提交','UPDATE B +20','T2','T2',[110,110],[130,130],[],1,2);
 add('T2 提交，恢复正常','两笔完整事务都成功，最终余额不依赖被回滚的旧未提交值。','已提交','COMMIT','—','—',[130,130],[null,null],[],1,2);
 }else{
 add('T2 也先请求 A','T2 同样按照 A → B 顺序。A 被 T1 占用，T2 等待；没有获得 B，也没有环。','持有 A','等待 UPDATE A','T1','—',[100,100],[110,null],['21'],0,1);
 add('T1 可继续获得 B','没有其他事务持有 B；T1 获得 B 的互斥记录锁。T2 仍等 A。','UPDATE B +10','等待 A','T1','T1',[100,100],[110,110],['21'],0,2);
 add('T1 提交释放 A、B','两行一起变为 110，T2 的等待有机会结束。','COMMIT','A 可获得','—','—',[110,110],[null,null],[],0,2);
 add('T2 获得 A','T2 在当前可更新行基础上增加 20，尚未提交。','已提交','UPDATE A +20','T2','—',[110,110],[130,null],[],0,2);
 add('T2 获得 B','请求顺序一致且无冲突，获得 B 锁。','已提交','UPDATE B +20','T2','T2',[110,110],[130,130],[],0,2);
 add('T2 提交释放锁','最终 A/B 各为 130。固定访问顺序降低本类环状等待风险，但并不消除系统中的全部等待或其他死锁。','已提交','COMMIT','—','—',[130,130],[null,null],[],0,2);
 }
 return f;
}
export default function DeadlockLearningLab(){
 const [mode,setMode]=useState<Mode>('opposite'),[step,setStep]=useState(0),[guess,setGuess]=useState('');
 const frames=build(mode),f=frames[step];
 const cyclic=f.edges.includes('12')&&f.edges.includes('21');
 function reset(m:Mode='opposite'){setMode(m);setStep(0);setGuess('');}
 return <section className="dl-lab" data-testid="deadlock-learning-lab" aria-label="MySQL InnoDB 行锁等待和死锁实验">
 <p className="dl-lab-tag">数据库原理 / MySQL 8.4 · InnoDB</p><h3>只是等锁，还是形成死锁？</h3><p>两个虚构账户记录 A 和 B。T1 对两条记录各 +10，T2 各 +20；模拟每次修改一个已存在的主键记录，并持有互斥记录锁直到事务结束。</p>
 <label>锁获取顺序<select data-testid="dl-lab-mode" value={mode} onChange={e=>reset(e.target.value as Mode)}><option value="opposite">相反顺序：T1 A→B，T2 B→A</option><option value="same">统一顺序：两者 A→B</option></select></label>
 <div className="dl-lab-sessions"><div className="dl-lab-session"><strong>T1 · A→B</strong><code data-testid="dl-lab-action-t1">{f.action1}</code></div><div className="dl-lab-session"><strong>T2 · {mode==='opposite'?'B→A（重试采用 A→B）':'A→B'}</strong><code data-testid="dl-lab-action-t2">{f.action2}</code></div></div>
 <div className="dl-lab-locks">{(['A','B'] as const).map((k,i)=><div key={k} className="dl-lab-record" data-owner={i===0?f.a:f.b}><strong>记录 {k}</strong><small>锁持有者</small><b data-testid={'dl-lab-lock-'+k}>{i===0?f.a:f.b}</b><small>已提交值</small><b data-testid={'dl-lab-committed-'+k}>{f.committed[i]}</b><small>持有锁的未提交值</small><b data-testid={'dl-lab-pending-'+k}>{f.pending[i]??'—'}</b></div>)}</div>
 <div className="dl-lab-graph" aria-label="等待关系图" data-testid="dl-lab-graph" data-cycle={cyclic}>
 <strong>等待图 · 方向为等待者→阻塞者</strong>
 <div className="dl-lab-edge"><span>T1</span><span className="dl-lab-arrow" data-active={f.edges.includes('12')}>{f.edges.includes('12')?'━━━━→':'—'}<small>{f.edges.includes('12')?'T1 等 T2':'无等待'}</small></span><span>T2</span></div>
 <div className="dl-lab-edge"><span>T1</span><span className="dl-lab-arrow" data-active={f.edges.includes('21')}>{f.edges.includes('21')?'←━━━━':'—'}<small>{f.edges.includes('21')?'T2 等 T1':'无等待'}</small></span><span>T2</span></div>
 <p data-testid="dl-lab-wait-state">{cyclic?'等待环：死锁':f.edges.length?'单向等待：没有环':'没有等待边'}</p></div>
 <div className="dl-lab-metrics"><div><small>本轮累计死锁</small><b data-testid="dl-lab-deadlocks">{f.deadlocks}</b></div><div><small>当前等待边</small><b data-testid="dl-lab-waits">{f.edges.length}</b></div><div><small>示意等待时长</small><b data-testid="dl-lab-latency">{f.waitTicks*25} ms</b><small>每等待帧 25 ms</small></div><div><small>示意总过程时长</small><b data-testid="dl-lab-elapsed">{step*25} ms</b><small>每一步 25 ms，仅用于比较流程和重试</small></div></div>
 <div className="dl-lab-status" data-testid="dl-lab-status" data-step={step} aria-live="polite"><strong>{step+1}/{frames.length} · {f.title}</strong><p>{f.note}</p></div>
 <div className="dl-lab-actions"><button type="button" data-testid="dl-lab-prev" disabled={step===0} onClick={()=>setStep(step-1)}>上一步</button><button type="button" data-testid="dl-lab-next" disabled={step===frames.length-1} onClick={()=>setStep(step+1)}>下一步</button><button type="button" data-testid="dl-lab-reset" onClick={()=>reset()}>重置</button></div>
 <div className="dl-lab-quiz"><label>预测：同一顺序获取记录锁，还会出现普通等待吗？<select data-testid="dl-lab-guess" value={guess} onChange={e=>setGuess(e.target.value)}><option value="">先预测</option><option value="yes">可能有单向等待</option><option value="no">任何锁等待都不会出现</option></select></label>{guess&&<p>{guess==='yes'?'正确！':'再想想。'}统一顺序预防本例的循环依赖，但一个事务占用 A 时，另一个依然可能等待 A。</p>}</div>
 <details><summary>锁范围、错误类型和只读排查</summary><p>本例仅为通过唯一主键更新已经存在的两条记录的简化模型。InnoDB 记录锁锁住索引记录；范围条件、缺失记录及不同隔离级别可能涉及 gap lock / next-key lock，二级索引也可能引入其他锁。普通一致性读与锁定读不同，不能用本图推断所有 SELECT 都阻塞。</p><p>检测器启用时可能自动处理死锁，通常更倾向较小事务，但本例固定 T2 仅用于演示。死锁错误 1213 可导致整笔事务回滚；锁等待超时是另一种故障，默认回滚范围可能不同，不能简单等同死锁。处理时应检查应用事务状态和重试整个逻辑单元的边界。</p><p>安全排查：有授权的只读观察可查看 performance_schema.data_locks / data_lock_waits、InnoDB 最近死锁信息及事务年龄，识别谁持锁和谁等待；对比 Innodb_deadlocks 的增量、等待锁数量和持续时间以及业务延迟。一次等待图只是一个瞬间；不应仅凭等待就直接杀连接或调大超时。优化统一锁顺序、缩短事务、核查索引和业务幂等重试。</p><a href="https://dev.mysql.com/doc/refman/8.4/en/innodb-locking.html">InnoDB 锁类型</a> · <a href="https://dev.mysql.com/doc/refman/8.4/en/innodb-deadlocks.html">InnoDB 死锁</a> · <a href="https://dev.mysql.com/doc/refman/8.4/en/innodb-deadlocks-handling.html">减少与处理死锁</a></details>
 </section>;
}
