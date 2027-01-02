import React,{useState} from 'react'
import './filesystem-cache-learning-lab.css'
type Model={ramUser:number|null;cache:number|null;dirty:boolean;device:number|null;disk:number;next:number;reads:number;hit:number;miss:number;writes:number;durableWrites:number;last:string;latency:string}
const start=():Model=>({ramUser:null,cache:null,dirty:false,device:null,disk:0,next:1,reads:0,hit:0,miss:0,writes:0,durableWrites:0,last:'磁盘已有版本 v0，页缓存为空。',latency:'—'})
const v=(n:number|null)=>n===null?'空':'v'+n
type Act='buffer'|'write'|'read'|'writeback'|'fsync'|'process-crash'|'power-loss'|'reset'
function update(m:Model,act:Act):Model{
 if(act==='reset')return start()
 if(act==='buffer')return {...m,ramUser:m.next,next:m.next+1,last:'应用用户态缓冲区生成新版本，还未调用 write。',latency:'仅内存操作'}
 if(act==='write'){
  if(m.ramUser===null)return {...m,last:'用户缓冲区为空，无内容提交。',latency:'—'}
  return {...m,cache:m.ramUser,ramUser:null,dirty:true,writes:m.writes+1,last:'write 成功：数据进入内核页缓存，成为脏页；尚未承诺持久化。',latency:'0.05 ms'}
 }
 if(act==='read'){
  if(m.cache!==null)return {...m,reads:m.reads+1,hit:m.hit+1,last:'read 命中页缓存：'+v(m.cache)+'，没有新增设备读取。',latency:'0.02 ms'}
  const content=m.device??m.disk
  return {...m,cache:content,dirty:false,reads:m.reads+1,miss:m.miss+1,last:'read 未命中，向设备读取 '+v(content)+'，放进页缓存。',latency:'1.2 ms'}
 }
 if(act==='writeback'){
  if(!m.dirty||m.cache===null)return {...m,last:'没有需要写回的脏页。设备易失缓存不保证持久化。',latency:'—'}
  return {...m,device:m.cache,dirty:false,last:'后台将脏页写回设备：本示例设备先接收至易失缓存；页缓存标为干净，但内容仍可能在断电时丢失。',latency:'0.8 ms'}
 }
 if(act==='fsync'){
  const committed=m.dirty&&m.cache!==null?m.cache:m.device??m.disk
  return {...m,disk:committed,device:null,dirty:false,durableWrites:m.durableWrites+(committed!==m.disk?1:0),last:'fsync 已成功返回；在本例设备正确遵守刷新语义的前提下，内核已接收的文件版本 '+v(committed)+' 持久化。尚未 write 的用户缓冲不会被同步。',latency:'4.0 ms'}
 }
 if(act==='process-crash')return {...m,ramUser:null,last:'仅应用进程异常退出并重新启动：未提交的用户缓冲丢失，内核页缓存和设备状态仍在。',latency:'—'}
 return {...m,ramUser:null,cache:null,dirty:false,device:null,last:'模拟突然断电并重启：用户缓冲、页缓存和易失设备缓存丢失，现仅保留持久版本 '+v(m.disk)+'。',latency:'—'}
}
export default function FilesystemCacheLearningLab(){
 const [m,M]=useState<Model>(start),[guess,G]=useState<'yes'|'no'|null>(null),[feedback,F]=useState(false)
 const doAct=(a:Act)=>{M(old=>update(old,a));if(a==='reset'){G(null);F(false)}}
 const stage=(name:string,id:string,value:string,desc:string)=><div className="fsc-lab-stage" data-fsc-stage={id}><strong>{name}</strong><b data-fsc-value={id}>{value}</b><small>{desc}</small></div>
 const hasUser=m.ramUser!==null
 return <section className="fsc-lab" data-testid="filesystem-cache-lab" aria-label="文件页缓存和持久化实验">
  <div className="fsc-lab-head"><small>操作系统 · 文件 IO</small><h3>write 成功，断电后数据一定还在吗？</h3><p>追踪一个既有文件的示例数据块在用户缓冲、操作系统页缓存、设备易失缓存和持久介质间的版本变化。所有操作仅在页面内模拟。</p></div>
  <div className="fsc-lab-flow"><h4>① 观察每一层中的版本</h4><div className="fsc-lab-track">
   {stage('应用用户缓冲','user',v(m.ramUser),hasUser?'仅进程可见，尚未提交':'暂无待提交数据')}<span className="fsc-lab-arrow">→</span>
   {stage('内核页缓存','page',v(m.cache),m.cache===null?'未缓存':m.dirty?'脏页：需要写回':'干净：已提交到设备或从设备读取')}<span className="fsc-lab-arrow">→</span>
   {stage('设备易失缓存','device',v(m.device),m.device===null?'无暂存版本':'设备已接收，尚未确认持久')}<span className="fsc-lab-arrow">→</span>
   {stage('持久介质','disk',v(m.disk),'断电之后仍保留（示例假设）')}
  </div><small>方向表示写入路径；read 可能直接从内核返回，未命中才访问设备。后台写回与成功 fsync 是不同保证级别。</small></div>
  <div className="fsc-lab-controls"><h4>② 操作文件</h4><div><button type="button" data-testid="fsc-buffer" onClick={()=>doAct('buffer')}>生成新版本到用户缓冲</button><button type="button" data-testid="fsc-write" disabled={!hasUser} onClick={()=>doAct('write')}>write 提交到内核</button><button type="button" data-testid="fsc-read" onClick={()=>doAct('read')}>read 读取文件</button><button type="button" data-testid="fsc-writeback" disabled={!m.dirty} onClick={()=>doAct('writeback')}>后台写回（无持久保证）</button><button type="button" data-testid="fsc-fsync" onClick={()=>doAct('fsync')}>fsync 并等待成功</button></div></div>
  <div className="fsc-lab-crash"><strong>③ 故障模拟</strong><div><button type="button" data-testid="fsc-process-crash" onClick={()=>doAct('process-crash')}>只杀死进程并重启应用</button><button type="button" data-testid="fsc-power-loss" onClick={()=>doAct('power-loss')}>断电并重启系统</button><button type="button" data-testid="fsc-reset" onClick={()=>doAct('reset')}>重置实验</button></div></div>
  <div className="fsc-lab-status" role="status" aria-live="polite" data-testid="fsc-status">{m.last}</div>
  <div className="fsc-lab-metrics"><h4>④ 模拟观测（仅教学数字，不是设备基准）</h4><div><span>读取请求<b data-testid="fsc-reads">{m.reads}</b></span><span>页缓存命中 / 未命中<b data-testid="fsc-hits">{m.hit} / {m.miss}</b></span><span>write 提交次数<b>{m.writes}</b></span><span>持久版本更新次数<b>{m.durableWrites}</b></span><span>本次示例耗时<b data-testid="fsc-latency">{m.latency}</b></span></div><p>IOPS 是每秒完成的 I/O 次数，带宽是单位时间传输的字节数，延迟是一项 I/O 的耗时。假如每秒完成 1000 次 4 KiB 操作，对应约 3.9 MiB/s（不计合并等）。write 返回耗时不能直接当成介质持久写耗时。</p></div>
  <div className="fsc-lab-quiz"><strong>小问题：只调用 write 成功、尚未确认持久化，能否保证突然断电后读到新版本？</strong><div><button type="button" data-fsc-guess="yes" aria-pressed={guess==='yes'} onClick={()=>{G('yes');F(false)}}>一定能</button><button type="button" data-fsc-guess="no" aria-pressed={guess==='no'} onClick={()=>{G('no');F(false)}}>不能保证</button><button type="button" data-testid="fsc-reveal" disabled={guess===null} onClick={()=>F(true)}>验证</button></div>{feedback&&<p data-testid="fsc-feedback">{guess==='no'?'回答正确。':'还需要理解持久化步骤。'} 后台可能已帮忙写入介质，也可能尚未写入；仅凭 write 成功无法判断断电结果。</p>}</div>
  <details><summary>关键词、简化假设和排查方法</summary><p>页缓存（page cache）是内核缓存的文件数据；脏页（dirty page）表示缓存中尚待写回的改动；writeback 表示向存储提交写入，而 clean 并不等价于掉电持久。在正常文件及设备正确报告刷新完成等前提下，成功 fsync 让相关文件数据及必要的文件状态达到持久化要求。新建文件或重命名还可能需要同步父目录；错误返回、网络文件系统、设备缓存策略与断电保护会影响保证。</p><p>本示例只覆盖一个已存在数据块、同步调用成功、普通缓冲 I/O，不模拟 WAL、日志文件系统、DAX、O_DIRECT、写入重排或部分写。设备易失缓存故意没有自动持久动作，便于观察最坏情形；真实硬件可能提前完成、具备断电保护或延迟写回。</p><p>排查时先只读对比页缓存命中率、脏页积压、设备队列和 I/O 延迟，再联系应用请求时间、fsync 等待和工作负载大小。文件逻辑大小、实际分配容量、数据库表文件、系统页缓存占用和进程 RSS 指标含义不同，不能互相直接推算。无需为此清空生产页缓存。</p><p>参考：<a href="https://man7.org/linux/man-pages/man2/write.2.html">Linux write(2)</a> · <a href="https://man7.org/linux/man-pages/man2/fsync.2.html">Linux fsync(2)</a> · <a href="https://docs.kernel.org/admin-guide/mm/concepts.html">Linux 内存管理概念</a></p></details>
 </section>
}
