import {learningGlossary} from './learningGlossary';
const termsByResource:Record<string,string[]>={
  user:['dns','seq','tcp-ack'],dns:['dns'],eip:['dns','route'],elb:['seq','tcp-ack','sg'],cdn:['cdn','dns'],waf:['cdn','sg'],
  vpc:['route','sg'],az:['route'],subnet:['route','sg'],route:['route'],sg:['sg'],nat:['route','sg'],igw:['route'],acl:['sg'],firewall:['sg'],
  ecs1:['seq','tcp-ack','sg','vpn-pfn','page-fault','gc-roots','reference-count'],ecs2:['seq','tcp-ack','sg','vpn-pfn','page-fault','gc-roots','reference-count'],nginx:['seq','tcp-ack'],app:['cache','pool','idempotence','mvcc-snapshot','vpn-pfn','execution-plan','gc-roots','reference-count'],
  container:['replica','endpoint'],k8s:['replica','endpoint'],rds:['execution-plan','bplus','clustered','mvcc-snapshot','rc-rr','redo','undo-log','binary-log','inno-purge','wal','slot','vacuum','lossless-compression','pool'],
  redis:['db','bucket','cache','lossless-compression'],mq:['broker','consumer-ack','idempotence'],disk:['wal','vacuum','lossless-compression'],backup:['wal','redo','binary-log','slot','lossless-compression'],obs:['lossless-compression'],file:['lossless-compression'],
  cloudmon:['exporter','pool'],prom:['exporter'],grafana:['exporter'],alerts:['exporter','pool'],logs:['exporter']
};
export const resourceKeywords=(id:string)=>(termsByResource[id]||[]).map(key=>learningGlossary.find(term=>term.id===key)).filter((term):term is typeof learningGlossary[number]=>!!term);
