import React,{useMemo,useState} from 'react'
import './scheduling-learning-lab.css'
type Job={id:string;arrival:number;burst:number}
type Policy='fcfs'|'rr'
type Tick={time:number;running:string|null;ready:string[]}
const workloads:Record<string,{title:string;jobs:Job[]}>={
  staggered:{title:'长任务先来，短任务随后',jobs:[{id:'A',arrival:0,burst:6},{id:'B',arrival:1,burst:2},{id:'C',arrival:2,burst:3}]},
  simultaneous:{title:'三个任务同时到达',jobs:[{id:'A',arrival:0,burst:5},{id:'B',arrival:0,burst:3},{id:'C',arrival:0,burst:2}]},
  gap:{title:'CPU 空闲后再收到任务',jobs:[{id:'A',arrival:0,burst:2},{id:'B',arrival:4,burst:4},{id:'C',arrival:5,burst:1}]}
}
function simulate(jobs:Job[],policy:Policy,quantum:number):Tick[]{
  const rem=Object.fromEntries(jobs.map(j=>[j.id,j.burst])) as Record<string,number>
  const ticks:Tick[]=[],queue:string[]=[]
  let current:string|null=null,spent=0,time=0
  while(jobs.some(j=>rem[j.id]>0)){
    jobs.filter(j=>j.arrival===time).forEach(j=>queue.push(j.id))
    if(current!==null&&rem[current]===0){current=null;spent=0}
    if(current!==null&&policy==='rr'&&spent>=quantum){queue.push(current);current=null;spent=0}
    if(current===null&&queue.length){current=queue.shift()!;spent=0}
    ticks.push({time,running:current,ready:queue.slice()})
    if(current!==null){rem[current]--;spent++}
    time++
  }
  return ticks
}
function measures(jobs:Job[],timeline:Tick[],elapsed:number){
  return jobs.map(job=>{
    const ticks=timeline.slice(0,elapsed).filter(t=>t.running===job.id)
    const done=ticks.length===job.burst
    const first=ticks[0]?.time
    const finish=done?ticks[ticks.length-1].time+1:null
    const turnaround=finish===null?null:finish-job.arrival
    return {id:job.id,done,used:ticks.length,first:first??null,finish,response:first===undefined?null:first-job.arrival,turnaround,wait:turnaround===null?null:turnaround-job.burst}
  })
}
const unit=(n:number|null)=>n===null?'—':n
const mean=(values:number[])=>values.length?(values.reduce((a,b)=>a+b,0)/values.length).toFixed(2):'—'
export default function SchedulingLearningLab(){
  const [work,W]=useState('staggered'),[policy,P]=useState<Policy>('rr'),[quantum,Q]=useState(2),[cursor,C]=useState(0),[guess,G]=useState<'A'|'B'|'C'|null>(null)
  const jobs=workloads[work].jobs
  const timelines=useMemo(()=>({fcfs:simulate(jobs,'fcfs',quantum),rr:simulate(jobs,'rr',quantum)}),[jobs,quantum])
  const timeline=timelines[policy],tick=timeline[cursor],stats=measures(jobs,timeline,cursor)
  const reset=()=>{C(0);G(null)}
  const next=()=>C(c=>Math.min(timeline.length,c+1))
  const complete=cursor>=timeline.length
  const firstB=timeline.find(t=>t.time>=jobs[1].arrival&&t.running!==null)?.running
  const reveal=cursor>=(Math.max(jobs[1].arrival,0)+1)
  const status=(id:string)=>{const job=jobs.find(j=>j.id===id)!,m=stats.find(m=>m.id===id)!;return m.done?'已完成':tick?.running===id?'运行中':tick?.ready.includes(id)?'就绪排队':job.arrival>cursor?'尚未到达':'待调度'}
  return <section className="sched-lab" data-testid="sched-lab" aria-label="CPU 调度策略实验">
    <div className="sched-lab-head"><small>操作系统 · CPU 调度</small><h3>一颗 CPU 怎么分给多个任务？</h3><p>同一时刻只能执行一个任务。比较先来先服务（FCFS）与时间片轮转（RR），看看等待和响应如何变化。</p></div>
    <div className="sched-lab-controls"><label>工作负载 <select data-testid="sched-workload" value={work} onChange={e=>{W(e.target.value);reset()}}>{Object.entries(workloads).map(([id,w])=><option key={id} value={id}>{w.title}</option>)}</select></label><label>策略 <select data-testid="sched-policy" value={policy} onChange={e=>{P(e.target.value as Policy);reset()}}><option value="fcfs">FCFS 先来先服务</option><option value="rr">RR 时间片轮转</option></select></label><label>时间片 <select data-testid="sched-quantum" value={quantum} disabled={policy==='fcfs'} onChange={e=>{Q(Number(e.target.value));reset()}}>{[1,2,3,4].map(q=><option key={q}>{q}</option>)}</select></label></div>
    <div className="sched-lab-predict"><strong>先猜：B 到达时或之后第一个非空闲 CPU 时间格是谁执行？</strong><div>{jobs.map(j=><button type="button" key={j.id} aria-pressed={guess===j.id} data-sched-guess={j.id} disabled={reveal} onClick={()=>G(j.id as 'A'|'B'|'C')}>任务 {j.id}</button>)}</div>{guess&&reveal&&<small data-testid="sched-feedback">{guess===firstB?'预测正确。':'预测不符：此时是任务 '+firstB+'。'} 到达时已运行任务可能继续占用 CPU。</small>}</div>
    <div className="sched-lab-timeline-panel"><h4>CPU 占用时间线 · 每格 1 个时间单位</h4><div className="sched-lab-timeline" data-testid="sched-timeline">{timeline.map(t=><div key={t.time} className={'sched-lab-tick '+(t.time<cursor?'sched-lab-job-'+(t.running??'idle'):'')+(t.time===cursor?' sched-lab-current':'')} title={'区间 '+t.time+'–'+(t.time+1)} data-sched-time={t.time} data-run={t.time<cursor?t.running??'idle':'hidden'}><b>{t.time<cursor?t.running??'闲':t.time===cursor?'→':'·'}</b><small>{t.time}</small></div>)}</div>
    <div className="sched-lab-controls"><button className="sched-lab-primary" type="button" data-testid="sched-next" disabled={complete} onClick={next}>执行一格</button><button type="button" data-testid="sched-finish" disabled={complete} onClick={()=>C(timeline.length)}>完成推演</button><button type="button" data-testid="sched-prev" disabled={!cursor} onClick={()=>C(c=>Math.max(c-1,0))}>退回一格</button><button type="button" data-testid="sched-reset" onClick={reset}>重新推演</button></div>
    <div className="sched-lab-state" aria-live="polite" role="status" data-testid="sched-state">{complete?'所有任务完成，结束时刻 '+cursor:'时刻 '+cursor+' · 当前运行：'+(tick.running??'CPU 空闲')+' · 就绪队列（队首→队尾）：'+(tick.ready.join(' → ')||'空')}</div></div>
    <div className="sched-lab-jobs">{jobs.map((j,i)=><article key={j.id} data-sched-job={j.id} className="sched-lab-job-card"><h4>任务 {j.id} <small>{status(j.id)}</small></h4><p>到达 {j.arrival} · CPU 需求 {j.burst}</p><progress max={j.burst} value={stats[i].used} aria-label={'任务 '+j.id+' 执行进度'}/><p>已执行 {stats[i].used} / {j.burst}</p><dl><div><dt>响应</dt><dd>{unit(stats[i].response)}</dd></div><div><dt>周转</dt><dd>{unit(stats[i].turnaround)}</dd></div><div><dt>等待</dt><dd>{unit(stats[i].wait)}</dd></div></dl></article>)}</div>
    {complete&&<div className="sched-lab-compare" data-testid="sched-compare"><h4>同一工作负载的平均指标（时间单位）</h4>{(['fcfs','rr'] as Policy[]).map(p=>{const all=measures(jobs,timelines[p],timelines[p].length);return <p key={p} data-sched-summary={p}><strong>{p==='fcfs'?'FCFS':'RR（q='+quantum+'）'}</strong> · 响应 {mean(all.map(m=>m.response!))} · 周转 {mean(all.map(m=>m.turnaround!))} · 等待 {mean(all.map(m=>m.wait!))}</p>})}<p>轮转通常让后到任务更早获得首次 CPU 机会，但不保证每种工作负载的平均周转都更短。</p></div>}
    <details><summary>指标与模型说明</summary><p>响应时间＝首次执行时刻－到达时刻；周转时间＝完成时刻－到达时刻；等待时间＝周转－CPU 执行需求（本模型任务没有 I/O 阻塞）。未观测到首次运行或尚未完成的指标暂记为 —。</p><p>FCFS 按就绪顺序运行至完成；RR 在时间片耗尽时把仍需运行的任务放回队尾。本例约定恰好与时间片结束同时到达的任务先入队；无上下文切换成本，已显式模拟空闲区间。真实系统有多核、优先级、实时策略和 I/O 等，Linux 默认调度并不是这里的两个教学算法。</p><a href="https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-sched.pdf">参考：OSTEP CPU Scheduling（威斯康星大学）</a></details>
  </section>
}
