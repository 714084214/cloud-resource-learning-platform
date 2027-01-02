import { useReducer } from 'react'
import './queue-learning-lab.css'

type Msg = { id: number; attempt: number }
type Sim = { next: number; ready: Msg[]; work: Msg | null; written: boolean; ack: number; writes: number; seen: number[]; retries: number; dead: Msg[]; dedup: boolean; note: string; history: string[] }
type Action = 'one' | 'burst' | 'take' | 'write' | 'ack' | 'fail' | 'disconnect' | 'toggle' | 'reset'
const initial = (): Sim => ({ next: 2, ready: [{ id: 1, attempt: 0 }], work: null, written: false, ack: 0, writes: 0, seen: [], retries: 0, dead: [], dedup: true, note: '订单 #1 已入队。先投递给消费者，再写入业务结果。', history: [] })
const record = (s: Sim, patch: Partial<Sim>, note: string): Sim => ({ ...s, ...patch, note, history: [note, ...s.history].slice(0, 4) })

function transition(s: Sim, action: Action): Sim {
  const m = s.work
  if (action === 'reset') return initial()
  if (action === 'toggle') return record(s, { dedup: !s.dedup }, s.dedup ? '关闭去重检查。同一订单再处理时可能再次产生业务结果。' : '开启去重检查。相同订单 ID 只会产生一次业务结果。')
  if (action === 'one' || action === 'burst') {
    const count = Math.min(action === 'one' ? 1 : 3, 24 - s.ready.length - (m ? 1 : 0))
    if (count <= 0) return s
    const incoming = Array.from({ length: count }, (_, i) => ({ id: s.next + i, attempt: 0 }))
    return record(s, { ready: [...s.ready, ...incoming], next: s.next + count }, '生产者新增 ' + count + ' 条不同订单。到达快于处理时，待投递队列会增长。')
  }
  if (action === 'take') {
    if (m || !s.ready.length) return s
    const [first, ...rest] = s.ready
    return record(s, { ready: rest, work: { ...first, attempt: first.attempt + 1 }, written: false }, '订单 #' + first.id + ' 第 ' + (first.attempt + 1) + ' 次投递，移入未确认区。业务还未执行。')
  }
  if (!m) return s
  if (action === 'write' && !s.written) {
    const skip = s.dedup && s.seen.includes(m.id)
    return record(s, { written: true, writes: s.writes + (skip ? 0 : 1), seen: s.seen.includes(m.id) ? s.seen : [...s.seen, m.id] }, skip ? '检测到已提交的订单 #' + m.id + '，跳过重复写入；这次投递仍需要 ACK。' : '订单 #' + m.id + ' 的业务结果已写入，但 Broker 还没有收到消费者确认。')
  }
  if (action === 'ack' && s.written) return record(s, { ack: s.ack + 1, work: null, written: false }, 'Broker 已收到消费 ACK，订单 #' + m.id + ' 从未确认区移除。')
  if ((action === 'fail' && !s.written) || (action === 'disconnect' && s.written)) {
    const terminal = m.attempt >= 3
    const why = action === 'fail' ? '写入前失败，消费者返回 NACK。' : '业务已提交，但在 ACK 到达前断线；已写入的业务结果不会撤销。'
    return record(s, { work: null, written: false, ready: terminal ? s.ready : [m, ...s.ready], dead: terminal ? [...s.dead, m] : s.dead, retries: s.retries + (terminal ? 0 : 1) }, why + (terminal ? '本例配置最多投递三次，现转入死信队列等待排查。' : '本例把同一 ID 放回队首，等下一次投递。'))
  }
  return s
}

export default function QueueLearningLab() {
  const [s, act] = useReducer(transition, undefined, initial)
  const m = s.work
  const full = s.ready.length + (m ? 1 : 0) >= 24
  return <section className="mq-lab" aria-label="消息队列交互实验" data-testid="mq-lab">
    <div className="mq-lab-head"><small>消息中间件 · 至少一次投递</small><h2>消息处理好了，为什么还会收到第二次？</h2><p>以订单结果写入为例，亲手把「业务提交」和「消费确认」分开。先投递、写入，再试试 ACK 前断线。</p></div>
    <div className="mq-lab-top"><button type="button" data-testid="mq-dedup" aria-pressed={s.dedup} onClick={() => act('toggle')}>幂等检查：{s.dedup ? '开启' : '关闭'}</button><button type="button" data-testid="mq-reset" onClick={() => act('reset')}>重置实验</button></div>
    <div className="mq-lab-path">
      <div className="mq-lab-stage mq-lab-source"><small>01 · PRODUCER</small><h3>生产者</h3><p>每个新订单有独立 ID，重试沿用原 ID。</p><button type="button" disabled={full} onClick={() => act('one')}>发送 1 条</button><button type="button" disabled={full} onClick={() => act('burst')}>突发发送 3 条</button></div>
      <div className="mq-lab-stage mq-lab-broker"><small>02 · BROKER</small><h3>待投递 <b data-testid="mq-backlog">{s.ready.length}</b></h3><div className="mq-lab-strip">{s.ready.slice(0, 5).map(x => <span key={x.id}>#{x.id}</span>)}{s.ready.length > 5 && <span>+{s.ready.length - 5}</span>}{!s.ready.length && '队列为空'}</div><p>队首在左。待投递数不包含已投递但未确认的消息。</p><button type="button" data-testid="mq-take" disabled={!s.ready.length || !!m} onClick={() => act('take')}>投递队首</button></div>
      <div className="mq-lab-stage mq-lab-consumer"><small>03 · CONSUMER</small><h3>消费者</h3><p>{m ? '#' + m.id + ' · 第 ' + m.attempt + ' 次投递 · ' + (s.written ? '已处理，等确认' : '待处理') : '空闲，等待投递'}</p><button type="button" data-testid="mq-write" disabled={!m || s.written} onClick={() => act('write')}>写入业务结果</button><button type="button" data-testid="mq-ack" disabled={!m || !s.written} onClick={() => act('ack')}>发送 ACK</button></div>
    </div>
    <div className="mq-lab-fault"><strong>如果中途失败</strong><div><button type="button" data-testid="mq-nack" disabled={!m || s.written} onClick={() => act('fail')}>写入前失败（NACK）</button><button type="button" data-testid="mq-lost" disabled={!m || !s.written} onClick={() => act('disconnect')}>ACK 前断线</button></div></div>
    <div className="mq-lab-metrics">
      <div>未确认<strong>{m ? 1 : 0}</strong></div><div>业务写入次数<strong data-testid="mq-writes">{s.writes}</strong></div><div>已消费确认<strong data-testid="mq-confirmed">{s.ack}</strong></div><div>重新排队次数<strong>{s.retries}</strong></div><div>死信条数<strong data-testid="mq-dead">{s.dead.length}</strong></div>
    </div>
    <p role="status" className="mq-lab-note">{s.note}</p>
    <details><summary>重放上一步：确认丢了，写入也丢了吗？</summary><p>没有。关闭幂等检查后，投递 → 写入 → ACK 前断线 → 再投递 → 再写入：同一个订单会写两次。开启幂等检查再做一遍，业务写入只增加一次。生产系统通常需要让去重记录与业务更新处于同一事务或等价的原子机制中。</p></details>
    <details><summary>模型边界与术语</summary><p>这是虚构的单消费者手动确认模型：最多同时 1 条未确认、最多 24 条待处理，第三次失败后转入演示死信队列。队首重排、投递次数和死信策略均为本例约定，不是所有产品的默认值。消费 ACK 不等于生产者收到的发布确认；至少一次也不等于业务只执行一次。</p><p>这里的待投递数不是 Kafka 的 offset lag；Kafka 按分区读取并提交消费位点，协议和留存方式不同。参考 <a href="https://www.rabbitmq.com/docs/confirms" target="_blank" rel="noreferrer">RabbitMQ 确认机制</a>、<a href="https://www.rabbitmq.com/docs/reliability" target="_blank" rel="noreferrer">可靠性指南</a>。</p></details>
    {s.history.length > 0 && <details><summary>最近事件（倒序）</summary><ol>{s.history.map((h, i) => <li key={i}>{h}</li>)}</ol></details>}
  </section>
}
