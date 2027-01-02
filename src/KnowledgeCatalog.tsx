import {useEffect,useId,useMemo,useRef,useState} from 'react'
import {resources,cats,byId} from './lesson'
import {labGuides,searchAliases,type LabId} from './learningNavigation'
import {learningGlossary} from './learningGlossary'
import {resourceKeywords} from './resourceKeywords'
import './knowledge-catalog.css'

type Kind='resource'|'lab'|'term'
type Facet='all'|Kind
type Props={onResource:(id:string)=>void,onLab:(id:LabId)=>void,onGlossary:(term:string)=>void,initialQuery?:string,onQueryChange?:(q:string)=>void,compact?:boolean}
type Link={kind:Kind,id:string,title:string}
type Entry={key:string,id:string,kind:Kind,title:string,secondary:string,tag:string,description:string,aliases:string,context:string,links:Link[]}
type Match={entry:Entry,score:number,via:'title'|'alias'|'content'|'problem'}
const modes:Record<string,string>={tech:'技术原理',network:'网络拆解',observe:'监控排障'}
const kinds:Kind[]=['resource','lab','term']
const kindNames:Record<Kind,string>={resource:'云资源',lab:'交互实验',term:'关键词'}
const facetNames:Record<Facet,string>={all:'全部',...kindNames}
// Only aliases for existing guides, verified against their subject matter.
// New guides are indexed automatically via their titles, tags, and linked resources.
const labAliases:Record<string,string>={
 'tls':'tls https 证书 握手 加密 会话',
 'pitr':'pitr 时间点恢复 备份 wal binlog 恢复',
 'filesystem-cache':'文件系统 缓存 page cache writeback fsync dirty 脏页 持久化',
 'raft':'raft 共识 leader follower 选举 日志复制 多数派',
 'oracle':'oracle 数据库 rac data guard dg redo archive fra 归档 容灾 主备',
 'elasticsearch':'elasticsearch es 倒排索引 搜索 full text shard 分片',
 'kafka':'kafka topic partition offset consumer group 消费者组 lag 消费积压',
 'docker-layers':'docker 容器 镜像 image layer overlayfs copy-up overlay 分层 写时复制',
 'innodb-write':'mysql innodb 写入 提交 crash recovery 崩溃恢复 buffer pool redo binlog 两阶段提交 2pc WAL 对照',
 'mongo':'mongodb mongo 文档数据库 副本集 IXSCAN FETCH oplog',
 'prometheus':'prom prometheus promql counter gauge rate 指标 基数 抓取 重置',
 'k8s-networking':'kubernetes k8s service endpointslice ingress pod 数据平面 kube-proxy',
 'nginx-internals':'nginx worker master epoll socket accept location upstream 502 504 keepalive 事件循环 反向代理',
 'interior-routing':'rip ospf 距离向量 链路状态 网络路由 dijkstra 收敛',
 'bgp':'bgp as_path local_pref 自治系统 路由策略',
 'network-protocols':'dhcp arp icmp http ping mac 网关 协议 地址租约',
 'sql-execution':'sql explain 执行计划 解析器 优化器 扫描 postgresql mysql 对照',
 'innodb-delete':'mysql innodb delete 删除 数据清理 回收 purge undo redo binlog',
 'compression':'压缩 无损 字典 编码 rle 字节 存储',
 'jvm-gc':'java jvm gc garbage collection 垃圾回收 gc roots 可达性 堆',
 'language-gc':'python cpython go gc 垃圾回收 引用计数 循环引用 内存',
 'cidr':'ip cidr 子网掩码 网络地址 最长前缀',
 'replication':'postgresql pg 主备 WAL 流复制 failover 延迟 切换 mysql 对照',
 'scheduling':'cpu 进程调度 时间片 fcfs rr 等待',
 'load-balancing':'elb nginx lb 负载均衡 轮询 最少连接 健康检查',
 'cloud-3d':'3d 云架构 拓扑 云资源 可用区 网络',
 'transaction':'postgresql pg mvcc 事务 隔离 快照 rr rc 行锁',
 'memory':'虚拟内存 页表 tlb page fault 缺页 内存',
 'practice':'词典 术语 练习 自测 知识点',
 'tcp-steps':'tcp 三次握手 ack seq 重传 连接',
 'index-path':'index b+ tree b树 b+树 聚簇 回表 mysql innodb 查询',
 'pod-control':'kubernetes k8s deployment replicaset pod 控制器 就绪 故障',
 'mq-delivery':'mq 消息队列 broker rabbitmq kafka 对照 幂等 投递 重试 ack 积压',
 'ingress-path':'dns cdn waf tls https 公网入口 回源 缓存',
 'topology':'vpc 子网 路由 安全组 acl nat 网络边界',
 'bandwidth':'带宽 流量 公网 内网 传输速率',
 'network-quiz':'网络 自测 连通性',
 'metrics-path':'prometheus victoriametrics vm vmagent exporter grafana 指标 采集 时序',
 'diagnosis':'延迟 错误率 指标 故障 排查 缓存',
 'connection':'mysql 连接池 连接数 max_connections 使用率 等待',
 'wal':'postgresql pg wal max_wal_size 归档 复制槽 磁盘 写满',
 'tablespace':'postgresql pg mysql 对照 delete vacuum 空间回收 删除 数据清理 文件大小',
 'redis-dict':'redis dict 哈希表 哈希桶 key delete 删除 查找 碰撞 链表'
}
const resourceAliases:Record<string,string>={container:'docker 容器镜像 镜像 runtime',es:'es elasticsearch 全文检索 搜索引擎',ecs1:'linux 虚拟机 云主机',ecs2:'linux 虚拟机 云主机',rds:'oracle mysql postgresql pgsql 关系数据库',mq:'kafka rabbitmq 消息中间件',obs:'oss s3 bucket 对象存储',k8s:'k8s kubernetes 容器编排'}
const termAliases:Record<string,string>={'inno-purge':'mysql innodb delete 删除 purge','binary-log':'mysql binlog 日志','vacuum':'postgresql pg delete 删除 回收','gc-roots':'java jvm gc 垃圾回收','reference-count':'python cpython gc','prom-rate':'prometheus promql rate','nginx-worker':'nginx master epoll socket 事件循环','bplus':'b+树 b树 b+ tree index','cache':'cache aside 旁路缓存'}
const link=(kind:Kind,id:string,title:string):Link=>({kind,id,title})
export function buildKnowledgeIndex():Entry[]{
 const resourcesToTerms=new Map(resources.map(r=>[r.id,resourceKeywords(r.id)]))
 const resourceEntries=resources.map(r=>{
   const labs=labGuides.filter(g=>(g.resources as readonly string[]).includes(r.id))
   const terms=resourcesToTerms.get(r.id)||[]
   return {key:'resource:'+r.id,id:r.id,kind:'resource' as const,title:r.name,secondary:r.zh,tag:cats[r.cat]?.[0]||r.cat,description:r.one+'。'+r.desc,aliases:[searchAliases[r.id],resourceAliases[r.id]].filter(Boolean).join(' '),context:[...r.metrics,r.fault||'',...terms.map(t=>t.term)].join(' '),links:[...labs.slice(0,2).map(g=>link('lab',g.id,g.title)),...terms.slice(0,1).map(t=>link('term',t.id,t.term))]}
 })
 const labEntries=labGuides.map(g=>{
   const rel=(g.resources as readonly string[]).map(id=>byId[id]).filter(Boolean)
   return {key:'lab:'+g.id,id:g.id,kind:'lab' as const,title:g.title,secondary:g.tag,tag:modes[g.mode]||g.mode,description:g.tag,aliases:labAliases[g.id]||'',context:rel.map(r=>r.name+' '+r.zh).join(' '),links:rel.slice(0,3).map(r=>link('resource',r.id,r.name))}
 })
 const termEntries=learningGlossary.map(t=>{
   const rel=resources.filter(r=>resourcesToTerms.get(r.id)?.some(term=>term.id===t.id))
   return {key:'term:'+t.id,id:t.id,kind:'term' as const,title:t.term,secondary:t.topic,tag:t.topic,description:t.brief,aliases:termAliases[t.id]||'',context:t.detail+' '+t.misconception,links:rel.slice(0,2).map(r=>link('resource',r.id,r.name))}
 })
 return [...resourceEntries,...labEntries,...termEntries]
}
export const knowledgeIndex=buildKnowledgeIndex()
const normalize=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/[‐‑‒–—−]/g,'-').trim()
const compactText=(s:string)=>normalize(s).replace(/[\s\p{P}\p{S}]/gu,'')
function has(text:string,token:string){
 const norm=normalize(text)
 if(/^[a-z0-9]{1,2}$/.test(token))return norm.split(/[^a-z0-9]+/).includes(token)
 if(norm.includes(token))return true
 const condensed=compactText(token)
 return condensed.length>2&&compactText(norm).includes(condensed)
}
// Fixed teaching shortcuts, not automated diagnosis. Only actual indexed
// guides can become results or direct-learning shortcuts.
export const problemShortcuts=[
 {id:'connection',question:'连接数一直报警',reason:'分清数据库连接上限和应用连接池'},
 {id:'wal',question:'WAL 超了设置就不能写了吗',reason:'区分软阈值、日志保留和磁盘耗尽'},
 {id:'tablespace',question:'删了数据为什么磁盘没变',reason:'理解旧版本、页内复用和文件空间'}
] as const
export function matchProblemLabs(query:string,index=knowledgeIndex):string[]{
 const q=normalize(query),matched:string[]=[]
 if(/连接(?:池|数)|max_connections|connection pool/.test(q)&&/警|超|满|高|等待|拒绝|使用率|利用率|threshold/.test(q))matched.push('connection')
 if(/\bwal\b|max_wal_size/.test(q)&&/超|满|写|磁盘|设置|阈值|保留|不能|limit|disk|retention/.test(q))matched.push('wal')
 if(/删(?:了|除|掉|数据)|清理|delete/.test(q)&&/磁盘|空间|文件|容量|disk|space/.test(q))matched.push('tablespace')
 return matched.filter(id=>index.some(e=>e.kind==='lab'&&e.id===id))
}

// Standard native isComposing and the composition lifecycle ref cover
// active composition. 229 is a deprecated compatibility fallback for
// keydown/composition event ordering; never the only IME check.
// https://developer.chrome.com/docs/modern-web-guidance/guides/forms/ime-safe-enter-submit
// https://developer.mozilla.org/en-US/docs/Web/API/Element/keydown_event
export function isCatalogComposition(event:{isComposing?:boolean,keyCode?:number},composing:boolean):boolean{
 return composing||event.isComposing===true||event.keyCode===229
}
export function findKnowledge(query:string,facet:Facet='all',index=knowledgeIndex):Match[]{
 const q=normalize(query)
 const tokens=[...new Set(q.split(/[\s,，;；、/]+/).filter(t=>/[\p{L}\p{N}]/u.test(t)))]
 const problemIds=matchProblemLabs(query,index)
 const filtered=index.filter(e=>facet==='all'||e.kind===facet)
 if(!tokens.length)return filtered.map(entry=>({entry,score:0,via:'title'}))
 return filtered.flatMap<Match>(entry=>{
  const primary=entry.title+' '+entry.secondary+' '+entry.id
  const alias=entry.aliases
  const content=entry.description+' '+entry.context+' '+entry.tag
  const scores=tokens.map(t=>has(primary,t)?12:has(alias,t)?8:has(content,t)?3:0)
  if(entry.kind==='lab'&&problemIds.includes(entry.id))return [{entry,score:100+scores.reduce((a,b)=>a+b,0),via:'problem' as const}]
  if(scores.some(s=>s===0))return []
  const exact=[entry.title,entry.secondary,entry.id].some(s=>normalize(s)===q)?36:has(entry.title,q)?12:0
  const score=scores.reduce((a,b)=>a+b,0)+exact
  const via:Match['via']=scores.every(s=>s===12)?'title':scores.every(s=>s>=8)?'alias':'content'
  return [{entry,score,via}]
 }).sort((a,b)=>b.score-a.score||kinds.indexOf(a.entry.kind)-kinds.indexOf(b.entry.kind)||a.entry.title.localeCompare(b.entry.title,'zh-CN'))
}
const key='cloud-atlas.knowledge-recent'
function loadRecent(){
 try{const value=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(value)?value.filter((v):v is string=>typeof v==='string'&&knowledgeIndex.some(e=>e.key===v)).slice(0,6):[]}catch{return []}
}
const suggested=[{label:'RIP / OSPF',query:'RIP'},{label:'MySQL DELETE',query:'mysql delete'},{label:'Redis 哈希桶',query:'redis 哈希'},{label:'Prometheus',query:'prometheus'},{label:'GC 垃圾回收',query:'gc'},{label:'Nginx',query:'nginx'},{label:'Kafka 相关',query:'kafka'}]
const originNotes:Record<string,string>={oracle:'Oracle 为关联数据库产品关键词，当前目录不代表有独立 Oracle 专项实验。',kafka:'Kafka 在消息投递实验中作为对照，当前目录不代表有独立 Kafka 专项实验。',docker:'Docker 为容器相关技术，当前资源入口展示容器原理；是否有专项实验以实际结果为准。'}
const icons:Record<Kind,string>={resource:'◇',lab:'▷',term:'Aa'}
export default function KnowledgeCatalog({onResource,onLab,onGlossary,initialQuery='',onQueryChange,compact=false}:Props){
 const [query,setQuery]=useState(initialQuery),[draft,setDraft]=useState(initialQuery),[composing,setComposing]=useState(false),[facet,setFacet]=useState<Facet>('all'),[expanded,setExpanded]=useState<Kind[]>([]),[recent,setRecent]=useState<string[]>(loadRecent)
 const input=useRef<HTMLInputElement>(null),inputId=useId(),compositionRef=useRef(false)
 // Do not overwrite an active IME draft when the parent echoes the committed query.
 useEffect(()=>{if(!compositionRef.current){setQuery(initialQuery);setDraft(initialQuery);setExpanded([])}},[initialQuery])
 const matches=useMemo(()=>findKnowledge(query),[query])
 const counts=useMemo(()=>Object.fromEntries(kinds.map(k=>[k,matches.filter(m=>m.entry.kind===k).length])) as Record<Kind,number>,[matches])
 const totalCounts=useMemo(()=>Object.fromEntries(kinds.map(k=>[k,knowledgeIndex.filter(e=>e.kind===k).length])) as Record<Kind,number>,[])
 const visible=facet==='all'?matches:matches.filter(m=>m.entry.kind===facet)
 const usefulQuery=!!query.trim()
 const groupOrder=usefulQuery?[...new Set(visible.map(m=>m.entry.kind))]:kinds
 function commit(q:string){setQuery(q);setExpanded([]);onQueryChange?.(q)}
 function change(q:string){setDraft(q);commit(q)}
 function clear(){if(compositionRef.current)return;change('');input.current?.focus()}
 function navigate(kind:Kind,id:string){
   if(compositionRef.current)return
   const entry=knowledgeIndex.find(e=>e.kind===kind&&e.id===id);if(!entry)return
   const value=[entry.key,...recent.filter(k=>k!==entry.key)].slice(0,6)
   setRecent(value);try{localStorage.setItem(key,JSON.stringify(value))}catch{}
   if(kind==='resource')onResource(id)
   else if(kind==='lab')onLab(id as LabId)
   else onGlossary(entry.title)
 }
 const openFirst=()=>{if(!compositionRef.current&&usefulQuery&&visible[0])navigate(visible[0].entry.kind,visible[0].entry.id)}
 const availableProblems=problemShortcuts.filter(p=>knowledgeIndex.some(e=>e.kind==='lab'&&e.id===p.id))
 const showAll=(kind:Kind)=>setExpanded(prev=>prev.includes(kind)?prev.filter(k=>k!==kind):[...prev,kind])
 const obviousNotes=Object.entries(originNotes).filter(([id])=>normalize(query).includes(id)&&!labGuides.some(g=>normalize(g.id)===id||normalize(g.id).startsWith(id+'-')||normalize(g.title).includes(id))).map(([id,note])=><p key={id} className="kc-note">{note}</p>)
 const recentEntries=recent.map(k=>knowledgeIndex.find(e=>e.key===k)!).filter(Boolean)
 return <section className={'kc-lab'+(compact?' kc-compact':'')} data-testid="kc-lab" data-composing={composing}>
  <header className="kc-hero"><span className="kc-kicker">KNOWLEDGE ATLAS · 技术百科</span><h2>你想弄懂什么技术？</h2><p>统一搜索资源、动画实验与术语。结果来自本网站现有课程，点击即可直接学习。</p>
   <div className="kc-totals">{kinds.map(k=><span key={k} data-kc-total={k}><b>{totalCounts[k]}</b> {kindNames[k]}</span>)}</div>
   <div className="kc-search"><label htmlFor={inputId}>搜索关键词或技术问题</label><div className="kc-search-field"><span aria-hidden="true">⌕</span><input ref={input} id={inputId} data-testid="kc-query" type="text" inputMode="search" enterKeyHint="go" autoComplete="off" value={draft} placeholder="例如 RIP、连接数报警、MySQL DELETE..." onCompositionStart={()=>{compositionRef.current=true;setComposing(true)}} onCompositionEnd={e=>{compositionRef.current=false;setComposing(false);change(e.currentTarget.value)}} onChange={e=>{const value=e.currentTarget.value;setDraft(value);if(!compositionRef.current&&!(e.nativeEvent as InputEvent).isComposing)commit(value)}} onKeyDown={e=>{
    // Keep IME confirmation/cancellation native; this is not a form submit.
    if(isCatalogComposition(e.nativeEvent,compositionRef.current))return
    if(e.key==='Escape'){e.preventDefault();clear()}
    else if(e.key==='Enter'&&!e.repeat&&usefulQuery&&visible[0]){e.preventDefault();openFirst()}
   }}/>{draft&&<button type="button" data-testid="kc-clear" disabled={composing} onClick={clear} aria-label="清空搜索">×</button>}</div><div className="kc-search-actions"><small data-testid="kc-input-hint">{composing?'正在确认输入法候选字，确认后更新结果。':'输入多个关键词用空格分隔。Enter 或按钮打开首个匹配结果。'}</small><button type="button" data-testid="kc-open-first" onClick={openFirst} disabled={composing||!usefulQuery||!visible.length}>打开首项 →</button></div></div>
   <div className="kc-suggest" aria-label="搜索示例">{suggested.map(s=><button type="button" key={s.query} disabled={composing} onClick={()=>{setFacet('all');change(s.query);input.current?.focus()}}>{s.label}</button>)}</div>
   {availableProblems.length>0&&<div className="kc-problems" aria-label="按常见技术问题直接学习"><div className="kc-problem-heading"><b>遇到这些问题？</b><small>直接进入对应的教学实验</small></div><div className="kc-problem-grid">{availableProblems.map(p=><button type="button" key={p.id} data-testid={'kc-problem-'+p.id} disabled={composing} onClick={()=>{change(p.question);setFacet('all');navigate('lab',p.id)}}><strong>{p.question}</strong><small>{p.reason}</small><span aria-hidden="true">→</span></button>)}</div></div>}
  </header>
  {!usefulQuery&&recentEntries.length>0&&<div className="kc-recent"><div><b>最近查看</b><button type="button" onClick={()=>{setRecent([]);try{localStorage.removeItem(key)}catch{}}}>清除记录</button></div><div>{recentEntries.map(e=><button key={e.key} onClick={()=>navigate(e.kind,e.id)} type="button"><span aria-hidden="true">{icons[e.kind]}</span>{e.title}</button>)}</div></div>}
  <div className="kc-filter" role="group" aria-label="筛选知识类型">{(['all',...kinds] as Facet[]).map(k=><button key={k} type="button" data-testid={'kc-facet-'+k} aria-pressed={facet===k} onClick={()=>{setFacet(k);setExpanded([])}}>{facetNames[k]} <b>{k==='all'?matches.length:counts[k]}</b></button>)}</div>
  <div className="kc-result-head"><strong aria-live="polite" data-testid="kc-count" data-count={visible.length}>{usefulQuery?`找到 ${visible.length} 项`:`浏览全部 ${visible.length} 项`}</strong>{usefulQuery&&<span>按相关程度排列 · 别名匹配亦会显示</span>}</div>
  {obviousNotes}
  {visible.length===0&&<section className="kc-empty" data-testid="kc-empty"><h3>暂时没有匹配内容</h3><p>试试缩短词语、换用中文或英文名称，或切换到“全部”。这个目录只展示站内已存在的资源与实验。</p>{facet!=='all'&&<button type="button" onClick={()=>setFacet('all')}>查看全部类型</button>} <button type="button" onClick={clear}>清空搜索</button></section>}
  <div className="kc-groups">{groupOrder.filter(k=>facet==='all'||k===facet).map(kind=>{
   const group=visible.filter(m=>m.entry.kind===kind);if(!group.length)return null
   const isAll=expanded.includes(kind)||facet!== 'all',size=compact?4:6
   return <section className="kc-group" key={kind} data-kc-group={kind}><header><div><span className={'kc-icon '+kind} aria-hidden="true">{icons[kind]}</span><h3>{kindNames[kind]}</h3></div><small>{group.length} 项</small></header>
    <div className="kc-grid">{group.slice(0,isAll?group.length:size).map(({entry,via})=><article className={'kc-card '+kind} key={entry.key} data-kc-entry={entry.key} data-kc-kind={kind}>
      <div className="kc-card-top"><span className="kc-tag">{entry.tag}</span>{usefulQuery&&via!=='title'&&<small>{via==='problem'?'问题匹配':via==='alias'?'相关名称':'内容相关'}</small>}</div>
      <button type="button" className="kc-title" data-testid={'kc-open-'+kind+'-'+entry.id} onClick={()=>navigate(kind,entry.id)}><span>{entry.title}</span><i aria-hidden="true">↗</i></button>
      {entry.secondary!==entry.title&&entry.secondary!==entry.description&&<p className="kc-secondary">{entry.secondary}</p>}
      <p className="kc-description">{entry.description}</p>
      {entry.links.length>0&&<div className="kc-links" aria-label="关联内容">{entry.links.map(l=><button key={l.kind+l.id} type="button" data-kc-link={l.kind+':'+l.id} onClick={()=>navigate(l.kind,l.id)} title={kindNames[l.kind]+'：'+l.title}><span aria-hidden="true">{icons[l.kind]}</span>{l.title}</button>)}</div>}
     </article>)}</div>
     {facet==='all'&&group.length>size&&<button className="kc-more" type="button" data-testid={'kc-more-'+kind} aria-expanded={expanded.includes(kind)} onClick={()=>showAll(kind)}>{expanded.includes(kind)?'收起部分结果':`展开剩余 ${group.length-size} 项`} {expanded.includes(kind)?'↑':'↓'}</button>}
   </section>
  })}</div>
  <p className="kc-footer">搜索匹配不等于某产品已有完整专项教程；术语、云资源和实验分别显示实际入口。最近记录仅保存在本浏览器。</p>
 </section>
}
