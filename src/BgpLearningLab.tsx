import React,{useState} from 'react'
import './bgp-learning-lab.css'
type RouteId='a'|'b'|'loop'
type Route={id:RouteId;peer:number;path:number[];pref:number;active:boolean}
const SELF=64496,DEST=64499,PREFIX='203.0.113.0/24'
const routeList=(equal:boolean,a:boolean,b:boolean):Route[]=>[
{id:'a',peer:64497,path:[64497,DEST],pref:100,active:a},
{id:'b',peer:64498,path:[64498,64500,DEST],pref:equal?100:200,active:b},
{id:'loop',peer:64501,path:[64501,SELF,DEST],pref:300,active:true}
]
const valid=(r:Route)=>r.active&&!r.path.includes(SELF)
function candidates(routes:Route[]){const eligible=routes.filter(valid);const bestPref=eligible.length?Math.max(...eligible.map(r=>r.pref)):null;const preferred=eligible.filter(r=>r.pref===bestPref);const bestLength=preferred.length?Math.min(...preferred.map(r=>r.path.length)):null;const shortest=preferred.filter(r=>r.path.length===bestLength);return{eligible,preferred,shortest,winner:shortest[0]||null}}
const as=(n:number)=>'AS'+n
const routeNames:Record<RouteId,string>={a:'上游 A',b:'上游 B',loop:'异常通告 C'}
const phases=['等待路由通告','接收通告与撤回','检查可用性及环路','比较本地优先级','比较 AS_PATH 长度','安装可用下一跳']
export default function BgpLearningLab(){
 const [equal,E]=useState(false),[aUp,A]=useState(true),[bUp,B]=useState(true),[step,S]=useState(0),[guess,G]=useState<RouteId|'none'|null>(null),[result,R]=useState(false)
 const routes=routeList(equal,aUp,bUp),{eligible,preferred,shortest,winner}=candidates(routes)
 const refresh=()=>{S(1);G(null);R(false)}
 const reset=()=>{E(false);A(true);B(true);S(0);G(null);R(false)}
 const message=step===0?'本 AS 要访问示例网段。下一步接收邻居的可达性通告。':step===1?'上游通过 BGP UPDATE 传播前缀和路径属性；链路断开在本例中被简化为邻居路径撤回。':step===2?'只保留已获得、下一跳可用且 AS_PATH 不含本 AS 的路径。异常通告即使优先级较高也被拒绝。':step===3?'比较导入策略给候选设定的 LOCAL_PREF，较大值优先；不是按物理距离选择。':step===4?'本地优先级相同的剩余路径比较 AS_PATH 长度，本例没有需要其他规则打破的平局。':winner?'选择 '+routeNames[winner.id]+'，后续数据包由转发表送向该邻居；BGP 不是逐包决定路线。':'没有可用的 BGP 候选，因此这个教学模型移除该前缀的转发项；不代表真实设备没有其他路由来源。'
 const state=(r:Route)=> step===0?'待通告':!r.active?'撤回 / 不可用':step===1?'已接收':!valid(r)?'拒绝：路径含本 AS':step===2?'候选有效':!preferred.includes(r)?'淘汰：本地优先级较低':step===3?'保留优先级候选':!shortest.includes(r)?'淘汰：AS_PATH 更长':step===4?'最佳候选':'已选下一跳'
 return <section className="bgp-lab" data-testid="bgp-lab" aria-label="BGP 路由协议实验">
   <div className="bgp-lab-head"><small>网络协议 · 域间路由控制平面</small><h3>全球网络怎样选择去往一个网段的路径？</h3><p>本 AS（{as(SELF)}）从三个邻居学习同一示例前缀 {PREFIX}，观察通告、拒绝环路、策略选路，以及主路径撤回后的替代路线。</p></div>
   <div className="bgp-lab-controls"><label>本地策略 <select data-testid="bgp-policy" value={equal?'equal':'prefer-b'} onChange={ev=>{E(ev.target.value==='equal');refresh()}}><option value="prefer-b">优先上游 B（200 vs 100）</option><option value="equal">相同优先级（100 vs 100）</option></select></label><button type="button" data-testid="bgp-a-link" aria-pressed={aUp} onClick={()=>{A(!aUp);refresh()}}>上游 A 链路：{aUp?'正常（断开）':'已断（恢复）'}</button><button type="button" data-testid="bgp-b-link" aria-pressed={bUp} onClick={()=>{B(!bUp);refresh()}}>上游 B 链路：{bUp?'正常（断开）':'已断（恢复）'}</button></div>
   <div className="bgp-lab-topology"><h4>① 逻辑 AS 拓扑与路径通告</h4><div className="bgp-lab-origin">本地边界路由器 · {as(SELF)}</div>
    {routes.map(r=><div key={r.id} className={'bgp-lab-path '+(!r.active?'bgp-lab-muted':r.id==='loop'?'bgp-lab-loop':'')+(step===5&&winner?.id===r.id?' bgp-lab-selected':'')} data-bgp-route={r.id} data-selected={step===5&&winner?.id===r.id?'true':'false'} data-route-active={r.active?'true':'false'}><div className="bgp-lab-path-head"><strong>{routeNames[r.id]}</strong><span>{state(r)}</span></div><div className="bgp-lab-nodes"><span>{as(SELF)}</span>{r.path.map((n,i)=><React.Fragment key={i}><span className="bgp-lab-edge">→</span><span className={n===SELF?'bgp-lab-duplicate':''}>{as(n)}{n===DEST?' · 源站':''}</span></React.Fragment>)}</div><p>通告方向与上图拟访问方向相反；AS_PATH：{r.path.join(' ')} · LOCAL_PREF：{r.pref} · 长度 {r.path.length}</p></div>)}
    <small>这些 AS 号及 IP 段保留给文档示例，不是真实网络。C 是模拟收到的含本 AS 的异常路径，不代表真实可用物理链路。</small>
   </div>
   <div className="bgp-lab-predict"><strong>先预测：按当前策略，最终通过哪个上游？</strong><div className="bgp-lab-controls">{(['a','b','loop','none'] as const).map(id=><button type="button" key={id} data-bgp-guess={id} aria-pressed={guess===id} onClick={()=>{G(id);R(false)}}>{id==='none'?'无有效路径':routeNames[id]}</button>)}<button type="button" data-testid="bgp-reveal" disabled={guess===null||step!==5} onClick={()=>R(true)}>核对预测</button></div>{result&&<p data-testid="bgp-feedback">{guess===(winner?.id??'none')?'预测正确。':'预测不符。'} 最佳路径：{winner?routeNames[winner.id]:'无有效路径'}。</p>}</div>
   <div className="bgp-lab-controls"><button type="button" className="bgp-lab-primary" data-testid="bgp-next" disabled={step>=5} onClick={()=>S(s=>Math.min(s+1,5))}>推进选路一步</button><button type="button" data-testid="bgp-finish" disabled={step>=5} onClick={()=>S(5)}>完成选择</button><button type="button" data-testid="bgp-reset" onClick={reset}>重置</button></div>
   <div className="bgp-lab-status" role="status" aria-live="polite" data-testid="bgp-status"><strong>{step+1}/6 · {phases[step]}</strong><p>{message}</p></div>
   <div className="bgp-lab-fib" data-testid="bgp-forwarding" data-bgp-winner={step===5?(winner?.id??'none'):'pending'}><h4>② 数据平面转发（教学抽象）</h4><p>{PREFIX} → {step!==5?'尚未安装最终转发项':winner?'下一跳 '+as(winner.peer):'无 BGP 路径'}</p>{step===5&&winner&&<small>包按下一跳转发，在不同 AS 内部由各自网络另行处理。AS_PATH 不显示每段光纤、路由器数量或地理距离。</small>}</div>
   <details><summary>BGP 术语与真实互联网中的限制</summary><p>AS（自治系统）是实施统一路由策略的一组网络。前缀表达可达地址范围；AS_PATH 记录经过的 AS 序列；LOCAL_PREF 是本地 AS 的内部优先属性。本实验把路由导入、下一跳可达、环路检查及简化比较分开显示；LOCAL_PREF 是本地赋予的偏好，不是任意外部 AS 发来的通用价格。</p><p>真实 BGP 还需检查下一跳、过滤策略和多项属性，例如 ORIGIN、MED、内部/外部来源等，厂商决策流程也有差别。链路故障到撤回、重新选择与更新转发表存在时间差，真实网络可能暂时丢包；这里无定时器或真实会话。</p><p>参考：<a href="https://www.rfc-editor.org/rfc/rfc4271.html">RFC 4271 · BGP-4</a> · <a href="https://www.rfc-editor.org/rfc/rfc5398.html">RFC 5398 · 文档 AS 编号</a> · <a href="https://www.rfc-editor.org/rfc/rfc5737.html">RFC 5737 · 示例 IPv4 地址</a></p></details>
 </section>
}
