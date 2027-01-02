import {useState} from 'react'
import './elastic-search-learning-lab.css'
type Doc={id:string;text:string}
type Mode='and'|'or'
const seed:Doc[]=[
{id:'D1',text:'云 监控 cloud metrics'},
{id:'D2',text:'数据库 监控 database metrics'},
{id:'D3',text:'云 网络 cloud network'},
{id:'D4',text:'日志 检索 log search'},
{id:'D5',text:'数据库 日志 database log'}]
const pending:Doc={id:'D6',text:'云 监控 日志 cloud metrics log'}
const tokenize=(text:string)=>text.trim().toLowerCase().split(/\s+/).filter(Boolean)
const unique=(arr:string[])=>Array.from(new Set(arr))
function postings(docs:Doc[]){
  const map:Record<string,string[]>=Object.create(null)
  for(const d of docs)for(const t of unique(tokenize(d.text)))(map[t]??=[]).push(d.id)
  return map
}
function plan(docs:Doc[],q:string,mode:Mode){
  const terms=unique(tokenize(q)),map=postings(docs)
  const steps=[{title:'分析查询文本',note:terms.length?'将输入按空格切开并统一英文大小写，去重后得到 '+terms.join('、')+'。':'请输入至少一个有意义的词。',term:'',ids:[] as string[]}]
  let result:string[]=[]
  terms.forEach((term,i)=>{
    const list=map[term]||[]
    if(i===0)result=[...list]
    else result=mode==='and'?result.filter(id=>list.includes(id)):unique([...result,...list])
    steps.push({title:'读取倒排表：'+term,note:'词项 '+term+' → '+(list.join('、')||'空')+'。'+(i===0?'建立候选集合。':mode==='and'?'与此前候选取交集。':'与此前候选取并集。'),term,ids:[...result]})
  })
  const ranked=result.map(id=>({id,score:terms.filter(t=>(map[t]||[]).includes(id)).length})).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id))
  steps.push({title:'排序与返回',note:'教学得分仅为命中的不同查询词数；同分按文档编号排序。真实 Elasticsearch 全文搜索常用 BM25，并可配置其他评分方式。',term:'',ids:ranked.map(r=>r.id)})
  return{map,terms,steps,ranked}
}
export default function ElasticSearchLearningLab(){
  const [q,Q]=useState('云 监控'),[mode,M]=useState<Mode>('and'),[step,I]=useState(0),[added,A]=useState(false),[visible,V]=useState(false),[guess,G]=useState<number|null>(null)
  const docs=visible?[...seed,pending]:seed
  const p=plan(docs,q,mode),cur=p.steps[step],done=step===p.steps.length-1
  const activeDocs=new Set(cur.ids)
  function reset(){Q('云 监控');M('and');I(0);A(false);V(false);G(null)}
  return <section className="eslearn-lab" data-testid="eslearn-lab" aria-labelledby="eslearn-title">
    <div className="eslearn-lab-head"><small>Elasticsearch · 倒排索引与近实时搜索</small><h2 id="eslearn-title">搜索两个词时，怎样从词项快速找到文档？</h2><p>试着改变查询、交集或并集，再写入一条文档，比较刷新前后。这里人为给中文和英文加空格作为分词边界，英文统一小写；不是 Elasticsearch 或中文分词器的真实输出。</p></div>
    <div className="eslearn-lab-controls"><label>查询词（空格分隔）<input data-testid="eslearn-query" value={q} maxLength={60} onChange={e=>{Q(e.target.value);I(0)}} /></label><button type="button" data-testid="eslearn-and" aria-pressed={mode==='and'} onClick={()=>{M('and');I(0)}}>AND 交集</button><button type="button" data-testid="eslearn-or" aria-pressed={mode==='or'} onClick={()=>{M('or');I(0)}}>OR 并集</button><button type="button" data-testid="eslearn-reset" onClick={reset}>重置</button></div>
    <div className="eslearn-lab-controls" aria-label="查询示例">{['云 监控','cloud log','database metrics','日志 search','未知'].map(t=><button key={t} type="button" onClick={()=>{Q(t);I(0)}}>{t}</button>)}</div>
    <div className="eslearn-lab-columns"><div className="eslearn-lab-docs"><h3>文档集合</h3>{(added?[...seed,pending]:seed).map(d=><article key={d.id} data-eslearn-doc={d.id} className={(!visible&&d.id==='D6'?'eslearn-lab-pending ':'')+(activeDocs.has(d.id)?'eslearn-lab-match':'')}><b>{d.id}</b> <span>{!visible&&d.id==='D6'?'已写入、待刷新':'搜索可见'}</span><p>{tokenize(d.text).map((t,i)=><em key={i}>{t}</em>)}</p></article>)}</div><div className="eslearn-lab-postings"><h3>倒排索引：词项 → 文档 ID</h3><p>只展示当前搜索可见的词项与文档关联。</p>{Object.entries(p.map).sort(([a],[b])=>a.localeCompare(b)).map(([term,ids])=><div key={term} className={cur.term===term?'eslearn-lab-active':''} data-eslearn-term={term}><strong>{term}</strong><span>{ids.join(' · ')}</span></div>)}</div></div>
    <article className="eslearn-lab-step" data-testid="eslearn-step" role="status"><small>第 {step+1} / {p.steps.length} 步</small><h3>{cur.title}</h3><p>{cur.note}</p><b data-testid="eslearn-candidates">候选：{cur.ids.join('、')||'空'}</b></article>
    <div className="eslearn-lab-controls"><button type="button" onClick={()=>I(step-1)} disabled={!step}>上一步</button><button type="button" data-testid="eslearn-next" disabled={done||!p.terms.length} onClick={()=>I(step+1)}>{done?'查询完成':'下一步'}</button><button type="button" onClick={()=>I(0)}>重播</button></div>
    <div className="eslearn-lab-result"><div>匹配文档数<strong data-testid="eslearn-count">{done?p.ranked.length:'待完成'}</strong></div><div>查询结果（含教学分值）<strong data-testid="eslearn-results">{done?(p.ranked.map(r=>r.id+' ('+r.score+')').join(' · ')||'无结果'):'待完成'}</strong></div></div>
    <div className="eslearn-lab-refresh"><h3>写入与刷新：搜索可见不等于写入确认</h3><p>新增 D6 先被写入，但本模型暂未刷新，因此倒排表与搜索仍不包含 D6。点击刷新，使其对新搜索可见；真实 Elasticsearch 近实时搜索存在刷新时机，刷新并不等于磁盘持久化提交。</p><div className="eslearn-lab-controls"><button type="button" data-testid="eslearn-add" disabled={added} onClick={()=>{A(true);I(0)}}>写入 D6（待刷新）</button><button type="button" data-testid="eslearn-refresh" disabled={!added||visible} onClick={()=>{V(true);I(0)}}>刷新可见索引</button><strong data-testid="eslearn-visibility">{visible?'D6 搜索可见':added?'D6 待刷新':'尚未写入 D6'}</strong></div></div>
    <details><summary>详细原理、性能与排查</summary><p><b>倒排索引</b>：从词项反查含该词的文档；倒排记录还可能保存词频、位置等信息。<b>Analyzer</b>：包含分词及过滤等步骤，中文分词不必依靠手工空格。<b>交集/并集</b>：对应本例的 AND/OR；实际 bool 查询的 must、should、minimum_should_match 等配置可能改变逻辑。<b>BM25</b>：实际常见相关性模型，还考虑词频、文档频率及文档长度等因素；本实验分数不是 BM25。<b>Refresh</b>：让新搜索看到最近写入，非保证任意副本或持久性语义。</p><p>只读排查建议：搜索不到时先比较查询与写入的分析结果、映射、刷新可见性和筛选条件；响应慢时观察查询耗时、刷新次数和耗时、分片及节点压力。请求耗时示例常用 ms，refresh 耗时与次数的具体统计口径看产品版本，不能仅用一个数字判故障。这里没有真实查询或性能数据。</p><p>官方资料：<a href="https://www.elastic.co/docs/manage-data/data-store/text-analysis" target="_blank" rel="noreferrer">文本分析</a> · <a href="https://www.elastic.co/docs/manage-data/data-store/near-real-time-search" target="_blank" rel="noreferrer">近实时搜索</a> · <a href="https://www.elastic.co/docs/reference/query-languages/query-dsl/query-dsl-bool-query" target="_blank" rel="noreferrer">Bool 查询</a> · <a href="https://www.elastic.co/docs/reference/elasticsearch/index-settings/similarity" target="_blank" rel="noreferrer">相似度配置</a>。</p></details>
    <details><summary>预测练习</summary><p>初始 D1 同时含“云”和“监控”，D2 仅含“监控”，D3 仅含“云”。在 AND 查询中哪篇满足两个词？</p><div className="eslearn-lab-controls">{['D1','D2、D3','D1、D2、D3'].map((v,i)=><button key={v} type="button" aria-pressed={guess===i} onClick={()=>G(i)}>{v}</button>)}</div>{guess!==null&&<p role="status">{guess===0?'正确：两个 postings 集合只有 D1 交叉。':'再想想，AND 是交集而非并集。此题限定初始文档。'}</p>}</details>
  </section>
}
