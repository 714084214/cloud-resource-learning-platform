import { useState } from 'react';
import './index-learning-lab.css';

type Row = { id: number; no: number; amount: number };
type Step = { node: string; title: string; note: string; result?: string };
const rows: Row[] = [45,12,71,28,62,34,85,53,19].map((no,i)=>({id:101+i,no,amount:[48,26,52,33,76,99,41,65,22][i]}));
const secondary = [...rows].sort((a,b)=>a.no-b.no);
const chunk = (rs: Row[]) => [rs.slice(0,3),rs.slice(3,6),rs.slice(6)];
const secondaryPages = chunk(secondary);
const primaryPages = chunk(rows);

function trace(key: number, scan: boolean, covered: boolean): Step[] {
  const steps: Step[] = [{node:'start', title:'先看查询要什么', note:covered?'只要 id：订单号索引的叶子里也带着主键。':'要 amount：金额只在聚簇索引的整行记录中。'}];
  const row = rows.find(r=>r.no===key);
  const value = row ? String(covered ? row.id : row.amount) : '无匹配行';
  if(scan) {
    for(let i=0;i<primaryPages.length;i++){
      const page=primaryPages[i], hit=page.findIndex(r=>r.no===key);
      const inspected=page.slice(0,hit<0?page.length:hit+1).map(r=>r.no).join('、');
      steps.push({node:'p'+i,title:'逐行检查数据页 P'+(i+1),note:'依次比较本页订单号 '+inspected+'。'+(hit<0?'没有匹配。':'找到匹配行；LIMIT 1 允许在此停止。')});
      if(hit>=0)break;
    }
  } else {
    const i=key<secondaryPages[1][0].no?0:key<secondaryPages[2][0].no?1:2;
    steps.push({node:'sr',title:'在二级索引根页分流',note:'比较分隔键 '+secondaryPages[1][0].no+' 与 '+secondaryPages[2][0].no+'：订单号 '+key+' 应去 S'+(i+1)+'，无需遍历另外两个叶子页。'});
    steps.push({node:'s'+i,title:'查二级索引叶子 S'+(i+1),note:row?'订单号 '+key+' 匹配；索引条目给出主键 '+row.id+'。'+(covered?'所需列已齐，不必再取金额。':'金额不在此索引，下一步用主键找整行。'):'应落入的叶子中没有此订单号；本次等值查询到此结束，无需回表。'});
    if(row && !covered){
      const j=primaryPages.findIndex(p=>p.some(x=>x.id===row.id));
      steps.push({node:'pr',title:'回表：改用主键导航',note:'用二级索引带回的 id='+row.id+'，在聚簇索引根页选择数据页 P'+(j+1)+'。回表不是再扫一遍全表。'});
      steps.push({node:'p'+j,title:'查聚簇叶子 P'+(j+1),note:'在整行记录中读取金额 '+row.amount+'。'});
    }
  }
  steps.push({node:'done',title:row?'返回查询结果':'返回空结果',note:row?(covered?'结果列 id':'结果列 amount')+' = '+value+'。可以切换路径，用同一条件交叉验证。':'索引路径与扫描路径都应得到空结果。',result:value});
  return steps;
}

export default function IndexLearningLab() {
  const [key,setKey]=useState(62), [scan,setScan]=useState(false), [covered,setCovered]=useState(false), [n,setN]=useState(0);
  const steps=trace(key,scan,covered), current=steps[n];
  const history=steps.slice(0,n+1).map(s=>s.node);
  const pageReads=history.filter(x=>/^(sr|pr|[sp][0-2])$/.test(x)).length;
  const state=(node:string)=>current.node===node?'current':history.includes(node)?'visited':'idle';
  function reset(){setKey(62);setScan(false);setCovered(false);setN(0);}
  function tree(kind:'s'|'p'){
    const sec=kind==='s', pages=sec?secondaryPages:primaryPages, field=sec?'no':'id';
    const caption=sec?'二级索引 · 按订单号排序':'聚簇索引 · 按主键排序';
    const bound1=pages[1][0][field],bound2=pages[2][0][field];
    return <div className="idx-lab-tree" data-kind={kind}>
      <strong>{caption}</strong>
      <div className="idx-lab-root" data-node={kind+'r'} data-state={state(kind+'r')}>根页 · 分隔键 {bound1} | {bound2}</div>
      <div className="idx-lab-leaves">{pages.map((p,i)=><div key={i} className="idx-lab-leaf" data-node={kind+i} data-state={state(kind+i)}>
        <b>{kind.toUpperCase()}{i+1} · {i===0?'＜ '+bound1:i===1?bound1+' 至 '+(bound2-1):'≥ '+bound2}</b>
        <small>{sec?'订单号 → 主键':'主键 / 订单号 / 金额'}</small>
        {p.map(r=><span key={r.id} className={r.no===key && history.includes(kind+i)?'idx-lab-hit':''}>{sec?r.no+' → '+r.id:r.id+' / '+r.no+' / '+r.amount}</span>)}
      </div>)}</div>
    </div>;
  }
  return <section className="idx-lab" data-testid="index-learning-lab" aria-label="索引查找实验">
    <p className="idx-lab-tag">数据库原理 / InnoDB</p><h3>查一笔订单，要走几棵树？</h3>
    <p>九笔订单，同一个条件。先查金额，再只取主键，看看哪一步消失了。</p>
    <div className="idx-lab-filters">
      <label>订单号<select data-testid="idx-lab-key" value={key} onChange={e=>{setKey(Number(e.target.value));setN(0);}}>
        {[12,45,62,85,60].map(x=><option key={x} value={x}>{x}{x===60?'（不存在）':''}</option>)}
      </select></label>
      <label>返回列<select data-testid="idx-lab-projection" value={covered?'id':'amount'} onChange={e=>{setCovered(e.target.value==='id');setN(0);}}>
        <option value="amount">金额 amount</option><option value="id">主键 id</option></select></label>
      <label>演示路径<select data-testid="idx-lab-plan" value={scan?'scan':'index'} onChange={e=>{setScan(e.target.value==='scan');setN(0);}}>
        <option value="index">订单号二级索引</option><option value="scan">全表扫描</option></select></label>
    </div>
    <code className="idx-lab-sql">SELECT {covered?'id':'amount'} FROM orders WHERE order_no = {key} LIMIT 1;</code>
    <div className="idx-lab-forest">{tree('s')}{tree('p')}</div>
    <div className="idx-lab-status" aria-live="polite" data-testid="idx-lab-status" data-stage={current.node}>
      <small>步骤 {n+1}/{steps.length} · 示例已访问 {pageReads} 页</small><strong>{current.title}</strong><p>{current.note}</p>
    </div>
    <div className="idx-lab-actions"><button type="button" data-testid="idx-lab-prev" disabled={!n} onClick={()=>setN(n-1)}>上一步</button>
      <button type="button" data-testid="idx-lab-next" disabled={n===steps.length-1} onClick={()=>setN(n+1)}>下一步</button>
      <button type="button" data-testid="idx-lab-reset" onClick={reset}>重置实验</button></div>
    <details><summary>怎样读这张图？它没有模拟什么？</summary>
      <p>根页按范围导航，叶子页存条目。本例给表定义显式主键 id 和二级索引 (order_no)。二级叶子也带主键，所以只取 id 的示例能走覆盖索引；取 amount 则需要回表。</p>
      <p>这是手选路径的两层 B+ 树示意，不是 EXPLAIN 实测。扫描从第一张数据页开始；数字只统计演示访问的页，不计定位首个扫描页、页内比较、缓冲池或 MVCC 可见性检查，更不等于磁盘 I/O 次数。真实优化器根据统计信息、成本等选择计划，小表扫描不一定更慢。</p>
      <a href="https://dev.mysql.com/doc/refman/8.4/en/innodb-index-types.html">MySQL 8.4：聚簇与二级索引</a> · <a href="https://dev.mysql.com/doc/refman/8.4/en/mysql-indexes.html">索引与覆盖查询</a>
    </details>
  </section>;
}
