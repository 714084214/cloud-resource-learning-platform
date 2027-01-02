import {useEffect,useId,useMemo,useRef,useState} from 'react'
import network from './data/animations-network.json'
import compute from './data/animations-compute.json'
import data from './data/animations-data.json'
import ops from './data/animations-ops.json'
import './resource-animation-lab.css'

export type AnimationNode={id:string,label:string,kind:string,x:number,y:number}
export type AnimationSignal={from:string,to:string,label:string,kind:'data'|'control'|'check'|'blocked'}
export type AnimationFrame={title:string,caption:string,active:string[],signals:AnimationSignal[],states:Record<string,string>,metric?:{name:string,value:string,unit:string,meaning:string}}
export type ResourceAnimation={title:string,nodes:AnimationNode[],variants:{id:string,label:string,frames:AnimationFrame[]}[],comparison:{relatedId:string,left:string,right:string,decision:string},source?:string}
export const resourceAnimations={...network,...compute,...data,...ops} as Record<string,ResourceAnimation>
type Props={id:string,onCompareResource?:(id:string)=>void,compact?:boolean}
type Point={x:number,y:number}
type Placed=AnimationNode & Point
const palette:Record<string,string>={user:'#64748b',network:'#1576ce',compute:'#25845b',data:'#9152c5',storage:'#bf6b19',security:'#be3b4c',ops:'#99701b',process:'#526db5',config:'#546578',queue:'#b26034'}
const signalColors={data:'#087ebf',control:'#8355ac',check:'#208659',blocked:'#bc344a'}
const signalNames={data:'数据 / 请求',control:'控制 / 配置',check:'检查 / 反馈',blocked:'阻断 / 失败'}

export function layoutAnimationNodes(nodes:AnimationNode[],narrow:boolean){
  const cluster=(values:number[])=>{
   const sorted=[...new Set(values)].sort((a,b)=>a-b),groups:number[][]=[]
   for(const v of sorted){const last=groups[groups.length-1];if(last&&v-last[0]<=10)last.push(v);else groups.push([v])}
   return groups
  }
  const xs=cluster(nodes.map(n=>n.x)),ys=cluster(nodes.map(n=>n.y))
  const xCell=(n:AnimationNode)=>xs.findIndex(g=>g.includes(n.x)),yCell=(n:AnimationNode)=>ys.findIndex(g=>g.includes(n.y))
  const ordered=[...nodes].sort((a,b)=>yCell(a)-yCell(b)||xCell(a)-xCell(b))
  const cols=narrow?Math.min(2,nodes.length):Math.min(4,xs.length)
  const crowded=new Set(nodes.map(n=>xCell(n)+','+yCell(n))).size!==nodes.length
  const reflow=narrow||xs.length>4||ys.length>3||crowded
  const gapX=narrow?150:174,gapY=142
  const width=Math.max(168,cols*gapX),rows=reflow?Math.ceil(nodes.length/Math.max(1,cols)):ys.length
  const height=Math.max(144,rows*gapY+18)
  const placed:Placed[]=ordered.map((n,i)=>({...n,x:(reflow?i%cols:xCell(n))*gapX+gapX/2,y:(reflow?Math.floor(i/cols):yCell(n))*gapY+54}))
  return {width,height,nodes:placed}
}
function labelLines(label:string){
  // Use code points, not UTF-16 units. Reserve enough width for CJK and
  // keep the full label available in the state and signal lists below.
  const words=Array.from(label),lines:string[]=[]
  let line='',weight=0
  for(const ch of words){
    const w=/[\x00-\x7F]/.test(ch) ? .56 : 1
    if(weight+w>10 && line){lines.push(line);line='';weight=0}
    line+=ch;weight+=w
  }
  if(line)lines.push(line)
  return lines.length>3?[lines[0],lines[1],lines[2].slice(0,-1)+'…']:lines
}
function edgePath(a:Point,b:Point,index:number){
  if(a.x===b.x&&a.y===b.y)return {path:`M ${a.x-22} ${a.y-13} C ${a.x-58} ${a.y-53}, ${a.x+58} ${a.y-53}, ${a.x+22} ${a.y-13}`,mid:{x:a.x,y:a.y-44}}
  const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1
  if(dx===0){const side=dy>0?1:-1,outer=a.x+side*(63+index*6),sx=a.x+side*26,end=b.x+side*29,sy=a.y+Math.sign(dy)*7,ey=b.y-Math.sign(dy)*7;return {path:`M ${sx} ${sy} C ${outer} ${sy+dy*.28}, ${outer} ${ey-dy*.28}, ${end} ${ey}`,mid:{x:(sx+6*outer+end)/8,y:(sy+ey)/2}}}
  const ux=dx/d,uy=dy/d
  const rA=30,rB=34
  const x1=a.x+ux*rA,y1=a.y+uy*rA,x2=b.x-ux*rB,y2=b.y-uy*rB
  const bend=dy===0?0:dx===0?16:22
  const cX=(x1+x2)/2-uy*(bend+index*9),cY=(y1+y2)/2+ux*(bend+index*9)
  return {path:`M ${x1} ${y1} Q ${cX} ${cY} ${x2} ${y2}`,mid:{x:(x1+2*cX+x2)/4,y:(y1+2*cY+y2)/4}}
}
function Shape({kind,color}:{kind:string,color:string}){
 const fill=color+'18',p={fill,stroke:color,strokeWidth:2.2,strokeLinejoin:'round' as const}
 switch(kind){
  case 'user':return <g {...p}><rect x="-27" y="-20" width="54" height="33" rx="5"/><path d="M -10 13 L -10 19 H 10 V 13 M -17 22 H 17" fill="none"/><path d="M -17 -11 H 17" opacity=".5"/></g>
  case 'network':return <g {...p}><path d="M -29 -12 L 0 -26 29 -12 V 12 L 0 26 -29 12Z"/><path d="M -15 0 H 15 M 9 -6 L 15 0 9 6 M -9 -6 L -15 0 -9 6" fill="none"/></g>
  case 'data':return <g {...p}><path d="M -26 -16 V 16 C -26 28 26 28 26 16 V -16Z"/><ellipse cy="-16" rx="26" ry="9" fill="#fff"/><path d="M -26 0 C -26 12 26 12 26 0" fill="none"/></g>
  case 'storage':return <g {...p}><path d="M -27 -15 L -22 22 H 22 L 27 -15Z"/><ellipse cy="-15" rx="27" ry="8"/><path d="M -12 2 H 12 M -12 9 H 6" fill="none"/></g>
  case 'security':return <g {...p}><path d="M 0 -27 L 25 -17 V 0 Q 25 17 0 27 Q -25 17 -25 0 V -17Z"/><path d="M -11 0 L -3 9 13 -10" fill="none" strokeWidth="3"/></g>
  case 'ops':return <g {...p}><circle r="27"/><path d="M -20 2 H -12 L -7 -11 3 11 10 -4 H 20" fill="none" strokeWidth="3"/></g>
  case 'queue':return <g {...p}>{[-18,0,18].map(x=><rect key={x} x={x-8} y="-18" width="16" height="36" rx="3"/>)}<path d="M -24 25 H 24 M 18 20 L 24 25 18 30" fill="none"/></g>
  case 'config':return <g {...p}><path d="M -20 -26 H 8 L 22 -12 V 26 H -20Z M 8 -26 V -12 H 22"/><path d="M -11 -5 H 11 M -11 4 H 11 M -11 13 H 6" fill="none"/></g>
  case 'process':return <g {...p}><path d="M 0 -26 L 28 0 0 26 -28 0Z"/><circle r="9"/><path d="M -13 0 H 13 M 0 -13 V 13" fill="none"/></g>
  default:return <g {...p}>{[-19,-2,15].map(y=><g key={y}><rect x="-28" y={y} width="56" height="14" rx="4"/><circle cx="-19" cy={y+7} r="2" fill={color}/><path d={`M 2 ${y+7} H 19`} fill="none"/></g>)}</g>
 }
}
function Diagram({lesson,frame,playing,speed,narrow,uid}:{lesson:ResourceAnimation,frame:AnimationFrame,playing:boolean,speed:number,narrow:boolean,uid:string}){
 const {width,height,nodes}=useMemo(()=>layoutAnimationNodes(lesson.nodes,narrow),[lesson,narrow])
 const byId=new Map(nodes.map(n=>[n.id,n]))
 const signals=frame.signals.filter(s=>byId.has(s.from)&&byId.has(s.to))
 return <div className="ra-plot" data-testid="ra-plot" data-playing={playing}>
  <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={frame.title+'，当前信号关系图'} className="ra-diagram">
   <defs>
   <pattern id={uid+'-dots'} patternUnits="userSpaceOnUse" width="20" height="20"><circle cx="1" cy="1" r="1" fill="#aac0cd" opacity=".25"/></pattern>
   {Object.entries(signalColors).map(([kind,color])=><marker key={kind} id={uid+'-'+kind} markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto"><path d="M 0 0 L 7 3.5 L 0 7Z" fill={color}/></marker>)}
   </defs>
   <rect width={width} height={height} fill={`url(#${uid}-dots)`}/>
   {signals.map((s,i)=>{
    const {path,mid}=edgePath(byId.get(s.from)!,byId.get(s.to)!,signals.slice(0,i).filter(p=>p.from===s.from&&p.to===s.to).length)
    const c=signalColors[s.kind],blocked=s.kind==='blocked'
    return <g key={i} data-testid="ra-signal" data-ra-signal={s.kind} data-kind={s.kind} data-from={s.from} data-to={s.to}>
      <title>{signalNames[s.kind]+'：'+s.label}</title>
      <path d={path} stroke={c} strokeWidth="7" strokeOpacity=".1" fill="none"/>
      <path d={path} stroke={c} strokeWidth="2.6" strokeDasharray={s.kind==='data'?undefined:s.kind==='control'?'7 5':s.kind==='check'?'3 5':'7 5'} markerEnd={blocked?undefined:`url(#${uid}-${s.kind})`} fill="none"/>
      {blocked&&<g transform={`translate(${mid.x} ${mid.y})`}><circle r="11" fill="#fff1f2" stroke={c} strokeWidth="2"/><path d="M -5 -5 L 5 5 M -5 5 L 5 -5" stroke={c} strokeWidth="2.5"/></g>}
      {playing&&<circle r="5.5" fill={c} stroke="#fff" strokeWidth="1.6" data-testid="ra-packet" data-ra-packet={s.kind}><animateMotion dur={`${1.3/speed}s`} path={path} repeatCount="indefinite" calcMode="linear" keyPoints={blocked?"0;0.5;0.5":undefined} keyTimes={blocked?"0;0.65;1":undefined}/></circle>}
    </g>
   })}
   {nodes.map(n=>{
    const active=frame.active.includes(n.id),blocked=signals.some(s=>s.kind==='blocked'&&s.to===n.id)
    const color=palette[n.kind]||palette.process
    const lines=labelLines(n.label)
    return <g key={n.id} transform={`translate(${n.x} ${n.y})`} className="ra-vnode" data-testid="ra-node" data-ra-node={n.id} data-ra-state={frame.states[n.id]||''} data-node={n.id} data-active={active} data-state={frame.states[n.id]||''}>
     <title>{n.label+(frame.states[n.id]?'：'+frame.states[n.id]:'')}</title>
     {active&&<circle r="36" fill={color+'16'} stroke={blocked?'#bc344a':color} strokeWidth="1.5" strokeDasharray="4 3"/>}
     {blocked&&<circle r="39" stroke="#bc344a" strokeWidth="2.5" fill="none"/>}
     <g opacity={active||signals.some(s=>s.from===n.id||s.to===n.id)?1:.63}><Shape kind={n.kind} color={color}/></g>
     <text className="ra-node-label" data-ra-label={n.id} y="43" textAnchor="middle" fontSize="13" fontWeight={active?750:550} fill="#263c4b">{lines.map((line,i)=><tspan key={i} x="0" dy={i?15:0}>{line}</tspan>)}</text>
    </g>
   })}
  </svg>
 </div>
}

function Lesson({lesson,id,onCompareResource,compact=false}:Props&{lesson:ResourceAnimation}){
 const variants=lesson.variants.filter(v=>v.frames.length)
 const [variantIndex,setVariant]=useState(0),[index,setIndex]=useState(0),[playing,setPlaying]=useState(false),[speed,setSpeed]=useState(1)
 const [narrow,setNarrow]=useState(compact),[reduceMotion,setReduceMotion]=useState(false)
 const wrap=useRef<HTMLElement>(null)
 const uid=useId().replace(/[^a-zA-Z0-9_-]/g,'')
 const variant=variants[variantIndex]||variants[0]
 const frames=variant.frames,frame=frames[Math.min(index,frames.length-1)]
 const names=new Map(lesson.nodes.map(n=>[n.id,n.label]))
 useEffect(()=>{
  const element=wrap.current
  if(!element)return
  const update=()=>setNarrow(element.clientWidth<520)
  update()
  if(typeof ResizeObserver==='undefined'){window.addEventListener('resize',update);return()=>window.removeEventListener('resize',update)}
  const observer=new ResizeObserver(update);observer.observe(element);return()=>observer.disconnect()
 },[])
 useEffect(()=>{
  if(typeof window.matchMedia!=='function')return
  const query=window.matchMedia('(prefers-reduced-motion: reduce)')
  const update=()=>setReduceMotion(query.matches);update()
  query.addEventListener?.('change',update);return()=>query.removeEventListener?.('change',update)
 },[])
 useEffect(()=>{
  if(!playing)return
  const timer=window.setTimeout(()=>{
   if(index>=frames.length-1)setPlaying(false)
   else setIndex(i=>i+1)
  },2500/speed)
  return()=>window.clearTimeout(timer)
 },[playing,index,frames.length,speed])
 function go(i:number){setPlaying(false);setIndex(Math.max(0,Math.min(frames.length-1,i)))}
 function toggle(){if(playing){setPlaying(false);return}if(index===frames.length-1)setIndex(0);setPlaying(true)}
 function choose(i:number){setPlaying(false);setVariant(i);setIndex(0)}
 return <section className={'ra-lab'+(compact?' ra-compact':'')} data-testid="ra-lab" data-resource={id} ref={wrap}>
  <header className="ra-header"><span className="ra-badge">机制动画 · 交互实验</span><h2>{lesson.title}</h2><p>选择情境，观察每一步数据、配置与检查的变化。图中数值均为教学示例，不是实际云监控。</p></header>
  <div className="ra-variants" role="group" aria-label="选择演示情境">
   {variants.map((v,i)=><button key={v.id} type="button" data-testid={'ra-variant-'+v.id} data-variant={v.id} aria-pressed={i===variantIndex} onClick={()=>choose(i)}>{v.label}</button>)}
  </div>
  <div className="ra-stage" data-testid="ra-frame" data-frame={index} data-variant={variant.id}>
   <div className="ra-stage-head"><span className="ra-index">步骤 {index+1} / {frames.length}</span><strong aria-live="polite">{frame.title}</strong></div>
   <Diagram lesson={lesson} frame={frame} playing={playing&&!reduceMotion} speed={speed} narrow={narrow} uid={uid}/>
   <div className="ra-legend" aria-label="信号图例">{Object.entries(signalNames).map(([kind,name])=><span key={kind} data-kind={kind}><i aria-hidden="true"/>{name}</span>)}</div>
   <div className="ra-controls" role="group" aria-label="动画播放控制">
    <button type="button" data-testid="ra-prev" aria-label="上一步" disabled={index===0} onClick={()=>go(index-1)}>← 上一步</button>
    <button type="button" className="ra-play" data-testid="ra-play" onClick={toggle}>{playing?'Ⅱ 暂停':'▶ 播放'}</button>
    <button type="button" data-testid="ra-next" aria-label="下一步" disabled={index===frames.length-1} onClick={()=>go(index+1)}>下一步 →</button>
    <button type="button" data-testid="ra-reset" onClick={()=>go(0)}>重置</button>
    <label>速度 <select data-testid="ra-speed" value={speed} onChange={e=>setSpeed(Number(e.target.value))}><option value=".5">0.5×</option><option value="1">1×</option><option value="1.5">1.5×</option><option value="2">2×</option></select></label>
   </div>
   <div className="ra-timeline" role="group" aria-label="选择动画步骤">{frames.map((f,i)=><button type="button" key={i} aria-current={index===i?'step':undefined} data-testid={'ra-step-'+i} onClick={()=>go(i)} title={f.title}><span>{i+1}</span><small>{f.title}</small></button>)}</div>
  </div>
  <div className="ra-readout">
   <div className="ra-explain"><h3>这一刻发生了什么？</h3><p data-testid="ra-caption">{frame.caption}</p>
    <ul className="ra-signals" data-testid="ra-signal-list">{frame.signals.map((s,i)=><li key={i} data-kind={s.kind}><span>{signalNames[s.kind]}</span><strong>{names.get(s.from)||s.from} → {names.get(s.to)||s.to}</strong><small>{s.label}</small></li>)}</ul>
    {!frame.signals.length&&<p className="ra-muted">本步骤在资源内部处理，没有外部信号。</p>}
   </div>
   <div className="ra-state-panel"><h3>资源状态</h3><ul className="ra-states" data-testid="ra-states">{lesson.nodes.map(n=><li key={n.id} data-node={n.id} data-active={frame.active.includes(n.id)}><b>{n.label}</b><span>{frame.states[n.id]|| (frame.active.includes(n.id)?'本步参与':'本步未展开')}</span></li>)}</ul>
   {frame.metric&&<div className="ra-metric" data-testid="ra-metric"><span>{frame.metric.name}</span><strong>{frame.metric.value} <small>{frame.metric.unit}</small></strong><p>{frame.metric.meaning}</p></div>}</div>
  </div>
  <details className="ra-comparison" data-testid="ra-compare" open={!compact}><summary>别混淆：相似资源怎么选？</summary><div className="ra-compare-pair"><div><small>当前资源</small><p>{lesson.comparison.left}</p></div><div><small>对照资源</small><p>{lesson.comparison.right}</p></div></div><p><b>判断依据：</b>{lesson.comparison.decision}</p>{onCompareResource&&resourceAnimations[lesson.comparison.relatedId]&&lesson.comparison.relatedId!==id&&<button type="button" data-testid="ra-compare-open" onClick={()=>onCompareResource(lesson.comparison.relatedId)}>查看对照资源动画 →</button>}</details>
  {lesson.source&&/^https:\/\//.test(lesson.source)&&<p className="ra-source"><a href={lesson.source} target="_blank" rel="noreferrer">参考官方资料 ↗</a></p>}
 </section>
}

export default function ResourceAnimationLab(props:Props){
 const lesson=resourceAnimations[props.id]
 if(!lesson||!lesson.nodes.length||!lesson.variants.some(v=>v.frames.length))return <section className="ra-lab" data-testid="ra-empty"><h2>机制动画</h2><p>该资源暂时没有可播放的机制实验。</p></section>
 return <Lesson key={props.id} lesson={lesson} {...props}/>
}
