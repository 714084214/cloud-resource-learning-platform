import {useMemo,useRef,useState} from 'react';
import {districts,type District} from './softwareWorldData';
type P=[number,number,number];type Face={points:P[];fill:string;zone?:string};type Model={faces:Face[];height:number};
const tint=(hex:string,k:number)=>'#'+[1,3,5].map(i=>Math.round(Math.min(255,parseInt(hex.slice(i,i+2),16)*k)).toString(16).padStart(2,'0')).join('');
function building(d:District):Model{
 const faces:Face[]=[];let height=0;
 const poly=(pts:number[][],y:number,h:number,c:string)=>{const bottom:P[]=pts.map(([x,z])=>[x+d.x,y,z+d.z]),top:P[]=bottom.map(([x,a,z])=>[x,a+h,z]);for(let i=0;i<pts.length;i++){const j=(i+1)%pts.length;faces.push({zone:d.id,points:[bottom[i],bottom[j],top[j],top[i]],fill:tint(c,.48+.29*(.5+.5*Math.cos(i/pts.length*2*Math.PI-.6)))})}faces.push({zone:d.id,points:top,fill:c});height=Math.max(height,y+h)};
 const box=(x:number,z:number,w:number,l:number,y:number,h:number,c:string)=>poly([[x-w/2,z-l/2],[x+w/2,z-l/2],[x+w/2,z+l/2],[x-w/2,z+l/2]],y,h,c);
 const cyl=(x:number,z:number,r:number,y:number,h:number,c:string,n=12)=>poly(Array.from({length:n},(_,i)=>[x+r*Math.cos(i*2*Math.PI/n),z+r*Math.sin(i*2*Math.PI/n)]),y,h,c);
 const c=d.color,light=tint(c,1.2),dark=tint(c,.53);
 poly([[-26,-27],[18,-27],[27,-18],[27,20],[18,27],[-20,27],[-27,19],[-27,-17]],0,6,dark);box(0,0,41,39,6,1.8,c);
 switch(d.kind){
 case 'terminal':box(0,2,16,13,8,5,dark);box(0,-5,33,6,13,22,c);box(0,-1.8,27,1,16,15,'#163950');box(-5,-1,12,1,23,2,light);box(-2,-1,18,1,18,1,light);box(0,11,29,7,8,2,light);break;
 case 'database':for(let i=0;i<3;i++){cyl(0,0,17,8+i*9,7,c);cyl(0,0,15,15+i*9,2,dark)}cyl(0,0,17,35,2,light);break;
 case 'containers':for(const [x,z,y,color] of [[-10,-8,8,c],[9,4,8,light],[-9,-8,19,'#88d7f5']] as const){box(x,z,17,26,y,10,color);for(let i=-8;i<12;i+=5)box(x+8.5,z+i,1,1.3,y+1,8,dark)}break;
 case 'tower':cyl(0,0,13,8,5,c,6);cyl(0,0,4,13,19,light,6);cyl(0,0,12,30,3,c,8);cyl(0,0,3,33,8,light,6);cyl(0,0,5,41,4,c,8);break;
 case 'chip':box(0,0,26,25,8,9,dark);box(0,0,18,17,17,3,c);for(let j=-9;j<=9;j+=6){box(-16,j,8,2,9,2,light);box(16,j,8,2,9,2,light);box(j,-15,2,7,9,2,light);box(j,15,2,7,9,2,light)}break;
 case 'silos':for(const [x,z,h] of [[-10,-8,18],[10,-6,22],[0,11,13]]){cyl(x,z,7,8,h,c,8);cyl(x,z,7.3,8+h,2,light,8)}break;
 default:box(0,0,24,18,8,8,dark);cyl(0,0,5,16,6,c,8);for(let i=0;i<4;i++)cyl(0,0,6+i*2.6,22+i*2,2.2,i===3?light:c);cyl(0,0,1.5,27,7,light,6);
 }return {faces,height};
}
const buildings=districts.map(building),faceList=buildings.flatMap(b=>b.faces);
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
export default function SoftwareCity({selected,onSelect,from,to,moving,step}:{selected:string;onSelect:(id:string)=>void;from:string;to:string;moving:boolean;step:number}){
 const [yaw,Y]=useState(-.26),[tilt,T]=useState(.6),[zoom,Z]=useState(1),[list,L]=useState(false);const drag=useRef<{x:number;y:number;a:number;t:number;id:number}|null>(null),skip=useRef(0);
 const project=(x:number,y:number,z:number)=>{const u=x*Math.cos(yaw)-z*Math.sin(yaw),v=x*Math.sin(yaw)+z*Math.cos(yaw);return [216+u*zoom,147+(v*Math.sin(tilt)-y*Math.cos(tilt))*zoom,v*Math.cos(tilt)+y*Math.sin(tilt)]};
 const rendered=useMemo(()=>faceList.map(f=>{const p=f.points.map(([x,y,z])=>project(x,y,z));return {zone:f.zone,fill:f.fill,depth:p.reduce((s,k)=>s+k[2],0)/p.length,points:p.map(k=>k.slice(0,2).map(n=>n.toFixed(2)).join(',')).join(' ')}}).sort((a,b)=>a.depth-b.depth),[yaw,tilt,zoom]);
 const a=districts.find(d=>d.id===from)!,b=districts.find(d=>d.id===to)!;const [ax,ay]=project(a.x,4,a.z),[bx,by]=project(b.x,4,b.z),[mx,my]=project(b.x,4,a.z);const path='M'+ax+' '+ay+' L'+mx+' '+my+' L'+bx+' '+by;
 const labels:{x:number;y:number;w:number}[]=[];
 districts.forEach((d,i)=>{const [px,py]=project(d.x,buildings[i].height+4,d.z),w=24+d.short.length*(/^[A-Za-z]+$/.test(d.short)?5:8),x=clamp(px,w/2+4,428-w/2),base=clamp(py-10,33,231);let y=base;for(const dy of [0,-17,17,-34,34,-51,51,-68,68]){const q=clamp(base+dy,32,233);if(!labels.some(l=>Math.abs(l.x-x)<(l.w+w)/2+3&&Math.abs(l.y-q)<17)){y=q;break}}labels.push({x,y,w})});
 const choose=(id:string)=>{if(performance.now()>skip.current)onSelect(id)};
 return <div className="sw-city" data-world-view={list?'list':'3d'}><div className="sw-city-meta"><span><i/> 立体学习地图</span><button onClick={()=>L(!list)} data-world-toggle>{list?'切换 3D':'切换列表'}</button></div>
 {list?<div className="sw-list" aria-label="平面目的地列表">{districts.map((d,i)=><button key={d.id} onClick={()=>onSelect(d.id)} aria-pressed={selected===d.id}><i style={{background:d.color}}/>{String(i+1).padStart(2,'0')}　{d.title}</button>)}</div>:<svg data-world-city data-yaw={yaw.toFixed(3)} data-zoom={zoom.toFixed(2)} viewBox="0 0 432 260" role="group" aria-label="可旋转的三维城市；左右方向键转动，上下方向键调整视角" tabIndex={0}
 onKeyDown={e=>{if(e.target!==e.currentTarget)return;if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();if(e.key==='ArrowLeft'||e.key==='ArrowRight')Y(v=>v+(e.key==='ArrowRight'?.16:-.16));else T(v=>clamp(v+(e.key==='ArrowUp'?.08:-.08),.4,.95))}}
 onPointerDown={e=>{if(e.button!==0)return;drag.current={x:e.clientX,y:e.clientY,a:yaw,t:tilt,id:e.pointerId}}} onPointerMove={e=>{const d=drag.current;if(!d||d.id!==e.pointerId)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;if(Math.abs(dx)+Math.abs(dy)>5){e.currentTarget.setPointerCapture(e.pointerId);skip.current=performance.now()+420;Y(d.a+dx*.008);T(clamp(d.t+dy*.006,.4,.95))}}} onPointerUp={()=>{drag.current=null}} onPointerCancel={()=>{drag.current=null}} onLostPointerCapture={()=>{drag.current=null}}>
 <defs><radialGradient id="world-halo"><stop stopColor="#347a94" stopOpacity=".45"/><stop offset="1" stopColor="#132b47" stopOpacity="0"/></radialGradient></defs>
 <ellipse cx="216" cy="151" rx="200" ry="91" fill="url(#world-halo)"/>
 {Array.from({length:13},(_,i)=>-150+i*25).flatMap(v=>[[[v,0,-150],[v,0,150]],[[-150,0,v],[150,0,v]]].map((line,i)=><polyline key={v+'g'+i} points={line.map(([x,y,z])=>project(x,y,z).slice(0,2).join(',')).join(' ')} fill="none" stroke="#4a7b92" strokeOpacity=".23" strokeWidth=".75"/>))}
 {districts.map(d=>{const p=project(d.x,0,d.z),q=project(0,0,d.z),o=project(0,0,0);return <polyline key={d.id} points={[p,q,o].map(k=>k.slice(0,2).join(',')).join(' ')} fill="none" stroke={d.color} strokeWidth="2.2" opacity=".34"/>})}
 {step>0&&<path d={path} fill="none" stroke="#fff4c3" strokeDasharray="4 3" strokeWidth="2"/>}
 {rendered.map((f,i)=><polygon key={i} data-world-face={f.zone} fill={f.fill} stroke="#10273e" strokeWidth=".38" points={f.points} onClick={()=>choose(f.zone!)}/>)}
 {moving&&step>0&&from!==to&&<circle r="3.7" fill="#fff5a6" stroke="#28384b" data-world-packet key={step+from+to}><animateMotion dur="1.85s" repeatCount="indefinite" path={path}/></circle>}
 {districts.map((d,i)=>{const {x,y,w}=labels[i],on=selected===d.id;const [px,py]=project(d.x,buildings[i].height+4,d.z);return <g className="sw-beacon" role="button" tabIndex={0} key={d.id} aria-label={d.title} aria-pressed={on} data-world-beacon={d.id} transform={'translate('+x+' '+y+')'} onClick={()=>choose(d.id)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onSelect(d.id)}}}><title>{d.title}：{d.question}</title><rect x={-w/2-2} y="-14" width={w+4} height="31" rx="8" fill="transparent"/><path d={'M0 3L'+(px-x)+' '+(py-y)} stroke={d.color}/><rect data-world-label x={-w/2} y="-10" width={w} height="15" rx="5" fill={on?d.color:'#122839'} stroke={d.color} strokeWidth={on?1.8:.8}/><text textAnchor="middle" y=".5" fill={on?'#101e2c':'#fff'} fontSize="8.6" fontWeight="750">{String(i+1).padStart(2,'0')} {d.short}</text></g>})}</svg>}
 {!list&&<div className="sw-camera"><small>拖动旋转 · 点地标选主题</small><div><button aria-label="向左旋转" onClick={()=>Y(v=>v-.2)}>↶</button><button aria-label="缩小地图" onClick={()=>Z(v=>clamp(v-.1,.8,1.2))}>−</button><button aria-label="放大地图" onClick={()=>Z(v=>clamp(v+.1,.8,1.2))}>＋</button><button onClick={()=>{Y(-.26);T(.6);Z(1)}}>复位</button></div></div>}</div>
}
