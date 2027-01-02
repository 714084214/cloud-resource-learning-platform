import assert from 'node:assert/strict';
import {labGuides} from '../src/learningNavigation.ts';
import {components} from '../src/componentAtlasData.ts';
import {districts} from '../src/softwareWorldData.ts';
import {missions,stepsFor} from '../src/mechanismMissions.ts';
const ids=new Set(labGuides.map(l=>l.id)),mapped=new Set();let count=0;
for(const d of districts){const group=components[d.id];assert(group?.length,d.id);assert.equal(new Set(group.map(c=>c.id)).size,group.length);for(const c of group){count++;for(const k of ['family','name','why','metrics','diagnosis'])assert(c[k]?.trim(),c.id+' '+k);assert(c.labs.length,c.id);for(const id of c.labs){assert(ids.has(id),c.id+': '+id);mapped.add(id)}}}assert.equal(Object.keys(components).length,districts.length);assert.deepEqual([...ids].filter(id=>!mapped.has(id)),[]);
for(const [id,s] of Object.entries(missions)){assert(ids.has(id));assert(s.source.length>0);assert(s.normal.length>=4&&s.branch.length>=2);assert(s.branchAfter>0&&s.branchAfter<s.normal.length);for(const v of [0,1]){const frames=stepsFor(s,v);for(const [a,b,title,prose,state] of frames){assert(s.nodes[a]&&s.nodes[b]);assert(title&&prose&&state)}assert.notDeepEqual(stepsFor(s,0).at(-1),stepsFor(s,1).at(-1))}}
console.log('Atlas verified: '+districts.length+' districts, '+count+' concrete component groups, '+mapped.size+' registered labs, '+Object.keys(missions).length+' branching mechanism lessons.');
