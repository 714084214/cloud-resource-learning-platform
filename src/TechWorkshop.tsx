import React,{lazy,Suspense} from 'react';
import {labGuides,type LabId} from './learningNavigation';
const modules={
  'tcp-steps':lazy(()=>import('./TcpLearningLab')),
  'index-path':lazy(()=>import('./IndexLearningLab')),
  'pod-control':lazy(()=>import('./KubernetesLearningLab')),
  'mq-delivery':lazy(()=>import('./QueueLearningLab')),
};
const guides=labGuides.filter(l=>l.mode==='tech');
export default function TechWorkshop({id,choose,leave,restore,restoreName}:{id?:LabId;choose:(id:LabId)=>void;leave:()=>void;restore?:()=>void;restoreName:string}){
 const key=(id&&Object.prototype.hasOwnProperty.call(modules,id)?id:'tcp-steps') as keyof typeof modules;
 const Lab=modules[key];
 return <><section className="panel"><span className="eyebrow">TECH WORKSHOP</span><h1>动手拆解技术原理</h1><p>选一个问题，改变输入或制造一次故障，观察状态和结果如何变化。切换主题会重置本次实验。</p><div className="lab-index-list" aria-label="技术原理实验目录">{guides.map(l=><button key={l.id} data-tech-topic={l.id} aria-pressed={key===l.id} onClick={()=>choose(l.id)}><b>{key===l.id?'● ':''}{l.title}</b><small>{l.tag}</small></button>)}</div><div className="pills"><button onClick={leave}>← 学习路径</button>{restore&&<button data-return-resource onClick={restore}>← 返回 {restoreName}</button>}</div></section><div key={key} id={'lab-'+key} className="tech-display" data-tech-panel={key} tabIndex={-1}><Suspense fallback={<p role="status">正在加载实验…</p>}><Lab/></Suspense></div></>;
}
