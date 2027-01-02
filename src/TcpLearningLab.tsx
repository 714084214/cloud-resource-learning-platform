import React, {useState} from 'react';
import './tcp-learning-lab.css';

type Route = 'normal' | 'lost-data' | 'lost-ack';
type Event = {title:string; message:string; note:string; phase:string; client:string; server:string; direction:'right'|'left'|'wait'; confirmed:number; received:number; lost?:boolean};
const routes: Record<Route,string> = {normal:'顺利送达','lost-data':'数据段丢失','lost-ack':'确认丢失'};
const quiz = [
  ['1001','还没计入数据的长度；1001 是本段首字节，不是下一字节。'],
  ['1007','1007 是本段最后一个字节；累计确认指向下一个期望的字节。'],
  ['1008','正确。数据占用序号 1001～1007；接收方下一步期望 1008。']
];
function events(route:Route): Event[] {
  const both={client:'ESTABLISHED',server:'ESTABLISHED'};
  const base:Event[]=[
    {title:'等待建立连接',phase:'连接前',message:'客户端尚未发送',note:'本例为一次 TCP 连接。左侧客户端使用临时端口 51024，右侧服务器正在 443 端口监听。这里还没有 HTTP 请求或 TLS 握手。',client:'CLOSED',server:'LISTEN',direction:'wait',confirmed:0,received:0},
    {title:'发起连接：SYN',phase:'握手 1 / 3',message:'SYN · seq=1000',note:'客户端选择自己的初始序号 1000。服务端收到 SYN 并准备应答。SYN 虽然没有应用数据，也占用一个序号。',client:'SYN-SENT',server:'SYN-RECEIVED',direction:'right',confirmed:0,received:0},
    {title:'服务端回应：SYN + ACK',phase:'握手 2 / 3',message:'SYN+ACK · seq=5000 · ack=1001',note:'ack=1001 确认了客户端的 SYN。服务端同时给出自己的初始序号 5000；两个方向各自计数。图中客户端已收到此段并准备发出最后的 ACK。',client:'ESTABLISHED',server:'SYN-RECEIVED',direction:'left',confirmed:0,received:0},
    {title:'确认服务端序号：ACK',phase:'握手 3 / 3',message:'ACK · seq=1001 · ack=5001',note:'服务端收到客户端的确认，双方均进入已建立状态。纯 ACK 不占用序号。TCP 提供字节流；它不会替 HTTPS 完成证书验证或加密。',...both,direction:'right',confirmed:0,received:0}
  ];
  const data=(title:string,note:string,lost=false):Event=>({title,note,phase:'传输数据',message:'数据 · seq=1001 · len=7',...both,direction:'right',confirmed:0,received:lost?0:7,lost});
  const ack=(lost=false):Event=>({title:lost?'确认在途中丢失':'累计确认到达',phase:'接收确认',message:'ACK · ack=1008',note:lost?'服务端已收到全部七个字节，但 ACK 没有抵达客户端。两侧的计数因此不同，不能把“发送端尚未确认”当作“接收端一定没收到”。':'客户端收到 ack=1008，知道序号小于 1008 的字节已被对端 TCP 确认。它不表示应用程序已经读完这些数据或处理成功。',...both,direction:'left',confirmed:lost?0:7,received:7,lost});
  const timeout=(received:number):Event=>({title:'等待确认超时',phase:'超时示例',message:'计时器到期 · 无新报文',note:'本例没有后续段产生足够的重复 ACK，发送端等到重传超时；它只知道尚未获确认，并不知道是数据丢了还是确认丢了。真实实现也可能利用其他丢包恢复机制。',...both,direction:'wait',confirmed:0,received});
  if(route==='lost-data') return [...base,data('发送数据，但途中丢失','此段的七个字节没有到达服务端，接收进度没有变化。',true),timeout(0),data('同一序号重传成功','重发的是同一段字节：起始序号仍然是 1001，而不是新的七个字节。'),ack()];
  if(route==='lost-ack') return [...base,data('数据已到达服务端','服务端接收到七个字节，但发送方尚未收到确认。'),ack(true),timeout(7),data('服务端识别重复字节','客户端重发序号 1001～1007。服务端识别这七个已收字节，接收进度仍是 7，不会把重复数据再交付一次。'),ack()];
  return [...base,data('发送七个字节','把一段七字节载荷放入 TCP 段，从序号 1001 起编号。服务端收到后，下一步期望序号 1008。'),ack()];
}
export default function TcpLearningLab(){
  const [route,setRoute]=useState<Route>('normal'),[step,setStep]=useState(0),[answer,setAnswer]=useState<number|null>(null);
  const frames=events(route), e=frames[step];
  function choose(r:Route){setRoute(r);setStep(0);setAnswer(null)}
  return <section className="tcp-lab" aria-label="TCP 字节旅程" data-testid="tcp-lab">
    <div className="tcp-lab-intro"><span>传输层实验 · TCP</span><h3>七个字节，收到了几次？</h3><p>先看两端如何约定序号，再分别丢掉数据或确认。对比两侧的计数，看清重传为什么不会让应用收到两份。</p></div>
    <div className="tcp-lab-routes" aria-label="选择场景">{(Object.keys(routes) as Route[]).map(k=><button type="button" key={k} data-testid={'tcp-route-'+k} aria-pressed={route===k} onClick={()=>choose(k)}>{routes[k]}</button>)}</div>
    <div className="tcp-lab-board" data-testid="tcp-frame" data-step={step} data-route={route}>
      <div className="tcp-lab-endpoints"><div><strong>客户端</strong><code>192.0.2.10:51024</code><small>{e.client}</small></div><div><strong>服务器</strong><code>198.51.100.20:443</code><small>{e.server}</small></div></div>
      <div aria-hidden="true" className={'tcp-lab-wire tcp-lab-'+e.direction+(e.lost?' tcp-lab-lost':'')}><i key={route+'-'+step}/></div>
      <div className="tcp-lab-caption" aria-live="polite" aria-atomic="true"><span>{e.phase} · {step+1}/{frames.length}</span><h4>{e.title}</h4><code>{e.message}</code>{e.lost&&<b>途中丢失</b>}<p>{e.note}</p></div>
      <div className="tcp-lab-counters">{[['发送方已获确认',e.confirmed],['接收方已收唯一字节',e.received]].map(([name,num],i)=><div key={i}><strong>{name}</strong><output data-testid={i?'tcp-received':'tcp-confirmed'}>{num} / 7 B</output><div aria-hidden="true">{Array.from({length:7},(_,n)=><i key={n} className={n<Number(num)?'tcp-lab-filled':''}/>)}</div></div>)}</div>
    </div>
    <div className="tcp-lab-controls"><button type="button" data-testid="tcp-prev" disabled={!step} onClick={()=>setStep(v=>Math.max(0,v-1))}>上一步</button><button type="button" data-testid="tcp-next" disabled={step===frames.length-1} onClick={()=>setStep(v=>Math.min(frames.length-1,v+1))}>下一步</button><button type="button" data-testid="tcp-reset" onClick={()=>choose(route)}>重置当前场景</button></div>
    <div className="tcp-lab-quiz"><h4>试着预测：七个字节从 seq=1001 开始。全部收到后 ack 是多少？</h4><div>{quiz.map(([value],i)=><button type="button" key={value} data-testid={'tcp-answer-'+value} aria-pressed={answer===i} onClick={()=>setAnswer(i)}>{value}</button>)}</div><p aria-live="polite">{answer===null?'选一个序号，检查你的推理。':quiz[answer][1]}</p></div>
    <details className="tcp-lab-notes"><summary>模型范围与协议依据</summary><p>地址和序号是虚构的。只展示单向七字节数据及其关键字段，不模拟真实 TCP 栈、拥塞控制、延迟确认、断开连接或全部标志位。示例只使用一个已建立的 TCP 连接；若前方代理终止连接，回源会是另一条独立连接。此实验不发送任何网络包。</p><a href="https://www.rfc-editor.org/rfc/rfc9293.html" target="_blank" rel="noreferrer">RFC 9293：TCP 连接与序号</a> · <a href="https://www.rfc-editor.org/rfc/rfc6298.html" target="_blank" rel="noreferrer">RFC 6298：重传计时器</a></details>
  </section>
}
