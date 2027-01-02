import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import './cloud-3d-learning-lab.css';

type V=[number,number,number];
type Resource={id:string;name:string;label:string;pos:V;color:string;zone:string;what:string};
const nodes:Resource[]=[
{id:'user',name:'用户',label:'浏览器',pos:[-190,0,15],color:'#586a95',zone:'云外',what:'用户只认识入口地址。这里直接连接 ELB 的公网入口，未画 DNS 查询。'},
{id:'elb',name:'ELB',label:'负载均衡',pos:[-91,0,36],color:'#276fae',zone:'VPC 入口服务（概念位置）',what:'监听业务端口并根据健康检查选择后端。示例使用跨 AZ 的托管入口；真实 ELB 子网/可用区配置取决于产品。'},
{id:'ecs-a',name:'ECS-A',label:'应用节点 A',pos:[-35,-62,24],color:'#16825f',zone:'AZ A · 应用子网',what:'运行应用，接收 ELB 请求；应用发起 Redis 或 RDS 连接。'},
{id:'ecs-b',name:'ECS-B',label:'应用节点 B',pos:[-35,62,24],color:'#16825f',zone:'AZ B · 应用子网',what:'示例中的第二台后端。A 健康检查失败时，可将新请求改送 B。'},
{id:'rds',name:'RDS',label:'主库（示例）',pos:[82,62,24],color:'#8652a6',zone:'AZ B · 数据子网',what:'示例主节点部署于 B 区，应用经私网访问。多可用区数据库可能还有备节点，不意味着每次都写备库。'},
{id:'redis',name:'Redis',label:'缓存（示例）',pos:[82,-62,24],color:'#8652a6',zone:'AZ A · 数据子网',what:'应用先查询缓存。命中时不访问 RDS，未命中才由应用查询主库。'}
];
type Link={from:string;to:string;title:string};
const nodeMap=(id:string)=>nodes.find(n=>n.id===id)!;
const edge=(from:string,to:string,title:string):Link=>({from,to,title});
const baseLinks:Link[]=[edge('user','elb','公网请求'),edge('elb','ecs-a','健康后端选择'),edge('ecs-a','redis','查询缓存'),edge('ecs-a','rds','缓存未命中后查询数据库')];
const sceneTitle={miss:'缓存未命中',hit:'缓存命中',failover:'A 节点故障转移'};
function route(scene:keyof typeof sceneTitle):Link[]{
 if(scene==='hit')return baseLinks.slice(0,3);
 if(scene==='failover')return [baseLinks[0],edge('elb','ecs-b','新请求转给 B'),edge('ecs-b','redis','跨 AZ 查询缓存'),edge('ecs-b','rds','缓存未命中查数据库')];
 return baseLinks;
}
type Floor={name:string;box:[number,number,number,number];z:number;fill:string;stroke:string;dash?:string};
const floors:Floor[]=[
{name:'VPC',box:[-140,-126,143,126],z:-12,fill:'#e7f0f8',stroke:'#7998af',dash:'6 4'},
{name:'AZ A 的资源位置',box:[-74,-113,133,-12],z:-5,fill:'#eaf6f9',stroke:'#73a9b8'},
{name:'AZ B 的资源位置',box:[-74,12,133,113],z:-5,fill:'#f3edf9',stroke:'#a791bb'},
{name:'A 应用子网',box:[-66,-105,-3,-19],z:0,fill:'#caecdd',stroke:'#74b49a'},
{name:'A 数据子网',box:[12,-105,124,-19],z:0,fill:'#e9ddf6',stroke:'#b39bcc'},
{name:'B 应用子网',box:[-66,19,-3,105],z:0,fill:'#caecdd',stroke:'#74b49a'},
{name:'B 数据子网',box:[12,19,124,105],z:0,fill:'#e9ddf6',stroke:'#b39bcc'}
];

const W=540,H=418,PERSPECTIVE=980;
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(v,max));
type CloudProps={onPick?:(id:string)=>void;selected?:string;compact?:boolean};
const mapId=(id:string)=>id==='ecs-a'?'ecs1':id==='ecs-b'?'ecs2':id;
const floorInfo:Record<string,{name:string;zone:string;what:string}>={vpc:{name:'VPC',zone:'逻辑私网边界',what:'示例 VPC 覆盖两个可用区中的子网。它是逻辑网络，而非实际建筑物。'},az:{name:'可用区',zone:'基础设施故障域',what:'两个可用区的资源位置用青色、紫色底板区分。AZ 并不是 VPC 内部的独立网络对象。'},subnet:{name:'子网',zone:'私有地址分段',what:'绿色应用子网与紫色数据子网展示部署位置。资源能否互通仍取决于路由及安全规则。'}};
const face=(color:string,style:React.CSSProperties,name:string,content?:React.ReactNode)=><div key={name} data-cl3d-face={name} className={'cl3d-face cl3d-face-'+name} style={{...style,backgroundColor:color}}>{content}</div>;
function Box({pos,size,color,children,kind='',interactive,onPick,testId,pressed,label}:{pos:V;size:V;color:string;children?:React.ReactNode;kind?:string;interactive?:boolean;onPick?:()=>void;testId?:string;pressed?:boolean;label?:string}){
 const [w,d,h]=size;const place=(width:number,height:number,transform:string)=>({width,height,left:-width/2,top:-height/2,transform});
 return <div className={'cl3d-box '+kind+(pressed?' selected':'')} style={{transform:`translate3d(${pos[0]}px,${pos[1]}px,${pos[2]}px)`}} data-testid={testId} role={interactive?'button':undefined} aria-label={label} aria-pressed={interactive?pressed:undefined} tabIndex={interactive?0:undefined} onClick={interactive?e=>{e.stopPropagation();onPick?.()}:undefined} onKeyDown={interactive?e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();onPick?.()}}:undefined}>
 {face(color,place(w,d,`translateZ(${h/2}px)`),'top',children)}
 {face(color,place(w,d,`translateZ(${-h/2}px) rotateX(180deg)`),'bottom')}
 {face(color,place(w,h,`translateY(${d/2}px) rotateX(-90deg)`),'front')}
 {face(color,place(w,h,`translateY(${-d/2}px) rotateX(90deg)`),'back')}
 {face(color,place(d,h,`translateX(${w/2}px) rotateY(90deg)`),'right')}
 {face(color,place(d,h,`translateX(${-w/2}px) rotateY(-90deg)`),'left')}
 </div>
}
function Cylinder({node,pressed,onPick}:{node:Resource;pressed:boolean;onPick:()=>void}){
 const radius=19,height=42,sides=14,sideWidth=2*radius*Math.tan(Math.PI/sides)+.4;
 return <div data-testid={'cl3d-node-'+node.id} role="button" tabIndex={0} aria-label={node.name+' 三维数据库'} aria-pressed={pressed} onClick={e=>{e.stopPropagation();onPick()}} onKeyDown={e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();onPick()}}} className={'cl3d-box cl3d-cylinder'+(pressed?' selected':'')} style={{transform:`translate3d(${node.pos[0]}px,${node.pos[1]}px,${node.pos[2]}px)`}}>
 {Array.from({length:sides},(_,i)=>{const theta=i*360/sides;const rad=theta*Math.PI/180;return <div key={i} className="cl3d-cylinder-side" data-cl3d-face="curved-side" style={{width:sideWidth,height,left:-sideWidth/2,top:-height/2,backgroundColor:`hsl(268 36% ${36+((i*5)%9)}%)`,transform:`rotateZ(${theta}deg) translateY(${radius}px) rotateX(-90deg)`}}/>})}
 <div className="cl3d-cylinder-cap" data-cl3d-face="top" style={{width:radius*2,height:radius*2,left:-radius,top:-radius,transform:`translateZ(${height/2}px)`}}><span/><span/></div>
 </div>
}
function Beam({link,active,i}:{link:Link;active:boolean;i:number}){
 const a=nodeMap(link.from).pos,b=nodeMap(link.to).pos,dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],length=Math.hypot(dx,dy,dz),flat=Math.hypot(dx,dy),yaw=Math.atan2(dy,dx)*180/Math.PI,pitch=Math.atan2(dz,flat)*180/Math.PI,margin=20;
 return <div data-testid={'cl3d-link-'+i} data-cl3d-active={String(active)} className={'cl3d-beam '+(active?'active':'')} style={{width:Math.max(8,length-margin*2),transform:`translate3d(${a[0]+dx/length*margin}px,${a[1]+dy/length*margin}px,${a[2]+dz/length*margin}px) rotateZ(${yaw}deg) rotateY(${-pitch}deg)`}}><i/><span/></div>
}
export default function Cloud3DLearningLab({onPick,selected:externalSelected,compact=false}:CloudProps){
 const [yaw,Y]=useState(-30),[pitch,P]=useState(52),[zoom,Z]=useState(100),[top,T]=useState(false),[scene,S]=useState<keyof typeof sceneTitle>('miss'),[selected,D]=useState('elb'),[step,K]=useState(0),[labels,L]=useState(true),[size,U]=useState({w:600,h:380}),[dragging,G]=useState(false);
 const viewport=useRef<HTMLDivElement>(null),drag=useRef<{x:number;y:number;yaw:number;pitch:number;id:number;moved:boolean}|null>(null),suppress=useRef(false);
 useLayoutEffect(()=>{const e=viewport.current;if(!e)return;const measure=()=>U({w:e.clientWidth,h:e.clientHeight});measure();const ob=new ResizeObserver(measure);ob.observe(e);return()=>ob.disconnect()},[]);
 useEffect(()=>{if(!externalSelected)return;const n=nodes.find(n=>mapId(n.id)===externalSelected);if(n)D(n.id);else if(floorInfo[externalSelected])D(externalSelected)},[externalSelected]);
 useEffect(()=>{const e=viewport.current;if(!e)return;const wheel=(event:WheelEvent)=>{if(top)return;event.preventDefault();Z(v=>clamp(v+(event.deltaY>0?-5:5),75,135))};e.addEventListener('wheel',wheel,{passive:false});return()=>e.removeEventListener('wheel',wheel)},[top]);
 const links=route(scene),active=links[step],chosen=floorInfo[selected]||nodeMap(selected)||nodeMap('elb');
 const pick=(id:string)=>{if(suppress.current)return;D(id);onPick?.(mapId(id))};
 function chooseScene(s:keyof typeof sceneTitle){S(s);K(0);D('elb');onPick?.('elb')}
 function reset(){drag.current=null;suppress.current=false;G(false);Y(-30);P(52);Z(100);T(false);K(0);S('miss');D('elb');L(true);onPick?.('elb')}
 const startDrag=(e:React.PointerEvent<HTMLDivElement>)=>{if(top||e.button!==0)return;drag.current={x:e.clientX,y:e.clientY,yaw,pitch,id:e.pointerId,moved:false};suppress.current=false};
 const moveDrag=(e:React.PointerEvent<HTMLDivElement>)=>{const d=drag.current;if(!d||d.id!==e.pointerId)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;if(!d.moved&&Math.hypot(dx,dy)<5)return;if(!d.moved){d.moved=true;G(true);suppress.current=true;e.currentTarget.setPointerCapture(e.pointerId)}Y(d.yaw+dx*.55);P(clamp(d.pitch-dy*.45,25,80))};
 const endDrag=(e:React.PointerEvent<HTMLDivElement>)=>{if(!drag.current)return;drag.current=null;G(false);if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);if(suppress.current)setTimeout(()=>{suppress.current=false},100)};
 const scale=Math.min(size.w/490,size.h/330)*zoom/100, cameraPitch=90-pitch;
 const a=yaw*Math.PI/180,b=cameraPitch*Math.PI/180;
 function proj3([x,y,z]:V):[number,number]{const u=x*Math.cos(a)-y*Math.sin(a),v=x*Math.sin(a)+y*Math.cos(a),yy=v*Math.cos(b)-z*Math.sin(b),zz=v*Math.sin(b)+z*Math.cos(b),f=PERSPECTIVE/(PERSPECTIVE-zz*scale);return[size.w/2+u*scale*f,size.h/2+yy*scale*f]}
 const textXY=(()=>{const used:{x:number;y:number}[]=[];const labelW=size.w<410?65:82;return Object.fromEntries([...(nodes.filter(n=>n.id===selected)),...(nodes.filter(n=>n.id!==selected))].map(n=>{const [px,py]=proj3([n.pos[0],n.pos[1],n.pos[2]+23]);const candidates=[[0,-21],[0,24],[-labelW*.65,0],[labelW*.65,0],[-labelW*.65,-22],[labelW*.65,-22],[0,-42],[0,42]];const p=candidates.map(([dx,dy])=>({x:clamp(px+dx,labelW/2+3,size.w-labelW/2-3),y:clamp(py+dy,12,size.h-13)})).find(q=>!used.some(t=>Math.abs(t.x-q.x)<labelW&&Math.abs(t.y-q.y)<23))||{x:clamp(px,labelW/2+3,size.w-labelW/2-3),y:clamp(py-20,12,size.h-13)};used.push(p);return[n.id,p]}))})();
 const proj2=([x,y]:V)=>[W/2+(x+22)*zoom/100,H/2+y*zoom/100];const floorId=(i:number)=>i===0?'vpc':i<3?'az':'subnet';
 return <section className={'cl3d-lab'+(compact?' cl3d-compact':'')} data-testid="cl3d-lab" aria-label="云架构立体实验">
  <div className="cl3d-lab-head"><span>实时空间模型 · 拖动旋转</span><h3>在 3D 空间中追踪一个订单</h3>{!compact&&<p>从公网入口到不同可用区的后端与数据库，底面表达部署位置，箭头表达请求。不是平面的资源卡片。</p>}</div>
  <div className="cl3d-lab-scene" aria-label="请求情境">{(Object.keys(sceneTitle) as (keyof typeof sceneTitle)[]).map(s=><button type="button" key={s} aria-pressed={scene===s} data-testid={'cl3d-scene-'+s} onClick={()=>chooseScene(s)}>{sceneTitle[s]}</button>)}</div>
  <div className="cl3d-lab-stage" data-testid="cl3d-stage" data-yaw={yaw} data-pitch={pitch} data-zoom={zoom} data-view={top?'2d':'3d'}>
   <div className="cl3d-stage-meta"><b>{top?'2D 俯视地图':'3D · 透视相机'}</b><span>{top?'平面部署视图':'拖动旋转 · 滚轮缩放'}</span><button type="button" data-testid="cl3d-top" aria-pressed={top} onClick={()=>T(v=>!v)}>{top?'切回 3D':'2D 俯视'}</button></div>
   <div className={'cl3d-viewport '+(top?'top':'orbit')+(dragging?' dragging':'')} ref={viewport} data-testid="cl3d-viewport" onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag}>
    {!top?<><div className="cl3d-camera" data-testid="cl3d-camera" style={{transform:`scale(${scale}) rotateX(${cameraPitch}deg) rotateZ(${yaw}deg)`}}>
      <div className="cl3d-model" data-testid="cl3d-model">
       {floors.map((f,i)=>{const [x,y,w,h]=f.box;const height=i===0?13:i<3?7:5;return <Box key={f.name} pos={[(x+w)/2,(y+h)/2,f.z-height/2]} size={[w-x,h-y,height]} color={i===0?'#9fbcd6':i===1?'#8cc6cf':i===2?'#bba9d5':i%2===1?'#94d7b8':'#c8b4e4'} interactive kind={'cl3d-floor floor-'+i} label={f.name} pressed={selected===floorId(i)} onPick={()=>pick(floorId(i))}><span className="cl3d-floor-grid"/></Box>})}
       {links.map((l,i)=><Beam key={l.from+'-'+l.to} i={i} link={l} active={step===i}/>)}
       {nodes.map(n=>{const down=scene==='failover'&&n.id==='ecs-a',sel=selected===n.id;if(n.id==='rds')return <Cylinder key={n.id} node={n} pressed={sel} onPick={()=>pick(n.id)}/>;if(n.id==='redis')return <div key={n.id} data-testid="cl3d-node-redis" role="button" aria-pressed={sel} aria-label="Redis 三维缓存" tabIndex={0} className={'cl3d-box cl3d-stack'+(sel?' selected':'')} style={{transform:`translate3d(${n.pos[0]}px,${n.pos[1]}px,${n.pos[2]}px)`}} onClick={e=>{e.stopPropagation();pick(n.id)}} onKeyDown={e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();pick(n.id)}}}>{[-13,0,13].map((z,i)=><Box key={z} pos={[0,0,z]} size={[36-i*1.5,36-i*1.5,7]} color={['#ae3548','#ca4455','#e86772'][i]} kind="cl3d-cache"><span className="cl3d-cache-mark">◆</span></Box>)}</div>;
        return <Box key={n.id} pos={n.pos} size={n.id==='user'?[35,27,25]:n.id==='elb'?[43,40,28]:[32,32,46]} color={down?'#c34848':n.color} kind={n.id==='user'?'cl3d-user':n.id==='elb'?'cl3d-elb':'cl3d-ecs'} interactive testId={'cl3d-node-'+n.id} pressed={sel} label={n.name+(down?' 离线':'')} onPick={()=>pick(n.id)}><span className="cl3d-model-mark">{down?'×':n.id==='elb'?'↔':n.id==='user'?'▰':'▤'}</span></Box>})}
      </div>
     </div>{labels&&<div className="cl3d-label-layer" aria-label="资源名称">{nodes.map(n=><button type="button" key={n.id} data-testid={'cl3d-label-'+n.id} aria-label={'查看 '+n.name} aria-pressed={selected===n.id} onPointerDown={e=>e.stopPropagation()} onPointerUp={e=>{if(e.pointerType==='touch'){e.stopPropagation();e.preventDefault();pick(n.id)}}} onClick={()=>pick(n.id)} className={'cl3d-overlay-label '+(selected===n.id?'selected':'')+(scene==='failover'&&n.id==='ecs-a'?' down':'')} style={{left:textXY[n.id].x,top:textXY[n.id].y}}>{n.name}{scene==='failover'&&n.id==='ecs-a'?' ×':''}</button>)}</div>}</>:<svg className="cl3d-plan" viewBox={`0 0 ${W} ${H}`} role="group" aria-label="云资源的 2D 俯视布局"><defs><marker id="cl3d-arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6Z" fill="#19799c"/></marker></defs>{floors.map((f,i)=>{const [x,y,w,h]=f.box;const points=([[x,y,0],[w,y,0],[w,h,0],[x,h,0]] as V[]).map(p=>proj2(p).join(',')).join(' ');return <polygon key={i} points={points} fill={f.fill} stroke={f.stroke} strokeWidth={i===0?2.5:1.5} strokeDasharray={f.dash} onClick={()=>pick(floorId(i))}/>})}{links.map((l,i)=>{const [x,y]=proj2(nodeMap(l.from).pos),[tx,ty]=proj2(nodeMap(l.to).pos);return <line key={i} data-testid={'cl3d-link-'+i} x1={x} y1={y} x2={tx} y2={ty} stroke="#19799c" strokeWidth={i===step?4:2} opacity={i===step?1:.45} markerEnd="url(#cl3d-arrow)"/>})}{nodes.map(n=>{const [x,y]=proj2(n.pos);return <g key={n.id} data-testid={'cl3d-node-'+n.id} role="button" tabIndex={0} aria-pressed={selected===n.id} aria-label={n.name} onClick={()=>pick(n.id)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(n.id)}}} className="cl3d-lab-svg-node"><circle cx={x} cy={y} r={15} stroke="#fff" strokeWidth={selected===n.id?4:2} fill={scene==='failover'&&n.id==='ecs-a'?'#b94039':n.color}/>{labels&&<text x={x} y={y+30} textAnchor="middle" fontSize="14" fill="#183949">{n.name}</text>}</g>})}</svg>}
   </div>
   <div className="cl3d-lab-legend"><span><i className="cl3d-lab-swatch cl3d-lab-vpc"/> VPC 底座</span><span><i className="cl3d-lab-swatch cl3d-lab-az"/> AZ A</span><span><i className="cl3d-lab-swatch cl3d-lab-azb"/> AZ B</span><span><i className="cl3d-lab-swatch cl3d-lab-app"/> 应用子网</span><span><i className="cl3d-lab-swatch cl3d-lab-data"/> 数据子网</span><span><i className="cl3d-lab-arrow"/> 当前请求</span></div>
  </div>
  <div className="cl3d-lab-toolbar"><button type="button" disabled={top} aria-label="向左旋转" data-testid="cl3d-left" onClick={()=>Y(v=>v-20)}>↶ 左转</button><button type="button" disabled={top} aria-label="向右旋转" data-testid="cl3d-right" onClick={()=>Y(v=>v+20)}>↷ 右转</button><button type="button" data-testid="cl3d-reset" onClick={reset}>全部重置</button><label>相机仰角 <input type="range" min="25" max="80" value={pitch} disabled={top} data-testid="cl3d-pitch" onChange={e=>P(+e.target.value)}/></label><label>缩放 {zoom}% <input type="range" min="75" max="135" value={zoom} data-testid="cl3d-zoom" onChange={e=>Z(+e.target.value)}/></label><label className="cl3d-lab-check"><input type="checkbox" checked={labels} onChange={e=>L(e.target.checked)}/> 图中标签</label></div>
  <div className="cl3d-lab-lesson"><div className="cl3d-lab-panel"><span>模拟流转 {step+1}/{links.length}</span><strong data-testid="cl3d-current">{nodeMap(active.from).name} → {nodeMap(active.to).name}</strong><p>{active.title}</p><div><button type="button" data-testid="cl3d-prev" disabled={!step} onClick={()=>K(v=>Math.max(0,v-1))}>上一步</button><button type="button" data-testid="cl3d-next" disabled={step===links.length-1} onClick={()=>K(v=>Math.min(links.length-1,v+1))}>下一段</button></div><p>当前亮色线路表示教学请求，回包与 DNS 查询未画。</p></div>
  <div className="cl3d-lab-panel"><span>点击立体模型或下方按钮查看资源</span><div className="cl3d-lab-picks">{[...nodes.map(n=>({id:n.id,name:n.name})),...Object.entries(floorInfo).map(([id,v])=>({id,name:v.name}))].map(n=><button key={n.id} type="button" data-testid={'cl3d-pick-'+n.id} aria-pressed={selected===n.id} onClick={()=>pick(n.id)}>{n.name}</button>)}</div><strong data-testid="cl3d-detail">{chosen.name} · {chosen.zone}</strong><p>{chosen.what}</p></div></div>
  <details className="cl3d-lab-note"><summary>模型假设与限制</summary><p>此处使用浏览器 CSS 3D 透视、具有厚度的几何体与真实相机旋转，并提供独立 2D SVG 俯视视图。虚构 VPC 不是真实建筑物；可用区是基础设施故障域，底座表示该 VPC 在两个可用区内的部署位置。公网入口和地址绑定真实实现取决于厂商及产品。所有请求都是教学模拟，不连接实际云账号。</p></details>
 </section>
}
