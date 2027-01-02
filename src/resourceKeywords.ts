import {learningGlossary} from './learningGlossary';
const termsByResource:Record<string,string[]>={
  user:['dns','dhcp','arp','icmp','seq','tcp-ack'],dns:['dns'],eip:['dns','route','bgp'],elb:['seq','tcp-ack','sg'],cdn:['cdn','dns'],waf:['cdn','sg'],
  vpc:['route','sg','arp','dhcp','rip','ospf','bgp'],az:['route'],subnet:['route','sg','arp','dhcp'],route:['route','rip','ospf','bgp','arp'],sg:['sg','icmp'],nat:['route','sg','icmp'],igw:['route','bgp'],acl:['sg'],firewall:['sg'],
  ecs1:['dhcp','arp','icmp','seq','tcp-ack','sg','vpn-pfn','page-fault','gc-roots','reference-count'],ecs2:['dhcp','arp','icmp','seq','tcp-ack','sg','vpn-pfn','page-fault','gc-roots','reference-count'],nginx:['seq','tcp-ack','nginx-worker'],app:['cache','pool','idempotence','mvcc-snapshot','vpn-pfn','execution-plan','gc-roots','reference-count'],
  container:['docker-copy-up','replica','endpoint','k8s-dataplane'],k8s:['docker-copy-up','replica','endpoint','k8s-dataplane'],rds:['oracle-instance-recovery','inno-2pc','execution-plan','bplus','clustered','mvcc-snapshot','rc-rr','redo','undo-log','binary-log','inno-purge','wal','slot','vacuum','lossless-compression','pool'],
  redis:['db','bucket','cache','lossless-compression'],dds:['mongo-fetch'],es:['es-refresh'],mq:['kafka-offset','broker','consumer-ack','idempotence'],disk:['docker-copy-up','wal','vacuum','lossless-compression'],backup:['oracle-instance-recovery','wal','redo','binary-log','slot','lossless-compression'],obs:['lossless-compression'],file:['lossless-compression'],
  cloudmon:['exporter','pool','prom-rate'],prom:['exporter','prom-rate'],grafana:['exporter','prom-rate'],alerts:['exporter','pool'],logs:['exporter']
};
export const resourceKeywords=(id:string)=>(termsByResource[id]||[]).map(key=>learningGlossary.find(term=>term.id===key)).filter((term):term is typeof learningGlossary[number]=>!!term);
