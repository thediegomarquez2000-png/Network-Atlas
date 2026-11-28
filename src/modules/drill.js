/* Network Atlas — Daily Drill: a Duolingo-style CCNA trainer built from Atlas content.
 * Path: Unit 0 Foundations (15 Atlas lessons) + Units 1–5 (the 50 CCNA v2.0 exam skills).
 * Each stop has Level 1 Learn (recognize) → 2 Practice (exhibits) → 3 Recall (type/build) → Legendary (timed, no hints).
 * Every term, fact and question is a spaced-repetition card (Leitner boxes: 1,2,4,8,16 days). */
(function(){'use strict';
const root=document.getElementById('main');const P=()=>window.ATLAS_PREFS;const FX=()=>window.ATLAS_FINAL_TEST;
const KEY='network-atlas-drill-v1'+(window.ATLAS_PREFS?.profileSuffix()||'');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DAY=864e5,INT=[0,1,2,4,8,16];const ymdOf=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');const today=()=>ymdOf(new Date());const yesterday=()=>ymdOf(new Date(Date.now()-DAY));
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));const pick=a=>a[Math.floor(Math.random()*a.length)];
function shuf(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

/* ================= content model ================= */
const L=window.ATLAS_LESSONS||{},T=window.ATLAS_TOPICS||[],G=window.ATLAS_GLOSSARY||[],BANK=window.FX_BANK||[];
const GBY=Object.fromEntries(G.map(g=>[g.id,g]));
const UNITS=[{id:'u0',n:0,title:'Foundations',desc:'Devices, bits, layers, addressing and core services: the base everything else sits on.',color:'#4de6bf',icon:'🧭',domain:'Foundations'},
 {id:'u1',n:1,dom:1,title:'Network Infrastructure & Connectivity',desc:'Cabling, virtualization, IPv4/IPv6 addressing and subnetting, wireless, client troubleshooting, DHCP.',color:'#7cc4ff',icon:'🔌',domain:'Infrastructure & connectivity'},
 {id:'u2',n:2,dom:2,title:'Switching & Network Access',desc:'VLANs, trunks, EtherChannel, SVIs, edge ports, CDP/LLDP, STP and the troubleshooting tools.',color:'#b99dff',icon:'🔀',domain:'Switching & network access'},
 {id:'u3',n:3,dom:3,title:'IP Routing',desc:'Routing tables, longest match, AD, static and floating routes, OSPF, HSRP/VRRP.',color:'#ffb86b',icon:'🧭',domain:'IP routing'},
 {id:'u4',n:4,dom:4,title:'Network Services & Security',desc:'AAA, SCP/SFTP, NAT, DNS, VPNs, ACLs and Layer 2 security.',color:'#ff8fb1',icon:'🛡️',domain:'Services & security'},
 {id:'u5',n:5,dom:5,title:'AI, Operations & Management',desc:'Agentic AI, prompting, management models, SNMP, syslog and Ansible.',color:'#ffe066',icon:'🤖',domain:'AI & network operations'}];
// Generated-math skills (fresh numbers every time). They attach to their best-matching lesson like the bank skills.
const GENSKILL={'ipv4-subnet':{dom:1,topic:'1.3',name:'IPv4 subnet math',text:'subnet subnetting mask prefix cidr broadcast address network address usable hosts block size',gens:['subnet','mask','hosts','wild']},
 'eui64':{dom:1,topic:'1.4',name:'Modified EUI-64',text:'ipv6 eui-64 interface identifier mac address slaac link-local prefix',gens:['eui']},
 'lpm':{dom:3,topic:'3.1',name:'Longest prefix match',text:'routing table longest prefix match next hop default route gateway of last resort route selection',gens:['lpm']}};
const LESSON_GENS={n002:['bin'],n009:['bin'],n010:['mask','hosts']};
const NODES=[],NBY={};const CARDS={};
function addCard(c){CARDS[c.id]=c;return c.id;}
function sentencesFrom(texts){const out=[];for(const t of texts){if(!t)continue;for(const s of String(t).split(/(?<=[.!?])\s+/)){const c=s.replace(/\s+/g,' ').trim().replace(/[.!?]$/,'');const n=c.split(' ').length;if(n>=5&&n<=18&&!/[“”"\[\]{}]/.test(c)&&!out.some(o=>o.toLowerCase()===c.toLowerCase()))out.push(c);}}return out;}
(function build(){const unitOf={};UNITS.forEach(u=>unitOf[u.domain]=u.id);
 // every authored lesson (Foundations + the CCNA domains) is one stop on the path, in curriculum order
 T.filter(t=>L[t.id]&&unitOf[t.domain]).sort((a,b)=>a.idx-b.idx).forEach(t=>{const l=L[t.id];NODES.push({id:'L'+t.id,unit:unitOf[t.domain],kind:'lesson',ref:t.id,title:l.title||t.title,topic:t.domain==='Foundations'?'Foundations':(t.sub||t.domain),skills:[],
  text:[l.title,l.hook,...l.paragraphs,...l.key,l.lab.prompt,...l.quiz.map(q=>q.q+' '+q.why)].join(' '),gens:[...(LESSON_GENS[t.id]||[])],
  sents:sentencesFrom([...l.key,...l.quiz.map(q=>q.why),l.lab.explain]),bank:[],
  items:[...l.quiz.map(q=>({src:'lq',q:q.q,o:q.options,a:q.answer,w:q.why})),{src:'ll',q:l.lab.prompt,o:l.lab.options,a:l.lab.answer,w:l.lab.explain}]});});
 // attach each exam skill to the most similar lesson in its domain (tf-idf cosine over lesson text)
 const tok=s=>String(s).toLowerCase().match(/[a-z0-9][a-z0-9.\-\/]{2,}/g)||[];const STOPW=new Set('the and for with that this from what which when your into are can not you has have will its use uses used each one two more than then they them their there how why who where does only also both such these those other about after before over under same different between'.split(' '));
 const vec=s=>{const m={};tok(s).forEach(w=>{if(!STOPW.has(w))m[w]=(m[w]||0)+1;});return m;};const lv=NODES.map(n=>vec(n.text));const df={};lv.forEach(v=>Object.keys(v).forEach(w=>df[w]=(df[w]||0)+1));
 const idf=w=>Math.log((NODES.length+1)/((df[w]||0)+1));const wv=v=>{const o={};let nn=0;for(const w in v){o[w]=v[w]*idf(w);nn+=o[w]*o[w];}return[o,Math.sqrt(nn)||1];};const LW=lv.map(wv);
 const best=(text,dom)=>{const[q,qn]=wv(vec(text));let bi=-1,bs=-1;NODES.forEach((n,ix)=>{if(n.unit!=='u'+dom)return;const[o,on]=LW[ix];let d=0;for(const w in q)if(o[w])d+=q[w]*o[w];const sc=d/(qn*on);if(sc>bs){bs=sc;bi=ix;}});return NODES[bi];};
 const skills=[...BANK.map(s=>({id:s.id,dom:s.dom,name:s.name,topic:s.topic,forms:s.forms,text:[s.name,...['A','B','C'].flatMap(f=>(s.forms[f]||[]).map(i=>[i.q,i.x||'',(i.o||[]).join(' '),i.w||''].join(' ')))].join(' ')})),...Object.entries(GENSKILL).map(([id,g])=>({id,dom:g.dom,name:g.name,topic:g.topic,forms:{},text:g.text,gens:g.gens}))];
 for(const sk of skills){const n=best(sk.text,sk.dom);if(!n)continue;n.skills.push({id:sk.id,name:sk.name,topic:sk.topic});n.text+=' '+sk.text;
  ['A','B','C'].forEach(f=>(sk.forms[f]||[]).forEach((it,k)=>n.bank.push({skill:sk.id,form:f,k,item:it})));(sk.gens||[]).forEach(g=>{if(!n.gens.includes(g))n.gens.push(g);});
  n.sents=[...n.sents,...sentencesFrom(['A','B','C'].flatMap(f=>(sk.forms[f]||[]).map(i=>i.w)))];}
 NODES.forEach((n,ix)=>{n.ix=ix;NBY[n.id]=n;n.cards=[];n.sents=n.sents.slice(0,9);});
 // glossary terms → the stops where they matter most (tf-idf), 4–6 per stop, each term in at most two stops
 const texts=NODES.map(n=>' '+n.text.toLowerCase().replace(/[^a-z0-9\-\/+.: ]/g,' ')+' ');
 const variants=g=>{const t=g.term.toLowerCase();const v=[t,t.replace(/\s*\(.*?\)\s*/g,' ').trim()];const par=t.match(/\((.*?)\)/);if(par)v.push(par[1]);return[...new Set(v)].filter(x=>x.length>=3);};
 const gdf={},score={};for(const g of G){const vs=variants(g);const rows=[];texts.forEach((t,ix)=>{let c=0;for(const v of vs){const re=new RegExp('(?<![a-z0-9])'+v.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?![a-z0-9])','g');c+=(t.match(re)||[]).length;}if(c)rows.push([ix,c]);});gdf[g.id]=rows.length;score[g.id]=rows;}
 const cand=NODES.map(()=>[]),uses={},assigned=NODES.map(()=>[]);for(const g of G){const rows=score[g.id];const cap=g.level==='foundation'?60:30;if(!rows.length||gdf[g.id]>cap)continue;const gidf=Math.log((NODES.length+1)/gdf[g.id]);rows.forEach(([ix,c])=>cand[ix].push([g.id,c*gidf]));const b=rows.map(([ix,c])=>[ix,c*gidf]).sort((x,y)=>y[1]-x[1])[0];assigned[b[0]].push([g.id,b[1]]);uses[g.id]=1;}
 NODES.forEach((n,ix)=>{assigned[ix].sort((x,y)=>y[1]-x[1]);if(assigned[ix].length<4)for(const [t,sc] of cand[ix].sort((x,y)=>y[1]-x[1])){if(assigned[ix].length>=4)break;if(assigned[ix].some(z=>z[0]===t)||(uses[t]||0)>=2)continue;assigned[ix].push([t,sc]);uses[t]=(uses[t]||0)+1;}});
 NODES.forEach((n,ix)=>{n.terms=assigned[ix].slice(0,6).map(x=>x[0]);
  n.terms.forEach(t=>n.cards.push(CARDS['t:'+t]?'t:'+t:addCard({id:'t:'+t,node:n.id,type:'term',term:t})));
  n.sents.forEach((s,k)=>n.cards.push(addCard({id:'s:'+n.ref+':'+k,node:n.id,type:'sent',text:s})));
  n.items.forEach((it,k)=>n.cards.push(addCard({id:(it.src==='ll'?'ll:':'lq:')+n.ref+':'+k,node:n.id,type:'lesson',item:it})));
  n.bank.forEach(b=>n.cards.push(addCard({id:`b:${b.skill}:${b.form}${b.k}`,node:n.id,type:'bank',form:b.form,item:b.item})));
  n.gens.forEach(g=>n.cards.push(addCard({id:'g:'+n.ref+':'+g,node:n.id,type:'gen',gen:g})));});
})();
const unitNodes=u=>NODES.filter(n=>n.unit===u);

/* ================= state ================= */
const DEFAULT={v:1,cards:{},nodes:{},xp:0,days:{},streak:{n:0,last:''},goalMin:60,examDate:'',sound:true,session:null,speedBest:0,mistakes:[],tested:{},open:null,started:today()};
let S={...DEFAULT};try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s&&s.v===1)S={...DEFAULT,...s};}catch(e){}
if(!S.examDate){const d=new Date(Date.now()+49*DAY);S.examDate=d.toISOString().slice(0,10);}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}};
const lvl=id=>S.nodes[id]?.lvl||0;
const dayRec=()=>S.days[today()]||(S.days[today()]={xp:0,ms:0,sessions:0});
function cardState(id){return S.cards[id]||null;}
function grade(id,ok){const now=Date.now();const c=S.cards[id]||(S.cards[id]={b:0,due:0,seen:0,ok:0,bad:0,last:0});c.seen++;c.last=now;if(ok){c.ok++;c.b=Math.min(5,c.b+1);c.due=now+INT[c.b]*DAY;S.mistakes=S.mistakes.filter(x=>x!==id);}else{c.bad++;c.b=Math.max(1,Math.floor(c.b/2));c.due=now+10*60e3;if(!S.mistakes.includes(id))S.mistakes.unshift(id);S.mistakes=S.mistakes.slice(0,60);}}
function dueCards(){const now=Date.now();return Object.entries(S.cards).filter(([id,c])=>CARDS[id]&&c.due<=now).sort((a,b)=>a[1].due-b[1].due).map(([id])=>id);}
function strength(n){const seen=n.cards.filter(id=>S.cards[id]);if(!seen.length)return 1;const now=Date.now();return seen.filter(id=>S.cards[id].due>now-DAY).length/seen.length;}
function unlocked(n){if(lvl(n.id)>=1||S.tested[n.unit])return true;const i=n.ix;if(i===0)return true;const prev=NODES[i-1];if(lvl(prev.id)>=1)return true;if(prev.unit!==n.unit&&S.tested[prev.unit])return true;return false;}
function nextNode(){return NODES.find(n=>unlocked(n)&&lvl(n.id)<3)||NODES.find(n=>lvl(n.id)<4);}

/* ================= exercises ================= */
const OPP={highest:'lowest',lowest:'highest',higher:'lower',lower:'higher',source:'destination',destination:'source',inbound:'outbound',outbound:'inbound',tcp:'udp',udp:'tcp',private:'public',public:'private',trusted:'untrusted',untrusted:'trusted',active:'passive',passive:'active',larger:'smaller',smaller:'larger',longer:'shorter',shorter:'longer',more:'fewer',fewer:'more',before:'after',after:'before',first:'last',last:'first',full:'half',half:'full',tagged:'untagged',untagged:'tagged',unicast:'multicast',multicast:'unicast',broadcast:'unicast',local:'global',global:'local',inside:'outside',outside:'inside',static:'dynamic',dynamic:'static',ipv4:'ipv6',ipv6:'ipv4',sends:'receives',receives:'sends',drops:'forwards',forwards:'drops',permit:'deny',deny:'permit',enabled:'disabled',disabled:'enabled',multimode:'single-mode','single-mode':'multimode',encrypts:'hashes',client:'server',server:'client',unique:'shared',shared:'unique',increases:'decreases',decreases:'increases',lowest:'highest',layer:'layer',minimum:'maximum',maximum:'minimum',standby:'active',untagged:'tagged',authentication:'authorization',authorization:'authentication',trunk:'access',access:'trunk',root:'designated',designated:'root',ack:'syn',request:'reply',reply:'request',l2:'l3',l3:'l2'};
const STOP=new Set('the a an and or of to in on for is are be by with as at it its this that from into can not no so if then than when which while each only one two all any every more most your you their there they them use uses used was were has have had will would should may must also both other such these those how what why who where'.split(' '));
const bare=w=>w.toLowerCase().replace(/^[^a-z0-9]+|[^a-z0-9]+$/g,'');
function clozeTarget(words){const scored=words.map((w,i)=>{const b=bare(w);let s=0;if(!b||STOP.has(b))return[i,-1];if(OPP[b]&&b!=='layer')s=5;else if(/\d/.test(b))s=4;else if(/^[A-Z0-9-]{2,}$/.test(w.replace(/[^A-Za-z0-9-]/g,'')))s=3;else if(b.length>=6)s=2;else if(b.length>=4)s=1;return[i,s+Math.random()*.5];});return scored.sort((a,b)=>b[1]-a[1])[0][0];}
function maskDef(g){let d=g.definition;const vs=[g.term,g.term.replace(/\s*\(.*?\)\s*/g,' ').trim(),(g.term.match(/\((.*?)\)/)||[])[1]].filter(Boolean);for(const v of vs)d=d.replace(new RegExp(v.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'gi'),'▢▢▢');return d;}
function termAnswers(g){const t=g.term;return[...new Set([t,t.replace(/\s*\(.*?\)\s*/g,' ').trim(),(t.match(/\((.*?)\)/)||[])[1]].filter(Boolean))];}
const keyNorm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
function distractTerms(g,n){const same=shuf(G.filter(x=>x.id!==g.id&&x.category===g.category));const other=shuf(G.filter(x=>x.id!==g.id&&x.category!==g.category));return[...same,...other].slice(0,n);}
function mcEx(base,prompt,opts,correct,extra={}){const order=shuf(opts.map((_,i)=>i));return{...base,kind:'mc',prompt,o:order.map(i=>opts[i]),a:order.indexOf(correct),...extra};}
function fromItem(base,it){const t=it.t||(it.i?'input':it.ord?'order':it.pr?'match':it.k?'multi':'mc');const e={...base,prompt:it.q,x:it.x||'',w:it.w||''};
 if(t==='mc'){return mcEx(e,it.q,it.o,0,{x:it.x||'',w:it.w||''});}
 if(t==='multi'){const order=shuf(it.o.map((_,i)=>i));return{...e,kind:'multi',o:order.map(i=>it.o[i]),a:order.map((oi,j)=>oi<it.k?j:-1).filter(j=>j>=0),k:it.k};}
 if(t==='input')return{...e,kind:'input',i:it.i,v:it.v||'',hint:it.i[0]};
 if(t==='order')return{...e,kind:'order',ord:it.ord,view:shuf(it.ord.map((_,i)=>i))};
 return{...e,kind:'pairs',left:it.pr.map(p=>p[0]),right:it.pr.map(p=>p[1])};}
function genItem(gen,level){const r=rng((Math.random()*2**31)>>>0);const F=FX();const form=level>=2?'C':level>=1?'B':'A';
 if(gen==='subnet'&&F?.gen)return F.gen.subnet(form,ri(0,1),r);if(gen==='eui'&&F?.gen)return F.gen.eui(form,ri(0,1),r);if(gen==='lpm'&&F?.gen)return F.gen.lpm(form,0,r);
 const p=ri(16,30),mask=[24,16,8,0].map(b=>Math.floor((2**32-2**(32-p))/2**b)%256).join('.'),wild=mask.split('.').map(o=>255-o).join('.');
 if(gen==='mask')return Math.random()<.5?{q:`Type the dotted-decimal subnet mask for /${p}.`,i:[mask],v:'ipv4',w:`/${p} = ${p} one-bits = ${mask}.`}:{q:`What prefix length is the mask ${mask}? (number only)`,i:[String(p),'/'+p],w:`${mask} has ${p} one-bits, so it is /${p}.`};
 if(gen==='wild')return{q:`Type the wildcard mask that matches a /${p} network.`,i:[wild],v:'ipv4',w:`Wildcard = 255.255.255.255 − mask (${mask}) = ${wild}.`};
 if(gen==='hosts'){const h=2**(32-p)-2;return{q:`How many usable host addresses does a /${p} subnet provide?`,i:[String(p>=31?(p===31?2:1):h)],w:`2^${32-p} − 2 = ${h} usable hosts${p>=31?' (/31 and /32 are special cases)':''}.`};}
 if(gen==='bin'){const n=ri(1,255),b=n.toString(2).padStart(8,'0');return Math.random()<.5?{q:`Convert ${b} to decimal.`,i:[String(n)],w:`128 64 32 16 8 4 2 1: add the place values that are 1 → ${n}.`}:{q:`Convert ${n} to an 8-bit binary number.`,i:[b],w:`${n} = ${b}.`};}
 return{q:'Type 1',i:['1'],w:''};}
function makeEx(cid,level,opts={}){const c=CARDS[cid];const base={id:cid+':'+Math.random().toString(36).slice(2,7),card:cid,node:c.node};const b=S.cards[cid]?.b||0;const L2=opts.level??level;
 if(c.type==='term'){const g=GBY[c.term];if(!g)return null;const stage=opts.review?(b<=1?0:b<=3?1:2):Math.min(2,L2);
  if(stage===0)return mcEx({...base,w:g.example?'Example: '+g.example:''},`Which term matches this definition?\n“${maskDef(g)}”`,[g.term,...distractTerms(g,3).map(x=>x.term)],0,{tag:'New term'});
  if(stage===1)return mcEx({...base,w:g.example?'Example: '+g.example:''},`What does “${g.term}” mean?`,[g.definition,...distractTerms(g,3).map(x=>x.definition)],0);
  return{...base,kind:'input',prompt:`Type the term for this definition:\n“${maskDef(g)}”`,i:termAnswers(g),v:'term',hint:g.term,w:g.definition,tag:'Recall'};}
 if(c.type==='sent'){const words=c.text.split(' ');const stage=opts.review?(b<=1?0:b<=2?1:2):L2>=2?(Math.random()<.5?2:3):L2>=1?1:0;const n=NBY[c.node];
  if((stage===0||stage===3)&&words.length<=15){const extra=[];words.forEach(w=>{const o=OPP[bare(w)];if(o&&!words.some(x=>bare(x)===o)&&!extra.includes(o))extra.push(o);});const pool=NODES.flatMap(x=>x.sents).join(' ').split(' ').filter(w=>bare(w).length>3&&!words.includes(w));while(extra.length<3&&pool.length)extra.push(pick(pool));
   return{...base,kind:'build',prompt:`Build this fact about ${n.title}.`,cue:stage===3?'':c.text.replace(/\b[\w'’-]+/g,m=>m[0]+'·'.repeat(Math.max(0,m.length-1))),words,bank:shuf([...words,...extra.slice(0,3)]),w:c.text,tag:'Build the fact'};}
  const ti=clozeTarget(words);const ans=bare(words[ti]);const shown=words.map((w,i)=>i===ti?w.replace(/[A-Za-z0-9][A-Za-z0-9\-\/.:]*[A-Za-z0-9]|[A-Za-z0-9]/,'_____'):w).join(' ');
  if(stage===1){const decoys=[OPP[ans],...shuf(NODES.flatMap(x=>x.sents).join(' ').split(' ').map(bare).filter(x=>x&&x.length>=3&&x!==ans&&!STOP.has(x)))].filter(Boolean).filter((x,i,a)=>a.indexOf(x)===i&&x!==ans).slice(0,3);return mcEx({...base,w:c.text},`Fill in the blank:\n${shown}`,[ans,...decoys],0,{tag:'Fill the blank'});}
  return{...base,kind:'input',prompt:`Type the missing word:\n${shown}`,i:[ans],v:'word',hint:ans,w:c.text,tag:'Recall'};}
 if(c.type==='lesson'){const it=c.item;return mcEx({...base,x:'',w:it.w},it.q,it.o,it.a);}
 if(c.type==='bank')return fromItem(base,c.item);
 if(c.type==='gen'){const it=genItem(c.gen,L2);return fromItem({...base,tag:'Fresh numbers'},it);}
 return null;}
function nodeSession(n,level){const ids=n.cards;const by=t=>shuf(ids.filter(id=>CARDS[id].type===t));const terms=by('term'),sents=by('sent'),less=by('lesson'),gens=by('gen');const bank=f=>shuf(ids.filter(id=>CARDS[id].type==='bank'&&CARDS[id].form===f));
 let plan=[];const take=(arr,k)=>{const out=arr.splice(0,k);plan.push(...out);return out.length;};
 if(level===0){take(terms,4);take(less,2);take(bank('A'),2);take(sents,2);take(gens,1);take(bank('B'),1);}
 else if(level===1){take(bank('A'),2);take(bank('B'),2);take(less,2);take(terms,3);take(sents,2);take(gens,2);}
 else if(level===2){take(terms,3);take(sents,3);take(bank('C'),2);take(bank('B'),2);take(less,1);take(gens,2);}
 else{take(bank('A'),2);take(bank('B'),2);take(bank('C'),2);take(less,4);take(gens,2);take(terms,2);take(sents,2);}
 const rest=shuf(ids.filter(id=>!plan.includes(id)));while(plan.length<(level===3?12:10)&&rest.length)plan.push(rest.shift());
 while(plan.length<8&&gens.length+n.gens.length)plan.push(pick(ids.filter(id=>CARDS[id].type==='gen'))||plan[0]);
 let ex=plan.slice(0,level===3?12:11).map(id=>makeEx(id,level)).filter(Boolean);
 // pairs exercise from this node's terms (level 0–2)
 const tm=n.terms.slice(0,4).map(t=>GBY[t]).filter(Boolean);if(level<3&&tm.length>=3)ex.splice(Math.min(5,ex.length),0,{id:'pairs:'+n.id,card:null,cards:tm.map(g=>'t:'+g.id),node:n.id,kind:'pairs',prompt:'Tap the matching pairs.',left:tm.map(g=>g.term),right:tm.map(g=>g.definition),tag:'Match'});
 return ex;}

/* ================= session ================= */
let ui={sel:null,checked:false,result:null,typed:'',order:[],pairSel:null,pairDone:[],pairBad:0,flash:null,timer:null,tLeft:0,lastTick:0};
function resetUI(){ui={...ui,sel:null,checked:false,result:null,typed:'',order:[],pairSel:null,pairDone:[],pairBad:0,flash:null,hint:false,bad:null};}
function startSession(type,opts={}){let ex=[],title='',level=0,node=null;
 if(type==='node'){node=NBY[opts.node];level=opts.level??Math.min(3,lvl(node.id));ex=nodeSession(node,level);title=node.title;}
 if(type==='review'){const due=dueCards().slice(0,15);if(!due.length){toast('Nothing is due right now. Learn something new or try the speed round.');return;}ex=shuf(due).map(id=>makeEx(id,1,{review:true})).filter(Boolean);title='Daily review';}
 if(type==='mistakes'){const ids=S.mistakes.filter(id=>CARDS[id]).slice(0,12);if(!ids.length){toast('No mistakes to fix. Nice.');return;}ex=ids.map(id=>makeEx(id,1,{review:true})).filter(Boolean);title='Fix mistakes';}
 if(type==='testout'){const ns=unitNodes(opts.unit);const ids=shuf(ns.flatMap(n=>n.cards.filter(id=>['bank','lesson','gen'].includes(CARDS[id].type)))).slice(0,15);ex=ids.map(id=>makeEx(id,1)).filter(Boolean);title='Test out: '+UNITS.find(u=>u.id===opts.unit).title;}
 if(type==='speed'){ex=[];title='Subnet speed round';}
 S.session={type,node:node?.id||null,unit:opts.unit||null,level,title,legend:type==='node'&&level===3,queue:ex,i:0,first:{},misses:{},combo:0,best:0,xp:0,ms:0,total:ex.length,speed:type==='speed'?{left:90000,ok:0,n:0}:null};
 if(type==='speed')S.session.queue=[speedEx()];
 save();resetUI();ui.view='session';render();}
function speedEx(){const g=pick(['mask','hosts','wild','subnet','mask','hosts']);const it=g==='subnet'?genItem('subnet',2):genItem(g,2);return fromItem({id:'speed:'+Math.random().toString(36).slice(2,7),card:null,node:null,tag:'Speed'},it);}
const cur=()=>S.session&&S.session.queue[S.session.i];
function answeredNow(e){if(!e)return false;if(e.kind==='mc')return ui.sel!==null;if(e.kind==='multi')return Array.isArray(ui.sel)&&ui.sel.length===e.k;if(e.kind==='input')return ui.typed.trim().length>0;if(e.kind==='order')return ui.order.length===e.ord.length;if(e.kind==='build')return ui.order.length>0;if(e.kind==='pairs')return ui.pairDone.length===e.left.length;if(e.kind==='tip')return true;return false;}
function isCorrect(e){if(e.kind==='mc')return ui.sel===e.a;if(e.kind==='multi')return[...ui.sel].sort().join()===[...e.a].sort().join();
 if(e.kind==='input'){const u=ui.typed.trim();if(e.v==='term')return e.i.some(x=>keyNorm(x)===keyNorm(u));if(e.v==='word')return keyNorm(u)===keyNorm(e.i[0]);return FX()?.inputOk(u,e)??e.i.some(x=>keyNorm(x)===keyNorm(u));}
 if(e.kind==='order')return ui.order.every((v,i)=>v===i);if(e.kind==='build'){const got=ui.order.map(k=>bare(e.bank[k])).filter(Boolean).join(' ');return got===e.words.map(bare).filter(Boolean).join(' ');}
 if(e.kind==='pairs')return ui.pairBad===0;return true;}
function rightAnswer(e){if(e.kind==='mc')return e.o[e.a];if(e.kind==='multi')return e.a.map(i=>e.o[i]).join(' + ');if(e.kind==='input')return e.i[0];if(e.kind==='order')return e.ord.join(' → ');if(e.kind==='build')return e.words.join(' ');if(e.kind==='pairs')return e.left.map((l,i)=>l+' = '+e.right[i]).join('; ');return '';}
function check(){const s=S.session,e=cur();if(!e||ui.checked||!answeredNow(e))return;const ok=isCorrect(e);ui.checked=true;ui.result=ok;
 const firstTime=!(e.id in s.first);if(firstTime){s.first[e.id]=ok;if(e.card&&s.type!=='speed')grade(e.card,ok);if(e.kind==='pairs'&&e.cards)e.cards.forEach(cid=>grade(cid,ok));}
 if(ok){s.combo++;s.best=Math.max(s.best,s.combo);if(firstTime)s.xp+=s.legend?2:1;sound(true);if(s.combo&&s.combo%5===0&&s.type!=='speed')ui.flash=`🔥 ${s.combo} in a row!`;}
 else{s.combo=0;sound(false);s.misses[e.id]=(s.misses[e.id]||0)+1;if(!s.legend&&s.type!=='testout'&&s.type!=='speed'&&s.misses[e.id]<=2){const again=makeEx(e.card||e.cards?.[0],s.level,{review:s.type!=='node'})||e;if(e.kind==='pairs')s.queue.push({...e,id:e.id+'r'});else s.queue.push({...(e.card?again:e),id:e.id,again:true});}}
 if(s.type==='speed'){s.speed.n++;if(ok)s.speed.ok++;}
 save();renderSession();}
function next(){const s=S.session;if(!s)return;if(s.type==='speed'){if(s.speed.left<=0){endSession();return;}s.queue.push(speedEx());s.i++;resetUI();save();renderSession();return;}
 s.i++;resetUI();if(s.i>=s.queue.length){endSession();return;}save();renderSession();}
function endSession(){const s=S.session;if(!s)return;stopTimer();const firsts=Object.values(s.first);const acc=firsts.length?firsts.filter(Boolean).length/firsts.length:0;let xp=s.xp,msg='',lvUp=false;
 if(s.type==='node'){const n=NBY[s.node];const rec=S.nodes[n.id]||(S.nodes[n.id]={lvl:0,sessions:0,best:0});rec.sessions++;rec.best=Math.max(rec.best,acc);
  if(s.legend){if(acc>=0.9){rec.lvl=4;lvUp=true;xp+=20;msg='Legendary! You can do this under exam conditions.';}else msg=`Legendary needs 90% first-try. You got ${Math.round(acc*100)}%. Practice and try again.`;}
  else{const before=rec.lvl;rec.lvl=Math.max(rec.lvl,s.level+1);lvUp=rec.lvl>before;xp+=10+(acc===1?5:0);msg=lvUp?['Level 1 done: you can recognize it.','Level 2 done: you can troubleshoot it.','Level 3 done: you can produce it from memory.'][s.level]:'Practice keeps it fresh. Nice work.';}}
 if(s.type==='testout'){if(acc>=0.85){S.tested[s.unit]=true;unitNodes(s.unit).forEach(n=>{const r=S.nodes[n.id]||(S.nodes[n.id]={lvl:0,sessions:0,best:0});r.lvl=Math.max(r.lvl,1);});xp+=15;msg='Unit unlocked. Every stop starts at Level 1.';}else msg=`You needed 85% to test out and got ${Math.round(acc*100)}%. Work through the unit; it will go fast.`;}
 if(s.type==='review'||s.type==='mistakes'){xp+=5;msg='Reviews keep what you learned from fading.';}
 if(s.type==='speed'){xp=s.speed.ok;const best=s.speed.ok>S.speedBest;S.speedBest=Math.max(S.speedBest,s.speed.ok);msg=best?'New personal best!':`Best so far: ${S.speedBest}.`;}
 S.xp+=xp;const d=dayRec();d.xp+=xp;d.ms+=s.ms;d.sessions++;const t=today();if(S.streak.last!==t){S.streak.n=S.streak.last===yesterday()?S.streak.n+1:1;S.streak.last=t;}
 ui.end={title:s.title,xp,acc:s.type==='speed'?(s.speed.n?s.speed.ok/s.speed.n:0):acc,ms:s.ms,best:s.best,msg,lvUp,legend:s.legend,speed:s.speed,level:s.level,type:s.type};S.session=null;save();ui.view='end';render();if(acc>=.8)sound('win');}

/* ================= timers & sound ================= */
function startTimer(){if(ui.timer)return;ui.lastTick=Date.now();ui.timer=setInterval(()=>{const s=S.session;if(!s||ui.view!=='session'||!root.querySelector('.dr-session')){stopTimer();return;}const now=Date.now(),dt=document.hidden?0:now-ui.lastTick;ui.lastTick=now;s.ms+=dt;const d=dayRec();
 if(s.speed){s.speed.left-=dt;const el=root.querySelector('#dr-clock');if(el)el.textContent=Math.max(0,Math.ceil(s.speed.left/1000))+'s';if(s.speed.left<=0&&!ui.checked){endSession();return;}}
 if(s.legend&&!ui.checked){ui.tLeft-=dt;const el=root.querySelector('#dr-clock');if(el)el.textContent=Math.max(0,Math.ceil(ui.tLeft/1000))+'s';if(ui.tLeft<=0){ui.sel=null;ui.typed='';ui.checked=true;ui.result=false;const e=cur();s.first[e.id]=false;if(e.card)grade(e.card,false);s.combo=0;sound(false);renderSession();}}
 if(Math.round(s.ms/1000)%5===0)save();},250);}
function stopTimer(){if(ui.timer)clearInterval(ui.timer);ui.timer=null;}
let actx=null;function sound(kind){if(!S.sound||document.documentElement.classList.contains('calm'))return;try{actx=actx||new(window.AudioContext||window.webkitAudioContext)();const notes=kind==='win'?[523,659,784,1047]:kind?[660,880]:[220,175];notes.forEach((f,i)=>{const o=actx.createOscillator(),g=actx.createGain();o.type=kind===false?'square':'sine';o.frequency.value=f;g.gain.setValueAtTime(0.0001,actx.currentTime+i*0.09);g.gain.exponentialRampToValueAtTime(kind===false?0.05:0.12,actx.currentTime+i*0.09+0.02);g.gain.exponentialRampToValueAtTime(0.0001,actx.currentTime+i*0.09+0.16);o.connect(g).connect(actx.destination);o.start(actx.currentTime+i*0.09);o.stop(actx.currentTime+i*0.09+0.18);});}catch(e){}}
function toast(m){const n=document.getElementById('toast');if(!n)return;n.textContent=m;n.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>n.classList.remove('show'),P()?.msgMs()||4000);}

/* ================= rendering ================= */
function render(el=root){if(!el)return;if(ui.view==='session'&&!S.session)ui.view='path';el.innerHTML=`<div class="dr-app">${pathHTML()}${ui.view==='session'?'<div class="dr-session" role="dialog" aria-modal="true"></div>':ui.view==='end'?endHTML():''}</div>`;if(ui.view==='session')renderSession();else stopTimer();}
function goalMs(){return S.goalMin*60e3;}
function planInfo(){const days=Math.max(1,Math.ceil((new Date(S.examDate+'T12:00')-Date.now())/DAY));const need=NODES.reduce((a,n)=>a+Math.max(0,3-lvl(n.id)),0);const perDay=need/days;
 const spent=Object.values(S.days).reduce((a,d)=>a+d.sessions,0);const daysUsed=Math.max(1,Math.ceil((Date.now()-new Date(S.started+'T00:00'))/DAY));return{days,need,perDay,pace:spent/daysUsed};}
function pathHTML(){const d=dayRec(),pi=planInfo(),due=dueCards().length,mins=Math.round(d.ms/60e3),gp=Math.min(100,Math.round(d.ms/goalMs()*100));const nxt=nextNode();const s=S.session;
 const done3=NODES.filter(n=>lvl(n.id)>=3).length,done1=NODES.filter(n=>lvl(n.id)>=1).length;
 return `<header class="dr-top"><div class="dr-brand"><span class="dr-logo">⚡</span><div><b>Daily drill</b><small>CCNA 200-301 v2.0</small></div></div>
 <div class="dr-stats"><span class="dr-stat" title="Day streak">🔥 <b>${S.streak.last===today()||S.streak.last===yesterday()?S.streak.n:0}</b></span><span class="dr-stat" title="XP today">⚡ <b>${d.xp}</b> XP</span><span class="dr-stat" title="Minutes today"><span class="dr-ring" style="--p:${gp}"></span><b>${mins}</b>/${S.goalMin} min</span><span class="dr-stat" title="Days to exam">📅 <b>${pi.days}</b> days</span></div>
 <button class="secondary-btn" data-dr="exit">Exit drill</button></header>
 ${s?`<div class="dr-resume"><b>Unfinished: ${esc(s.title)}</b><span>${s.i}/${s.queue.length} done. Your place is saved.</span><button class="primary-btn" data-dr="resume">Continue →</button><button class="text-btn inline" data-dr="drop">Discard</button></div>`:''}
 <div class="dr-layout"><div class="dr-path">${UNITS.map(u=>unitHTML(u,nxt)).join('')}</div>
 <aside class="dr-side"><section class="dr-card dr-today"><h3>Today's plan</h3><p class="small-print">${mins>=S.goalMin?'Daily goal reached. Extra practice is a bonus.':`${S.goalMin-mins} minutes to your daily goal.`}</p>
  <button class="dr-plan-row" data-dr="review" ${due?'':'disabled'}><span>🔁</span><span><b>Daily review</b><small>${due?due+(due===1?' card due':' cards due'):'Nothing due yet'}</small></span></button>
  <button class="dr-plan-row" data-dr="go" data-node="${nxt?.id||''}" ${nxt?'':'disabled'}><span>📘</span><span><b>${nxt?esc(nxt.title):'All done'}</b><small>${nxt?(lvl(nxt.id)>=3?'Legendary attempt':'Next: Level '+(lvl(nxt.id)+1)):''}</small></span></button>
  <button class="dr-plan-row" data-dr="speed"><span>⏱️</span><span><b>Subnet speed round</b><small>90 seconds · best ${S.speedBest}</small></span></button>
  <button class="dr-plan-row" data-dr="mistakes" ${S.mistakes.length?'':'disabled'}><span>🩹</span><span><b>Fix mistakes</b><small>${S.mistakes.length} to fix</small></span></button></section>
 <section class="dr-card"><h3>Exam countdown</h3><div class="dr-prog"><div style="width:${Math.round(done3/NODES.length*100)}%"></div></div><p class="small-print"><b>${done3}</b> of ${NODES.length} stops at Level 3 (recall) · ${done1} started.</p>
  <p class="small-print">To reach Level 3 everywhere by your exam, aim for about <b>${Math.max(1,Math.ceil(pi.perDay))}</b> lessons a day plus reviews. ${d.sessions>=Math.ceil(pi.perDay)?'✅ Today\'s target is done.':`Today: <b>${d.sessions}</b> of ${Math.max(1,Math.ceil(pi.perDay))} done.`}</p>
  <label class="dr-field">Exam date<input type="date" id="dr-exam" value="${esc(S.examDate)}"></label>
  <div class="dr-field"><span>Daily goal</span><div class="seg">${[15,30,60,90].map(m=>`<button class="${S.goalMin===m?'on':''}" data-dr="goal" data-v="${m}">${m} min</button>`).join('')}</div></div>
  <button class="tog ${S.sound?'on':''}" data-dr="sound" aria-pressed="${S.sound}"><span class="tog-track"><span></span></span><span class="tog-text"><b>Sound effects</b></span></button></section>
 <section class="dr-card"><h3>How this works</h3><p class="small-print">Each stop has 3 levels: <b>Learn</b> (recognize it), <b>Practice</b> (troubleshoot it), <b>Recall</b> (produce it from memory: type it, build it word by word). Then <b>Legendary</b>: timed, no hints. Missed questions come back until you get them, and everything returns on a spaced schedule (1, 2, 4, 8, 16 days) so it sticks for exam day.</p></section></aside></div>`;}
function unitHTML(u,nxt){const ns=unitNodes(u.id);const pct=Math.round(ns.reduce((a,n)=>a+Math.min(3,lvl(n.id)),0)/(ns.length*3)*100);const OFF=[0,56,84,56,0,-56,-84,-56];
 return `<section class="dr-unit" style="--uc:${u.color}"><div class="dr-unit-head"><div><small>UNIT ${u.n}${u.dom?' · '+[0,25,25,20,20,10][u.dom]+'% of exam':''}</small><h2>${esc(u.title)}</h2><p>${esc(u.desc)}</p></div><div class="dr-unit-side"><b>${pct}%</b>${S.tested[u.id]||pct>=34?'':`<button class="dr-chip-btn" data-dr="testout" data-unit="${u.id}">Test out</button>`}</div></div>
 <div class="dr-nodes">${ns.map((n,k)=>{const lv=lvl(n.id),un=unlocked(n),st=strength(n),isNext=nxt&&nxt.id===n.id,open=S.open===n.id;return `<div class="dr-node-wrap" style="--x:${OFF[k%8]}px">${isNext?'<span class="dr-bubble">START</span>':''}<button class="dr-node ${un?'':'locked'} ${lv>=4?'legend':''} ${isNext?'next':''}" style="--lv:${Math.min(lv,3)/3*100}" data-dr="node" data-node="${n.id}" aria-label="${esc(n.title)}, ${un?'level '+lv:'locked'}"><span class="dr-node-in">${un?(lv>=4?'👑':lv>=3?'⭐':u.icon):'🔒'}</span>${lv>=1&&st<.7?'<span class="dr-crack" title="Needs review">!</span>':''}</button><span class="dr-node-label">${esc(n.title)}</span>
  ${open?`<div class="dr-pop"><b>${esc(n.title)}</b><small>${esc(n.topic)} · ${lv>=4?'Legendary':'Level '+lv+' of 3'}${lv>=1&&st<.7?' · needs review':''}</small>${n.skills.length?`<small>Exam skills: ${n.skills.map(k=>esc(k.name)).join(' · ')}</small>`:''}<div class="dr-pips">${[1,2,3,4].map(i=>`<span class="${lv>=i?'on':''}">${i===4?'👑':i}</span>`).join('')}</div>${un?`<div class="btn-row">${lv<3?`<button class="primary-btn small" data-dr="start" data-node="${n.id}" data-level="${lv}">${['Start Level 1: Learn','Level 2: Practice','Level 3: Recall'][lv]}</button>`:''}${lv>=1?`<button class="secondary-btn" data-dr="start" data-node="${n.id}" data-level="${Math.max(0,Math.min(lv,3)-1)}">Practice</button>`:''}${lv>=3?`<button class="primary-btn small" data-dr="start" data-node="${n.id}" data-level="3">${lv>=4?'Legendary again':'Legendary 👑'}</button>`:''}${n.kind==='lesson'?`<button class="text-btn inline" data-topic="${n.ref}">Open full lesson</button>`:''}</div>`:'<p class="small-print">Finish Level 1 of the stop before this, or test out of the unit.</p>'}</div>`:''}</div>`;}).join('')}</div></section>`;}
function exBody(e){const sel=ui.sel,dis=ui.checked?'disabled':'';
 if(e.kind==='mc')return `<div class="dr-opts">${e.o.map((o,j)=>`<button class="dr-opt ${sel===j?'sel':''} ${ui.checked&&j===e.a?'right':''} ${ui.checked&&sel===j&&j!==e.a?'wrong':''}" data-dr="pick" data-v="${j}" ${dis}><span class="dr-key">${j+1}</span><span>${esc(o)}</span></button>`).join('')}</div>`;
 if(e.kind==='multi'){const s=sel||[];return `<p class="dr-sub">Choose ${e.k}.</p><div class="dr-opts">${e.o.map((o,j)=>`<button class="dr-opt ${s.includes(j)?'sel':''} ${ui.checked&&e.a.includes(j)?'right':''}" data-dr="pick" data-v="${j}" ${dis}><span class="dr-key">${j+1}</span><span>${esc(o)}</span></button>`).join('')}</div>`;}
 if(e.kind==='input')return `<input id="dr-input" class="dr-input ${ui.checked?(ui.result?'right':'wrong'):''}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Type your answer" value="${esc(ui.typed)}" ${dis}>${!S.session?.legend&&!ui.checked?`<button class="text-btn inline" data-dr="hint">💡 Hint</button><span class="dr-hint">${ui.hint?esc(hintOf(e.hint)):''}</span>`:''}`;
 if(e.kind==='build'){const used=new Set(ui.order);return `${e.cue?`<p class="dr-cue">${esc(e.cue)}</p>`:''}<div class="dr-answer-line">${ui.order.map((k,p)=>`<button class="dr-word on" data-dr="unword" data-p="${p}" ${dis}>${esc(e.bank[k])}</button>`).join('')||'<span class="small-print">Tap the words in order.</span>'}</div><div class="dr-bank">${e.bank.map((w,k)=>`<button class="dr-word ${used.has(k)?'used':''}" data-dr="word" data-k="${k}" ${used.has(k)||ui.checked?'disabled':''}>${esc(w)}</button>`).join('')}</div>`;}
 if(e.kind==='order'){const used=new Set(ui.order);return `<div class="dr-answer-line col">${ui.order.map((oi,p)=>`<button class="dr-word on" data-dr="unorder" data-p="${p}" ${dis}><b>${p+1}</b> ${esc(e.ord[oi])}</button>`).join('')||'<span class="small-print">Tap the steps in order.</span>'}</div><div class="dr-bank col">${e.view.filter(oi=>!used.has(oi)).map(oi=>`<button class="dr-word" data-dr="orderpick" data-v="${oi}" ${dis}>${esc(e.ord[oi])}</button>`).join('')}</div>`;}
 if(e.kind==='pairs'){if(!e.rv)e.rv=shuf(e.right.map((_,i)=>i));return `<div class="dr-pairs"><div>${e.left.map((l,i)=>`<button class="dr-pair ${ui.pairDone.includes(i)?'done':''} ${ui.pairSel===i?'sel':''} ${ui.bad==='l'+i?'bad':''}" data-dr="pl" data-v="${i}" ${ui.pairDone.includes(i)||ui.checked?'disabled':''}>${esc(l)}</button>`).join('')}</div><div>${e.rv.map(i=>`<button class="dr-pair r ${ui.pairDone.includes(i)?'done':''} ${ui.bad==='r'+i?'bad':''}" data-dr="pr" data-v="${i}" ${ui.pairDone.includes(i)||ui.checked?'disabled':''}>${esc(e.right[i])}</button>`).join('')}</div></div>`;}
 return '';}
const hintOf=a=>String(a).split(' ').map(w=>w[0]+'·'.repeat(Math.max(0,w.length-1))).join(' ');
function renderSession(){const box=root.querySelector('.dr-session');const s=S.session;if(!box||!s)return;const e=cur();if(!e){endSession();return;}
 if(s.legend&&!ui.checked&&!ui.tStarted){ui.tLeft=45000;ui.tStarted=e.id;}if(ui.tStarted!==e.id&&s.legend){ui.tLeft=45000;ui.tStarted=e.id;}
 const prog=s.type==='speed'?Math.min(100,(90000-s.speed.left)/900):Math.round(s.i/s.queue.length*100);const can=answeredNow(e);
 box.innerHTML=`<div class="dr-s-top"><button class="dr-x" data-dr="close" aria-label="Exit and save">✕</button><div class="dr-s-bar"><div style="width:${prog}%"></div></div>${s.legend||s.speed?`<span class="dr-clock" id="dr-clock">${s.speed?Math.ceil(s.speed.left/1000)+'s':Math.ceil(ui.tLeft/1000)+'s'}</span>`:''}${s.combo>=3?`<span class="dr-combo">🔥${s.combo}</span>`:''}<button class="dr-x" data-dr="say" aria-label="Read aloud">🔊</button></div>
 <div class="dr-s-body"><div class="dr-s-inner">${e.again?'<span class="dr-tag again">Let\'s try this again</span>':e.tag?`<span class="dr-tag">${esc(e.tag)}</span>`:''}${s.legend?'<span class="dr-tag legend">Legendary · no hints</span>':''}${s.speed?`<span class="dr-tag">✔ ${s.speed.ok} correct</span>`:''}
 ${e.x?`<div class="fx-exhibit"><small>EXHIBIT</small><pre>${esc(e.x)}</pre></div>`:''}<h2 class="dr-prompt">${esc(e.prompt).replace(/\n/g,'<br>')}</h2>${exBody(e)}${ui.flash?`<div class="dr-flash">${esc(ui.flash)}</div>`:''}</div></div>
 <div class="dr-s-foot ${ui.checked?(ui.result?'ok':'bad'):''}">${ui.checked?`<div class="dr-fb"><b>${ui.result?pick(['Nice!','Correct!','You got it!','Exactly.']):'Not quite.'}</b>${ui.result?'':`<p><span>Correct answer:</span> ${esc(rightAnswer(e))}</p>`}${e.w?`<p class="dr-why">${esc(e.w)}</p>`:''}</div><button class="dr-go" data-dr="next" id="dr-next">Continue</button>`:`<span class="small-print">${s.type==='speed'?'Enter to check':'Enter to check · 1–6 to choose'}</span><button class="dr-go" data-dr="check" ${can?'':'disabled'}>Check</button>`}</div>`;
 startTimer();const inp=box.querySelector('#dr-input');if(inp&&!ui.checked)inp.focus({preventScroll:true});else box.querySelector('#dr-next')?.focus({preventScroll:true});}
function endHTML(){const r=ui.end;if(!r)return '';const mm=Math.max(1,Math.round(r.ms/60e3));return `<div class="dr-session dr-end" role="dialog" aria-modal="true"><div class="dr-end-in"><div class="dr-trophy">${r.type==='speed'?'⏱️':r.legend&&r.lvUp?'👑':r.acc>=.9?'🏆':r.acc>=.7?'🎉':'💪'}</div><h2>${r.type==='speed'?`${r.speed.ok} correct in 90 seconds`:r.lvUp&&r.type==='node'?(r.legend?'Legendary!':`Level ${r.level+1} complete!`):'Session complete'}</h2><p>${esc(r.msg)}</p>
 <div class="dr-end-stats"><div><small>XP</small><b>+${r.xp}</b></div><div><small>${r.type==='speed'?'Accuracy':'First-try accuracy'}</small><b>${Math.round(r.acc*100)}%</b></div><div><small>Time</small><b>${mm} min</b></div>${r.type==='speed'?'':`<div><small>Best combo</small><b>🔥${r.best}</b></div>`}</div>
 <button class="dr-go" data-dr="done">Continue</button></div></div>`;}

/* ================= events ================= */
function act(b){const a=b.dataset.dr,s=S.session,e=cur();
 if(a==='exit'){stopTimer();save();(document.querySelector('.nav-btn[data-view="plan"]')||document.querySelector('.nav-btn[data-view="home"]'))?.click();return;}
 if(a==='node'){const n=NBY[b.dataset.node];S.open=S.open===n.id?null:n.id;save();rerender();return;}
 if(a==='start'){startSession('node',{node:b.dataset.node,level:Number(b.dataset.level)});return;}
 if(a==='go'){const n=NBY[b.dataset.node];if(n)startSession('node',{node:n.id,level:Math.min(3,lvl(n.id))});return;}
 if(a==='review'){startSession('review');return;}if(a==='mistakes'){startSession('mistakes');return;}if(a==='speed'){startSession('speed');return;}
 if(a==='testout'){startSession('testout',{unit:b.dataset.unit});return;}
 if(a==='resume'){resetUI();ui.view='session';render();return;}
 if(a==='drop'){S.session=null;save();rerender();return;}
 if(a==='goal'){S.goalMin=Number(b.dataset.v);save();rerender();return;}
 if(a==='sound'){S.sound=!S.sound;save();rerender();return;}
 if(a==='done'){ui.end=null;ui.view='path';render();return;}
 if(a==='close'){stopTimer();save();ui.view='path';render();toast('Saved. Pick up where you left off any time.');return;}
 if(a==='say'){const p=P();if(p?.speaking()){p.stop();return;}if(e)p?.speak([e.x?'Exhibit. '+e.x:'',e.prompt,...(e.o||[]).map((o,i)=>'Option '+(i+1)+': '+o+'.'),e.bank?'Words: '+e.bank.join(', '):'',e.left?'Terms: '+e.left.join(', '):''].join(' '));return;}
 if(!s||!e)return;
 if(a==='check'){if(e.kind==='input'){const inp=root.querySelector('#dr-input');if(inp)ui.typed=inp.value;}check();return;}
 if(a==='next'){next();return;}
 if(ui.checked)return;
 if(a==='pick'){const v=Number(b.dataset.v);if(e.kind==='mc')ui.sel=v;else{const cur=ui.sel||[];ui.sel=cur.includes(v)?cur.filter(x=>x!==v):cur.length<e.k?[...cur,v]:cur;}renderSession();return;}
 if(a==='hint'){ui.hint=true;renderSession();return;}
 if(a==='word'){ui.order.push(Number(b.dataset.k));renderSession();return;}
 if(a==='unword'||a==='unorder'){ui.order.splice(Number(b.dataset.p),1);renderSession();return;}
 if(a==='orderpick'){ui.order.push(Number(b.dataset.v));renderSession();return;}
 if(a==='pl'){ui.pairSel=Number(b.dataset.v);ui.bad=null;renderSession();return;}
 if(a==='pr'){const r=Number(b.dataset.v);if(ui.pairSel===null)return;if(r===ui.pairSel){ui.pairDone.push(r);ui.pairSel=null;sound(true);if(ui.pairDone.length===e.left.length)check();else renderSession();}else{ui.pairBad++;ui.bad='r'+r;sound(false);renderSession();setTimeout(()=>{ui.bad=null;if(ui.view==='session')renderSession();},450);}return;}}
function rerender(){const y=scrollY;render();scrollTo(0,y);}
root.addEventListener('click',ev=>{if(!root.querySelector('.dr-app'))return;const b=ev.target.closest('[data-dr]');if(!b||b.disabled)return;ev.stopPropagation();act(b);});
root.addEventListener('input',ev=>{if(ev.target.id==='dr-input'){ui.typed=ev.target.value;const btn=root.querySelector('[data-dr="check"]');if(btn)btn.disabled=!ui.typed.trim();}});
root.addEventListener('change',ev=>{if(ev.target.id==='dr-exam'&&ev.target.value){S.examDate=ev.target.value;save();rerender();}});
document.addEventListener('keydown',ev=>{if(!root.querySelector('.dr-session')||ev.ctrlKey||ev.metaKey||ev.altKey)return;if(ui.view==='end'&&ev.key==='Enter'){ev.preventDefault();root.querySelector('[data-dr="done"]')?.click();return;}const e=cur();if(!e)return;
 if(ev.key==='Escape'){act({dataset:{dr:'close'}});return;}
 if(ev.key==='Enter'){ev.preventDefault();if(ui.checked)next();else act({dataset:{dr:'check'}});return;}
 if(ev.target.id==='dr-input')return;const n=Number(ev.key);if(n>=1&&n<=6&&(e.kind==='mc'||e.kind==='multi')&&n<=e.o.length&&!ui.checked){act({dataset:{dr:'pick',v:String(n-1)}});}});
window.ATLAS_DRILL={render:el=>{if(!ui.view||ui.view==='end')ui.view='path';if(ui.view==='session'&&!S.session)ui.view='path';render(el);},seenExamCount:()=>Object.keys(S.cards).filter(k=>k.startsWith('b:')).length};
window.ATLAS_DRILL_TEST={NODES,CARDS,UNITS,state:()=>S,makeEx,nodeSession,isCorrect:(e,u)=>{Object.assign(ui,u);return isCorrect(e);},ui:()=>ui,cur};
})();
