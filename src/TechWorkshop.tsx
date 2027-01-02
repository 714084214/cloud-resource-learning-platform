import React,{lazy,Suspense} from 'react';
import {labGuides,type LabId} from './learningNavigation';
import './tech-workshop.css';
const modules={
  'cidr':lazy(()=>import('./CidrLearningLab')),
  'replication':lazy(()=>import('./ReplicationLearningLab')),
  'scheduling':lazy(()=>import('./SchedulingLearningLab')),
  'load-balancing':lazy(()=>import('./LoadBalancingLearningLab')),
  'tcp-steps':lazy(()=>import('./TcpLearningLab')),
  'cloud-3d':lazy(()=>import('./Cloud3DLearningLab')),
  'index-path':lazy(()=>import('./IndexLearningLab')),
  'transaction':lazy(()=>import('./TransactionLearningLab')),
  'memory':lazy(()=>import('./MemoryLearningLab')),
  'pod-control':lazy(()=>import('./KubernetesLearningLab')),
  'mq-delivery':lazy(()=>import('./QueueLearningLab')),
  'practice':lazy(()=>import('./PracticeLearningLab')),
};
const groups=[
{title:'01 · 网络与架构',ids:['cloud-3d','cidr','tcp-steps','load-balancing']},
{title:'02 · 数据库',ids:['index-path','transaction','replication']},
{title:'03 · 操作系统',ids:['memory','scheduling']},
{title:'04 · 分布式系统',ids:['pod-control','mq-delivery']},
{title:'05 · 回顾与检验',ids:['practice']},
] as const;
export default function TechWorkshop({id,choose,leave,restore,restoreName,glossaryQuery,selectedResource,pickResource}:{id?:LabId;selectedResource:string;pickResource:(id:string)=>void;glossaryQuery?:string;choose:(id:LabId)=>void;leave:()=>void;restore?:()=>void;restoreName:string}){
 const key=(id&&Object.prototype.hasOwnProperty.call(modules,id)?id:'tcp-steps') as keyof typeof modules;
 const Lab=modules[key],ArchitectureLab=modules['cloud-3d'];
 return <><section className="panel tech-workshop-index" id="tech-directory"><span className="eyebrow">TECH WORKSHOP</span><h1>动手拆解技术原理</h1><p>先观察图，再猜结果，最后改变条件验证。每次只展开一个主题，切换主题会重置本次实验。</p><div className="tech-groups" aria-label="技术原理实验目录">{groups.map(g=><div className="tech-group" key={g.title}><h3>{g.title}</h3><div className="tech-group-items">{g.ids.map(id=>{const l=labGuides.find(l=>l.id===id)!;return <button key={id} data-tech-topic={id} aria-pressed={key===id} onClick={()=>choose(id)}><b>{key===id?'● ':''}{l.title}</b><small>{l.tag}</small></button>})}</div></div>)}</div><div className="pills"><button onClick={leave}>← 学习路径</button>{restore&&<button data-return-resource onClick={restore}>← 返回 {restoreName}</button>}</div></section><div className="lab-context tech-context"><button data-tech-index onClick={()=>document.getElementById('tech-directory')?.scrollIntoView({block:'start'})}>↑ 实验目录</button>{restore&&<button onClick={restore}>← 返回 {restoreName}</button>}</div><div key={key} id={'lab-'+key} className="tech-display" data-tech-panel={key} tabIndex={-1}><Suspense fallback={<p role="status">正在加载实验…</p>}>{key==='practice'?<modules.practice initialTab={restore?'glossary':'practice'} defaultGlossaryQuery={glossaryQuery}/>:key==='cloud-3d'?<ArchitectureLab selected={selectedResource} onPick={pickResource}/>:<Lab/>}</Suspense></div></>;
}
