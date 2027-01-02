import {useState} from 'react'
import './mongo-learning-lab.css'
type Doc={_id:number;customer:{city:string;name:string};status:string;items:{sku:string;qty:number}[]}
const initial=():Doc[]=>[
 {_id:101,customer:{city:'杭州',name:'小林'},status:'待发货',items:[{sku:'A01',qty:2}]},
 {_id:102,customer:{city:'南京',name:'小周'},status:'已完成',items:[{sku:'B07',qty:1}]},
 {_id:103,customer:{city:'杭州',name:'小乔'},status:'待发货',items:[{sku:'C03',qty:3}]},
 {_id:104,customer:{city:'成都',name:'小安'},status:'待发货',items:[{sku:'A01',qty:1}]},
 {_id:105,customer:{city:'南京',name:'小许'},status:'已完成',items:[{sku:'D02',qty:2}]},
 {_id:106,customer:{city:'成都',name:'小夏'},status:'已完成',items:[{sku:'B07',qty:3}]}
]
type Filter='杭州'|'南京'|'成都'|'西安'
const cityOrder=['成都','杭州','南京','西安']
function plan(docs:Doc[],filter:Filter,index:boolean){
  const hits=docs.filter(d=>d.customer.city===filter).map(d=>d._id)
  const ordered=[...docs].sort((a,b)=>cityOrder.indexOf(a.customer.city)-cityOrder.indexOf(b.customer.city)||a._id-b._id)
  const steps=index?
   [{title:'规划示意：使用二级索引',note:'索引已建立在 customer.city。教学模型用有序键条目直接定位等值范围，不实现精确 B-tree 页结构。',doc:null,key:null},
    {title:'定位索引范围',note:hits.length?'找到等值范围中 '+hits.length+' 条索引记录。':'等值范围为空，没有文档需要 FETCH。',doc:null,key:filter},
    ...ordered.filter(x=>x.customer.city===filter).map(x=>({title:'FETCH 文档 '+x._id,note:'索引条目定位到对应文档，这里需要完整 BSON 文档，因此读取文档。',doc:x._id,key:filter}))]
   :[{title:'规划示意：集合扫描',note:'假设没有可用索引，或选择全扫描方案；逐条检查谓词。',doc:null,key:null},
    ...docs.map(x=>({title:'检查文档 '+x._id,note:x.customer.city===filter?'嵌套字段等于查询条件，保留此文档。':'嵌套字段不匹配，跳过。',doc:x._id,key:null}))]
  return {hits,ordered,steps:[...steps,{title:'查询完成',note:'返回 '+hits.length+' 篇文档。两条路径结果应相同；真实计划由优化器决定。',doc:null,key:null}]}
}
export default function MongoLearningLab(){
  const [docs,D]=useState(initial),[secondary,S]=useState(initial),[filter,F]=useState<Filter>('杭州'),[indexed,X]=useState(true),[step,I]=useState(0),[guess,G]=useState<number|null>(null),[changed,C]=useState(false),[synced,Y]=useState(true)
  const p=plan(docs,filter,indexed),cur=p.steps[step],done=step===p.steps.length-1
  const visited=p.steps.slice(0,step+1).filter(x=>x.doc!==null).length
  function reset(){D(initial());S(initial());F('杭州');X(true);I(0);G(null);C(false);Y(true)}
  function update(){D(prev=>prev.map(x=>x._id===101?{...x,customer:{...x.customer,city:'南京'}}:x));C(true);Y(false);I(0)}
  return <section className="mongo-lab" aria-labelledby="mongo-title" data-testid="mongo-lab">
    <div className="mongo-lab-head"><small>MongoDB / DDS · 文档与索引</small><h2 id="mongo-title">查询嵌套字段时，MongoDB 怎样定位文档？</h2><p>BSON 文档可以包含嵌套对象和数组。本文演示虚构“订单”集合、索引与副本延迟；DDS 是托管文档数据库产品，兼容功能、存储引擎、版本和监控指标应以具体厂商为准。</p></div>
    <div className="mongo-lab-controls"><label>筛选城市 <select data-testid="mongo-filter" value={filter} onChange={e=>{F(e.target.value as Filter);I(0)}}>{cityOrder.map(c=><option key={c}>{c}</option>)}</select></label><button type="button" data-testid="mongo-indexed" aria-pressed={indexed} onClick={()=>{X(true);I(0)}}>使用索引</button><button type="button" data-testid="mongo-scan" aria-pressed={!indexed} onClick={()=>{X(false);I(0)}}>集合扫描</button><button type="button" data-testid="mongo-reset" onClick={reset}>重置</button></div>
    <code className="mongo-lab-query">db.orders.find({ '{ "customer.city": "'+filter+'" }' })</code>
    <div className="mongo-lab-wrap"><div className="mongo-lab-docs"><h3>orders · BSON 文档（JSON 风格示意）</h3>{docs.map(d=><article key={d._id} className={'mongo-lab-doc'+(cur.doc===d._id?' mongo-lab-active':'')+(done&&p.hits.includes(d._id)?' mongo-lab-hit':'')} data-mongo-doc={d._id}><b>文档 #{d._id}</b><code>{JSON.stringify(d,null,2)}</code></article>)}</div><div className="mongo-lab-index"><h3>索引：customer.city</h3><p>有序城市键关联文档位置（此处用 _id 代指）。真实索引内部引用及排序规则因引擎和 collation 而不同。</p>{p.ordered.map(d=><div key={d._id} data-mongo-key={d._id} className={cur.key===d.customer.city?'mongo-lab-key-active':''}><span>{d.customer.city}</span><b>↦ #{d._id}</b></div>)}{!indexed&&<p>此场景假设不采用索引；展示的是对比参考。</p>}</div></div>
    <div className="mongo-lab-step" role="status" data-testid="mongo-step"><small>{step+1} / {p.steps.length}</small><h3>{cur.title}</h3><p>{cur.note}</p></div>
    <div className="mongo-lab-controls"><button type="button" onClick={()=>I(step-1)} disabled={step===0}>上一步</button><button type="button" data-testid="mongo-next" onClick={()=>I(step+1)} disabled={done}>{done?'查询完成':'下一步'}</button><button type="button" onClick={()=>I(0)}>重播</button></div>
    <div className="mongo-lab-counters"><div>当前检查文档数<strong data-testid="mongo-examined">{visited}</strong></div><div>返回结果数<strong data-testid="mongo-result">{done?p.hits.length:'待完成'}</strong></div><div>匹配 ID<strong data-testid="mongo-hit-ids">{done?(p.hits.join('、')||'无'):'待完成'}</strong></div></div>
    <div className="mongo-lab-replica"><h3>嵌套字段更新与副本读</h3><p>一次示意写操作改变 #101 的 customer.city：杭州 → 南京。主节点先应用并确认（本例 w:1），二级索引键同步调整；从节点尚未应用对应 oplog 操作时可能读到旧文档。真实写确认与 journal、读一致性及读偏好配置有关。</p><code className="mongo-lab-query">db.orders.updateOne(&#123; _id: 101 &#125;, &#123; $set: &#123; "customer.city": "南京" &#125; &#125;)</code><div className="mongo-lab-counters"><div>主节点 #101<strong data-testid="mongo-primary">{docs[0].customer.city}</strong></div><div>从节点 #101<strong data-testid="mongo-secondary">{secondary[0].customer.city}</strong></div><div>示意复制状态<strong data-testid="mongo-sync">{synced?'已追上':'尚未应用'}</strong></div></div><div className="mongo-lab-controls"><button type="button" data-testid="mongo-update" disabled={changed} onClick={update}>提交嵌套字段更新</button><button type="button" data-testid="mongo-apply" disabled={synced} onClick={()=>{S(docs);Y(true)}}>从节点应用 oplog</button></div></div>
    <details><summary>详细原理、指标与排查</summary><p><b>BSON</b> 是二进制文档格式，支持比 JSON 更多的数据类型；嵌套字段允许用点路径查询。文档的结构可灵活变化，但业务仍需要明确数据模型，MongoDB 也有模式验证能力。<b>索引</b> 可减少检查范围，同时增加写入与存储开销；查询是否选择索引由优化器决定。真实执行统计可区分总检查文档和索引键数，教学数字不含底层页读。</p><p><b>WiredTiger 缓存</b> 缓存存储引擎的数据，实际版本、配置和指标名称有差异。慢查询宜先检查执行统计、过滤条件和索引，再结合延迟、缓存压力、磁盘 I/O、复制延迟等趋势；不能只据单个缓存占用比就增大资源配置。<b>副本集</b> 通常由一个主节点处理写入，从节点复制数据；多数确认不等于任意从节点立即读到最新数据，需根据业务选择读偏好、读关注和写关注。</p><p>官方资料：<a href="https://www.mongodb.com/docs/manual/core/document/" target="_blank" rel="noreferrer">文档</a> · <a href="https://www.mongodb.com/docs/manual/indexes/" target="_blank" rel="noreferrer">索引</a> · <a href="https://www.mongodb.com/docs/manual/core/replica-set-members/" target="_blank" rel="noreferrer">副本集</a> · <a href="https://www.mongodb.com/docs/manual/core/wiredtiger/" target="_blank" rel="noreferrer">WiredTiger</a>。</p></details>
    <details><summary>自测</summary><p>已有 customer.city 的索引，选择等值过滤并返回完整文档。哪项更合理？</p><div className="mongo-lab-controls">{['索引定位后可能仍需读取文档','索引会缓存全部字段且永远不读文档','主从节点必须同时返回最新记录'].map((v,i)=><button key={v} type="button" aria-pressed={guess===i} onClick={()=>G(i)}>{v}</button>)}</div>{guess!==null&&<p role="status">{guess===0?'正确：索引定位与取完整文档是不同操作。':'再想想：此处查询索引键不包含完整文档。'}</p>}</details>
  </section>
}
