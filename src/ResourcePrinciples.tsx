import React,{useId,useState} from 'react';
import network from './data/principles-network.json';
import compute from './data/principles-compute.json';
import data from './data/principles-data.json';
import ops from './data/principles-ops.json';
import './resource-principles.css';

type Principle={
 analogy:string;
 mechanism:{title:string;explanation:string}[];
 keywords:{term:string;explanation:string}[];
 configs:{name:string;explanation:string}[];
 diagnostics:{symptom:string;check:string}[];
 metrics:{name:string;unit:string;meaning:string}[];
 misconception:string;
 quiz:{question:string;choices:string[];answer:number;explanation:string};
 sources:{title:string;url:string}[];
};
const principles:Record<string,Principle>={...network,...compute,...data,...ops};
export default function ResourcePrinciples({id}:{id:string}){const principle=principles[id];if(!principle)return <section className="rp-lab" data-rp-resource={id}><h3>资源原理</h3><p>当前资源尚无结构化原理说明，请参考上方资源介绍。</p></section>;return <PrinciplesBody key={id} id={id} principle={principle}/>}

function PrinciplesBody({id,principle:p}:{id:string;principle:Principle}){
 const [step,setStep]=useState(0),[selected,setSelected]=useState<number|null>(null),[submitted,setSubmitted]=useState(false);
 const radioName=useId(),mechanismId=useId(),current=p.mechanism[step],total=p.mechanism.length;
 return <section className="rp-lab" data-rp-resource={id} aria-label="资源原理手册">
   <div className="rp-lab-head"><span className="rp-lab-kicker">PRINCIPLE GUIDE</span><h3>大概原理</h3><p data-rp-analogy>{p.analogy}</p></div>
   <details className="rp-lab-section" data-rp-section="mechanism" open><summary>详细原理 <small>{total} 个步骤</small></summary>
    {current?<div className="rp-lab-mechanism">
      <div className="rp-lab-step-track" role="group" aria-label="原理步骤">{p.mechanism.map((s,i)=><button key={i} data-rp-step={i} aria-label={`第 ${i+1} 步：${s.title}`} aria-current={step===i?'step':undefined} className={step===i?'active':step>i?'past':''} aria-controls={mechanismId} onClick={()=>setStep(i)}>{i+1}</button>)}</div>
      <div className="rp-lab-step-card" id={mechanismId} data-rp-active-step={step} aria-live="polite"><span className="rp-lab-step-count">STEP {step+1} / {total}</span><h4>{current.title}</h4><p>{current.explanation}</p></div>
      <div className="rp-lab-actions"><button data-rp-prev disabled={step===0} onClick={()=>setStep(i=>Math.max(0,i-1))}>← 上一步</button><button data-rp-next disabled={step===total-1} onClick={()=>setStep(i=>Math.min(total-1,i+1))}>下一步 →</button></div>
      <p className="rp-lab-footnote">这是理解机制的教学顺序，不一定等同于物理网络跳点。</p>
    </div>:<p>暂无逐步机制数据。</p>}
   </details>
   <details className="rp-lab-section" data-rp-section="keywords"><summary>关键词解释 <small>{p.keywords.length} 项</small></summary><dl className="rp-lab-defs">{p.keywords.map((k,i)=><div key={i}><dt>{k.term}</dt><dd>{k.explanation}</dd></div>)}</dl></details>
   <details className="rp-lab-section" data-rp-section="configs"><summary>常见配置 <small>{p.configs.length} 项</small></summary><dl className="rp-lab-defs">{p.configs.map((k,i)=><div key={i}><dt>{k.name}</dt><dd>{k.explanation}</dd></div>)}</dl></details>
   <details className="rp-lab-section" data-rp-section="metrics"><summary>监控指标 <small>{p.metrics.length} 项</small></summary>{p.metrics.length?<dl className="rp-lab-defs">{p.metrics.map((k,i)=><div key={i}><dt>{k.name}<span className="rp-lab-unit">{k.unit}</span></dt><dd>{k.meaning}</dd></div>)}</dl>:<p data-rp-no-metrics>此类资源没有统一的直接运行指标；结合配置、访问结果、审计记录（如有）及关联端点的实际指标判断。</p>}</details>
   <details className="rp-lab-section" data-rp-section="diagnostics"><summary>常见故障与排障 <small>{p.diagnostics.length} 种</small></summary><dl className="rp-lab-defs">{p.diagnostics.map((k,i)=><div key={i}><dt>{k.symptom}</dt><dd><span className="rp-lab-check-tag">先观察</span>{k.check}</dd></div>)}</dl></details>
   <details className="rp-lab-section" data-rp-section="misconception"><summary>常见误区</summary><div className="rp-lab-misconception"><b>别弄混</b><p>{p.misconception}</p></div></details>
   <details className="rp-lab-section" data-rp-section="quiz"><summary>想一想 · 原理自测</summary>
    <fieldset className="rp-lab-quiz"><legend>{p.quiz.question}</legend><div className="rp-lab-options">{p.quiz.choices.map((choice,i)=><label key={i} className={submitted?(i===p.quiz.answer?'correct':selected===i?'wrong':''):selected===i?'selected':''}><input data-rp-choice={i} name={radioName} type="radio" checked={selected===i} disabled={submitted} onChange={()=>setSelected(i)}/><span>{choice}</span>{submitted&&i===p.quiz.answer&&<small>正确答案</small>}</label>)}</div>
     {submitted?<><div className={'rp-lab-feedback '+(selected===p.quiz.answer?'correct':'wrong')} data-rp-feedback={selected===p.quiz.answer?'correct':'wrong'} role="status"><b>{selected===p.quiz.answer?'答对了！':'再看一下原因。'}</b><p>{p.quiz.explanation}</p></div><button data-rp-retry onClick={()=>{setSelected(null);setSubmitted(false)}}>重试本题</button></>:<button data-rp-submit disabled={selected===null} onClick={()=>{if(selected!==null)setSubmitted(true)}}>提交预测</button>}
    </fieldset>
   </details>
   <details className="rp-lab-section" data-rp-section="sources"><summary>参考文档 <small>{p.sources.length} 项</small></summary><ul className="rp-lab-sources">{p.sources.filter(s=>/^https:\/\//i.test(s.url)).map((s,i)=><li key={i}><a href={s.url} target="_blank" rel="noreferrer">{s.title} ↗</a></li>)}</ul></details>
 </section>
}