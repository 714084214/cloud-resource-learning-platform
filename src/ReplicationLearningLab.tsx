import {useState} from 'react';
import './replication-learning-lab.css';

type Mode='async'|'flush'|'apply';
type ReadTarget='primary'|'replica';
type State={local:number;flush:number;replay:number;ack:number};
const initial:State={local:0,flush:0,replay:0,ack:0};
function confirmed(s:State,mode:Mode){return mode==='async'?s.local:mode==='flush'?s.flush:s.replay;}
function advance(s:State,mode:Mode,action:'write'|'transfer'|'replay'):State{
 let n={...s};
 if(action==='write'&&s.local===s.ack)n.local++;
 if(action==='transfer'&&s.flush<s.local)n.flush++;
 if(action==='replay'&&s.replay<s.flush)n.replay++;
 n.ack=confirmed(n,mode);return n;
}
const value=(v:number)=>100+v*10;
export default function ReplicationLearningLab(){
 const [mode,setMode]=useState<Mode>('async'),[s,setS]=useState<State>(initial),[read,setRead]=useState<ReadTarget>('replica'),[message,setMessage]=useState('选择动作，观察 WAL 如何从主库到备库。'),[guess,setGuess]=useState('');
 const waiting=s.local>s.ack;
 function restart(m:Mode){setMode(m);setS(initial);setRead('replica');setGuess('');setMessage('已重置：两个实例余额均为 100。');}
 function act(action:'write'|'transfer'|'replay'){
  const n=advance(s,mode,action);setS(n);
  if(action==='write')setMessage('主库修改 +10，事务提交记录已本地持久化。'+(n.local===n.ack?'客户端已获成功确认。':'客户端仍等待同步备库确认。'));
  if(action==='transfer')setMessage('备库收到下一笔提交对应的 WAL，并模拟持久化；查询可能尚看不到新值。'+(n.ack>s.ack?'该次同步提交现在已经确认。':''));
  if(action==='replay')setMessage('备库按顺序回放下一笔 WAL，新的普通查询可以读到余额 '+value(n.replay)+'。'+(n.ack>s.ack?'该次同步提交现在已经确认。':''));
 }
 function query(t:ReadTarget){setRead(t);setMessage(t==='replica'?'备库新查询结果：'+value(s.replay)+(s.replay<s.local?'（相对主库 WAL 进度仍落后）':'（本次已回放至最新 WAL）'):waiting?'此客户端提交仍未确认。本实验不对等待中的主库并发读取结果作断言。':'主库新查询结果：'+value(s.ack)+'。');}
 function failure(){setMessage('假设主库突然不可用且没有额外可用日志：备库已持久化至 T'+s.flush+'，回放这些日志后可得到 '+value(s.flush)+'；已确认但尚未到备库的事务 '+Math.max(0,s.ack-s.flush)+' 笔存在丢失风险。真实切换还需检查拓扑、可用归档、隔离旧主等。');}
 return <section className="repl-lab" data-testid="replication-learning-lab" aria-label="主备复制实验">
 <p className="repl-lab-tag">数据库原理 / PostgreSQL 物理流复制</p><h3>主库已确认，备库为什么还读不到？</h3>
 <p>余额从 100 开始，每笔事务增加 10；你控制传输与回放，观察真实顺序，而不是把副本当成同步镜像。</p>
 <label>提交确认模式<select data-testid="repl-lab-mode" value={mode} onChange={e=>restart(e.target.value as Mode)}><option value="async">异步复制：主库本地刷盘后确认</option><option value="flush">同步：等待指定备库持久化 (on)</option><option value="apply">同步：等待指定备库回放 (remote_apply)</option></select></label>
 <div className="repl-lab-flow">
 <div className="repl-lab-node repl-lab-primary"><strong>主库 · 本地刷盘</strong><b data-testid="repl-lab-local">T{s.local}</b><small>WAL 对应余额 {value(s.local)}</small><div className="repl-lab-counter">客户端已确认：<strong data-testid="repl-lab-ack">T{s.ack}</strong></div></div>
 <div className="repl-lab-link"><span>→</span><small>流复制 / 网络</small><b data-testid="repl-lab-network-lag">{s.local-s.flush} 笔</b></div>
 <div className="repl-lab-node"><strong>备库 · 接收并刷盘</strong><b data-testid="repl-lab-flush">T{s.flush}</b><small>日志尚未必可查询</small><div className="repl-lab-counter">待回放：<strong data-testid="repl-lab-replay-lag">{s.flush-s.replay}</strong> 笔</div></div>
 <div className="repl-lab-link"><span>→</span><small>重放 WAL</small></div>
 <div className="repl-lab-node repl-lab-replica"><strong>备库 · 已回放</strong><b data-testid="repl-lab-replay">T{s.replay}</b><small>新查询可见余额</small><b data-testid="repl-lab-replica-value">{value(s.replay)}</b></div>
 </div>
 <div className="repl-lab-log" aria-label="最近事务复制阶段">{Array.from({length:Math.min(s.local,6)},(_,i)=>Math.max(1,s.local-5)+i).map(n=><div key={n} data-stage={n<=s.replay?'replayed':n<=s.flush?'flushed':'local'}><strong>T{n}</strong><small>{n<=s.replay?'已回放':n<=s.flush?'已刷盘':'仅本地'}</small></div>)}{s.local===0&&<span>还没有新的事务日志。</span>}</div>
 <div className="repl-lab-actions"><button type="button" data-testid="repl-lab-write" disabled={waiting} onClick={()=>act('write')}>主库写入 +10</button><button type="button" data-testid="repl-lab-transfer" disabled={s.flush===s.local} onClick={()=>act('transfer')}>传输并刷盘 1 笔</button><button type="button" data-testid="repl-lab-apply" disabled={s.replay===s.flush} onClick={()=>act('replay')}>备库回放 1 笔</button><button type="button" data-testid="repl-lab-read-primary" aria-pressed={read==='primary'} onClick={()=>query('primary')}>读主库</button><button type="button" data-testid="repl-lab-read-replica" aria-pressed={read==='replica'} onClick={()=>query('replica')}>读备库</button><button type="button" data-testid="repl-lab-failover" onClick={failure}>预测主库失效</button><button type="button" data-testid="repl-lab-reset" onClick={()=>restart('async')}>重置</button></div>
 <div className="repl-lab-status" data-testid="repl-lab-status" aria-live="polite"><strong>{waiting?'客户端等待确认':'没有等待确认的模拟事务'}</strong><p>{message}</p></div>
 <div className="repl-lab-quiz"><label>预测：同步 on 备库已经刷盘但还未回放，普通新查询能保证读到新值吗？<select data-testid="repl-lab-guess" value={guess} onChange={e=>setGuess(e.target.value)}><option value="">先做判断</option><option value="yes">能，刷盘就是可读</option><option value="no">不能，仍需回放</option></select></label>{guess&&<p role="status">{guess==='no'?'正确：':'再想想：'}持久化日志与应用到数据页是不同进度。remote_apply 才额外等待指定同步备库回放。</p>}</div>
 <details><summary>术语、配置与故障诊断</summary><p>WAL 是预写式日志；LSN 是 WAL 位置。这里将每笔提交日志简化为一个顺序编号，不是真实 LSN、字节数或时间延迟。流复制可在事务提交前传输日志；实验只统计完整提交记录。</p><p>同步模式假设已配置一台健康、指定的同步备库（synchronous_standby_names 非空），本地主库刷盘正常。普通同步 on 等待远端持久化；remote_apply 还等待回放，且只针对所等待的备库，不保证任意读副本或已有快照都立即可见。备库断开时同步提交可能等待。</p><p>只读排查：主库 pg_stat_replication 查看 sent_lsn、write_lsn、flush_lsn、replay_lsn，区分传输、刷盘、回放进度；再结合连接状态及资源压力。单纯检查时间差可能在空闲期误判。</p><p>复制会传播误删除，不能替代有独立历史恢复点的备份。模拟故障不执行实际切换，不承诺零丢失。MySQL/InnoDB 使用不同复制机制，不能把这套参数直接套到 MySQL。</p><a href="https://www.postgresql.org/docs/16/warm-standby.html">PostgreSQL 16 流复制与同步复制</a> · <a href="https://www.postgresql.org/docs/16/runtime-config-wal.html">synchronous_commit 选项</a></details>
 </section>;
}
