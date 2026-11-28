// Daily drill content check: every stop builds a full session at every level, and every exercise
// accepts its own correct answer and rejects a wrong one. Usage: node tests/validate_drill.js test-build/test.html
const fs=require('fs');const h=fs.readFileSync(process.argv[2],'utf8');
const blocks=[...h.matchAll(/<script(?:\s+type="text\/atlas")?>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const pick=re=>blocks.filter(b=>re.test(b.trim().slice(0,160)));
const store={};global.window={};global.localStorage={getItem:k=>store[k]||null,setItem:(k,v)=>store[k]=v};
const el={addEventListener(){},querySelector(){return null},querySelectorAll(){return[]}};
global.document={getElementById:()=>el,addEventListener(){},documentElement:{classList:{contains:()=>false}},querySelector:()=>null,head:{append(){}}};global.matchMedia=()=>({matches:false});
const order=[/Network Atlas v0\.6 — learner profiles/,/window\.ATLAS_TOPICS\s*=/,/window\.ATLAS_LESSONS\s*=/,/window\.ATLAS_GLOSSARY\s*=/,/window\.ATLAS_EXAMS\s*=/,/CCNA lessons n016/,/window\.FX_BANK=\[\]/,/Final CCNA exam \(200-301/,/Daily Drill: a Duolingo-style/];
const seen=new Set();for(const re of order)for(const b of pick(re)){if(seen.has(b))continue;seen.add(b);try{eval(b);}catch(e){if(/Daily Drill: a Duolingo-style/.test(b.slice(0,400)))throw e;}}
const D=window.ATLAS_DRILL_TEST;if(!D){console.log('errors 1 (drill did not load)');process.exit(1);}
let errs=0,n=0;const err=m=>{errs++;if(errs<25)console.log('ERR',m);};
console.log('stops',D.NODES.length,'cards',Object.keys(D.CARDS).length,'units',D.UNITS.map(u=>u.id+':'+D.NODES.filter(x=>x.unit===u.id).length).join(' '));
const skills=D.NODES.flatMap(x=>x.skills.map(s=>s.id));if(new Set(skills).size!==skills.length)err('a skill is attached twice');console.log('exam skills attached',skills.length);
function answerFor(e){if(e.kind==='mc'||e.kind==='multi')return{sel:e.a};if(e.kind==='input')return{typed:e.i[0]};if(e.kind==='order')return{order:e.ord.map((_,i)=>i)};if(e.kind==='build'){const used=[];return{order:e.words.map(w=>{const k=e.bank.findIndex((b,j)=>b===w&&!used.includes(j));used.push(k);return k;})};}if(e.kind==='pairs')return{pairBad:0,pairDone:e.left.map((_,i)=>i)};return{};}
function wrongFor(e){if(e.kind==='mc')return{sel:(e.a+1)%e.o.length};if(e.kind==='input')return{typed:'zzzz'};return null;}
const blank={sel:null,typed:'',order:[],pairBad:0,pairDone:[]};
for(const node of D.NODES)for(const L of [0,1,2,3]){const ex=D.nodeSession(node,L);if(ex.length<8)err(`${node.id} L${L} only ${ex.length} exercises`);
 for(const e of ex){n++;if(!e.prompt)err('no prompt '+e.card);if(e.kind==='mc'&&(e.o.length<2||new Set(e.o).size!==e.o.length||e.a<0))err(`mc options ${e.card}`);
  if(!D.isCorrect(e,{...blank,...answerFor(e)}))err(`correct answer rejected: ${e.kind} ${e.card}`);const w=wrongFor(e);if(w&&D.isCorrect(e,{...blank,...w}))err(`wrong answer accepted: ${e.kind} ${e.card}`);}}
for(const id of Object.keys(D.CARDS))for(const b of [0,1,2,3,4,5]){D.state().cards[id]={b,due:0};const e=D.makeEx(id,1,{review:true});n++;if(!e){err('no exercise '+id);continue;}if(!D.isCorrect(e,{...blank,...answerFor(e)}))err(`review answer rejected ${id} box ${b}`);}
console.log('exercises checked',n);console.log('errors',errs);process.exit(errs?1:0);
