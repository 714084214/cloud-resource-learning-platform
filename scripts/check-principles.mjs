// Validate the data contract before Vite bundles it; no external services or credentials.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),'utf8'));
const resources=await read('../src/data/resources.json');
const expected=new Set(resources.map(r=>r.id)),seen=new Set();
assert.equal(expected.size,resources.length,'Duplicate resource id');
const groups=['network','compute','data','ops'];
const text=(value,path)=>assert(typeof value==='string'&&value.trim().length>0,path+' must be a nonempty string');
const rows=(value,path,fields,min,max)=>{assert(Array.isArray(value)&&value.length>=min&&value.length<=max,path+' expected '+min+'–'+max+' entries');for(const [i,row] of value.entries()){assert(row&&typeof row==='object'&&!Array.isArray(row),path+'['+i+'] must be an object');for(const field of fields)text(row[field],path+'['+i+'].'+field)}};
let mechanisms=0,keywords=0;
for(const group of groups){
 const data=await read('../src/data/principles-'+group+'.json');
 assert(data&&typeof data==='object'&&!Array.isArray(data),group+' must be an ID-keyed object');
 for(const [id,p] of Object.entries(data)){
  assert(expected.has(id),'Unknown resource '+id);assert(!seen.has(id),'Duplicate principles for '+id);seen.add(id);
  assert(p&&typeof p==='object',id+' missing principle object');
  text(p.analogy,id+'.analogy');text(p.misconception,id+'.misconception');
  rows(p.mechanism,id+'.mechanism',['title','explanation'],3,5);mechanisms+=p.mechanism.length;
  rows(p.keywords,id+'.keywords',['term','explanation'],2,4);keywords+=p.keywords.length;
  rows(p.configs,id+'.configs',['name','explanation'],1,5);
  rows(p.diagnostics,id+'.diagnostics',['symptom','check'],1,5);
  rows(p.metrics,id+'.metrics',['name','unit','meaning'],0,5);
  assert(p.quiz&&typeof p.quiz==='object',id+'.quiz missing');text(p.quiz.question,id+'.quiz.question');text(p.quiz.explanation,id+'.quiz.explanation');
  assert(Array.isArray(p.quiz.choices)&&p.quiz.choices.length===3&&new Set(p.quiz.choices).size===3,id+'.quiz needs three unique choices');for(const [i,c] of p.quiz.choices.entries())text(c,id+'.quiz.choice['+i+']');
  assert(Number.isInteger(p.quiz.answer)&&p.quiz.answer>=0&&p.quiz.answer<p.quiz.choices.length,id+'.quiz.answer must be a zero-based valid choice index');
  rows(p.sources,id+'.sources',['title','url'],1,8);
  for(const source of p.sources){const url=new URL(source.url);assert.equal(url.protocol,'https:',id+' source must use HTTPS');assert(!url.username&&!url.password,id+' source must not include credentials');}
 }
 console.log(group+': '+Object.keys(data).length+' resource principle records');
}
assert.deepEqual([...seen].sort(),[...expected].sort(),'Missing resource principle records');
console.log('Principles data: '+seen.size+' resources, '+mechanisms+' mechanism steps, '+keywords+' keyword explanations, '+seen.size+' quizzes; exact resource ID coverage.');
