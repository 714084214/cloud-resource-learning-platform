// Check the synthetic business model covers every resource with coherent typed endpoints.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {enterpriseNodes,enterpriseScenarios,enterpriseFaults} from '../src/enterpriseScenarioData.ts';
const resources=JSON.parse(await readFile(new URL('../src/data/resources.json',import.meta.url),'utf8'));
const expected=new Set(resources.map(r=>r.id)),seen=new Set(),used=new Set(),kinds=new Set();
const flowKinds=new Set(['lookup','request','response','async','control','telemetry','storage']);
const outcomes=new Set(['blocked','degraded','rerouted']);
const nonempty=(value,path)=>assert(typeof value==='string'&&value.trim().length>0,path+' must be nonempty text');
let metrics=0,steps=0;
for(const n of enterpriseNodes){
 assert(expected.has(n.id),'Unknown enterprise resource '+n.id);assert(!seen.has(n.id),'Duplicate enterprise resource '+n.id);seen.add(n.id);
 for(const key of ['label','group','role','symptom','recovery'])nonempty(n[key],n.id+'.'+key);
 assert(Array.isArray(n.checks)&&n.checks.length>0,n.id+'.checks missing');
 n.checks.forEach((c,i)=>nonempty(c,n.id+'.checks['+i+']'));
 assert(Array.isArray(n.metrics)&&n.metrics.length>0,n.id+'.metrics needs observable teaching definitions');metrics+=n.metrics.length;
 const names=new Set();
 for(const m of n.metrics){for(const key of ['name','unit','sample','meaning','baseline'])nonempty(m[key],n.id+'.metric.'+key);assert(!names.has(m.name),'Duplicate metric in '+n.id+': '+m.name);names.add(m.name)}
 if(n.source){const url=new URL(n.source);assert.equal(url.protocol,'https:',n.id+' source must use HTTPS');assert(!url.username&&!url.password,'Source credentials forbidden')}
}
assert.deepEqual([...seen].sort(),[...expected].sort(),'Enterprise nodes must cover the exact resource IDs');
const checkStep=(step,path)=>{assert(expected.has(step.from),path+' unknown from '+step.from);assert(expected.has(step.to),path+' unknown to '+step.to);assert(flowKinds.has(step.kind),path+' invalid kind '+step.kind);nonempty(step.note,path+'.note');kinds.add(step.kind);used.add(step.from);used.add(step.to)};
const scenarioIds=new Set();
for(const s of enterpriseScenarios){nonempty(s.id,'scenario.id');assert(!scenarioIds.has(s.id),'Duplicate scenario '+s.id);scenarioIds.add(s.id);nonempty(s.title,s.id+'.title');nonempty(s.description,s.id+'.description');assert(Array.isArray(s.steps)&&s.steps.length>0,s.id+'.steps missing');s.steps.forEach((step,i)=>checkStep(step,s.id+'.steps['+i+']'));steps+=s.steps.length}
assert(enterpriseScenarios.length>=3,'Multiple scenario paths required');
const faultIds=new Set();
for(const f of enterpriseFaults){nonempty(f.id,'fault.id');assert(!faultIds.has(f.id),'Duplicate fault '+f.id);faultIds.add(f.id);nonempty(f.label,f.id+'.label');nonempty(f.note,f.id+'.note');assert(expected.has(f.nodeId),'Unknown fault node '+f.nodeId);assert(outcomes.has(f.outcome),'Invalid outcome '+f.outcome);const s=enterpriseScenarios.find(s=>s.id===f.scenarioId);assert(s,'Unknown fault scenario '+f.scenarioId);assert(Number.isInteger(f.atStep)&&f.atStep>=0&&f.atStep<s.steps.length,f.id+' invalid injection index');if(f.outcome!=='blocked')assert(Array.isArray(f.replacementSteps)&&f.replacementSteps.length>f.atStep,f.id+' needs complete replacement path');if(f.replacementSteps){assert(Array.isArray(f.replacementSteps),f.id+' replacement must be steps');f.replacementSteps.forEach((step,i)=>checkStep(step,f.id+'.replacement['+i+']'));for(let i=0;i<f.atStep;i++){const a=s.steps[i],b=f.replacementSteps[i];assert(a&&b&&a.from===b.from&&a.to===b.to&&a.kind===b.kind,f.id+' altered pre-fault prefix at '+i)}}}
assert.deepEqual([...used].sort(),[...expected].sort(),'All resources should appear in at least one scenario/fault flow');
assert.deepEqual([...kinds].sort(),[...flowKinds].sort(),'Scenario flow kinds missing');
console.log('Enterprise model: '+seen.size+' resource nodes, '+enterpriseScenarios.length+' scenarios, '+steps+' base steps, '+enterpriseFaults.length+' faults, '+metrics+' metric definitions; exact coverage and valid endpoints.');
