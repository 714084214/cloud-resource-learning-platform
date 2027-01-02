import React,{useEffect,useMemo,useRef,useState} from 'react';
import Glyph from './Glyph';
import {enterpriseNodes,enterpriseScenarios,enterpriseFaults,type EnterpriseStep,type EnterpriseFault,type EnterpriseNode,type FlowKind} from './enterpriseScenarioData';
import './enterprise-scenario-learning-lab.css';

type Props={onPick?:(id:string)=>void;selected?:string};
type DisplayStep=EnterpriseStep&{fault?:EnterpriseFault};
const nodes=Object.values(enterpriseNodes),scenarios=Object.values(enterpriseScenarios),faults=Object.values(enterpriseFaults);
const byId:Record<string,EnterpriseNode>=Object.fromEntries(nodes.map(n=>[n.id,n]));
const groups=[...new Set(nodes.map(n=>n.group))];
const kinds:Record<FlowKind,{title:string;symbol:string;color:string}>={lookup:{title:'DNS / 查询',symbol:'→',color:'#6a54a4'},request:{title:'业务请求',symbol:'→',color:'#11745c'},response:{title:'业务响应',symbol:'→',color:'#2c78a4'},async:{title:'异步消息',symbol:'⇢',color:'#9f641d'},control:{title:'控制 / 配置',symbol:'◇',color:'#67757e'},telemetry:{title:'监控 / 日志',symbol:'↗',color:'#8c5686'},storage:{title:'数据 / 存储',symbol:'⇉',color:'#3e6e9c'}};
const outcomes={blocked:'中断',degraded:'降级继续',rerouted:'切换路径'};
const palette=['#1d826a','#3c6eaa','#8866a3','#c08439','#627867','#b25d74','#647b91'];
export function makeEnterprisePath(steps:EnterpriseStep[],fault?:EnterpriseFault):DisplayStep[]{
 if(!fault||fault.atStep<0||fault.atStep>=steps.length)return steps;
 const original=steps[fault.atStep];const injection:DisplayStep={...original,fault,note:fault.note};
 return [...steps.slice(0,fault.atStep),injection,...(fault.outcome==='blocked'?[]:(fault.replacementSteps||[]).slice(fault.atStep))];
}
export default function EnterpriseScenarioLearningLab({onPick,selected}:Props){
 const [scenarioId,S]=useState(scenarios[0]?.id||''),[faultId,F]=useState('none'),[step,K]=useState(0),[playing,P]=useState(false),[follow,A]=useState(true),[scope,B]=useState<'all'|'path'>('all'),[group,G]=useState('all'),[chosen,D]=useState(selected&&byId[selected]?selected:scenarios[0]?.steps[0]?.from||nodes[0]?.id||'');
 const detailRef=useRef<HTMLElement>(null),mapRef=useRef<HTMLDivElement>(null);
 const scenario=scenarios.find(s=>s.id===scenarioId)||scenarios[0];const applicable=faults.filter(f=>f.scenarioId===scenario?.id);const fault=applicable.find(f=>f.id===faultId);const path=useMemo(()=>makeEnterprisePath(scenario?.steps||[],fault),[scenario,fault]);const idx=Math.min(step,Math.max(0,path.length-1)),current=path[idx],picked=byId[chosen]||nodes[0];
 useEffect(()=>{if(selected&&byId[selected])D(selected)},[selected]);useEffect(()=>{if(!playing||idx>=path.length-1){if(playing)P(false);return}const timer=setTimeout(()=>K(i=>Math.min(i+1,path.length-1)),1450);return()=>clearTimeout(timer)},[playing,idx,path.length]);
 useEffect(()=>{if(follow&&current){const id=current.fault?.nodeId||current.to;if(byId[id]){D(id);onPick?.(id)}}},[follow,scenarioId,faultId,idx]);const pick=(id:string)=>{if(!byId[id])return;A(false);D(id);onPick?.(id)};
 const selectScenario=(id:string)=>{P(false);A(true);S(id);F('none');K(0);G('all');const first=scenarios.find(s=>s.id===id)?.steps[0]?.from;if(first)D(first)};
 const seek=(n:number)=>{P(false);K(n)};
 const reset=()=>{P(false);A(true);K(0);F('none');B('all');G('all');const first=scenario?.steps[0]?.from;if(first)D(first)};
 const changeFault=(id:string)=>{P(false);A(true);K(0);F(id);const f=applicable.find(item=>item.id===id);if(f)D(f.nodeId)};
 const pathIds=new Set([...path.flatMap(s=>[s.from,s.to]),...(fault?[fault.nodeId]:[])]);
 const visited=new Set(path.slice(0,idx).filter(s=>!s.fault).flatMap(s=>[s.from,s.to]));
 const visible=nodes.filter(n=>(scope==='all'||pathIds.has(n.id))&&(group==='all'||group===n.group));
 const activeKind=current?kinds[current.kind]:null;const activeFault=current?.fault;const faultOccurred=!!fault&&idx>=fault.atStep;
 const from=current?byId[current.from]:null,to=current?byId[current.to]:null;
 if(!scenario||!current||!picked)return <section className="ent-lab" data-testid="ent-lab"><p>业务情境内容暂未加载。</p></section>;
 const status=activeFault?'fault':faultOccurred?fault?.outcome:'normal';
 return <section className="ent-lab" data-testid="ent-lab" aria-labelledby="ent-title">
 <div className="ent-hero"><div><span className="ent-kicker">BUSINESS SYSTEM · FULL STACK LAB</span><h2 id="ent-title">从一笔业务请求理解整套云系统</h2><p>同一套虚构企业资源，可处理前台请求、异步任务、数据存储与监控。它们并不是所有请求都必须串行经过的 37 个跳点。</p></div><div className="ent-total"><b>{nodes.length}</b><small>资源 · 分组呈现</small></div></div>
 <div className="ent-config"><label>选择业务情境<select aria-label="业务情境" data-testid="ent-scenario" value={scenario.id} onChange={e=>selectScenario(e.target.value)}>{scenarios.map(s=><option key={s.id} value={s.id}>{s.title}</option>)}</select></label><label>注入教学故障<select aria-label="模拟故障" data-testid="ent-fault" value={faultId} onChange={e=>changeFault(e.target.value)}><option value="none">无故障 · 正常路径</option>{applicable.map(f=><option key={f.id} value={f.id}>{f.label}</option>)}</select></label></div><p className="ent-description" data-testid="ent-scenario-description">{scenario.description}</p>
 <div className={'ent-current '+(activeFault?'fault':'')} data-testid="ent-current-step" data-kind={current.kind} data-status={status} data-step={idx} aria-live="polite">
   <div className="ent-current-head"><span className="ent-kind" style={{'--ent-kind':activeKind?.color} as React.CSSProperties}>{activeKind?.title}</span><span className="ent-step-count">步骤 {idx+1} / {path.length}</span>{faultOccurred&&fault&&<b className="ent-outcome" data-testid="ent-outcome">{outcomes[fault.outcome]}</b>}</div>
   <div className="ent-edge-focus"><button data-testid="ent-current-from" onClick={()=>pick(current.from)}><Glyph id={current.from}/><b>{from?.label||current.from}</b><small>来源</small></button><div className={'ent-arrow '+(playing?'moving':'')} style={{'--ent-kind':activeKind?.color} as React.CSSProperties} aria-label={(activeKind?.title||'')+'方向'}><span>{activeFault?'×':activeKind?.symbol}</span><i/></div><button data-testid="ent-current-to" onClick={()=>pick(current.to)}><Glyph id={current.to}/><b>{to?.label||current.to}</b><small>{activeFault?'受影响目标':'目标'}</small></button></div>
   <p data-testid="ent-current-note">{current.note}</p>
   {activeFault&&<div className="ent-fault-banner"><b>模拟故障：{activeFault.label}</b><button onClick={()=>pick(activeFault.nodeId)}>查看 {byId[activeFault.nodeId]?.label||activeFault.nodeId} 的指标与排障</button><small>{activeFault.outcome==='blocked'?'该步骤未完成，后续路径停止。':'该处出现异常；下一步查看模拟采取的新路径。'}</small></div>}
 </div>
 <div className="ent-controls"><button data-testid="ent-prev" disabled={idx===0} onClick={()=>seek(Math.max(0,idx-1))}>← 上一步</button><button data-testid="ent-play" className="ent-primary" aria-pressed={playing} onClick={()=>{if(idx===path.length-1)K(0);P(v=>!v)}}>{playing?'暂停':'播放请求'}</button><button data-testid="ent-next" disabled={idx===path.length-1} onClick={()=>seek(Math.min(path.length-1,idx+1))}>下一步 →</button><button data-testid="ent-reset" onClick={reset}>重置情境</button><button data-testid="ent-follow" aria-pressed={follow} onClick={()=>A(v=>!v)}>{follow?'✓ 详情跟随步骤':'详情跟随步骤'}</button><span data-testid="ent-progress" aria-label="步骤进度">{idx+1}/{path.length}</span></div>
 <details className="ent-timeline"><summary>查看完整路径 · {path.length} 步</summary><ol>{path.map((s,i)=><li key={i}><button aria-current={idx===i?'step':undefined} data-ent-timeline={i} onClick={()=>seek(i)}><small style={{color:kinds[s.kind]?.color}}>{s.fault?'故障 · '+outcomes[s.fault.outcome]:kinds[s.kind]?.title}</small><b>{byId[s.from]?.label||s.from} → {byId[s.to]?.label||s.to}</b><span>{s.note}</span></button></li>)}</ol></details>
 <div className="ent-jumps"><button type="button" data-testid="ent-detail-jump" onClick={()=>{detailRef.current?.scrollIntoView({block:'start'});detailRef.current?.focus({preventScroll:true})}}>查看选中资源的指标 ↓</button><button type="button" data-testid="ent-map-jump" onClick={()=>{mapRef.current?.scrollIntoView({block:'start'});mapRef.current?.focus({preventScroll:true})}}>查看资源全景 ↓</button></div><div className="ent-workspace">
  <div className="ent-map" ref={mapRef} tabIndex={-1}><div className="ent-section-head"><div><h3>企业资源全景</h3><small>按职责分区，发光节点为当前流转，其他节点不代表经过。</small></div><span data-testid="ent-visible-count">{visible.length}/{nodes.length}</span></div>
  <div className="ent-map-controls"><div className="ent-toggle" role="group" aria-label="资源范围"><button data-testid="ent-view-all" aria-pressed={scope==='all'} onClick={()=>B('all')}>全部资源</button><button data-testid="ent-view-path" aria-pressed={scope==='path'} onClick={()=>{B('path');G('all')}}>仅本次路径</button></div><label>分组<select data-testid="ent-group" value={group} onChange={e=>G(e.target.value)}><option value="all">所有分组</option>{groups.map(g=><option key={g} value={g}>{g}</option>)}</select></label></div>
  <div className="ent-kind-legend" aria-label="连线类型">{Object.entries(kinds).map(([k,v])=><span key={k} style={{color:v.color}}><b>{v.symbol}</b>{v.title}</span>)}</div>
  <div className="ent-lanes">{groups.map((g,j)=>{const list=visible.filter(n=>n.group===g);if(!list.length)return null;return <section key={g} className="ent-lane" data-ent-group={g} style={{'--ent-group':palette[j%palette.length]} as React.CSSProperties}><h4>{g}<small>{list.length}</small></h4><div className="ent-node-grid">{list.map(n=>{const lit=n.id===current.from||n.id===current.to,state=faultOccurred&&fault?.nodeId===n.id?'fault':lit?'active':visited.has(n.id)?'visited':pathIds.has(n.id)?'path':'other';return <button key={n.id} data-ent-node={n.id} data-ent-state={state} aria-pressed={picked.id===n.id} className={'ent-node '+state+(picked.id===n.id?' picked':'')} onClick={()=>pick(n.id)} title={n.label}><Glyph id={n.id}/><span>{n.label}</span>{state==='fault'?<small>异常</small>:lit?<small>当前</small>:null}</button>})}</div></section>})}{!visible.length&&<p>此分组没有本次路径节点。</p>}</div></div>
  <aside className="ent-detail" ref={detailRef} tabIndex={-1} aria-label="资源监控与排障" data-ent-detail={picked.id}><div className="ent-detail-head"><Glyph id={picked.id}/><div><small>{picked.group}</small><h3>{picked.label}</h3></div></div><p className="ent-role">{picked.role}</p><div className="ent-disclaimer">以下样本和基线为虚构教学值，不是默认安全阈值，也不是当前账号监控。</div>
  <details open data-ent-detail-section="metrics"><summary>监控指标 · {picked.metrics.length} 项</summary>{picked.metrics.length?<div className="ent-metrics" data-testid="ent-metrics">{picked.metrics.map((m,i)=><article key={i}><div><b>{m.name}</b><span>{m.sample} <small>{m.unit}</small></span></div><p>{m.meaning}</p><small>对照：{m.baseline}</small></article>)}</div>:<p>无独立通用指标；观察关联服务与事件。</p>}</details>
  <details data-ent-detail-section="fault"><summary>故障现象与只读排查</summary><p data-testid="ent-symptom"><b>现象：</b>{picked.symptom}</p><ol data-testid="ent-checks">{picked.checks.map((c,i)=><li key={i}>{c}</li>)}</ol><p data-testid="ent-recovery"><b>恢复思路：</b>{picked.recovery}</p></details>
  {picked.source?.startsWith('https://')&&<a href={picked.source} target="_blank" rel="noreferrer">查看官方参考 ↗</a>}
  </aside>
 </div>
 <p className="ent-endnote">全景表示虚构企业使用的资源清单；当前流转取决于选择的业务情境、缓存与故障。监控、控制、DNS 和异步任务不是普通请求的串行跳点，实际厂商产品与部署方式可能不同。</p>
 </section>
}
