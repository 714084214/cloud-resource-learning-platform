import React, { useReducer } from 'react'
import './kubernetes-learning-lab.css'
type Phase = 'pending' | 'starting' | 'ready' | 'unready'
type Pod = {id:number; node:0|1|null; phase:Phase}
type State = {desired:number; next:number; seq:number; pods:Pod[]; target:number|null; note:string}
type Action = {type:'desired'|'evict'|'toggle'; value:number} | {type:'step'|'request'|'reset'}
const initial = ():State => ({desired:2,next:3,seq:0,target:null,pods:[{id:1,node:0,phase:'ready'},{id:2,node:1,phase:'ready'}],note:'两个 Pod 已就绪。先发一个请求，再驱逐命中它的 Pod，比较前后的结果。'})
function reduce(s:State,a:Action):State {
  if(a.type==='reset') return initial()
  if(a.type==='desired') return {...s,desired:a.value,target:null,note:'已声明期望 '+a.value+' 个副本；实际数量不会瞬间改变。点击“推进一步”观察。'}
  if(a.type==='evict') return {...s,pods:s.pods.filter(p=>p.id!==a.value),target:null,note:'Pod-'+a.value+' 已被驱逐，本模型同步移除它的端点。期望副本数没变，控制器将补建一个新 Pod。'}
  if(a.type==='toggle') {
    const on=s.pods.some(p=>p.id===a.value&&p.phase==='unready')
    return {...s,pods:s.pods.map(p=>p.id===a.value?{...p,phase:on?'ready':'unready'}:p),target:null,note:on?'探针恢复：同一 Pod 再次可接新连接。':'就绪探针失败：Pod 仍在运行，但不再接新连接。仅 NotReady 不等于需要新建副本。'}
  }
  if(a.type==='request') {
    const endpoints=s.pods.filter(p=>p.phase==='ready')
    const pick=endpoints.length?endpoints[s.seq%endpoints.length]:null
    return {...s,seq:s.seq+1,target:pick?.id??null,note:pick?'新连接 '+(s.seq+1)+'：orders-svc → Pod-'+pick.id+'，由 Node '+(pick.node===0?'A':'B')+' 上的应用处理。':'orders-svc 名称仍在，但没有就绪后端，这次请求无法送达应用。'}
  }
  if(s.pods.length<s.desired) return {...s,next:s.next+1,pods:[...s.pods,{id:s.next,node:null,phase:'pending'}],target:null,note:'ReplicaSet 创建 Pod-'+s.next+'。它有新的身份，正在等待调度；Service 还不会向它发请求。'}
  if(s.pods.length>s.desired) {
    const removed=s.pods[s.pods.length-1]
    return {...s,pods:s.pods.slice(0,-1),target:null,note:'缩容：本例删除 Pod-'+removed.id+'，移除对应端点。真实缩容选择和优雅终止过程更复杂。'}
  }
  const waiting=s.pods.find(p=>p.phase==='pending')
  if(waiting) {
    const n:0|1=s.pods.filter(p=>p.node===0).length<=s.pods.filter(p=>p.node===1).length?0:1
    return {...s,pods:s.pods.map(p=>p.id===waiting.id?{...p,node:n,phase:'starting'}:p),target:null,note:'调度器绑定 Pod-'+waiting.id+' 到 Node '+(n===0?'A':'B')+'，该节点的 kubelet 开始运行容器。此时尚未就绪。'}
  }
  const starting=s.pods.find(p=>p.phase==='starting')
  if(starting) return {...s,pods:s.pods.map(p=>p.id===starting.id?{...p,phase:'ready'}:p),target:null,note:'Pod-'+starting.id+' 的就绪探针通过；本模型立即更新 EndpointSlice，后续连接可到达它。'}
  return {...s,target:null,note:s.pods.some(p=>p.phase==='unready')?'副本数量已满足；就绪失败的 Pod 不接新连接。可恢复探针，或驱逐它来观察替换。':'当前副本数已满足期望，无需调谐。试试扩容、探针失败或缩容到 0。'}
}

const phaseLabel:Record<Phase,string>={pending:'等待调度',starting:'启动中 · 未就绪',ready:'Ready · 可接流',unready:'NotReady · 不接流'}
export default function KubernetesLearningLab() {
  const [s,dispatch]=useReducer(reduce,undefined,initial)
  const ready=s.pods.filter(p=>p.phase==='ready')
  const podCard=(p:Pod)=><li key={p.id} className={'k8s-lab-pod '+(s.target===p.id?'k8s-lab-target':'')} data-k8s-pod={p.id} data-phase={p.phase}>
    <span><strong>Pod-{p.id}</strong><small>{phaseLabel[p.phase]}</small></span>
    <div className="k8s-lab-actions">{(p.phase==='ready'||p.phase==='unready')&&<button type="button" data-k8s-toggle={p.id} aria-label={'Pod-'+p.id+(p.phase==='ready'?' 探针失败':' 恢复探针')} onClick={()=>dispatch({type:'toggle',value:p.id})}>{p.phase==='ready'?'探针失败':'恢复探针'}</button>}
    <button type="button" data-k8s-evict={p.id} aria-label={'驱逐 Pod-'+p.id} onClick={()=>dispatch({type:'evict',value:p.id})}>驱逐</button></div></li>
  return <section className="k8s-lab" data-testid="k8s-lab" aria-label="Kubernetes 副本调谐实验">
    <div className="k8s-lab-intro"><small>容器编排实验</small><h3>Pod 消失了，为什么服务还能访问？</h3><p>把订单应用想成两家分店：Deployment 声明要开几家，Service 给顾客一个固定入口。试试“探针失败”和“驱逐”，它们的后果不同。</p></div>
    <div className="k8s-lab-panel"><h4>① 控制关系 · 谁让副本数跟上期望？</h4><p>Deployment → ReplicaSet → Pod。这是管理关系，用户请求不经过这些控制器。</p>
    <div className="k8s-lab-controls"><label>期望副本数 <select data-testid="k8s-desired" value={s.desired} onChange={e=>dispatch({type:'desired',value:Number(e.target.value)})}>{[0,1,2,3,4].map(n=><option value={n} key={n}>{n}</option>)}</select></label>
    <button type="button" className="k8s-lab-primary" data-testid="k8s-step" onClick={()=>dispatch({type:'step'})}>推进一步</button>
    <button type="button" data-testid="k8s-reset" onClick={()=>dispatch({type:'reset'})}>重置</button></div>
    <p className="k8s-lab-count" data-testid="k8s-count">期望 {s.desired} · 实际 {s.pods.length} · 就绪 {ready.length}</p>
    <div className="k8s-lab-nodes">{[0,1].map(n=><div className="k8s-lab-node" key={n}><h5>Node {n===0?'A':'B'} <small>工作节点</small></h5><ul>{s.pods.filter(p=>p.node===n).map(podCard)}</ul>{!s.pods.some(p=>p.node===n)&&<p>尚无 Pod</p>}</div>)}</div>
    {s.pods.some(p=>p.node===null)&&<div className="k8s-lab-wait"><strong>等待调度区</strong><ul>{s.pods.filter(p=>p.node===null).map(podCard)}</ul></div>}</div>
    <div className="k8s-lab-panel"><h4>② 请求路径 · 谁能接这次新连接？</h4><p>应用客户端 → orders-svc（固定入口）→ 某个就绪的订单 Pod。图中所有 Pod 都匹配选择器 app=orders。</p>
    <div className="k8s-lab-endpoints" data-testid="k8s-endpoints"><b>可用端点</b>{ready.length?ready.map(p=><span key={p.id} className={p.id===s.target?'k8s-lab-hit':''}>Pod-{p.id}</span>):<span>暂无就绪端点</span>}</div>
    <button type="button" className="k8s-lab-primary" data-testid="k8s-request" onClick={()=>dispatch({type:'request'})}>发送新请求</button></div>
    <p role="status" aria-live="polite" className="k8s-lab-note" data-testid="k8s-note">{s.note}</p>
    <details><summary>这张图简化了什么？</summary><p>本实验只用一个 ReplicaSet，按步骤呈现本可并发发生的控制循环。调度示意优先较空的节点；流量示意按端点轮换，不代表真实选路策略。就绪变化到规则同步并非瞬时，已有连接也不保证无损迁移。Service 是稳定的访问抽象，不是一台必经的代理服务器。</p><p>官方说明：<a href="https://kubernetes.io/docs/concepts/workloads/controllers/deployment/">Deployment</a> · <a href="https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/">Pod 生命周期</a> · <a href="https://kubernetes.io/docs/concepts/services-networking/service/">Service</a></p></details>
  </section>
}
