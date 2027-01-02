import {memo} from 'react';
export type Projection=(x:number,y:number,z:number)=>number[];
const hash=(i:number)=>{const n=Math.sin(i*123.37+18.9)*33467.19;return n-Math.floor(n)};
const range=(n:number)=>Array.from({length:n},(_,i)=>i);
export const PaintedSky=memo(function PaintedSky(){return <img className="sw-painted-panorama" src={import.meta.env.BASE_URL+'world-dusk.webp'} alt="" aria-hidden="true" fetchPriority="high" draggable="false"/>});
const pt=(proj:Projection,x:number,y:number,z:number)=>proj(x,y,z).slice(0,2).map(n=>n.toFixed(1)).join(',');
const river=range(40).map(i=>[-231+i*12,46+Math.sin(i*.32+.4)*12+Math.sin(i*.51)*2]);
const makeRoad=(a:number[],b:number[],bend:number)=>range(12).map(i=>{const t=i/11;return [a[0]+(b[0]-a[0])*t+Math.sin(t*Math.PI)*bend,a[1]+(b[1]-a[1])*t-Math.sin(t*Math.PI)*bend*.4]});
const roadPts=[[-108,18,-10,22,5],[-112,-78,4,-87,8],[4,-87,118,-30,12],[-10,22,4,-87,-8],[-10,22,118,-30,10],[-10,22,-65,106,7],[-10,22,101,78,-8],[-108,18,-112,-78,-10]].map(([x,z,u,v,k])=>makeRoad([x,z],[u,v],k));
const meadow=range(160).map(i=>({x:(hash(i+21)-.5)*380,z:(hash(i+183)-.5)*280,h:1+hash(i+7)*6,k:i%5}));
export function PaintedGround({project}:{project:Projection}){
 const field=range(32).map(i=>{const a=i*Math.PI/16,r=1+hash(i+112)*.035;return [Math.cos(a)*193*r,Math.sin(a)*146*r]});
 const grass=['#899258','#819060','#bdab74','#9ba775','#c8b676'];
 const strip=(arr:number[][])=>arr.map(([x,z])=>pt(project,x,.3,z)).join(' ');
 return <g aria-hidden="true" pointerEvents="none"><defs><radialGradient id="world-clearing"><stop offset="0" stopColor="#adaa77" stopOpacity=".98"/><stop offset=".65" stopColor="#a4a371" stopOpacity=".95"/><stop offset="1" stopColor="#a4a371" stopOpacity="0"/></radialGradient><linearGradient id="world-water"><stop stopColor="#688e8c" stopOpacity="0"/><stop offset=".16" stopColor="#6d9593"/><stop offset=".8" stopColor="#89b0a4"/><stop offset="1" stopColor="#89b0a4" stopOpacity="0"/></linearGradient><pattern id="paint-grain" width="19" height="17" patternUnits="userSpaceOnUse"><path d="M1 4l2 -.4m4 5 4 -1m-8 5 3 -.8m7 -6 2 -.3" stroke="#fbebbf" opacity=".24" strokeWidth=".65"/></pattern></defs><polygon points={strip(field)} fill="url(#world-clearing)"/>
 {range(30).map(i=>{const a=i*2.4,r=60+hash(i+95)*95,x=Math.cos(a)*r,z=Math.sin(a)*r*.72,h=6+hash(i+43)*13;const verts=range(10).map(j=>{const t=j*Math.PI/5;return [x+Math.cos(t)*h*1.8,z+Math.sin(t)*h]});return <polygon key={i} points={strip(verts)} fill={grass[i%5]} opacity=".24"/>})}
 <polyline points={strip(river)} fill="none" stroke="url(#world-water)" strokeWidth="9"/><polyline points={strip(river)} fill="none" stroke="url(#world-water)" strokeWidth="1.5" strokeDasharray="7 5"/>
 {meadow.map((m,i)=>{const p=project(m.x,1,m.z);if(m.x*m.x/36500+m.z*m.z/20500>1)return null;return <path key={i} d={'M'+p[0]+' '+p[1]+'l'+m.h+' -1.3'} stroke={grass[m.k]} strokeWidth="1.2" strokeLinecap="round"/>})}
 {roadPts.map((r,i)=><g key={i}><polyline points={strip(r)} fill="none" stroke="#9c885e" strokeWidth="4"/><polyline points={strip(r)} fill="none" stroke="#e6ca8d" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></g>)}</g>
}
