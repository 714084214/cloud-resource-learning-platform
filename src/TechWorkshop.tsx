import React,{lazy,Suspense,useEffect,useState} from 'react';
import {labGuides,type LabId} from './learningNavigation';
import './tech-workshop.css';
const mechanism=(id:import('./mechanismMissions').MissionId)=>lazy(()=>import('./ProtocolWorkbench').then(({default:Lab})=>({default:()=> <Lab id={id}/>})));
const modules={
  'rabbitmq-ack':mechanism('rabbitmq-ack'),
  'service-discovery':mechanism('service-discovery'),
  'rpc-deadline':mechanism('rpc-deadline'),
  'browser-render':mechanism('browser-render'),
  'delivery-pipeline':mechanism('delivery-pipeline'),
  'model-pipeline':mechanism('model-pipeline'),
  'deadlock':lazy(()=>import('./DeadlockLearningLab')),
  'redis-persistence':lazy(()=>import('./RedisPersistenceLearningLab')),
  'http-versions':lazy(()=>import('./HttpVersionsLearningLab')),
  'concurrency':lazy(()=>import('./ConcurrencyLearningLab')),
  'tls':lazy(()=>import('./TlsLearningLab')),
  'pitr':lazy(()=>import('./PitrLearningLab')),
  'filesystem-cache':lazy(()=>import('./FilesystemCacheLearningLab')),
  'raft':lazy(()=>import('./RaftLearningLab')),
  'oracle':lazy(()=>import('./OracleLearningLab')),
  'elasticsearch':lazy(()=>import('./ElasticSearchLearningLab')),
  'kafka':lazy(()=>import('./KafkaLearningLab')),
  'docker-layers':lazy(()=>import('./DockerLayersLearningLab')),
  'innodb-write':lazy(()=>import('./InnoDBWriteLearningLab')),
  'mongo':lazy(()=>import('./MongoLearningLab')),
  'prometheus':lazy(()=>import('./PrometheusLearningLab')),
  'k8s-networking':lazy(()=>import('./K8sNetworkingLearningLab')),
  'nginx-internals':lazy(()=>import('./NginxInternalsLearningLab')),
  'interior-routing':lazy(()=>import('./InteriorRoutingLearningLab')),
  'bgp':lazy(()=>import('./BgpLearningLab')),
  'network-protocols':lazy(()=>import('./NetworkProtocolsLearningLab')),
  'sql-execution':lazy(()=>import('./SqlExecutionLearningLab')),
  'compression':lazy(()=>import('./CompressionLearningLab')),
  'innodb-delete':lazy(()=>import('./InnoDBDeleteLearningLab')),
  'jvm-gc':lazy(()=>import('./JvmGcLearningLab')),
  'language-gc':lazy(()=>import('./LanguageGcLearningLab')),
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
{id:'delivery',title:'Web、DevOps 与 MLOps',ids:['browser-render','delivery-pipeline','model-pipeline']},
{id:'network',title:'网络与云架构',ids:['cloud-3d','cidr','load-balancing','nginx-internals']},
{id:'protocols',title:'网络协议与路由',ids:['http-versions','network-protocols','interior-routing','bgp','tcp-steps','tls']},
{id:'dba',title:'DBA 数据库原理',ids:['deadlock','sql-execution','index-path','transaction','replication','innodb-write','innodb-delete','mongo','oracle','elasticsearch','pitr','compression']},
{id:'os',title:'操作系统',ids:['memory','scheduling','filesystem-cache']},
{id:'language',title:'编程语言运行机制',ids:['concurrency','language-gc','jvm-gc']},
{id:'distributed',title:'分布式系统',ids:['redis-persistence','rabbitmq-ack','service-discovery','rpc-deadline','docker-layers','pod-control','k8s-networking','mq-delivery','kafka','raft']},
{id:'observability',title:'指标与可观测性',ids:['prometheus']},
{id:'review',title:'回顾与检验',ids:['practice']},
] as const;
export default function TechWorkshop({id,choose,leave,restore,restoreName,glossaryQuery,selectedResource,pickResource}:{id?:LabId;selectedResource:string;pickResource:(id:string)=>void;glossaryQuery?:string;choose:(id:LabId)=>void;leave:()=>void;restore?:()=>void;restoreName:string}){
 const key=(id&&Object.prototype.hasOwnProperty.call(modules,id)?id:'tcp-steps') as keyof typeof modules;
 const Lab=modules[key],ArchitectureLab=modules['cloud-3d'];
 const activeGroup=groups.find(g=>(g.ids as readonly string[]).includes(key))||groups[0];
 const [groupId,setGroupId]=useState<string>(activeGroup.id);
 useEffect(()=>{setGroupId(activeGroup.id)},[activeGroup.id]);
 const group=groups.find(g=>g.id===groupId)||activeGroup;
 return <><section className="panel tech-workshop-index" id="tech-directory"><span className="eyebrow">TECH WORKSHOP</span><h1>动手拆解技术原理</h1><p>先观察图，再猜结果，最后改变条件验证。每次只展开一个主题，切换主题会重置本次实验。</p><div className="tech-category-tabs" aria-label="技术课程分类">{groups.map(g=><button key={g.id} data-tech-group={g.id} data-tech-members={g.ids.join(",")} aria-pressed={group.id===g.id} onClick={()=>setGroupId(g.id)}><b>{g.title}</b><small>{g.ids.length} 个实验</small></button>)}</div><div className="tech-group" aria-label={group.title+'实验目录'}><h3>{group.title} · 选择实验</h3><div className="tech-group-items">{group.ids.map(id=>{const l=labGuides.find(l=>l.id===id)!;return <button key={id} data-tech-topic={id} aria-pressed={key===id} onClick={()=>choose(id)}><b>{key===id?'● ':''}{l.title}</b><small>{l.tag}</small></button>})}</div></div><p className="tech-active-label">当前实验：{labGuides.find(l=>l.id===key)?.title}</p><div className="pills"><button onClick={leave}>← 学习路径</button>{restore&&<button data-return-resource onClick={restore}>← 返回 {restoreName}</button>}</div></section><div className="lab-context tech-context"><button data-tech-index onClick={()=>document.getElementById('tech-directory')?.scrollIntoView({block:'start'})}>↑ 实验目录</button>{restore&&<button onClick={restore}>← 返回 {restoreName}</button>}</div><div key={key} id={'lab-'+key} className="tech-display" data-tech-panel={key} tabIndex={-1}><Suspense fallback={<p role="status">正在加载实验…</p>}>{key==='practice'?<modules.practice initialTab={restore?'glossary':'practice'} defaultGlossaryQuery={glossaryQuery}/>:key==='cloud-3d'?<ArchitectureLab selected={selectedResource} onPick={pickResource}/>:<Lab/>}</Suspense></div></>;
}
