import {learningGlossary} from './learningGlossary';
const termsByResource:Record<string,string[]>={
  user:['dns','seq','tcp-ack'],dns:['dns'],eip:['dns','route'],elb:['seq','tcp-ack','sg'],cdn:['cdn','dns'],waf:['cdn','sg'],
  vpc:['route','sg'],az:['route'],subnet:['route','sg'],route:['route'],sg:['sg'],nat:['route','sg'],igw:['route'],acl:['sg'],firewall:['sg'],
  ecs1:['seq','tcp-ack','sg','vpn-pfn','page-fault'],ecs2:['seq','tcp-ack','sg','vpn-pfn','page-fault'],nginx:['seq','tcp-ack'],app:['cache','pool','idempotence','mvcc-snapshot','vpn-pfn'],
  container:['replica','endpoint'],k8s:['replica','endpoint'],rds:['bplus','clustered','mvcc-snapshot','rc-rr','redo','wal','slot','vacuum','pool'],
  redis:['db','bucket','cache'],mq:['broker','consumer-ack','idempotence'],disk:['wal','vacuum'],backup:['wal','redo','slot'],
  cloudmon:['exporter','pool'],prom:['exporter'],grafana:['exporter'],alerts:['exporter','pool'],logs:['exporter']
};
export const resourceKeywords=(id:string)=>(termsByResource[id]||[]).map(key=>learningGlossary.find(term=>term.id===key)).filter((term):term is typeof learningGlossary[number]=>!!term);
