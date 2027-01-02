import React,{useState} from 'react';
type Stage='base'|'deleted'|'blocked'|'vacuum'|'insert'|'rewrite';
type Gauge='allocation'|'reuse'|'free';
const initial=['live','old','live','old','live','old','live','old','live','live'];
const labels={live:'有效数据',old:'旧版本',reuse:'可复用空间'};
const states:Record<Stage,{live:number;old:number;reuse:number;allocation:number;free:number;note:string}> = {
base:{live:10,old:0,reuse:0,allocation:10,free:20,note:'表已分配 10 GiB，全部为有效数据；文件系统还有 20 GiB。'},
deleted:{live:6,old:4,reuse:0,allocation:10,free:20,note:'DELETE 已提交。新快照不再看到这 4 GiB 对应的行，但旧行版本仍留在表文件中。已分配空间和磁盘可用空间都没有变化。'},
blocked:{live:6,old:4,reuse:0,allocation:10,free:20,note:'旧事务的快照仍可能看见这些版本，普通 VACUUM 暂时无法回收它们。这里假定所有 4 GiB 都被该快照需要。'},
vacuum:{live:6,old:0,reuse:4,allocation:10,free:20,note:'旧快照结束，普通 VACUUM 可让内部空闲空间复用。示例中的空闲页分布在文件内部，文件没有缩短；如尾部页全部空闲且可取得所需锁，普通 VACUUM 有时也能把尾部归还操作系统。'},
insert:{live:8,old:0,reuse:2,allocation:10,free:20,note:'假定新插入的数据恰好复用 2 GiB 内部空间。表分配与文件系统空闲保持不变；真实情况下页布局等因素会影响可复用程度。'},
rewrite:{live:6,old:0,reuse:0,allocation:6,free:24,note:'假设重写完成后，旧文件释放，表从 10 GiB 缩为 6 GiB，文件系统增至 24 GiB。重写期间会同时存在新旧文件，需要额外工作空间和排他锁；不是无需代价地立即释放 4 GiB。'}
};
const actions:Record<Exclude<Stage,'base'>,{title:string;correct:Gauge[]}>={deleted:{title:'模拟 DELETE 提交',correct:[]},blocked:{title:'旧快照未结束：尝试回收',correct:[]},vacuum:{title:'旧快照结束：普通 VACUUM',correct:['reuse']},insert:{title:'分支 A · INSERT 复用 2 GiB',correct:['reuse']},rewrite:{title:'分支 B · 假设重写完成',correct:['allocation','reuse','free']}};
const moves:Record<Stage,Exclude<Stage,'base'>[]>={base:['deleted'],deleted:['blocked','vacuum'],blocked:['vacuum'],vacuum:['insert','rewrite'],insert:[],rewrite:[]};
const options:[Gauge,string][]=[['allocation','表已分配'],['reuse','内部可复用'],['free','磁盘可用']];
export default function TableSpaceLab(){const [stage,S]=useState<Stage>('base'),[pending,P]=useState<Exclude<Stage,'base'>|null>(null),[guesses,G]=useState<Gauge[]>([]),[feedback,F]=useState<boolean|null>(null);const v=states[stage];const blocks=stage==='base'?initial.map(()=> 'live'):stage==='rewrite'?Array(6).fill('live'):initial.map((k,i)=>k==='live'?'live':stage==='deleted'||stage==='blocked'?'old':stage==='insert'&&i<4?'live':'reuse');const start=(s:Exclude<Stage,'base'>)=>{P(s);G([]);F(null)};const apply=()=>{if(!pending)return;const correct=actions[pending].correct;F(correct.length===guesses.length&&correct.every(x=>guesses.includes(x)));S(pending);P(null)};const reset=()=>{S('base');P(null);G([]);F(null)};return <section className="panel table-space-lab" aria-labelledby="table-space-title">
<div className="eyebrow">PostgreSQL · MVCC 与空间回收</div><h2 id="table-space-title">删了数据，为什么磁盘没变？</h2><p>虚构一张 10 GiB 表。每块代表 1 GiB 的教学聚合空间，不是真实数据库页大小。其他使用固定；忽略 WAL、索引、元数据等开销，不是容量规划建议。</p>
<div className="meter-grid"><div className="meter"><small>表已分配空间</small><strong data-table-allocation>{v.allocation} GiB</strong></div><div className="meter"><small>内部可复用空间</small><strong data-table-reuse>{v.reuse} GiB</strong></div><div className="meter"><small>文件系统可用空间</small><strong data-table-free>{v.free} GiB</strong></div></div>
<div className="table-page-grid" role="img" aria-label={'有效数据 '+v.live+' GiB，旧版本 '+v.old+' GiB，可复用 '+v.reuse+' GiB'}>{blocks.map((b,i)=><span className={'table-block '+b} key={i}><small>{i+1}</small><b>{labels[b as keyof typeof labels]}</b></span>)}</div>
<p className="obs-caption" data-table-count>有效 {v.live} GiB · 旧版本 {v.old} GiB · 可复用 {v.reuse} GiB</p>
<div data-table-stage={stage} className="event" aria-live="polite">{feedback!==null&&<b>{feedback?'预测正确。':'再对照一下三个指标。'} </b>}{v.note}</div>
{moves[stage].length>0&&<div className="pills" role="group" aria-label="选择模拟过程">{moves[stage].map(x=><button key={x} data-table-action={x} aria-pressed={pending===x} onClick={()=>start(x)}>{actions[x].title}</button>)}</div>}
{pending&&<div className="table-prediction"><h3>先预测：下一步哪些指标会变化？</h3><p>可多选；如果都不变，可不选任何项。</p><div className="pills">{options.map(([id,title])=><button key={id} data-table-guess={id} aria-pressed={guesses.includes(id)} onClick={()=>G(g=>g.includes(id)?g.filter(x=>x!==id):[...g,id])}>{title}</button>)}</div><button className="next" data-table-reveal onClick={apply}>查看模拟结果</button></div>}
{stage==='insert'||stage==='rewrite'?<div className="pills"><button data-table-branch onClick={()=>{S('vacuum');P(null);F(null);G([])}}>返回 VACUUM 后，尝试另一分支</button></div>:null}
<button data-table-reset className="next" onClick={reset}>重置空间实验</button>
<details><summary>实际监控与 MySQL 对照</summary><p>PostgreSQL 的 n_dead_tup 等统计是估算行数，不等于可复用字节；实际表文件分配、索引文件、WAL 和文件系统容量需分别观察。长事务、复制等保留因素也可能影响回收。</p><p>MySQL/InnoDB 用 undo 支持一致性读与回滚，删除标记要等旧版本不再需要后由 purge 清理；内部可复用不代表文件缩小。独立表空间有条件通过表重建回收操作系统空间，共享表空间与云托管产品行为需看具体版本和配置。</p><p>官方参考：<a href="https://www.postgresql.org/docs/16/routine-vacuuming.html" target="_blank" rel="noreferrer">PostgreSQL 日常 VACUUM</a> · <a href="https://www.postgresql.org/docs/16/sql-vacuum.html" target="_blank" rel="noreferrer">回收与重写</a> · <a href="https://dev.mysql.com/doc/refman/8.4/en/innodb-purge-configuration.html" target="_blank" rel="noreferrer">InnoDB purge</a> · <a href="https://dev.mysql.com/doc/refman/8.4/en/optimize-table.html" target="_blank" rel="noreferrer">表重建</a></p></details>
</section>}
