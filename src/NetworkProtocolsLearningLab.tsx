import { useState } from 'react'
import './network-protocols-learning-lab.css'

type Mode='local'|'remote'|'no-dhcp'|'no-arp'|'http-fail'
type Step={id:string;title:string;detail:string;lease:boolean;cache:string;ping:string;http:string;flow:string}
const scenarios:Record<Mode,string>={local:'访问同网段主机',remote:'访问跨网段网站','no-dhcp':'DHCP 未回应','no-arp':'网关 ARP 未回应','http-fail':'Ping 通但 HTTP 失败'}
const local=(m:Mode)=>m==='local'
const destination=(m:Mode)=>local(m)?'192.0.2.50':'198.51.100.80'
const nextHop=(m:Mode)=>local(m)?destination(m):'192.0.2.1'
const mac=(m:Mode)=>local(m)?'02:00:00:00:00:50':'02:00:00:00:00:01'
function steps(mode:Mode,warm:boolean):Step[]{
  const list:Step[]=[]
  let current={lease:false,cache:'未解析',ping:'未测试',http:'未测试'}
  const add=(id:string,title:string,detail:string,flow:string,patch:Partial<typeof current>={})=>{current={...current,...patch};list.push({id,title,detail,flow,...current})}
  add('start','刚接入网络','本课初次接入没有可用 IPv4 租约。若选择复用环境，则假设地址租约和目标下一跳 ARP 缓存仍有效。','客户端等待')
  if(warm&&mode!=='no-dhcp'){
    add('warm','租约和 ARP 缓存命中','仍有有效地址租约与下一跳 MAC 映射，不重新执行完整 DORA 或 ARP 查询。','本地读取配置/缓存',{lease:true,cache:mode==='no-arp'?'已失效':nextHop(mode)+' → '+mac(mode)})
  } else{
    add('discover','DHCP Discover','客户端广播寻找地址配置服务。初次配置通常使用 DHCP（UDP 68 → 67）。','客户端 → DHCP 服务')
    if(mode==='no-dhcp'){add('dhcp-fail','DHCP 无 Offer','在此简化模型中客户端等待响应，未获得有效租约。先检查 DHCP 服务可达性/地址池/中继配置；不能断定 HTTP 或 DNS 有故障。','等待超时');return list}
    add('offer','DHCP Offer','DHCP 服务提出可租用的 IPv4 地址及选项示例。','DHCP 服务 → 客户端')
    add('request','DHCP Request','客户端选择所获地址，发出请求。','客户端 → DHCP 服务')
    add('ack','DHCP ACK','本例服务确认租约：192.0.2.10/24，默认网关 192.0.2.1，租期 1 小时。真实续租不必重新完成 DORA。','DHCP 服务 → 客户端',{lease:true})
  }
  add('route','判断目标是否同网段','目标 '+destination(mode)+'。'+(local(mode)?'同一 /24：下一跳是目标主机本身。':'不同 /24：包的目的 IP 仍是远端，下一跳是默认网关 192.0.2.1。'),'本地路由查找')
  if(!warm||mode==='no-arp'){
    add('arp-query','ARP 查询下一跳 MAC','客户端在本地链路询问 '+nextHop(mode)+' 对应的 MAC。不是查询远端网站的 MAC。','客户端 → 本地链路广播')
    if(mode==='no-arp'){add('arp-fail','ARP 未获应答','租约仍有效，但本例无法得到下一跳链路地址，不能发出所需的单播以太网帧。先核对链路/VLAN/网关地址，不推断网站已宕机。','等待超时',{cache:'无有效映射'});return list}
    add('arp-reply','ARP 应答与缓存','收到下一跳 MAC，缓存映射供后续帧复用。IPv6 使用 NDP 邻居发现而非 ARP。','下一跳 → 客户端',{cache:nextHop(mode)+' → '+mac(mode)})
  }else add('arp-cached','直接复用邻居映射','下一跳 ARP 缓存仍有效，本次无须再次广播。','读取 ARP 缓存')
  add('echo','ICMP Echo Request','IP 目的地仍为 '+destination(mode)+'，链路目的 MAC 为 '+mac(mode)+'。跨网段时路由器转发到下一跳，并按规则递减 IPv4 TTL。','客户端 → 目标 IP',{ping:'等待应答'})
  add('echo-reply','ICMP Echo Reply','示例目标成功回 Echo Reply，仅表示此时此 ICMP 路径得到响应，不保证 TCP 端口或 HTTP 服务可用。','目标 IP → 客户端',{ping:'成功'})
  if(mode==='http-fail'){add('http-fail','HTTP 连接失败','本例目标 TCP 端口未监听，客户端收到连接拒绝。先检查监听端口、访问策略和应用日志；Ping 成功不能证明服务健康。','TCP 连接被拒绝',{http:'失败 · 无监听'});return list}
  add('http','HTTP 请求可达','本例用 TCP 建立连接后交换 HTTP 请求和响应；TCP 提供有序可靠字节流，UDP 保留数据报边界，应用可在 UDP 上实现可靠性（如 QUIC）。','客户端 ↔ Web 服务',{http:'成功'})
  return list
}
export default function NetworkProtocolsLearningLab(){
  const [mode,M]=useState<Mode>('remote'),[warm,W]=useState(false),[index,I]=useState(0),[guess,G]=useState<number|null>(null)
  const items=steps(mode,warm),s=items[index],last=index===items.length-1
  function reset(){M('remote');W(false);I(0);G(null)}
  return <section className="netproto-lab" data-testid="netproto-lab" aria-labelledby="netproto-title"><div className="netproto-lab-head"><small>网络协议 · 本地接入与连通性</small><h2 id="netproto-title">从获得 IP 到访问网站：DHCP、ARP、ICMP 谁负责哪一步？</h2><p>选择同网段或跨网段访问，逐步看地址租约、下一跳 MAC 和应用连接的变化。所有地址与状态均为教学模拟，不发送真实网络请求。</p></div>
    <div className="netproto-lab-controls" role="group" aria-label="场景">{(Object.keys(scenarios) as Mode[]).map(m=><button type="button" data-netproto-mode={m} key={m} aria-pressed={mode===m} onClick={()=>{M(m);I(0);if(m==='no-dhcp'||m==='no-arp')W(false)}}>{scenarios[m]}</button>)}</div>
    <div className="netproto-lab-controls"><button type="button" data-testid="netproto-warm" disabled={mode==='no-dhcp'||mode==='no-arp'} aria-pressed={warm&&mode!=='no-dhcp'&&mode!=='no-arp'} onClick={()=>{W(!warm);I(0)}}>{warm?'当前设置：复用租约与缓存':'当前设置：首次接入（冷启动）'}</button><button type="button" onClick={reset} data-testid="netproto-reset">重置</button></div>
    <div className="netproto-lab-topology" aria-label="示意网络"><div><b>客户端</b><span>{s.lease?'192.0.2.10/24':'暂无地址租约'}</span></div><div><b>本地网段及网关</b><span>192.0.2.0/24 · 网关 192.0.2.1</span></div><div><b>{local(mode)?'同网段目标':'远端服务'}</b><span>{destination(mode)}</span></div></div>
    <div className="netproto-lab-status"><div>地址租约<strong data-testid="netproto-lease">{s.lease?'有效 · 192.0.2.10/24':'未获得'}</strong></div><div>下一跳 IP<strong data-testid="netproto-next-hop">{s.lease?nextHop(mode):'未确定'}</strong></div><div>ARP 映射<strong data-testid="netproto-cache">{s.cache}</strong></div><div>Ping<strong data-testid="netproto-ping">{s.ping}</strong></div><div>HTTP<strong data-testid="netproto-http">{s.http}</strong></div></div>
    <div className="netproto-lab-step" role="status" data-testid="netproto-step" data-step={s.id}><small>第 {index+1} / {items.length} 步</small><h3>{s.title}</h3><b>{s.flow}</b><p>{s.detail}</p></div>
    <div className="netproto-lab-controls"><button type="button" data-testid="netproto-back" onClick={()=>I(index-1)} disabled={index===0}>上一步</button><button type="button" data-testid="netproto-next" disabled={last} onClick={()=>I(index+1)}>{last?'已到最终结果':'下一步'}</button><button type="button" onClick={()=>I(0)}>回到第一步</button></div>
    <details><summary>详细原理与关键词</summary><p><b>DHCP 租约</b>：有时限的地址配置。DORA 是首次分配中常见的四段交互；地址也可静态配置。<b>ARP</b>：本地 IPv4 链路上的地址解析，缓存有时效。下一跳是路由决策结果，跨网段数据帧通常发向网关，路由器逐跳重写链路层信息。IPv6 地址解析由 NDP 负责。<b>ICMP</b>：IP 协议的控制与诊断消息，包括 Echo 和 Time Exceeded 等。丢包、ACL 或禁 Ping 也可能让 Ping 失败，不必然是主机离线。<b>TTL</b>：IPv4 路由转发通常逐跳减一，耗尽时丢弃并可能回 ICMP 超时。<b>TCP/UDP</b>：传输层两类协议，HTTP 可能使用基于 UDP 的 QUIC，也可能基于 TCP。</p><p>官方标准：<a href="https://www.rfc-editor.org/rfc/rfc2131" target="_blank" rel="noreferrer">DHCP RFC 2131</a> · <a href="https://www.rfc-editor.org/rfc/rfc826" target="_blank" rel="noreferrer">ARP RFC 826</a> · <a href="https://www.rfc-editor.org/rfc/rfc792" target="_blank" rel="noreferrer">ICMP RFC 792</a> · <a href="https://www.rfc-editor.org/rfc/rfc4861" target="_blank" rel="noreferrer">IPv6 NDP RFC 4861</a>。</p></details>
    <details><summary>自测：跨网段时 ARP 谁？</summary><p>本机 192.0.2.10/24，默认网关 192.0.2.1，目标网站 198.51.100.80，ARP 缓存为空。应该查询哪个地址？</p><div className="netproto-lab-controls">{['198.51.100.80','192.0.2.1','192.0.2.10'].map((v,i)=><button type="button" key={v} aria-pressed={guess===i} onClick={()=>G(i)}>{v}</button>)}</div>{guess!==null&&<p role="status">{guess===1?'正确：远端 IP 保留在包头，但本地帧需要下一跳网关的 MAC。':'再试试：ARP 只在本地链路解析邻居，跨网段先走网关。'}</p>}</details>
  </section>
}
