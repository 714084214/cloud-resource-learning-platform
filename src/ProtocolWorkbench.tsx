import {useEffect,useState} from 'react';
import {missions,stepsFor,type MissionId} from './mechanismMissions';
import './protocol-workbench.css';
export default function ProtocolWorkbench({id}:{id:MissionId}){
 const lesson=missions[id],[variant,V]=useState(0),[i,I]=useState(0),[playing,P]=useState(false),[answer,A]=useState(false);
 const all=stepsFor(lesson,variant),f=all[i],change=(v:number)=>{V(v);I(0);P(false);A(false)},seek=(n:number)=>{P(false);I(n)};
 useEffect(()=>{if(!playing)return;if(i>=all.length-1){P(false);return}const h=setTimeout(()=>I(v=>v+1),2150);return()=>clearTimeout(h)},[playing,i,all.length]);
 const pos=lesson.nodes.map((_,j)=>({x:55+(j%3)*121,y:j<3?31:99})),a=pos[f[0]],b=pos[f[1]],same=f[0]===f[1];
 const edge=(from:number,to:number)=>{const a=pos[from],b=pos[to];if(from===to)return 'M'+(a.x-7)+' '+(a.y-15)+' c-18 -14 28 -15 16 0';const dx=b.x-a.x,dy=b.y-a.y;const lane=dy===0&&Math.abs(dx)>150?-1:0;
 if(lane)return 'M'+(a.x+Math.sign(dx)*22)+' '+(a.y-14)+' Q'+((a.x+b.x)/2)+' '+(a.y-38)+' '+(b.x-Math.sign(dx)*22)+' '+(b.y-15);
 const t=Math.min(Math.abs(dx)>0?46/Math.abs(dx):Infinity,Math.abs(dy)>0?15/Math.abs(dy):Infinity);const x1=a.x+t*dx,y1=a.y+t*dy,x2=b.x-t*dx,y2=b.y-t*dy;return 'M'+x1+' '+y1+' Q'+((x1+x2)/2)+' '+((y1+y2)/2-5)+' '+x2+' '+y2};
 const path=edge(f[0],f[1]);
 return <section className="pw-lab" data-mechanism-lab={id} aria-label={lesson.title}><small>机制回放 / SYNTHETIC LAB</small><h2>{lesson.title}</h2><p>{lesson.intro}</p>
 <div className="pw-variants" role="group" aria-label="实验分支">{lesson.modes.map((v,k)=><button key={v} data-pw-variant={k} aria-pressed={variant===k} onClick={()=>change(k)}>{v}</button>)}</div>
 <svg className="pw-diagram" viewBox="0 0 353 129" role="img" aria-label={'当前信号：'+lesson.nodes[f[0]]+' → '+lesson.nodes[f[1]]+'，'+f[2]}><defs><marker id="pw-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0l10 5-10 5z" fill="#a37037"/></marker></defs>
 {all.map((s,j)=>{return <path key={j} d={edge(s[0],s[1])} stroke="#b5b9a6" strokeWidth="1" strokeDasharray="3 4" fill="none"/>})}
 <path d={path} fill="none" stroke={f[5]?'#b35d44':'#957546'} strokeWidth="2.2" markerEnd="url(#pw-arrow)"/>
 {lesson.nodes.map((l,j)=><g key={l} data-pw-node={j} data-active={j===f[1]} transform={'translate('+pos[j].x+' '+pos[j].y+')'}><rect x="-44" y="-13" width="88" height="26" rx="9" fill={j===f[1]?'#325a49':j===f[0]?'#eddfb8':'#f9f7e9'} stroke={j===f[1]?'#43664c':'#a9aa90'}/><text textAnchor="middle" dominantBaseline="central" fill={j===f[1]?'#fff5d4':'#3e4b41'} fontSize="12">{l}</text></g>)}
 {playing&&!same&&<circle key={id+variant+'-'+i} data-pw-packet r="3.8" stroke="#62452c" fill="#ffd780"><animateMotion dur="1.55s" path={path} repeatCount="indefinite"/></circle>}</svg>
 <div className={'pw-state '+(f[5]?'warn':'')} data-pw-state={i} aria-live={playing?'off':'polite'}><small>步骤 {i+1} / {all.length}　·　{lesson.nodes[f[0]]} → {lesson.nodes[f[1]]}</small><h3>{f[2]}</h3><p>{f[3]}</p><output>{f[4]}</output></div>
 <div className="pw-controls"><button onClick={()=>seek(0)} data-pw-reset>重置</button><button disabled={!i} onClick={()=>seek(i-1)}>上一步</button><button data-pw-play onClick={()=>{if(i===all.length-1)I(0);P(!playing)}}>{playing?'暂停':i===all.length-1?'重播':'播放'}</button><button data-pw-next disabled={i===all.length-1} onClick={()=>seek(i+1)}>下一步</button></div>
 <div className="pw-cards"><section><h3>观察什么指标？</h3><p>{lesson.metrics}</p></section><section><h3>怎样定位问题？</h3><p>{lesson.diagnosis}</p></section></div><details><summary>预测并验证：{lesson.question}</summary><button data-pw-answer onClick={()=>A(!answer)}>{answer?'收起解释':'查看解释'}</button>{answer&&<p>{lesson.answer}</p>}</details><details><summary>官方资料与示例边界</summary><p>可回放的机制模型，不运行真实服务，不使用真实业务数据。</p>{lesson.source.map(([l,u])=><a href={u} key={u} target="_blank" rel="noreferrer">{l} ↗</a>)}</details></section>
}
