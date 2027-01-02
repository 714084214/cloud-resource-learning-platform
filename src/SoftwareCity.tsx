import {useMemo,useRef,useState} from 'react';
import {PaintedSky,PaintedGround} from './WorldTerrain';
import {districts,type District} from './softwareWorldData';
type P=[number,number,number];type Face={points:P[];fill:string;zone?:string};type Model={faces:Face[];height:number};
const tint=(hex:string,k:number)=>'#'+[1,3,5].map(i=>Math.round(Math.min(255,parseInt(hex.slice(i,i+2),16)*k)).toString(16).padStart(2,'0')).join('');
function building(d:District):Model{
 const faces:Face[]=[];let height=0;
 const poly=(pts:number[][],y:number,h:number,c:string)=>{const bottom:P[]=pts.map(([x,z])=>[x+d.x,y,z+d.z]),top:P[]=bottom.map(([x,a,z])=>[x,a+h,z]);for(let i=0;i<pts.length;i++){const j=(i+1)%pts.length;faces.push({zone:d.id,points:[bottom[i],bottom[j],top[j],top[i]],fill:tint(c,.48+.29*(.5+.5*Math.cos(i/pts.length*2*Math.PI-.6)))})}faces.push({zone:d.id,points:top,fill:c});height=Math.max(height,y+h)};
 const box=(x:number,z:number,w:number,l:number,y:number,h:number,c:string)=>poly([[x-w/2,z-l/2],[x+w/2,z-l/2],[x+w/2,z+l/2],[x-w/2,z+l/2]],y,h,c);
 const cyl=(x:number,z:number,r:number,y:number,h:number,c:string,n=12)=>poly(Array.from({length:n},(_,i)=>[x+r*Math.cos(i*2*Math.PI/n),z+r*Math.sin(i*2*Math.PI/n)]),y,h,c);
 const palettes:Record<string,string>={web:'#82c8aa',cloud:'#85b8c6',data:'#b9a2ba',network:'#89b3c4',runtime:'#e8b27e',distributed:'#d89595',observe:'#d8c176'};const c=palettes[d.id]||d.color,light=tint(c,1.16),dark=tint(c,.62);
 // Each building grows out of a different footprint; no seven identical game tokens.
 const roof=(x:number,z:number,w:number,l:number,y:number,h:number,c:string)=>{const p:P[]=[[d.x+x-w/2,y,d.z+z-l/2],[d.x+x+w/2,y,d.z+z-l/2],[d.x+x,y+h,d.z+z-l/2],[d.x+x-w/2,y,d.z+z+l/2],[d.x+x+w/2,y,d.z+z+l/2],[d.x+x,y+h,d.z+z+l/2]];for(const [ix,k] of [[[0,1,2],.74],[[3,5,4],.92],[[0,2,5,3],.83],[[1,4,5,2],1]] as [number[],number][]){faces.push({zone:d.id,fill:tint(c,k),points:ix.map(n=>p[n])})}height=Math.max(height,y+h)};
 const cottage=(x:number,z:number,w:number,l:number,y:number,wall:string,cap:string)=>{box(x,z,w,l,0,y,wall);roof(x,z,w+3,l+3,y,y*.7,cap);box(x+1,z+l/2+.2,2.8,.55,0,y*.65,'#665c4d');box(x-w*.24,z+l/2+.3,2,.6,y*.55,2,'#d8bd92')};
 if(d.kind==='database')cyl(0,0,16,0,7.9,'#c2a68c',12);
 else if(d.kind==='terminal'){box(0,-4,32,19,0,8,'#c7b797');cottage(-16,10,11,12,7,'#e0ccaa','#ad7968')}
 else if(d.kind==='tower'){cyl(0,0,12,0,8,'#bdac96',8);cottage(13,7,9,12,6,'#d9c29c','#71867c')}
 else if(d.kind==='containers'){box(0,0,33,29,0,7.8,'#aca385');for(let i=-12;i<=12;i+=5)box(i,-19,2,14,0,2,'#a99168');cottage(17,-14,9,13,6,'#ddc9a3','#8b7e70')}
 else if(d.kind==='chip'){box(0,0,25,25,0,7.8,'#bba58b');cottage(-17,-12,9,13,8,'#d5c299','#a4725c')}
 else if(d.kind==='silos'){for(const [x,z] of [[-10,-8],[10,-6],[0,11]])cyl(x,z,6.5,0,8,'#c1ab8e',8);cottage(14,11,9,13,6,'#dac7a6','#986d64')}
 else{box(0,0,24,18,0,8,'#c9b795');cottage(-15,5,10,11,7,'#d7c7a6','#888f75')}
 switch(d.kind){
 case 'terminal':box(0,-4,32,19,8,6,'#d7c7a2');roof(0,-4,35,23,14,7,'#6f9b88');box(0,2,16,13,8,5,dark);box(0,-5,33,6,13,22,c);box(0,-1.8,27,1,16,15,'#163950');box(-5,-1,12,1,23,2,light);box(-2,-1,18,1,18,1,light);box(0,11,29,7,8,2,light);break;
 case 'database':for(let i=0;i<3;i++){cyl(0,0,17,8+i*9,7,c);cyl(0,0,15,15+i*9,2,dark)}cyl(0,0,17,35,2,light);break;
 case 'containers':for(const [x,z,y,color] of [[-10,-8,8,c],[9,4,8,light],[-9,-8,19,'#88d7f5']] as const){box(x,z,17,26,y,10,color);for(let i=-8;i<12;i+=5)box(x+8.5,z+i,1,1.3,y+1,8,dark)}break;
 case 'gate':box(-9,0,7,12,6,19,'#cfa779');box(9,0,7,12,6,19,'#cfa779');box(0,0,27,10,25,4,'#a97e5b');roof(0,0,31,15,29,7,'#936f5a');box(-12,10,5,8,6,8,'#d8c39b');break;
 case 'mill':cyl(0,0,10,5,18,'#d1c7a5',8);cyl(0,0,12,23,4,'#819578',8);cyl(0,0,8,27,3,'#819578',8);box(0,10,3,4,13,18,'#897e60');box(0,10,21,4,20,3,'#a99e78');break;
 case 'tower':cyl(0,0,13,8,5,c,6);cyl(0,0,4,13,19,light,6);cyl(0,0,12,30,3,c,8);cyl(0,0,3,33,8,light,6);cyl(0,0,5,41,4,c,8);break;
 case 'chip':box(0,0,26,25,8,9,'#bb9a77');for(let j=-9;j<11;j+=6)box(j,12.8,2.2,1,10,4,'#716858');box(0,0,18,17,17,3,c);for(let j=-9;j<=9;j+=6){box(-16,j,8,2,9,2,light);box(16,j,8,2,9,2,light);box(j,-15,2,7,9,2,light);box(j,15,2,7,9,2,light)}break;
 case 'silos':for(const [x,z,h] of [[-10,-8,18],[10,-6,22],[0,11,13]]){cyl(x,z,7,8,h,c,8);cyl(x,z,7.3,8+h,2,light,8);cyl(x,z,5.2,10+h,2,'#a57567',8);cyl(x,z,2.6,12+h,2,'#a57567',8)}break;
 default:box(0,0,24,18,8,8,dark);cyl(0,0,5,16,6,c,8);for(let i=0;i<4;i++)cyl(0,0,6+i*2.6,22+i*2,2.2,i===3?light:c);cyl(0,0,1.5,27,7,light,6);
 }
 if(d.kind==='database'){cyl(0,0,12,37,3,'#c99c87',8);cyl(0,0,8,40,3,'#a76e67',8);cyl(0,0,3,43,4,light,8)}
 if(d.kind==='tower'){box(0,0,12,12,12,13,'#d1b79a');box(0,6.15,3,.4,15,5,'#776d61');cyl(0,0,10,25,3,'#8f807a',6)}
 if(d.kind==='observatory'){for(let j=0;j<4;j++)cyl(6,-8,8-j*1.8,9+j*2,2.2,'#619184',12);cyl(-12,-6,5,7,11,'#cdad8d',6);cyl(-12,-6,6,18,2,'#8a8d8c',6)}
 return {faces,height};
}
const buildings=districts.map(building);
 // Farmhouses, groves and bridges belong to the same world space as the landmarks.
 function hamlet(x:number,z:number,w:number,h:number,cap:string):Face[]{const P=(dx:number,y:number,dz:number):P=>[x+dx,y,z+dz];const a=P(-w/2,0,-w/2),b=P(w/2,0,-w/2),c=P(w/2,0,w/2),d=P(-w/2,0,w/2),A=P(-w/2,h,-w/2),B=P(w/2,h,-w/2),C=P(w/2,h,w/2),D=P(-w/2,h,w/2),i=P(0,h+w*.54,-w/2),j=P(0,h+w*.54,w/2);return [{points:[a,b,B,A],fill:'#b6a482'},{points:[b,c,C,B],fill:'#d7c399'},{points:[d,c,C,D],fill:'#c5b38b'},{points:[a,d,D,A],fill:'#9e977f'},{points:[A,B,i],fill:'#c9b88b'},{points:[C,D,j],fill:'#d4c69f'},{points:[A,D,j,i],fill:tint(cap,.76)},{points:[B,C,j,i],fill:cap}]}
const scenery:Face[]=[...hamlet(-59,-62,10,6,'#9d7966'),...hamlet(-48,-72,8,5,'#8d8975'),...hamlet(51,-51,10,6,'#9d7966'),...hamlet(61,-42,7,4,'#8d8e73'),...hamlet(-77,66,8,5,'#997763'),...hamlet(65,66,10,6,'#8a8070')];
const woodland=[[-145,-61,14],[-135,-85,11],[-133,-100,17],[-105,-113,13],[-82,-100,20],[-70,-114,16],[-42,-121,20],[-31,-118,13],[64,-103,15],[78,-100,20],[92,-94,17],[138,-54,13],[146,-40,16],[151,4,16],[149,16,14],[144,32,20],[147,46,16],[70,106,15],[56,115,17],[43,123,12],[-106,79,17],[-118,68,15],[-133,58,13],[-154,12,15],[-146,-4,18]];
woodland.forEach(([x,z,h],k)=>{for(let level=0;level<2;level++){const y=1+level*h*.31,r=(level?4.1:6.5)*h/16;const peak:P=[x+.6,y+h*(level?.57:.68),z];const ring:P[]=Array.from({length:5},(_,i)=>[x+r*Math.cos(i*1.256+k),y,z+r*Math.sin(i*1.256+k)]);ring.forEach((p,i)=>scenery.push({points:[p,ring[(i+1)%5],peak],fill:['#6e8b67','#496d5d','#789471','#8e9f74','#577c63'][(k+i+level)%5]}))}});
const faceList=[...scenery,...buildings.flatMap(b=>b.faces)];
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
export default function SoftwareCity({selected,onSelect,from,to,moving,step}:{selected:string;onSelect:(id:string)=>void;from:string;to:string;moving:boolean;step:number}){
 const [walk,W]=useState(false),[pos,J]=useState<[number,number]>([-80,35]); const [yaw,Y]=useState(-.26),[tilt,T]=useState(.6),[zoom,Z]=useState(1),[list,L]=useState(false);const drag=useRef<{x:number;y:number;a:number;t:number;id:number}|null>(null),skip=useRef(0);
 const project=(x:number,y:number,z:number)=>{const xx=x-(walk?pos[0]*.32:0),zz=z-(walk?pos[1]*.32:0),u=xx*Math.cos(yaw)-zz*Math.sin(yaw),v=xx*Math.sin(yaw)+zz*Math.cos(yaw),scale=zoom*(walk?1.16:1);return [216+u*scale,151+(v*Math.sin(tilt)-y*Math.cos(tilt))*scale,v*Math.cos(tilt)+y*Math.sin(tilt)]};
 const rendered=useMemo(()=>faceList.map(f=>{const p=f.points.map(([x,y,z])=>project(x,y,z));return {zone:f.zone,fill:f.fill,depth:p.reduce((s,k)=>s+k[2],0)/p.length,points:p.map(k=>k.slice(0,2).map(n=>n.toFixed(2)).join(',')).join(' ')}}).sort((a,b)=>a.depth-b.depth),[yaw,tilt,zoom,walk,pos]);
 const a=districts.find(d=>d.id===from)!,b=districts.find(d=>d.id===to)!;const [ax,ay]=project(a.x,4,a.z),[bx,by]=project(b.x,4,b.z),[mx,my]=project(b.x,4,a.z);const path='M'+ax+' '+ay+' L'+mx+' '+my+' L'+bx+' '+by;
 const labels:{x:number;y:number;w:number}[]=[];
 districts.forEach((d,i)=>{const [px,py]=project(d.x,buildings[i].height+4,d.z),w=28+d.short.length*(/^[A-Za-z]+$/.test(d.short)?7.2:12),x=clamp(px,w/2+4,428-w/2),base=clamp(py-10,33,231);let y=base;for(const dy of [0,-23,23,-46,46,-69,69,-92,92]){const q=clamp(base+dy,32,233);if(!labels.some(l=>Math.abs(l.x-x)<(l.w+w)/2+3&&Math.abs(l.y-q)<22)){y=q;break}}labels.push({x,y,w})});
 const stride=(dx:number,dz:number)=>{const x=clamp(pos[0]+dx,-150,150),z=clamp(pos[1]+dz,-122,122);J([x,z]);const near=[...districts].sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0];if(near&&Math.hypot(near.x-x,near.z-z)<39)onSelect(near.id)};
 const choose=(id:string)=>{if(performance.now()>skip.current&&id){onSelect(id);if(walk){const d=districts.find(k=>k.id===id)!;J([d.x+12,d.z+16])}}};const wp=project(pos[0],3,pos[1]);
 return <div className="sw-city sw-painted-city" data-world-walk={walk} data-world-view={list?'list':'3d'}><PaintedSky/><div className="sw-city-meta"><span><i/> 雾湾学城 · 探索地图</span><button onClick={()=>L(!list)} data-world-toggle>{list?'切换 3D':'切换列表'}</button></div>
 {list?<div className="sw-list" aria-label="平面目的地列表">{districts.map((d,i)=><button key={d.id} onClick={()=>onSelect(d.id)} aria-pressed={selected===d.id}><i style={{background:d.color}}/>{String(i+1).padStart(2,'0')}　{d.title}</button>)}</div>:<svg data-world-city data-yaw={yaw.toFixed(3)} data-zoom={zoom.toFixed(2)} viewBox="0 0 432 260" role="group" aria-label="可旋转的三维城市；左右方向键转动，上下方向键调整视角" tabIndex={0}
 onKeyDown={e=>{if(e.target!==e.currentTarget)return;if(walk){const v:Record<string,[number,number]>={w:[0,-14],s:[0,14],a:[-14,0],d:[14,0],ArrowLeft:[-14,0],ArrowRight:[14,0],ArrowUp:[0,-14],ArrowDown:[0,14]};if(v[e.key]){e.preventDefault();stride(...v[e.key]);return}}if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();if(e.key==='ArrowLeft'||e.key==='ArrowRight')Y(v=>v+(e.key==='ArrowRight'?.16:-.16));else T(v=>clamp(v+(e.key==='ArrowUp'?.08:-.08),.4,.95))}}
 onPointerDown={e=>{if(e.button!==0)return;drag.current={x:e.clientX,y:e.clientY,a:yaw,t:tilt,id:e.pointerId}}} onPointerMove={e=>{const d=drag.current;if(!d||d.id!==e.pointerId)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;if(Math.abs(dx)+Math.abs(dy)>5){e.currentTarget.setPointerCapture(e.pointerId);skip.current=performance.now()+420;Y(d.a+dx*.008);T(clamp(d.t+dy*.006,.4,.95))}}} onPointerUp={()=>{drag.current=null}} onPointerCancel={()=>{drag.current=null}} onLostPointerCapture={()=>{drag.current=null}}>
 <defs><radialGradient id="world-halo"><stop stopColor="#347a94" stopOpacity=".45"/><stop offset="1" stopColor="#132b47" stopOpacity="0"/></radialGradient></defs>
 <PaintedGround project={project}/>
 {step>0&&<path d={path} fill="none" stroke="#fff4c3" strokeDasharray="4 3" strokeWidth="2"/>}
 {rendered.map((f,i)=><polygon key={i} data-world-face={f.zone} fill={f.fill} stroke="#6d6a59" strokeWidth=".24" points={f.points} onClick={()=>choose(f.zone!)}/>)}
 {moving&&step>0&&from!==to&&<circle r="3.7" fill="#fff5a6" stroke="#28384b" data-world-packet key={step+from+to}><animateMotion dur="1.85s" repeatCount="indefinite" path={path}/></circle>}
 <rect x="0" y="0" width="432" height="260" fill="url(#paint-grain)" opacity=".45" pointerEvents="none"/>
 {walk&&<g data-world-avatar transform={'translate('+wp[0]+' '+wp[1]+')'}><ellipse cy="1.2" rx="4.8" ry="1.6" fill="#485049" opacity=".55"/><path d="M-2 0l1-6h3l2 6z" fill="#b95741" stroke="#73503a" strokeWidth=".6"/><circle cy="-7" r="2.2" fill="#f1cd98"/><path d="M-3-8l2-3 2 1 2 2z" fill="#524d53"/></g>}
 {districts.map((d,i)=>{const {x,y,w}=labels[i],on=selected===d.id;const [px,py]=project(d.x,buildings[i].height+4,d.z);return <g className="sw-beacon" role="button" tabIndex={0} key={d.id} aria-label={d.title} aria-pressed={on} data-world-beacon={d.id} transform={'translate('+x+' '+y+')'} onClick={()=>choose(d.id)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onSelect(d.id);if(walk)J([d.x+12,d.z+16])}}}><title>{d.title}：{d.question}</title><rect x={-w/2-2} y="-14" width={w+4} height="31" rx="8" fill="transparent"/><path d={'M0 3L'+(px-x)+' '+(py-y)} stroke={d.color}/><rect data-world-label x={-w/2} y="-13" width={w} height="20" rx="5" fill={on?'#f0d6a2':'#30483e'} stroke={on?'#855f40':'#c9bb96'} strokeWidth={on?1.8:.8}/><text textAnchor="middle" y=".5" fill={on?'#383426':'#fff2cc'} fontSize="12.1" fontWeight="750">{String(i+1).padStart(2,'0')} {d.short}</text></g>})}</svg>}
 {!list&&<div className="sw-camera"><small>{walk?'WASD / 方向键行走':'拖动旋转 · 点地标选主题'}</small><div><button data-world-explore aria-pressed={walk} onClick={()=>{W(!walk);J([-80,35])}}>{walk?'返回全景':'步行探索'}</button><button aria-label="向左旋转" onClick={()=>Y(v=>v-.2)}>↶</button><button aria-label="缩小地图" onClick={()=>Z(v=>clamp(v-.1,.8,1.2))}>−</button><button aria-label="放大地图" onClick={()=>Z(v=>clamp(v+.1,.8,1.2))}>＋</button><button onClick={()=>{Y(-.26);T(.6);Z(1);W(false)}}>复位</button></div></div>}{walk&&!list&&<div className="sw-walkpad" aria-label="移动角色">{([["北",0,-16],["西",-16,0],["南",0,16],["东",16,0]] as const).map(([l,x,z])=><button key={l} data-world-stride={l} aria-label={'向'+l+'走'} onClick={()=>stride(x,z)}>{l}</button>)}</div>}</div>
}
