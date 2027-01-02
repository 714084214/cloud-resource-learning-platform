import React,{useState} from 'react';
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
const W=540,H=418;
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(v,max));
export default function Cloud3DLearningLab(){
 const [yaw,Y]=useState(-30),[pitch,P]=useState(52),[zoom,Z]=useState(100),[top,T]=useState(false),[scene,S]=useState<keyof typeof sceneTitle>('miss'),[selected,D]=useState('elb'),[step,K]=useState(0),[labels,L]=useState(true);
 const links=route(scene), active=links[step], chosen=nodeMap(selected);
 function chooseScene(s:keyof typeof sceneTitle){S(s);K(0);D('elb')}
 function reset(){Y(-30);P(52);Z(100);T(false);K(0);S('miss');D('elb');L(true)}
 // Orthographic real 3-D camera: rotate horizontal plane about vertical axis,
 // then rotate for elevation. At top view, vertical coordinate disappears.
 const a=(top?0:yaw)*Math.PI/180,b=(top?90:pitch)*Math.PI/180;
 function raw([x,y,z]:V):[number,number]{const u=x*Math.cos(a)-y*Math.sin(a),v=x*Math.sin(a)+y*Math.cos(a);return [u,v*Math.sin(b)-z*Math.cos(b)]}
 const all:V[]=[...nodes.map(n=>n.pos),...floors.flatMap(({box:[x,y,w,h],z})=>[[x,y,z],[w,y,z],[w,h,z],[x,h,z]] as V[])];
 const xy=all.map(raw),loX=Math.min(...xy.map(p=>p[0])),hiX=Math.max(...xy.map(p=>p[0])),loY=Math.min(...xy.map(p=>p[1])),hiY=Math.max(...xy.map(p=>p[1]));
 const scale=Math.min((W-140)/(hiX-loX),(H-145)/(hiY-loY))*zoom/100;
 function proj(p:V):[number,number]{const [x,y]=raw(p);return [W/2+(x-(loX+hiX)/2)*scale,H/2+(y-(loY+hiY)/2)*scale]}
 function textPos(){const used:{x:number;y:number}[]=[];const ordered=[chosen,...nodes.filter(n=>n.id!==chosen.id)];return Object.fromEntries(ordered.map(n=>{const [px,py]=proj(n.pos);const candidates=[[0,-31],[-53,0],[53,0],[0,30],[-53,-28],[53,-28],[-53,28],[53,28],[0,-55],[0,55]];let loc=candidates.map(([dx,dy])=>({x:clamp(px+dx,43,W-43),y:clamp(py+dy,17,H-17)})).find(p=>!used.some(q=>Math.abs(p.x-q.x)<86&&Math.abs(p.y-q.y)<25))||{x:clamp(px,43,W-43),y:clamp(py-31,17,H-17)};used.push(loc);return [n.id,loc]}))}
 const textXY=textPos();
 const visibleNodes=nodes.slice().sort((a1,b1)=>proj(a1.pos)[1]-proj(b1.pos)[1]);
 function points(f:Floor){const [x,y,w,h]=f.box;return ([[x,y,f.z],[w,y,f.z],[w,h,f.z],[x,h,f.z]] as V[]).map(p=>proj(p).join(',')).join(' ')}
 return <section className="cl3d-lab" data-testid="cl3d-lab" aria-label="云架构立体实验">
  <header className="cl3d-lab-head"><span>空间关系 · 可旋转模型</span><h3>请求在哪里跑？资源又放在哪里？</h3><p>旋转云架构，俯视子网，再沿连接逐段追踪。底面表达部署位置，箭头表达请求，两者不是一回事。</p></header>
  <div className="cl3d-lab-scene" aria-label="请求情境">{(Object.keys(sceneTitle) as (keyof typeof sceneTitle)[]).map(s=><button type="button" key={s} aria-pressed={scene===s} data-testid={'cl3d-scene-'+s} onClick={()=>chooseScene(s)}>{sceneTitle[s]}</button>)}</div>
  <div className="cl3d-lab-toolbar"><button type="button" data-testid="cl3d-top" aria-pressed={top} onClick={()=>T(v=>!v)}>{top?'切回 3D':'2D 俯视'}</button><button type="button" disabled={top} aria-label="向左旋转" data-testid="cl3d-left" onClick={()=>Y(v=>v-20)}>↶ 左转</button><button type="button" disabled={top} aria-label="向右旋转" data-testid="cl3d-right" onClick={()=>Y(v=>v+20)}>↷ 右转</button><button type="button" data-testid="cl3d-reset" onClick={reset}>全部重置</button>
   <label>相机仰角 <input type="range" min="25" max="80" value={pitch} disabled={top} data-testid="cl3d-pitch" onChange={e=>P(+e.target.value)}/></label><label>缩放 {zoom}% <input type="range" min="75" max="115" value={zoom} data-testid="cl3d-zoom" onChange={e=>Z(+e.target.value)}/></label><label className="cl3d-lab-check"><input type="checkbox" checked={labels} onChange={e=>L(e.target.checked)}/> 图中标签</label>
  </div>
  <div className="cl3d-lab-stage" data-testid="cl3d-stage" data-yaw={yaw} data-pitch={pitch} data-zoom={zoom} data-view={top?'2d':'3d'}>
   <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label="可旋转的 VPC、两可用区资源与数据流；下方按钮可选择节点">
    <defs><marker id="cl3d-arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto-start-reverse"><path d="M0 0 L6 3 L0 6Z" fill="#1a709e"/></marker></defs>
    {floors.map((f,i)=><polygon key={i} points={points(f)} fill={f.fill} stroke={f.stroke} strokeWidth={i===0?2.5:1.5} strokeDasharray={f.dash}/>)}
    {nodes.filter(n=>n.id!=='user').map(n=>{const p=proj(n.pos),f=proj([n.pos[0],n.pos[1],0]);return <line key={n.id} x1={p[0]} y1={p[1]} x2={f[0]} y2={f[1]} stroke="#738a98" strokeDasharray="2 3"/>})}
    {links.map((l,i)=>{const [x,y]=proj(nodeMap(l.from).pos),[tx,ty]=proj(nodeMap(l.to).pos),dx=tx-x,dy=ty-y,len=Math.hypot(dx,dy)||1;return <line data-testid={'cl3d-link-'+i} key={l.from+'-'+l.to} x1={x+dx/len*15} y1={y+dy/len*15} x2={tx-dx/len*18} y2={ty-dy/len*18} stroke="#1a709e" strokeWidth={i===step?4:1.8} opacity={i===step?1:.4} markerEnd="url(#cl3d-arrow)"/>})}
    {visibleNodes.map(n=>{const [x,y]=proj(n.pos),isSelected=selected===n.id,down=scene==='failover'&&n.id==='ecs-a';return <g key={n.id} role="button" tabIndex={0} data-testid={'cl3d-node-'+n.id} aria-label={n.name+' '+n.label+(down?' 已故障':'')} aria-pressed={isSelected} onClick={()=>D(n.id)} onKeyDown={e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();D(n.id)}}} className="cl3d-lab-svg-node"><circle cx={x} cy={y} r={15} fill={down?'#b94039':n.color} stroke={isSelected?'#132e43':'#fff'} strokeWidth={isSelected?4:2}/><text x={x} y={y+4} fill="#fff" textAnchor="middle" fontSize="12" fontWeight="700">{down?'×':n.id.startsWith('ecs')?'E':n.name[0]}</text></g>})}
    {labels&&nodes.map(n=>{const {x,y}=textXY[n.id];const p=proj(n.pos);return <g key={n.id} pointerEvents="none"><line x1={p[0]} y1={p[1]} x2={x} y2={y} stroke="#576c7b" strokeWidth=".8"/><rect x={x-40} y={y-12} width={80} height={24} rx={7} fill="#fff" stroke={selected===n.id?'#164f77':'#b9ccd6'}/><text x={x} y={y+4.5} fontSize="15" fontWeight={selected===n.id?'700':'500'} fill="#183949" textAnchor="middle">{n.name}</text></g>})}
   </svg>
   <div className="cl3d-lab-legend"><span><i className="cl3d-lab-swatch cl3d-lab-vpc"/> VPC 边界</span><span><i className="cl3d-lab-swatch cl3d-lab-az"/> AZ A · 青底</span><span><i className="cl3d-lab-swatch cl3d-lab-azb"/> AZ B · 紫底</span><span><i className="cl3d-lab-swatch cl3d-lab-app"/> 应用子网</span><span><i className="cl3d-lab-swatch cl3d-lab-data"/> 数据子网</span><span><i className="cl3d-lab-arrow"/> 实际请求方向</span></div>
  </div>
  <div className="cl3d-lab-lesson"><div className="cl3d-lab-panel"><span>模拟流转 {step+1}/{links.length}</span><strong data-testid="cl3d-current">{nodeMap(active.from).name} → {nodeMap(active.to).name}</strong><p>{active.title}</p><div><button type="button" data-testid="cl3d-prev" disabled={!step} onClick={()=>K(v=>Math.max(0,v-1))}>上一步</button><button type="button" data-testid="cl3d-next" disabled={step===links.length-1} onClick={()=>K(v=>Math.min(links.length-1,v+1))}>下一段</button></div><p>回包与 DNS 查询未画。此示例假设路由、安全策略和端口均允许访问。</p></div>
  <div className="cl3d-lab-panel"><span>资源定位 · 点击图形或下方按钮</span><div className="cl3d-lab-picks">{nodes.map(n=><button key={n.id} type="button" data-testid={'cl3d-pick-'+n.id} aria-pressed={selected===n.id} onClick={()=>D(n.id)}>{n.name}</button>)}</div><strong data-testid="cl3d-detail">{chosen.name} · {chosen.zone}</strong><p>{chosen.what}</p></div></div>
  <details className="cl3d-lab-note"><summary>模型假设与限制</summary><p>这是一个虚构的 VPC 场景。VPC 是逻辑私网，不是真实建筑物；可用区是基础设施故障域，与 VPC/子网不是同一种包含关系；底面仅表示该 VPC 在两个可用区内的子网位置。公网入口服务的实际部署和地址绑定依厂商与产品而异。跨 AZ 流量可受延迟、费用和网络规则影响。采用正交相机投影真实三维坐标，不连接或展示任何实际云账号。</p></details>
 </section>
}
