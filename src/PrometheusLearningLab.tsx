import React,{useState} from 'react';
import './prometheus-learning-lab.css';

type Point={t:number;a:number|null;b:number;g:number|null;up:number};
const intervals=[10,15,20,30] as const;
function points(interval:number,reset:boolean,fail:boolean):Point[]{
 const timestamps=Array.from({length:60/interval+1},(_,i)=>i*interval);
 const missing=timestamps[Math.floor(timestamps.length/2)];
 return timestamps.map(t=>({t,a:fail&&t===missing?null:reset&&t>=30?(t-30)*2:100+t*2,b:60+t*20,g:fail&&t===missing?null:12+((t/10)%3===0?3:-(t%5))+Math.sin(t/10)*3,up:fail&&t===missing?0:1}));
}
function sampleRate(values:{t:number;value:number|null}[]){
 const present=values.filter(p=>p.value!==null) as {t:number;value:number}[];
 if(present.length<2)return null;
 let increase=0,resets=0;
 for(let i=1;i<present.length;i++){const a=present[i-1].value,b=present[i].value;if(b<a){resets++;increase+=b}else increase+=b-a}
 return {increase,resets,seconds:present.at(-1)!.t-present[0].t,rate:increase/(present.at(-1)!.t-present[0].t)};
}
const fmt=(n:number)=>Number.isInteger(n)?String(n):n.toFixed(2);
const stages=[['target','应用/Exporter','暴露指标'],['scrape','Prometheus','定时 GET /metrics'],['db','本地 TSDB','写入时间和值'],['query','PromQL','过滤与计算'],['grafana','Grafana','展示查询结果']] as const;
export default function PrometheusLearningLab(){
 const [interval,I]=useState<number>(10),[reset,R]=useState(false),[fail,F]=useState(false),[mode,M]=useState<'counter'|'gauge'>('counter'),[extra,E]=useState(false),[stage,S]=useState(0),[quiz,Q]=useState<string|null>(null);
 const rows=points(interval,reset,fail),a=sampleRate(rows.map(p=>({t:p.t,value:p.a}))),b=sampleRate(rows.map(p=>({t:p.t,value:p.b}))),combined=sampleRate(rows.map(p=>({t:p.t,value:p.a===null?null:p.a+p.b})));
 const maxY=mode==='counter'?Math.max(150,...rows.map(p=>p.a??0)):20,values=rows.map(p=>({t:p.t,y:mode==='counter'?p.a:p.g}));
 const x=(t:number)=>39+t/60*286,y=(n:number)=>131-n/maxY*107;
 const segments=values.flatMap((p,i)=>i===0||p.y===null||values[i-1].y===null?[]:[[values[i-1],p]]);
 const series=2*3*2*(extra?1000:1),perMin=series*60/interval;
 function resetAll(){I(10);R(false);F(false);M('counter');E(false);S(0);Q(null)}
 const stepsDetail=[
 '应用埋点或 Exporter 把指标转换成可被采集的格式，通过 /metrics 暴露；Exporter 不等于时序数据库。',
 'Prometheus 根据目标和采集周期发起 HTTP scrape。成功时生成 up=1，失败时生成 up=0；业务指标本次没有样本。',
 'TSDB 按指标名及完整标签集区分时序，将采集时间和值写入存储；实际包含 WAL、内存 Head 与压缩数据块等环节。',
 'PromQL 从存储读取选中序列，按时间窗口计算 rate 或直接读取 gauge；聚合前先区分标签和指标类型。',
 'Grafana 作为查询客户端读取 Prometheus API 的结果绘图和告警；它不需要替代应用 Exporter 或 TSDB。'
 ];
 return <section className="prom-lab" data-testid="prom-lab" aria-label="Prometheus 时序数据与采样实验">
 <div className="prom-lab-head"><span>监控原理 · 时序、样本、查询</span><h3>Prometheus 怎么从请求计数计算 QPS？</h3><p>用虚构的订单服务学习 /metrics 抓取、标签身份、样本和查询。这里不执行真实 PromQL、不访问任何真实服务。</p></div>
 <div className="prom-lab-pipeline" aria-label="采集与查询组件">{stages.map(([id,name,caption],i)=><button key={id} type="button" data-testid={'prom-stage-'+id} aria-pressed={stage===i} onClick={()=>S(i)}><strong>{name}</strong><small>{caption}</small></button>)}</div>
 <p className="prom-lab-explain" aria-live="polite">{stepsDetail[stage]}</p>
 <div className="prom-lab-controls"><div><button type="button" data-testid="prom-mode-counter" aria-pressed={mode==='counter'} onClick={()=>M('counter')}>Counter 请求总数</button><button type="button" data-testid="prom-mode-gauge" aria-pressed={mode==='gauge'} onClick={()=>M('gauge')}>Gauge 活跃连接</button></div><div aria-label="采样周期">{intervals.map(v=><button type="button" key={v} data-testid={'prom-interval-'+v} aria-pressed={interval===v} onClick={()=>I(v)}>{v}s 采集</button>)}</div><div><label><input type="checkbox" checked={reset} data-testid="prom-counter-reset" onChange={e=>R(e.target.checked)}/> t=30s 进程重启，Counter 归零</label><label><input type="checkbox" checked={fail} data-testid="prom-scrape-fail" onChange={e=>F(e.target.checked)}/> 中间一次 scrape 失败</label></div><button type="button" data-testid="prom-reset" onClick={resetAll}>全部重置</button></div>
 <div className="prom-lab-card">
 <strong>{mode==='counter'?'http_requests_total':'active_connections'}&#123;instance="a",route="/orders",method="GET"&#125;</strong>
 <p>指标名 + 完整标签集合构成时序身份；标签值不同就是另一条时序。下面只绘制这一条示例时序。</p>
 <svg viewBox="0 0 345 160" role="img" aria-label="实例 A 时间序列图：横坐标秒，纵坐标为当前所选指标值">
 {[0,.5,1].map(t=><g key={t}><line x1="39" y1={y(t*maxY)} x2="325" y2={y(t*maxY)} stroke="#d4e2eb" strokeDasharray="3 4"/><text x="33" y={y(t*maxY)+4} textAnchor="end" fontSize="10" fill="#547285">{fmt(t*maxY)}</text></g>)}
 {[0,20,40,60].map(t=><text key={t} x={x(t)} y="148" textAnchor="middle" fill="#476779" fontSize="10">{t}s</text>)}
 {reset&&mode==='counter'&&<g><line x1={x(30)} x2={x(30)} y1="15" y2="131" stroke="#ad5032" strokeDasharray="4 3"/><text x={x(30)} y="11" textAnchor="middle" fill="#9e482d" fontSize="10">重启</text></g>}
 {segments.map(([p,q],i)=><line key={i} x1={x(p.t)} x2={x(q.t)} y1={y(p.y!)} y2={y(q.y!)} stroke="#21769d" strokeWidth="2.5"/>)}
 {values.map(p=>p.y===null?<g key={p.t}><path d={`M${x(p.t)-4},123 l8,8 m-8,0 l8,-8`} stroke="#b13740" strokeWidth="2"/><text x={x(p.t)} y="118" textAnchor="middle" fontSize="10" fill="#a13342">无样本</text></g>:<circle key={p.t} cx={x(p.t)} cy={y(p.y)} r="3.8" fill="#087b72" stroke="#fff" strokeWidth="1"/>)}
 </svg><p>折断线表示该次采集没有业务样本；不是指标值 0。纵轴单位：{mode==='counter'?'累计请求数（次）':'活跃连接（个）'}。</p>
 <div className="prom-lab-samples" role="table" aria-label="示意样本表"><div role="row"><span role="columnheader">时间</span><span role="columnheader">{mode==='counter'?'累计请求':'活跃连接'}</span><span role="columnheader">up</span></div>{rows.map(p=><div role="row" key={p.t} data-testid={'prom-sample-'+p.t}><span role="cell">t={p.t}s</span><span role="cell">{(mode==='counter'?p.a:p.g)===null?'无样本':fmt((mode==='counter'?p.a:p.g)!)}</span><span role="cell" data-up={p.up}>{p.up}</span></div>)}</div>
 <p>up 仅表征这次采集成功与否，不等同于应用业务可用性；业务指标缺样需先检查目标、抓取错误与网络连通性。</p></div>
 <div className="prom-lab-grid"><section className="prom-lab-card"><h4>窗口计算与指标单位</h4>{mode==='counter'?<><code>rate(http_requests_total[1m])</code><p>以下是教学近似：相邻已观测样本递增时取差值；下降时视作归零重启，计入新值。将增量除以首末观测间秒数。真实 PromQL rate 还有区间边界、外推及其他规则，不能用下面的手算精确替代。</p><div className="prom-lab-kpis"><div><span>观测增量</span><strong data-testid="prom-increase">{a?fmt(a.increase)+' 次':'不足样本'}</strong></div><div><span>观测重置</span><strong data-testid="prom-resets">{a?.resets??0} 次</strong></div><div><span>首末间隔</span><strong>{a?.seconds??0} 秒</strong></div><div><span>近似每秒请求</span><strong data-testid="prom-rate">{a?fmt(a.rate)+' 次/s':'无法计算'}</strong></div></div><p>重启发生在两次采样之间时，重启前未采到的增量无法从新值恢复。缺样也可能掩盖重启，不应把当前近似当作完整请求日志。</p><h4>两实例的错误聚合</h4><code>sum(rate(http_requests_total[1m]))</code><p>先分别识别 A 和 B 的重置，再合计速率。B 始终增长 20 次/s；若先加总原始 counter，A 的归零可能被 B 的增长掩盖。</p><div className="prom-lab-kpis"><div><span>先求速率，再求和</span><strong data-testid="prom-sum-correct">{a&&b?fmt(a.rate+b.rate)+' 次/s':'不足样本'}</strong></div><div><span>错误：先求和，再近似速率</span><strong data-testid="prom-sum-wrong">{combined?fmt(combined.rate)+' 次/s':'不足样本'}</strong></div></div></>:<><code>active_connections</code><p>Gauge 是当前值，可以自由升降，不应按 Counter 规则识别其下降为重置。查看当前样本或用 avg_over_time、max_over_time 等观察窗口；采集失败另行分析。</p><div className="prom-lab-kpis"><div><span>最后有效值</span><strong data-testid="prom-gauge">{fmt(rows.filter(p=>p.g!==null).at(-1)!.g!)} 个</strong></div><div><span>观测样本数</span><strong>{rows.filter(p=>p.g!==null).length} 个</strong></div></div></>}</section>
 <section className="prom-lab-card"><h4>标签基数 · 为什么时序会爆炸？</h4><p>假设两个实例、三个业务路由、两种 HTTP 方法的每一种组合都存在。选中下面的高基数标签看看。</p><label className="prom-lab-cardinality"><input type="checkbox" checked={extra} data-testid="prom-cardinality" onChange={e=>E(e.target.checked)}/> 为每个系列增加 1000 个不同的 request_id</label><div className="prom-lab-equation"><span>实例 2</span> × <span>路由 3</span> × <span>方法 2</span>{extra?' × ':''}{extra&&<span>请求 ID 1000</span>} = <strong data-testid="prom-series">{series.toLocaleString('en-US')} 条</strong></div><div className="prom-lab-kpis"><div><span>活跃时序</span><strong>{series.toLocaleString('en-US')}</strong></div><div><span>理论样本 / 分钟</span><strong data-testid="prom-per-minute">{perMin.toLocaleString('en-US')}</strong></div></div><p>实际只有出现的标签组合才创建时序；此处假设所有系列每次采集都有样本，失败会降低实际写入量。缩短抓取间隔增加写入速率；高基数会增加存储、内存与查询压力。不要把不受控的 request_id、用户 ID 等塞入通用指标标签，应通过日志或追踪等查单次请求。</p></section></div>
 <section className="prom-lab-quiz"><h4>思考：抓取失败，业务 Counter 在这一时刻应当记录什么？</h4><div>{[['zero','0'],['missing','没有该次业务样本'],['previous','自动复制上一次值']].map(([id,label])=><button type="button" key={id} data-testid={'prom-quiz-'+id} aria-pressed={quiz===id} onClick={()=>Q(id)}>{label}</button>)}</div><p data-testid="prom-feedback" aria-live="polite">{quiz===null?'请选择。':quiz==='missing'?'正确：up=0 提供采集失败证据，但业务指标没有本次采集值。':'不能将未知值填成 0 或复制旧值；这会误导告警和速率计算。'}</p></section>
 <details className="prom-lab-note"><summary>官方依据与模型边界</summary><p>本实验用合成采样点直接演算，不实现完整 PromQL、staleness、WAL 或 TSDB 压缩。Prometheus 采集状态与应用 HTTP 错误率不同；Grafana 只是一种可选展示方式。</p><a href="https://prometheus.io/docs/concepts/data_model/" target="_blank" rel="noreferrer">数据模型</a> · <a href="https://prometheus.io/docs/tutorials/understanding_metric_types/" target="_blank" rel="noreferrer">指标类型</a> · <a href="https://prometheus.io/docs/prometheus/latest/querying/functions/" target="_blank" rel="noreferrer">PromQL rate</a> · <a href="https://prometheus.io/docs/concepts/jobs_instances/" target="_blank" rel="noreferrer">up 指标</a> · <a href="https://prometheus.io/docs/practices/the_zen/" target="_blank" rel="noreferrer">Cardinality</a></details>
 </section>
}
