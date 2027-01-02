import React,{useState} from 'react'
import './docker-layers-learning-lab.css'
type Id='A'|'B'
type Upper={kind:'none'}|{kind:'file';value:string}|{kind:'whiteout'}
type Instance={exists:boolean;generation:number;upper:Upper}
type Store={containers:Record<Id,Instance>;volume:string|null}
const BASE='mode=standard'
const fresh=(generation:number):Instance=>({exists:true,generation,upper:{kind:'none'}})
const initial=():Store=>({containers:{A:fresh(1),B:fresh(1)},volume:null})
function readConfig(i:Instance):{source:string;value:string}{if(!i.exists)return{source:'absent',value:'容器不存在'};if(i.upper.kind==='whiteout')return{source:'hidden',value:'未找到（下层被隐藏）'};if(i.upper.kind==='file')return{source:'upper',value:i.upper.value};return{source:'image',value:BASE}}
type Act='write'|'delete'|'remove'|'create'|'volume'
function evolve(store:Store,id:Id,act:Act):Store{
 const i=store.containers[id]
 if(act==='volume')return id==='A'&&i.exists?{...store,volume:'order-demo-42'}:store
 if(act==='create')return i.exists?store:{...store,containers:{...store.containers,[id]:fresh(i.generation+1)}}
 if(!i.exists)return store
 let next:Instance=i
 if(act==='write')next={...i,upper:{kind:'file',value:'mode=debug'}}
 if(act==='delete')next={...i,upper:{kind:'whiteout'}}
 if(act==='remove')next={...i,exists:false,upper:{kind:'none'}}
 return {...store,containers:{...store.containers,[id]:next}}
}
export default function DockerLayersLearningLab(){
 const [st,S]=useState<Store>(initial),[selected,U]=useState<Id>('A'),[note,N]=useState('两个容器使用同一个只读镜像，各自拥有独立的可写层；A 另外挂载了命名卷。'),[guess,G]=useState<'a'|'b'|null>(null),[reveal,R]=useState(false)
 const instance=st.containers[selected],view=readConfig(instance)
 function act(action:Act){
  S(prev=>evolve(prev,selected,action))
  if(action==='write')N(instance.upper.kind==='none'?'首次修改镜像中的文件，本例 overlay 语义把文件复制至上层（copy-up）后写入；下层没变。':instance.upper.kind==='whiteout'?'在可写层重新创建同名文件，覆盖之前的隐藏标记。':'修改容器私有的上层文件，不影响其他容器。')
  if(action==='delete')N('容器视图中删除文件：示例 whiteout 隐藏镜像下层同名文件，镜像和另一个容器不受影响。')
  if(action==='remove')N('移除此容器：其私有可写层一起消失。命名卷独立存在（本例未同时删除卷）。')
  if(action==='create')N('使用原镜像创建新容器，得到全新上层。在 A 的示例创建配置中重新挂载同一个命名卷。')
  if(action==='volume')N('A 将数据写入挂载的命名卷，不经过镜像可写层；删除并重新创建 A 后重新挂载仍可读。')
 }
 const reset=()=>{S(initial());U('A');G(null);R(false);N('已重置教学环境，包括两个容器的示例卷数据。')}
 function card(id:Id){
  const i=st.containers[id],r=readConfig(i)
  return <div className={'docker-lab-container '+(selected===id?'docker-lab-picked':'')} data-docker-container={id} data-exists={i.exists?'yes':'no'}><button type="button" aria-pressed={selected===id} data-docker-select={id} onClick={()=>U(id)}>容器 {id} · 实例 {i.generation}</button>
    <div className="docker-lab-upper" data-docker-upper={id} data-upper-kind={i.upper.kind}><strong>独立可写层（upper）</strong><p>{!i.exists?'已移除':i.upper.kind==='none'?'空':i.upper.kind==='whiteout'?'whiteout：隐藏 config.txt':i.upper.value}</p></div>
    <div className="docker-lab-view"><strong>合并文件视图（merged）</strong><p data-docker-config={id} data-source={r.source}>{r.value}</p><small>{r.source==='image'?'读自只读镜像':r.source==='upper'?'读自本容器上层':r.source==='hidden'?'文件被上层隐藏':'无可读实例'}</small></div>
    <div className="docker-lab-mount" data-docker-volume-view={id}>{id==='A'&&i.exists?'挂载 /data → '+(st.volume??'空卷'):id==='A'?'卷未销毁，容器已移除':'未挂载此卷'}</div>
  </div>
 }
 return <section className="docker-lab" data-testid="docker-layers-lab" aria-label="容器镜像存储层实验">
  <div className="docker-lab-head"><small>容器运行时 · 镜像与存储层</small><h3>为什么改了容器里的文件，镜像还是原来的？</h3><p>模拟常见 Linux OverlayFS 语义：只读镜像层由容器共同使用，而每个容器的可写层独立。镜像 manifest 描述相关配置及有序层的引用；运行时组合文件系统并启动进程。</p></div>
  <div className="docker-lab-image"><h4>① 共用镜像（只读）</h4><div className="docker-lab-manifest">Manifest → 层 1 基础系统 → 层 2 运行环境 → 层 3 应用</div><div className="docker-lab-stack"><div>应用层 · /app/config.txt = <b data-testid="docker-base">{BASE}</b></div><div>运行环境层 · 运行时所需库</div><div>基础系统层 · 用户态文件（不是独立内核）</div></div><small>本示例的 3 层只存一份，A、B 均可读取。</small></div>
  <div className="docker-lab-fork">↓ 同一镜像分别作为 lower 层来源 ↓</div>
  <div className="docker-lab-containers">{card('A')}{card('B')}</div>
  <div className="docker-lab-vol"><strong>② 独立命名卷 orders-data</strong><p data-testid="docker-volume-data">{st.volume??'空卷'}</p><small>此卷只在示例容器 A 创建配置中挂载到 /data；B 未挂载。卷的生命周期独立于单个容器。</small></div>
  <div className="docker-lab-controls"><strong>针对容器 {selected}：</strong><button type="button" data-testid="docker-read" disabled={!instance.exists} onClick={()=>N('读取 /app/config.txt：'+view.value+'；来源：'+(view.source==='image'?'镜像下层':view.source==='upper'?'本容器上层':'隐藏记号'))}>读文件</button><button type="button" data-testid="docker-write" disabled={!instance.exists} onClick={()=>act('write')}>写 config.txt</button><button type="button" data-testid="docker-delete" disabled={!instance.exists||view.source==='hidden'} onClick={()=>act('delete')}>删除文件</button><button type="button" data-testid="docker-write-volume" disabled={!instance.exists||selected!=='A'} onClick={()=>act('volume')}>向命名卷写数据</button><button type="button" data-testid="docker-remove" disabled={!instance.exists} onClick={()=>act('remove')}>移除容器</button><button type="button" data-testid="docker-create" disabled={instance.exists} onClick={()=>act('create')}>重新创建容器</button><button type="button" data-testid="docker-reset" onClick={reset}>重置实验</button></div>
  <div className="docker-lab-note" role="status" aria-live="polite" data-testid="docker-status">{note}</div>
  <div className="docker-lab-quiz"><strong>预测：如果 A 写了上层 config.txt，B 未写入，B 读取什么？</strong><div className="docker-lab-controls"><button type="button" data-docker-guess="a" aria-pressed={guess==='a'} onClick={()=>{G('a');R(false)}}>镜像中原始内容</button><button type="button" data-docker-guess="b" aria-pressed={guess==='b'} onClick={()=>{G('b');R(false)}}>自动同步 A 的上层内容</button><button type="button" data-testid="docker-reveal" disabled={guess===null} onClick={()=>R(true)}>核对</button></div>{reveal&&<p data-testid="docker-feedback">{guess==='a'?'预测正确。':'可写层彼此隔离。'} 共享的是镜像只读层，不是 A 的 upper。</p>}</div>
  <details><summary>关键词、容量指标和真实实现差异</summary><p>镜像构建工具生成镜像内容，容器运行时根据镜像与运行参数创建环境。Docker Engine 可使用 containerd 管理镜像和容器生命周期等能力；具体版本和存储配置决定使用的驱动或 snapshotter。此处 upper/lower/merged、copy-up 和 whiteout 仅是常见 OverlayFS 的教学模型，不等同所有容器系统、存储驱动或 Windows 的行为。</p><p>镜像层可共享，单容器 writable layer size 不能直接等于整机磁盘用量；第一次修改较大的下层文件可能触发复制，增加延迟与空间。监控时可先只读核对镜像及容器层大小、卷占用、宿主文件系统余量和 I/O 延迟。容器停止并重新启动通常保留上层；删除后重新创建则获得新上层。命名卷也可以被显式删除，持久化不等于备份。</p><p>官方参考：<a href="https://docs.docker.com/engine/storage/drivers/">Docker 存储驱动</a> · <a href="https://docs.docker.com/engine/storage/drivers/overlayfs-driver/">OverlayFS 机制</a> · <a href="https://docs.docker.com/engine/storage/volumes/">Volumes</a></p></details>
 </section>
}
