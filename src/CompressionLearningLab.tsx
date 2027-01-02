import React,{useState} from 'react';
import './compression-learning-lab.css';

type Run={value:string,count:number};
function encode(data:string):Run[]{
 const runs:Run[]=[];
 for(const value of data){const last=runs[runs.length-1];if(last?.value===value&&last.count<255)last.count++;else runs.push({value,count:1})}
 return runs;
}
function decode(runs:Run[]):string{return runs.map(r=>r.value.repeat(r.count)).join('')}
const presets=[{label:'连续重复',value:'AAAAAAAABBBBBBBBCCCCCCCC'},{label:'交替重复',value:'ABABABABABABABABABABABAB'},{label:'多样内容',value:'ABCDEFGHIJKLMNOPQRSTUVWX'},{label:'混合内容',value:'AAAAAABCDEFZZZZZGH'}];
const allocated=(bytes:number)=>Math.ceil(bytes/8)*8; // illustrative only: 8-byte allocation unit
export default function CompressionLearningLab(){
 const [data,D]=useState(presets[0].value),[stage,S]=useState(0),[guess,G]=useState<string|null>(null),[fallback,F]=useState(true),[disk,K]=useState<0|1|2>(0);
 const valid=/^[A-Z]{1,32}$/.test(data);
 const rows=valid?encode(data):[],original=valid?data.length:0,raw=original+2,rle=2+rows.length*2,decoded=decode(rows),chosen=fallback&&raw<=rle?raw:rle,storedMode=fallback&&raw<=rle?'原样存储':'RLE';
 const oldSize=allocated(raw),newSize=allocated(chosen),used=disk===0?oldSize:disk===1?oldSize+newSize:newSize,volume=128,ratio=100*(raw-rle)/raw;
 function input(v:string){D(v);S(0);G(null);K(0)}
 function reset(){input(presets[0].value);F(true)}
 function setFallback(v:boolean){F(v);K(0)}
 const correct=rle<raw?'smaller':rle===raw?'equal':'larger';
 return <section className="comp-lab" data-testid="comp-lab" aria-label="数据库压缩与磁盘空间实验">
 <div className="comp-lab-head"><span>数据库存储原理 · 字节工作坊</span><h3>压缩了数据，磁盘一定会变小吗？</h3><p>本实验用游程编码（RLE）模拟一组小数据；它保存连续相同的字节与次数，不是 PostgreSQL 或 InnoDB 的实际页格式。</p></div>
 <div className="comp-lab-presets" aria-label="样例数据">{presets.map((p,i)=><button type="button" key={i} data-testid={'comp-preset-'+i} aria-pressed={data===p.value} onClick={()=>input(p.value)}>{p.label}</button>)}</div>
 <div className="comp-lab-input"><label htmlFor="comp-lab-input">虚构行内容（1～32 个英文字母 A-Z，每字母 1 B）</label><input id="comp-lab-input" data-testid="comp-input" value={data} aria-invalid={!valid} onChange={e=>input(e.target.value.toUpperCase())} maxLength={32}/><button type="button" data-testid="comp-reset" onClick={reset}>重置</button></div>
 {!valid?<p className="comp-lab-error" role="alert">请输入 1～32 个 ASCII 字母，不包含空格、数字或其他字符。</p>:<>
 <div className="comp-lab-board"><div className="comp-lab-question"><strong>先猜：强制 RLE 后，含元数据的大小会怎样？</strong><div>{[['smaller','变小'],['equal','相同'],['larger','变大']].map(([id,label])=><button type="button" key={id} data-testid={'comp-guess-'+id} aria-pressed={guess===id} onClick={()=>G(id)}>{label}</button>)}</div><p data-testid="comp-quiz-feedback" aria-live="polite">{guess===null?'先预测，再展开编码。':guess===correct?'正确！看下面的字节数验证。':'结果取决于连续相同字节的数量，不只是数据里有哪些字符。'}</p></div>
 <div className="comp-lab-tabs">{['1 · 原始值','2 · 编码','3 · 解码'].map((label,i)=><button type="button" key={i} data-testid={'comp-stage-'+i} aria-pressed={stage===i} onClick={()=>S(i)}>{label}</button>)}</div>
 <div className="comp-lab-visual"><strong>原值 · {original} B 逻辑载荷</strong><div className="comp-lab-bytes">{[...data].map((c,i)=><span key={i}>{c}</span>)}</div>
 {stage>=1&&<div data-testid="comp-encoded"><strong>编码 · {rows.length} 个 RLE 对</strong><p>头 2 B（模式 1 B ＋ 原长度 1 B），每个对为字符 1 B ＋ 次数 1 B。</p><div className="comp-lab-bytes"><span className="comp-lab-header">R</span><span className="comp-lab-header">{original}</span>{rows.map((r,i)=><div className="comp-lab-run" key={i}><span>{r.value}</span><span>{r.count}</span></div>)}</div></div>}
 {stage===2&&<div data-testid="comp-decoded"><strong>按次数恢复原值</strong><p className="comp-lab-decoded">{decoded}</p><p>{decoded===data?'✓ 逐字节一致，演示了无损压缩。':'内容不一致。'}</p></div>}</div>
 <div className="comp-lab-kpis">
 <div><span>逻辑行内容</span><strong data-testid="comp-logical">{original} B</strong></div>
 <div><span>原样表示（含头）</span><strong data-testid="comp-raw">{raw} B</strong></div>
 <div><span>强制 RLE（含头）</span><strong data-testid="comp-rle">{rle} B</strong></div>
 <div><span>RLE 相对原样节省</span><strong data-testid="comp-ratio">{ratio.toFixed(1)}%</strong></div></div>
 <div className="comp-lab-bars">{[['原样',raw],['强制 RLE',rle]].map(([label,num])=><div key={label}><span>{label}</span><div className="comp-lab-track"><i style={{width:(100*Number(num)/Math.max(raw,rle))+'%'}}/></div><b>{num} B</b></div>)}</div><p>连续相同字节越多，RLE 通常越省。交替 A/B 虽然重复出现，却不是长连续游程；RLE 反而增加元数据。算法、数据顺序和块大小都会影响收益。</p>
 </div>
 <section className="comp-lab-disk"><h4>磁盘分配与重写，不是压缩率的同义词</h4><label className="comp-lab-check"><input type="checkbox" data-testid="comp-fallback" checked={fallback} onChange={e=>setFallback(e.target.checked)}/> 如果压缩不划算，采用原样表示（教学策略）</label><p>选用 {storedMode}，文件逻辑字节 {chosen} B。为了看懂取整，假设虚拟文件系统每次分配 8 B，卷容量 128 B，除此之外没有任何文件。真实文件系统的分配粒度、稀疏文件、页头与索引并非这些值。</p>
 <div className="comp-lab-tabs" aria-label="文件重写阶段">{['旧文件仍保留','创建新文件副本','完成并释放旧文件'].map((label,i)=><button type="button" key={i} data-testid={'comp-disk-'+i} aria-pressed={disk===i} onClick={()=>K(i as 0|1|2)}>{label}</button>)}</div>
 <div className="comp-lab-diskbar" aria-label="虚构卷分配">{Array.from({length:16},(_,i)=>{const old=disk!==2&&i<oldSize/8;const neu=disk===2?i<newSize/8:disk===1&&i>=oldSize/8&&i<(oldSize+newSize)/8;return <span aria-hidden="true" className={old?'comp-lab-old':neu?'comp-lab-new':'comp-lab-free'} key={i}/>} )}</div>
 <div className="comp-lab-legend"><span>■ 旧文件</span><span>■ 新文件</span><span>□ 空闲（每块 8B）</span></div>
 <div className="comp-lab-kpis"><div><span>旧文件分配</span><strong>{oldSize} B</strong></div><div><span>新文件分配</span><strong>{newSize} B</strong></div><div><span>当前已占用</span><strong data-testid="comp-used">{used} B</strong></div><div><span>当前空闲</span><strong data-testid="comp-free">{volume-used} B</strong></div></div>
 <p>{disk===0?'未重写：改变编码设置不保证旧文件立刻缩小。':disk===1?'新旧副本暂时共存，所以可能反而占用更多磁盘空间。实际重建还可能需要额外索引、日志、排序临时空间等。':'旧文件释放后，只剩新文件；若选用算法不能降低存储大小，分配空间可能不变甚至增大。'} 此模型不代表执行任何数据库命令。</p></section>
 <div className="comp-lab-engine"><h4>真实引擎怎么做？</h4><p><strong>PostgreSQL：</strong>TOAST 对符合条件的变长列压缩或外置存储，不是整个普通 heap 页统一执行 RLE。VACUUM FULL 通过重写回收表空间，常需额外空间与强锁；不能用它保证特定数据一定获得某压缩率。</p><p><strong>MySQL/InnoDB：</strong>表压缩与页压缩是不同功能，支持与行为随版本、表空间、文件系统而变化。压缩可以减少磁盘传输，却也可能引入 CPU 解压缩/重压缩成本；需结合读写压测、页利用率、延迟、CPU 和实际分配空间判断。</p><p><strong>逻辑数据 ≠ 文件长度 ≠ 文件系统分配大小 ≠ 磁盘空闲：</strong>它们分别关注值内容、文件地址范围、已分配磁盘块与整个卷未分配空间。稀疏文件与其他文件增长尤其会造成差异。</p><details className="comp-lab-note"><summary>原理来源与范围</summary><p>演示 RLE 的模式头、计数限制和文件分配均为原创简化模型，不映射任何引擎的真实物理格式。</p><a href="https://www.postgresql.org/docs/current/storage-toast.html" target="_blank" rel="noreferrer">PostgreSQL TOAST</a> · <a href="https://www.postgresql.org/docs/current/sql-vacuum.html" target="_blank" rel="noreferrer">PostgreSQL VACUUM</a> · <a href="https://dev.mysql.com/doc/refman/8.4/en/innodb-compression.html" target="_blank" rel="noreferrer">MySQL 8.4 表与页压缩</a></details></div>
 </>}
 </section>
}
