import { useReducer, useState } from 'react'
import './load-balancing-learning-lab.css'

type Algo = 'rr' | 'wrr' | 'lc'
type Backend = { name: string; weight: number; healthy: boolean; active: number; total: number }
type Sim = { algo: Algo; backends: Backend[]; cursor: number; last: number | null; dropped: number; note: string; history: string[] }
type Action = { type: 'algo'; value: Algo } | { type: 'weight'; i: number; value: number } | { type: 'health' | 'finish'; i: number } | { type: 'send' | 'reset' }
const names: Record<Algo, string> = {rr:'轮询 RR',wrr:'加权轮询 WRR',lc:'最少连接 LC'}
const initial = (): Sim => ({
  algo:'rr', cursor:0, dropped:0, last:null, note:'三个后端健康，已建立连接均为 0。请选择算法并发起新连接。', history:[],
  backends:[{name:'ECS-A',weight:3,healthy:true,active:0,total:0},{name:'ECS-B',weight:2,healthy:true,active:0,total:0},{name:'ECS-C',weight:1,healthy:true,active:0,total:0}]
})
const record = (s:Sim, patch:Partial<Sim>, note:string):Sim => ({...s,...patch,note})

function select(s:Sim):{i:number; detail:string; next:number}|null {
  const eligible=s.backends.map((b,i)=>b.healthy?i:-1).filter(i=>i>=0)
  if (!eligible.length) return null
  if (s.algo==='lc') {
    const i=eligible.reduce((best,current)=>s.backends[current].active<s.backends[best].active?current:best,eligible[0])
    return {i,detail:'健康后端中当前活动连接最少；若并列，按 A → B → C 固定顺序选择。权重不参与本模型的 LC。',next:0}
  }
  const cycle=s.algo==='rr'?eligible:eligible.flatMap(i=>Array.from({length:s.backends[i].weight},()=>i))
  const i=cycle[s.cursor%cycle.length]
  return {i,detail:(s.algo==='rr'?'健康后端按 A → B → C 轮转。':'教学版 WRR：按权重重复后端编号，依次取槽位，不是平滑加权算法。')+' 当前槽位 '+(s.cursor%cycle.length+1)+' / '+cycle.length+'。',next:s.cursor+1}
}
function reducer(s:Sim,a:Action):Sim {
  if(a.type==='reset')return initial()
  if(a.type==='algo')return record(s,{algo:a.value,cursor:0,last:null},'已切换 '+names[a.value]+'，轮转游标重置；历史分配数和既有连接保持不变。')
  if(a.type==='weight')return record(s,{backends:s.backends.map((b,i)=>i===a.i?{...b,weight:a.value}:b),cursor:0,last:null},'权重更新。仅 WRR 使用权重；调整后轮转从头开始。')
  if(a.type==='health') {
    const b=s.backends[a.i]
    return record(s,{backends:s.backends.map((v,i)=>i===a.i?{...v,healthy:!v.healthy}:v),cursor:0,last:null},b.name+(b.healthy?' 已标记不健康，不参与新连接分配；本模型保留原有连接计数，不迁移。':' 恢复健康，重新加入候选。')+' 轮转游标重置。')
  }
  if(a.type==='finish'){
    const b=s.backends[a.i]
    if(!b.active)return s
    return record(s,{backends:s.backends.map((v,i)=>i===a.i?{...v,active:v.active-1}:v),last:null},b.name+' 完成一个连接；累计分配次数不变。')
  }
  if(a.type==='send'){
    const t=select(s)
    if(!t)return record(s,{dropped:s.dropped+1,last:null,history:['未分配',...s.history].slice(0,12)},'本模型没有健康后端，新连接无法分配。实际服务的行为依故障开放及其他配置而异。')
    const b=s.backends[t.i]
    return record(s,{backends:s.backends.map((v,i)=>i===t.i?{...v,active:v.active+1,total:v.total+1}:v),cursor:t.next,last:t.i,history:[b.name,...s.history].slice(0,12)},'新连接 → '+b.name+'。'+t.detail)
  }
  return s
}
export default function LoadBalancingLearningLab(){
  const [s,act]=useReducer(reducer,undefined,initial)
  const [guess,setGuess]=useState<number|null>(null)
  const eligible=s.backends.filter(b=>b.healthy)
  const seq=s.backends.flatMap((b,i)=>b.healthy?Array.from({length:s.algo==='wrr'?b.weight:1},()=>i):[])
  const t=select(s)
  const total=s.backends.reduce((n,b)=>n+b.total,0)
  function reset(){act({type:'reset'});setGuess(null)}
  return <section className="lb-lab" data-testid="lb-lab" aria-labelledby="lb-lab-title">
    <div className="lb-lab-head"><div className="eyebrow">负载均衡 · 可操作算法模型</div><h2 id="lb-lab-title">ELB 如何把新连接分给后端？</h2><p>轮询看顺序，加权轮询看份额，最少连接看当前负荷代理指标。改变权重、连接完成时间和健康状态，观察同一组服务器收到的连接为什么不同。</p></div>
    <div className="lb-lab-controls" role="group" aria-label="负载均衡算法">{(Object.keys(names) as Algo[]).map(a=><button type="button" key={a} data-lb-algo={a} aria-pressed={s.algo===a} onClick={()=>act({type:'algo',value:a})}>{names[a]}</button>)}<button type="button" data-testid="lb-reset" onClick={reset}>重置实验</button></div>
    <div className="lb-lab-diagram"><div className="lb-lab-ingress"><b>客户端 → ELB</b><span>{eligible.length} / 3 个健康后端</span><button type="button" className="lb-lab-primary" data-testid="lb-send" onClick={()=>act({type:'send'})}>发送 1 个新连接</button></div><div className="lb-lab-down" aria-hidden="true">↓ 筛选健康后端，再按算法选目标 ↓</div>
      {s.algo!=='lc'&&<div className="lb-lab-slots" aria-label="轮转候选槽位">{seq.map((i,j)=><span key={j} className={j===s.cursor%seq.length?'lb-lab-slot-next':''}>{s.backends[i].name.slice(-1)}{j===s.cursor%seq.length?' · 下一槽':''}</span>)}{!seq.length&&<span>没有候选</span>}</div>}
      <div className="lb-lab-backends">{s.backends.map((b,i)=><article key={b.name} data-lb-backend={i} className={'lb-lab-card'+(s.last===i?' lb-lab-picked':'')+(!b.healthy?' lb-lab-unhealthy':'')}>
      <h3>{b.name} {s.last===i&&<small>← 本次选中</small>}</h3><span className="lb-lab-status">{b.healthy?'● 健康':'○ 不健康 · 不接新连接'}</span><div className="lb-lab-stat"><span>活动连接 <b data-lb-active={i}>{b.active}</b></span><span>累计分配 <b data-lb-total={i}>{b.total}</b></span></div><progress aria-label={b.name+' 累计分配占比'} max={Math.max(1,total)} value={b.total}/><label>权重 <select data-lb-weight={i} value={b.weight} onChange={e=>act({type:'weight',i,value:Number(e.target.value)})}>{[1,2,3,4,5].map(v=><option key={v}>{v}</option>)}</select></label>
      <div><button type="button" data-lb-finish={i} disabled={!b.active} onClick={()=>act({type:'finish',i})}>完成一个连接</button><button type="button" data-lb-health={i} aria-pressed={b.healthy} onClick={()=>act({type:'health',i})}>{b.healthy?'标记不健康':'恢复健康'}</button></div></article>)}</div>
    </div>
    <div className="lb-lab-feedback" role="status" data-testid="lb-feedback">{s.note}</div><div className="lb-lab-summary"><span>成功分配 <strong data-testid="lb-total">{total}</strong></span><span>未分配 <strong data-testid="lb-dropped">{s.dropped}</strong></span><span>当前预测目标 <strong data-testid="lb-next">{t?s.backends[t.i].name:'无'}</strong></span></div>
    <p className="lb-lab-history">最近分配（最新在前）：{s.history.join(' · ')||'尚无记录'}</p>
    <details><summary>详细原理与模型限制</summary><p>本模型每次发送一个新连接，直到手动完成才减少活动连接。RR 仅轮转健康目标；WRR 用重复编号构成周期，例如权重 3:2:1 的周期 A A A B B C；LC 选择活动连接最少的健康目标，忽略权重且并列按固定顺序。切换算法、权重或健康状态时轮转从头开始。保持其他配置不变时，WRR 完整周期可反映设定份额，但短周期和健康变动会改变结果。</p><p>健康性决定能否被选为新连接目标，不意味着已有连接会迁移。现实产品可能断开、排空或继续处理连接；无健康后端时行为也可能不同。本模型不模拟四层/七层协议差别、会话保持、慢启动、平滑加权、重试或连接复用。连接数不是 CPU 或业务耗时，生产算法与口径需查产品配置。</p><p>官方实现参考：<a href="https://docs.nginx.com/nginx/admin-guide/load-balancer/http-load-balancer/" target="_blank" rel="noreferrer">NGINX 负载均衡算法</a>。</p></details>
    <details><summary>关键词与自测</summary><p><b>权重</b>：控制相对分配份额。 <b>活动连接</b>：当前已分配且尚未完成的连接数量。 <b>健康检查</b>：为目标可用性提供独立状态。<b>累计分配</b>：历来已被选中的次数。</p><p>三个健康后端当前活动连接数分别是 A=3、B=1、C=2。本课的 LC 下一次会选哪个？</p><div className="lb-lab-controls" role="group" aria-label="最少连接自测">{['ECS-A','ECS-B','ECS-C'].map((v,i)=><button key={v} type="button" aria-pressed={guess===i} onClick={()=>setGuess(i)}>{v}</button>)}</div>{guess!==null&&<p role="status">{guess===1?'正确：B 只有一个活动连接。':'再想想：选择活动连接数最少的目标，而非当前累计分配最少的目标。'}</p>}</details>
  </section>
}
