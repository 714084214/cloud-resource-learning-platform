// Validate each animation against the exact resource library and its own local diagram.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),'utf8'));
const resources=await read('../src/data/resources.json'),expected=new Set(resources.map(r=>r.id)),seen=new Set();
const nodeKinds=new Set(['user','network','compute','data','storage','security','ops','process','config','queue']);
const signalKinds=new Set(['data','control','check','blocked']);
const nonempty=(v,path)=>assert(typeof v==='string'&&v.trim().length>0,path+' must be nonempty text');
const object=(v,path)=>assert(v&&typeof v==='object'&&!Array.isArray(v),path+' must be an object');
let variants=0,frames=0,signals=0,metricFrames=0;const resourceSignatures=new Map();
for(const group of ['network','compute','data','ops']){
 const data=await read('../src/data/animations-'+group+'.json');object(data,group);
 for(const [id,entry] of Object.entries(data)){
  assert(expected.has(id),'Unknown resource '+id);assert(!seen.has(id),'Duplicate resource animation '+id);seen.add(id);object(entry,id);nonempty(entry.title,id+'.title');
  assert(Array.isArray(entry.nodes)&&entry.nodes.length>=2,id+' needs an actual multi-node diagram');
  const nodeIds=new Set(),coords=new Set();
  for(const n of entry.nodes){nonempty(n.id,id+'.node.id');assert(!nodeIds.has(n.id),id+' duplicate node '+n.id);nodeIds.add(n.id);nonempty(n.label,id+'.node.label');assert(nodeKinds.has(n.kind),id+' invalid node kind '+n.kind);assert(Number.isFinite(n.x)&&Number.isFinite(n.y)&&n.x>=0&&n.x<=100&&n.y>=0&&n.y<=100,id+' node outside normalized canvas '+n.id);const coordinate=n.x+','+n.y;assert(!coords.has(coordinate),id+' overlapping identical node coordinates '+coordinate);coords.add(coordinate)}
  assert(Array.isArray(entry.variants)&&entry.variants.length>=2,id+' needs alternative scenario');variants+=entry.variants.length;
  const variantIds=new Set(),sequences=new Set();
  for(const v of entry.variants){
   nonempty(v.id,id+'.variant.id');assert(!variantIds.has(v.id),id+' duplicate variant '+v.id);variantIds.add(v.id);nonempty(v.label,id+'.variant.label');
   assert(Array.isArray(v.frames)&&v.frames.length>=3&&v.frames.length<=5,id+'/'+v.id+' needs 3–5 frames');frames+=v.frames.length;
   const frameSignatures=[];let variantSignalCount=0;
   for(const [i,f] of v.frames.entries()){
    const path=id+'/'+v.id+'/'+i;nonempty(f.title,path+'.title');nonempty(f.caption,path+'.caption');
    assert(Array.isArray(f.active),path+'.active not array');assert(new Set(f.active).size===f.active.length,path+' duplicate active node');for(const a of f.active)assert(nodeIds.has(a),path+' unknown active node '+a);
    assert(Array.isArray(f.signals),path+'.signals not array');signals+=f.signals.length;variantSignalCount+=f.signals.length;
    for(const s of f.signals){assert(nodeIds.has(s.from)&&nodeIds.has(s.to),path+' unknown signal endpoint '+s.from+'→'+s.to);assert(signalKinds.has(s.kind),path+' unknown signal kind '+s.kind);nonempty(s.label,path+'.signal.label')}
    object(f.states,path+'.states');for(const [node,state] of Object.entries(f.states)){assert(nodeIds.has(node),path+' unknown state node '+node);nonempty(state,path+'.state.'+node)}
    if(f.metric){metricFrames++;for(const k of ['name','value','unit','meaning'])nonempty(f.metric[k],path+'.metric.'+k)}
    frameSignatures.push(JSON.stringify({active:f.active,signals:f.signals,states:f.states,metric:f.metric??null}));
   }
   assert(variantSignalCount>0,id+'/'+v.id+' needs at least one moving or blocked signal');
   assert(new Set(frameSignatures).size>=2,id+'/'+v.id+' has no mechanism state changes');
   const signature=JSON.stringify(frameSignatures);assert(!sequences.has(signature),id+' repeated variant sequence');sequences.add(signature);
  }
  object(entry.comparison,id+'.comparison');assert(expected.has(entry.comparison.relatedId)&&entry.comparison.relatedId!==id,id+' invalid comparison target');for(const k of ['left','right','decision'])nonempty(entry.comparison[k],id+'.comparison.'+k);
  const signature=JSON.stringify({nodes:entry.nodes,variants:entry.variants});assert(!resourceSignatures.has(signature),id+' repeats another resource animation '+resourceSignatures.get(signature));resourceSignatures.set(signature,id);
  if(entry.source){const url=new URL(entry.source);assert.equal(url.protocol,'https:',id+' source must use HTTPS');assert(!url.username&&!url.password,'Source credentials forbidden')}
 }
 console.log(group+': '+Object.keys(data).length+' resource animations');
}
assert.deepEqual([...seen].sort(),[...expected].sort(),'Exact resource animation coverage required');
console.log('Resource animations: '+seen.size+' resources, '+variants+' variants, '+frames+' frames, '+signals+' typed signals, '+metricFrames+' metric frames; exact resource IDs and local references validated.');
