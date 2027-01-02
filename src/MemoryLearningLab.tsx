import React,{useState} from 'react'
import './memory-learning-lab.css'
type Operation='read'|'write'
type Outcome='ok'|'handle'|'reject'
type Entry={label:string;frame:number|null;writable:boolean;valid:boolean}
const initialTable=():Entry[]=>[{label:'已驻留 / 读写',frame:2,writable:true,valid:true},{label:'已驻留 / 只读',frame:5,writable:false,valid:true},{label:'合法匿名页 / 尚未分配',frame:null,writable:true,valid:true},{label:'无有效映射区域',frame:null,writable:false,valid:false}]
const hex=(v:number)=>'0x'+v.toString(16).toUpperCase().padStart(2,'0')
const bin=(v:number,n:number)=>v.toString(2).padStart(n,'0')
const judge=(e:Entry,o:Operation):Outcome=>!e.valid||(o==='write'&&!e.writable)?'reject':e.frame===null?'handle':'ok'
const outcomes:Record<Outcome,string>={ok:'直接完成访存',handle:'缺页后由系统处理',reject:'非法访问，不能完成'}
const presets:{title:string;address:number;op:Operation}[]=[{title:'读已驻留页',address:5,op:'read'},{title:'写只读页',address:21,op:'write'},{title:'首次读匿名页',address:38,op:'read'},{title:'访问无映射区',address:52,op:'read'}]
export default function MemoryLearningLab(){
  const [table,T]=useState(initialTable),[address,A]=useState(5),[op,O]=useState<Operation>('read'),[step,S]=useState(0),[prediction,P]=useState<Outcome|null>(null),[original,F]=useState<Outcome|null>(null)
  const vpn=Math.floor(address/16),offset=address%16,e=table[vpn],result=original??judge(e,op),pa=e.frame===null?null:e.frame*16+offset
  const prepare=(v:number,o:Operation)=>{A(v);O(o);S(0);P(null);F(null)}
  const advance=()=>{if(step===2) F(judge(e,op));if(step===3&&result==='handle'){T(old=>old.map((entry,i)=>i===vpn?{...entry,frame:6,label:'已驻留 / 读写'}:entry))}S(s=>Math.min(s+1,4))}
  const titles=['CPU 发起访存','拆分页号与偏移','查找页表项','判定访问结果','继续执行或报告异常']
  const explanation=step===0?'选择一个虚拟地址及操作，预测能否访问；随后逐步验证。':step===1?'虚拟页号决定查哪一项，低 4 位偏移在转换后保持不变。':step===2?'按虚拟页号查教学页表，同时检查映射状态和访问权限。':step===3?result==='ok'?'映射已驻留且权限满足。用物理页框号拼接原偏移。':result==='handle'?'CPU 产生缺页异常；本例合法匿名页还没有物理页，内核可分配清零页框后重试，不必从磁盘读取。':'本例是未映射或无写权限的非法访问；操作系统无法按原请求完成访存，用户进程通常收到信号。':result==='reject'?'本次访问未完成，不生成实际访存的物理地址。':result==='handle'?'内核分配页框并更新映射，指令重试后访问成功。再次选择该地址时可直接转换。':'转换完成，CPU 可以继续访问相应物理位置。'
  return <section className="mem-lab" data-testid="mem-lab" aria-label="虚拟内存地址转换实验">
    <div className="mem-lab-header"><small>操作系统 · 内存基础</small><h3>程序的地址，如何找到真正的内存？</h3><p>一个可操作的小型单级页表模型：虚拟地址 6 位、虚拟空间 64 字节、页大小 16 字节、物理内存 128 字节。</p></div>
    <div className="mem-lab-presets" aria-label="预设访问">{presets.map(p=><button type="button" key={p.title} data-mem-preset={p.address} onClick={()=>prepare(p.address,p.op)}>{p.title}</button>)}</div>
    <div className="mem-lab-controls"><label>虚拟地址（0–63） <input type="number" min={0} max={63} step={1} data-testid="mem-address" value={address} onChange={ev=>prepare(Math.min(63,Math.max(0,Math.trunc(Number(ev.target.value)||0))),op)}/></label><label>访问类型 <select data-testid="mem-op" value={op} onChange={ev=>prepare(address,ev.target.value as Operation)}><option value="read">读</option><option value="write">写</option></select></label><button type="button" data-testid="mem-reset" onClick={()=>{T(initialTable());prepare(5,'read')}}>重置页表</button></div>
    <div className="mem-lab-predict"><strong>先猜结果：</strong>{(Object.keys(outcomes) as Outcome[]).map(k=><button type="button" data-mem-predict={k} aria-pressed={prediction===k} disabled={step>=3} key={k} onClick={()=>P(k)}>{outcomes[k]}</button>)}</div>
    <div className="mem-lab-step"><strong data-testid="mem-step-label">{step+1}/5 · {titles[step]}</strong><button className="mem-lab-primary" type="button" data-testid="mem-next" disabled={step===4} onClick={advance}>{step===3&&result==='handle'?'处理缺页并重试':'推进一步'}</button><button type="button" data-testid="mem-replay" onClick={()=>prepare(address,op)}>重新推演</button></div>
    <div className="mem-lab-pipeline">
      <article className="mem-lab-box"><h4>① CPU 虚拟地址</h4><strong>{hex(address)} = {bin(address,6)}₂</strong><div className="mem-lab-bits"><span>页号 <b>{step>=1?bin(vpn,2):'??'}</b></span><span>偏移 <b>{step>=1?bin(offset,4):'????'}</b></span></div>{step>=1&&<small data-testid="mem-split">VPN {vpn} · offset {offset}</small>}</article>
      <article className="mem-lab-box"><h4>② 该进程的页表</h4><ul className="mem-lab-table">{table.map((entry,i)=><li key={i} data-mem-vpn={i} className={step>=2&&vpn===i?'mem-lab-highlight':''}><b>VPN {i}</b><span>{entry.label}<small>{entry.frame===null?'无驻留页框':'PFN '+entry.frame}</small></span></li>)}</ul></article>
      <article className="mem-lab-box"><h4>③ 物理内存页框</h4><div className="mem-lab-grid">{Array.from({length:8},(_,i)=><span key={i} className={table.some(p=>p.frame===i)?'mem-lab-used':''} data-mem-frame={i} data-active={step>=3&&pa!==null&&result!=='reject'&&e.frame===i?'true':'false'}>帧 {i}<small>{table.some(p=>p.frame===i)?'已映射':i===6?'示例空闲':'其他 / 未展示'}</small></span>)}</div><p data-testid="mem-physical">{step>=3&&result!=='reject'&&pa!==null?'物理地址：'+hex(pa)+' = '+e.frame+' × 16 + '+offset:'实际访存的物理地址：尚未生成'}</p></article>
    </div>
    <div className="mem-lab-feedback" role="status" aria-live="polite" data-testid="mem-status"><strong>{step>=3?outcomes[result]:titles[step]}{step===4&&result==='handle'?' → 重试成功':''}</strong><p>{explanation}</p>{step>=3&&prediction!==null&&<small data-testid="mem-feedback">{prediction===result?'预测正确。':'预测不符；对照当前页表状态与权限。'}</small>}</div>
    <details><summary>真实操作系统和硬件有什么不同？</summary><p>本例不是真实页大小或页表格式。真实系统常采用多级页表和 TLB（地址转换缓存），可能有不同页大小、访问权限和异常处理方式。缺页异常不一定涉及磁盘：按需分配、写时复制等可能仅需要内存操作；这里固定教学页框并省略替换、换出和并发行为。只读场景假定不支持写时复制。</p><p>参考：<a href="https://docs.kernel.org/mm/page_tables.html">Linux 内核页表</a> · <a href="https://docs.kernel.org/admin-guide/mm/concepts.html">内存管理概念</a></p></details>
  </section>
}
