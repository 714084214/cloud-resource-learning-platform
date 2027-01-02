import React,{useState} from 'react';
import './kafka-learning-lab.css';

type Group='A'|'B';
type Message={key:string;id:number;offset:number};
type Partitions=Message[][];
type Cursor={position:number;committed:number;seen:number[]};
type GroupState={members:number;parts:Cursor[];event:string};
type Model={logs:Partitions;groups:Record<Group,GroupState>;nextId:number;producerEvent:string};
const keys=['A','B','C'];
const limit=12;
function partition(key:string){return Array.from(key).reduce((n,c)=>n+c.charCodeAt(0),0)%3}
function makeGroup(members:number):GroupState{return {members,parts:Array.from({length:3},()=>({position:0,committed:0,seen:[]})),event:'等待消费'}}
function initial():Model{
 const logs:Partitions=[[],[],[]];keys.forEach((key,i)=>logs[partition(key)].push({key,id:i+1,offset:0}));
 return {logs,groups:{A:makeGroup(2),B:makeGroup(1)},nextId:4,producerEvent:'预置三条消息；每个分区从 offset 0 开始'}
}
function produce(m:Model,key:string):Model{const p=partition(key);if(m.logs[p].length>=limit)return m;const logs=m.logs.map((l,i)=>i===p?[...l,{key,id:m.nextId,offset:l.length}]:l);return {...m,logs,nextId:m.nextId+1,producerEvent:`key=${key} → P${p} → offset=${logs[p].length-1}（追加记录 #${m.nextId}）`}}
function patch(m:Model,g:Group,data:GroupState):Model{return {...m,groups:{...m.groups,[g]:data}}}
function consume(m:Model,g:Group,p:number):Model{const group=m.groups[g],cur=group.parts[p],rec=m.logs[p][cur.position];if(!group.members||!rec)return m;const duplicate=cur.seen.includes(rec.offset);return patch(m,g,{...group,parts:group.parts.map((c,i)=>i===p?{...c,position:c.position+1,seen:[...new Set([...c.seen,rec.offset])]}:c),event:`${duplicate?'重复读取':'首次读取'}：P${p} offset=${rec.offset} · key=${rec.key}；下一位置=${cur.position+1}，提交值仍是 ${cur.committed}`})}
function commit(m:Model,g:Group,p:number):Model{const group=m.groups[g],cur=group.parts[p];if(!group.members)return m;return patch(m,g,{...group,parts:group.parts.map((c,i)=>i===p?{...c,committed:c.position}:c),event:`已提交 P${p} 的下一位置 ${cur.position}；日志没有删除`})}
function rebalance(m:Model,g:Group,members:number,reason:string):Model{
 const group=m.groups[g],count=group.parts.reduce((s,c)=>s+c.position-c.committed,0);
 return patch(m,g,{members,parts:group.parts.map(c=>({...c,position:c.committed})),event:`${reason}：模拟全组重新分配；${count} 条未提交读取可能重读，恢复到各分区 committed offset`});
}
const member=(g:Group,n:number,p:number)=>n>0?g+(p%n+1):'无消费者';
export default function KafkaLearningLab(){
 const [m,U]=useState<Model>(initial),[group,G]=useState<Group>('A'),[p,P]=useState(0),[key,K]=useState('B'),[quiz,Q]=useState<string|null>(null);
 const g=m.groups[group],cur=g.parts[p],lag=m.logs.reduce((s,log,i)=>s+log.length-g.parts[i].committed,0),other=group==='A'?'B':'A',otherLag=m.logs.reduce((s,log,i)=>s+log.length-m.groups[other].parts[i].committed,0);
 function reset(){U(initial());G('A');P(0);K('B');Q(null)}
 return <section className="kafka-lab" data-testid="kafka-lab" aria-label="Kafka 分区日志与消费者组实验">
 <div className="kafka-lab-head"><span>消息系统 · 追加日志与游标</span><h3>消费 Kafka 消息后，它为什么还留在日志里？</h3><p>主题 Orders 有三个分区。Producer 追加日志；消费者组根据自身的 offset 进度读取同一份日志。这里无真实 Kafka 集群、事务或网络，仅演示编号连续的小记录。</p></div>
 <div className="kafka-lab-top"><div className="kafka-lab-card"><h4>① Producer · 选择消息键</h4><div className="kafka-lab-controls">{keys.map(k=><button type="button" key={k} data-testid={'kafka-key-'+k} aria-pressed={key===k} onClick={()=>K(k)}>key {k} → P{partition(k)}</button>)}<button type="button" className="kafka-lab-primary" data-testid="kafka-produce" disabled={m.logs[partition(key)].length>=limit} onClick={()=>U(v=>produce(v,key))}>追加一条</button></div><p data-testid="kafka-producer-event" aria-live="polite">{m.producerEvent}</p><p>示例分区公式：ASCII 值之和 mod 3（不是 Kafka 客户端的实际哈希算法）。分区数固定时同键进入同分区；实际生产者还受分区器及配置影响。</p></div>
 <div className="kafka-lab-card"><h4>② Consumer group · 读取进度独立</h4><div className="kafka-lab-controls">{(['A','B'] as Group[]).map(n=><button type="button" key={n} data-testid={'kafka-group-'+n} aria-pressed={group===n} onClick={()=>G(n)}>Group {n}</button>)}<button type="button" data-testid="kafka-reset" onClick={reset}>全部重置</button></div><div className="kafka-lab-kpis"><div><span>当前组 committed lag</span><strong data-testid="kafka-lag">{lag} 条</strong></div><div><span>另一组 {other} lag</span><strong data-testid="kafka-other-lag">{otherLag} 条</strong></div><div><span>组成员</span><strong data-testid="kafka-members">{g.members} 个</strong></div><div><span>闲置成员</span><strong data-testid="kafka-idle">{Math.max(0,g.members-3)} 个</strong></div></div><p>本例 lag = 每分区 log-end offset − committed offset 后求和；无压缩空洞、事务过滤或保留截断。真实系统需注明取值口径，consumer position lag 与 committed lag 不等价。</p></div></div>
 <div className="kafka-lab-log"><h4>③ 主题的分区日志（按 offset 追加）</h4><p>选择分区，再读取或提交。记录颜色代表当前组的进度，不代表消息被删除。</p>
 {m.logs.map((log,i)=>{const c=g.parts[i];return <div className={'kafka-lab-part'+(p===i?' kafka-lab-focus':'')} key={i} data-testid={'kafka-part-'+i}>
 <div className="kafka-lab-part-head"><button type="button" data-testid={'kafka-pick-'+i} aria-pressed={p===i} onClick={()=>P(i)}>Partition {i}</button><span>→ 分配给 <strong data-testid={'kafka-owner-'+i}>{member(group,g.members,i)}</strong></span><span>End: <strong data-testid={'kafka-end-'+i}>{log.length}</strong></span></div>
 <div className="kafka-lab-records">{log.map(rec=><div key={rec.id} data-testid={`kafka-record-${i}-${rec.offset}`} className={rec.offset<c.committed?'kafka-lab-committed':rec.offset<c.position?'kafka-lab-read':'kafka-lab-new'}><small>offset {rec.offset}</small><strong>key {rec.key}</strong><span>#{rec.id}</span></div>)}<div className="kafka-lab-end"><small>下一追加</small><strong>{log.length}</strong></div></div>
 <div className="kafka-lab-offsets"><span>Position: <strong data-testid={'kafka-position-'+i}>{c.position}</strong></span><span>Committed: <strong data-testid={'kafka-committed-'+i}>{c.committed}</strong></span><span>Lag: {log.length-c.committed}</span></div></div>})}
 <div className="kafka-lab-legend"><span>灰绿：已提交</span><span>黄：已读未提交</span><span>蓝：当前位置或之后</span></div></div>
 <div className="kafka-lab-card"><h4>④ 操作当前组 {group} / P{p}</h4><p>在本模型中每次只读取一条并推进 position，视作应用处理完成；提交 committed offset 则单独操作。</p><div className="kafka-lab-controls"><button type="button" data-testid="kafka-consume" disabled={!g.members||cur.position>=m.logs[p].length} onClick={()=>U(v=>consume(v,group,p))}>读一条</button><button type="button" data-testid="kafka-commit" disabled={!g.members||cur.position===cur.committed} onClick={()=>U(v=>commit(v,group,p))}>提交进度</button><button type="button" data-testid="kafka-crash" disabled={!g.members} onClick={()=>U(v=>rebalance(v,group,v.groups[group].members-1,'所属消费者故障'))}>所属消费者宕机</button><button type="button" data-testid="kafka-rebalance" disabled={!g.members} onClick={()=>U(v=>rebalance(v,group,v.groups[group].members,'模拟再均衡'))}>再均衡</button></div>
 <div className="kafka-lab-controls" aria-label="扩缩消费组">{[1,2,3,4].map(n=><button type="button" key={n} data-testid={'kafka-scale-'+n} aria-pressed={g.members===n} onClick={()=>U(v=>v.groups[group].members===n?v:rebalance(v,group,n,'调整组成员'))}>{n} 个消费者</button>)}</div>
 <div className="kafka-lab-event" data-testid="kafka-event" aria-live="polite">{g.event}</div><p>再均衡时本模型假设全组撤销分区并从已提交位置恢复；真实协议可增量交接，故障检测、成员标识、自动/手动提交及重试也受配置影响。组内活动成员对分区的独占分配限制并行度，分区数之外的成员可能闲置。不同组的进度独立。</p></div>
 <section className="kafka-lab-quiz"><h4>练习：offset 0 已读取，但还没有提交，就发生宕机。再启动会怎样？</h4><div className="kafka-lab-controls">{[['gone','日志中删除 offset 0'],['again','可能重新读取 offset 0'],['unique','一定不会重复']].map(([id,label])=><button type="button" key={id} data-testid={'kafka-quiz-'+id} aria-pressed={quiz===id} onClick={()=>Q(id)}>{label}</button>)}</div><p data-testid="kafka-feedback" aria-live="polite">{quiz===null?'先操作，再选择答案。':quiz==='again'?'正确！提交的是下一次读取的位置。未提交的读取在重新从已提交位置开始时可能重复，应用需考虑幂等。':'Kafka 消费并不删除日志；提交时机不当也不能保证 exactly-once。'}</p></section>
 <details className="kafka-lab-note"><summary>术语、限制与官方参考</summary><p><strong>Topic/Partition：</strong>主题分成独立追加日志；单分区内按 offset 顺序读取，跨分区无全局顺序。<strong>offset：</strong>分区内位置，不是全局消息 ID；position 是下一次读取位置，committed 是已保存进度。<strong>Retention：</strong>日志由保留策略、压缩等决定，不会因为某组读完就立即删除。<strong>投递语义：</strong>处理之后提交可实现至少一次设计，但失败会重复处理；严格 exactly-once 需要事务性等额外条件，不是这里默认行为。样本中不模拟 Broker 副本、ISR、高水位、批处理、事务和保留空洞。</p><a href="https://kafka.apache.org/0110/getting-started/introduction/" target="_blank" rel="noreferrer">Kafka 分区与日志概念</a> · <a href="https://kafka.apache.org/42/javadoc/org/apache/kafka/clients/consumer/KafkaConsumer.html" target="_blank" rel="noreferrer">Apache Kafka Consumer API（4.2）</a> · <a href="https://kafka.apache.org/38/javadoc/org/apache/kafka/clients/consumer/ConsumerRebalanceListener.html" target="_blank" rel="noreferrer">再均衡 API（3.8）</a></details>
 </section>
}
