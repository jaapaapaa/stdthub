const fs=require('fs'),vm=require('vm'),assert=require('assert');
for(const [label,df,af] of [['sci','data.js','app.js'],['math','math-data.js','math-app.js'],['thai','thai-data.js','thai-app.js']]){
 let elements=new Map(),saved={},listeners={},lastScroll='';
 const c2=new Proxy({measureText:()=>({width:30}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
 const el=id=>{if(!elements.has(id))elements.set(id,{id,innerHTML:'',textContent:'',getContext:()=>c2,scrollIntoView(){lastScroll=id},style:{},classList:{add(){},remove(){},toggle(){}},querySelectorAll:()=>[],setAttribute(){},dataset:{}});return elements.get(id)}
 const context={console,document:{getElementById:el,querySelectorAll:()=>[],createElement:()=>el('created')},window:{addEventListener(name,cb){(listeners[name]??=[]).push(cb)},scrollTo(){}},location:{_hash:'#home',get hash(){return this._hash},set hash(v){let n=v.startsWith('#')?v:'#'+v;let change=n!==this._hash;this._hash=n;if(change)(listeners.hashchange||[]).forEach(f=>f());},protocol:'file:'},navigator:{onLine:true},localStorage:{getItem:k=>saved[k]||null,setItem:(k,v)=>saved[k]=v},alert(){},confirm:()=>true,setTimeout:fn=>fn(),requestAnimationFrame:()=>1,cancelAnimationFrame(){},performance:{now:()=>0},setInterval:()=>1,clearInterval(){}};
 vm.createContext(context);
 vm.runInContext(fs.readFileSync('./'+df,'utf8')+'\n'+fs.readFileSync('./'+af,'utf8')+`
for(const l of LESSONS){
 showLesson(l.id);const html=view.innerHTML,ss=STUDY_SECTIONS.filter(s=>s.topic===l.id);
 if(!html.includes('บทเรียนฉบับเต็ม')||html.indexOf('บทเรียนฉบับเต็ม')>=html.indexOf('id="lab-section"')||ss.some(s=>!html.includes(s.meaning)||!html.includes(s.reason)||!html.includes(s.example)||!html.includes(s.answer)||!html.includes('study-'+(s.id||s.ids[0]))))throw Error('section '+l.id);
 if(typeof draw==='function'){draw($('lab').getContext('2d'),l.id,1);for(const a of l.controls){inputs[a[0]]=Array.isArray(a[2])?a[2].length-1:a[3];draw($('lab').getContext('2d'),l.id,2)}}
 if(typeof labs!=='undefined'){for(let j=0;j<labs[l.id].cases.length;j++){labIndex=j;renderLab();}}
}
mark(LESSONS[0].id);if(!state.learned.includes(LESSONS[0].id))throw Error('mark');
for(let n=0;n<3;n++){startExam(n);for(const id of active.ids)active.answers[id]=active.orders[id].indexOf(question(id).answer);submit();if(state.attempts.at(-1).score!==30)throw Error('score');if(!view.innerHTML.includes('ทบทวน'))throw Error('review link');}
if(typeof goStudy==='function')goStudy(Q[0].id);else openSection(Q[0].section);
if(!view.innerHTML.includes('บทเรียนฉบับเต็ม'))throw Error('review route');
if(JSON.parse(localStorage.getItem(key)).attempts.length!==3)throw Error('storage');
console.log('PASS',LESSONS.length,STUDY_SECTIONS.length,'3 x 30 score, review, storage',key);
`,context);
 console.log(label,'scroll anchor:',lastScroll);
 assert(lastScroll.startsWith('study-'));
}
