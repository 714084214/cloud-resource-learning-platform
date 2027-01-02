import {useState} from 'react';
import './pitr-learning-lab.css';
type Row={id:string;status:string;amount:number};
type Phase='ready'|'restored'|'replaying'|'blocked'|'target'|'verified';
type State={phase:Phase;step:number;rows:Row[];note:string};
type Gap='none'|'w1'|'w2'|'w3';
const base:Row[]=[{id:'A101',status:'已支付',amount:80}];
const sourceRows:Row[]=[{id:'B102',status:'已发货',amount:120}];
const segments=[
{id:'w1',time:'09:10',lsn:'0/0200',title:'新增 B102',marker:'M1：误删前',change:(r:Row[])=>[...r,{id:'B102',status:'已支付',amount:120}]},
{id:'w2',time:'09:20',lsn:'0/0300',title:'误删 A101',marker:'M2：误删后',change:(r:Row[])=>r.filter(x=>x.id!=='A101')},
{id:'w3',time:'09:30',lsn:'0/0400',title:'B102 发货',marker:'M3：最新归档',change:(r:Row[])=>r.map(x=>x.id==='B102'?{...x,status:'已发货'}:x)}];
const initial:State={phase:'ready',step:0,rows:[],note:'请选择恢复点和归档可用性。先在隔离实例中还原基础备份，再按顺序回放。'};
function restore(target:number):State{return {phase:target===0?'target':'restored',step:0,rows:base.map(r=>({...r})),note:target===0?'基础备份和达到一致状态所需 WAL 均可用；停止在最早一致状态（本例 09:00）。不包含后续订单。':'在隔离环境恢复基础备份，所需一致性 WAL 完整；从 09:00 状态开始。'};}
function replay(s:State,target:number,gap:Gap):State{
 if(s.phase!=='restored'&&s.phase!=='replaying')return s;
 if(s.step>=target)return {...s,phase:'target'};
 const item=segments[s.step];
 if(item.id===gap)return {...s,phase:'blocked',note:'归档片段 '+item.id.toUpperCase()+' 缺失，无法连续回放到选定的恢复目标。画面只是已模拟到的中间状态，不表示数据库已可安全服务。'};
 const next=s.step+1;
 return {phase:next===target?'target':'replaying',step:next,rows:item.change(s.rows),note:'回放 '+item.id.toUpperCase()+' 的完整事务并到达示意标记 '+item.marker+'。'+(next===target?' 已抵达目标标记，进入检查阶段；此实验不将新实例自动切成生产服务。':' 下一片 WAL 仍必须连续可用。')};
}
function verify(s:State):State{return s.phase==='target'?{...s,phase:'verified',note:'示例只读验收：隔离库订单数 '+s.rows.length+'；A101 '+(s.rows.some(r=>r.id==='A101')?'存在':'不存在')+'；B102 状态 '+(s.rows.find(r=>r.id==='B102')?.status??'不存在')+'。生产源库不修改，实际应继续核对一致性、恢复点和业务数据。'}:s;}
export default function PitrLearningLab(){
 const [target,setTarget]=useState(1),[gap,setGap]=useState<Gap>('none'),[s,setS]=useState<State>(initial),[guess,setGuess]=useState('');
 function reset(t=1,g:Gap='none'){setTarget(t);setGap(g);setS(initial);setGuess('');}
 const done=s.phase==='verified'||s.phase==='target',hasA=s.rows.some(r=>r.id==='A101');
 return <section className="pitr-lab" data-testid="pitr-learning-lab" aria-label="PostgreSQL 时间点恢复实验">
 <p className="pitr-lab-tag">数据库原理 / PostgreSQL 16 · PITR</p><h3>误删除发生后，如何从备份回到之前？</h3><p>虚构商城在 09:00 获得基础备份，09:20 误删 A101。目标是找回 A101，同时保留 09:10 已提交的 B102。整个实验只在隔离的新实例演示，生产原库不修改。</p>
 <div className="pitr-lab-options"><label>恢复目标<select data-testid="pitr-lab-target" value={target} onChange={e=>reset(Number(e.target.value),gap)}><option value="0">09:00 最早一致状态</option><option value="1">09:10 M1 · 误删前</option><option value="2">09:20 M2 · 误删后</option><option value="3">09:30 M3 · 最新归档点</option></select></label><label>归档可用性<select data-testid="pitr-lab-gap" value={gap} onChange={e=>reset(target,e.target.value as Gap)}><option value="none">归档连续可用</option><option value="w1">W1 缺失（09:10）</option><option value="w2">W2 缺失（09:20）</option><option value="w3">W3 缺失（09:30）</option></select></label></div>
 <div className="pitr-lab-timeline" aria-label="基础备份与连续 WAL">
 <div className="pitr-lab-event" data-state={s.phase==='ready'?'idle':'done'}><small>09:00</small><strong>基础备份</strong><span>一致点 0/0100</span><small>原始时间线 1</small></div>
 {segments.map((seg,i)=><div className="pitr-lab-event" key={seg.id} data-state={seg.id===gap?'missing':i<s.step?'done':i===target-1?'target':'idle'}><small>{seg.time}</small><strong>{seg.id.toUpperCase()} · {seg.title}</strong><span>{seg.lsn}</span><small>{seg.id===gap?'归档缺失':seg.marker}</small></div>)}
 </div>
 <div className="pitr-lab-panels">
 <div className="pitr-lab-panel"><strong>原数据库 · 当前 09:30（不变）</strong><div className="pitr-lab-row pitr-lab-deleted">A101 · 已误删</div>{sourceRows.map(r=><div className="pitr-lab-row" key={r.id}>{r.id} · {r.status} · ¥{r.amount}</div>)}</div>
 <div className="pitr-lab-panel"><strong>隔离恢复实例 · {s.phase==='ready'?'尚未恢复':done?'达到目标':'中间状态（未验收）'}</strong>{s.phase==='ready'?<p>先恢复基础备份。</p>:s.rows.length?s.rows.map(r=><div className="pitr-lab-row" data-testid={'pitr-lab-row-'+r.id} key={r.id}>{r.id} · {r.status} · ¥{r.amount}</div>):<p>没有订单行。</p>}<p>恢复实例订单数：<b data-testid="pitr-lab-count">{s.phase==='ready'?'—':s.rows.length}</b></p><p>恢复标记：<b data-testid="pitr-lab-position">{s.phase==='ready'?'—':s.step===0?'0/0100':segments[s.step-1].lsn}</b></p></div>
 </div>
 <div className="pitr-lab-status" data-testid="pitr-lab-status" data-phase={s.phase} aria-live="polite"><strong>{s.phase==='blocked'?'不可到达目标':s.phase==='verified'?'验收完成':s.phase==='target'?'到达目标，待验收':'恢复过程'}</strong><p>{s.note}</p></div>
 <div className="pitr-lab-actions"><button type="button" data-testid="pitr-lab-restore" disabled={s.phase!=='ready'} onClick={()=>setS(restore(target))}>恢复基础备份</button><button type="button" data-testid="pitr-lab-replay" disabled={!['restored','replaying'].includes(s.phase)} onClick={()=>setS(replay(s,target,gap))}>回放下一片 WAL</button><button type="button" data-testid="pitr-lab-verify" disabled={s.phase!=='target'} onClick={()=>setS(verify(s))}>只读验收</button><button type="button" data-testid="pitr-lab-reset" onClick={()=>reset()}>重置</button></div>
 <div className="pitr-lab-quiz"><label>预测：想找回误删的 A101 又保留新订单 B102，应选择哪个恢复点？<select data-testid="pitr-lab-guess" value={guess} onChange={e=>setGuess(e.target.value)}><option value="">先预测</option><option value="0">09:00 基础备份</option><option value="1">09:10 M1</option><option value="2">09:20 M2</option></select></label>{guess&&<p>{guess==='1'?'正确！':'再想想。'}09:10 标记在新增订单提交后、误删除提交前；其前提是完整备份链和连续归档日志。</p>}{s.phase==='verified'&&<p data-testid="pitr-lab-verified-result">本次验收：{hasA?'A101 已恢复':'A101 不存在'}；{s.rows.some(r=>r.id==='B102')?'B102 存在':'B102 不存在'}。</p>}</div>
 <details><summary>恢复目标、时间线和安全排障的区别</summary><p>本例将每次事务与其后命名标记简化为一片 WAL，真实 PostgreSQL WAL 片段通常容纳多条记录和跨段事务。这里的 LSN 是示意日志位置，不是时间；时间线标识恢复历史分支，实际文件名和字节偏移更复杂。完成目标恢复并退出恢复模式后可能创建新时间线，不可把不同时间线的同一 LSN 当成同一历史。</p><p>最早一致恢复需要备份本身所需 WAL，本例假设已提供，不是无日志地直接复制目录。真实 recovery_target_time、recovery_target_lsn 或命名恢复点的目标规则有区别；时间目标需明确时区、事务提交顺序、包含/排除边界以及目标是否实际可达。此模型将标记 M1/M2/M3 定义在对应事务提交之后，并假设标记和所需后续记录都完整，不承诺任意墙钟时间一定精确可达。</p><p>只读排查：核对备份可用性与最近演练、WAL 归档连续性、目标时间线和授权访问、恢复日志中是否明确到达目标、结果行数与业务约束。归档缺失要先寻找受信备份副本；不要跳过缺口或伪造日志。在线副本会复制 DELETE，不能代替独立历史备份。RPO/RTO 应通过保留策略和实际恢复演练验证。</p><a href="https://www.postgresql.org/docs/16/continuous-archiving.html">连续归档、PITR 与时间线</a> · <a href="https://www.postgresql.org/docs/16/runtime-config-wal.html">恢复目标与边界选项</a></details>
 </section>;
}
