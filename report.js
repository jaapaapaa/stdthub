'use strict';
window.StdReport=(()=>{
 const PROFILE='stdthub-v5-active-keyword', PREFIX='stdthub-v5-report:', MAX_QUEUE=100;
 let profile='';try{profile=sessionStorage.getItem(PROFILE)||''}catch{}
 const panel=()=>document.getElementById('report-panel');
 let busy=false,nextTry=0;
 const endpoint=()=>{const url=window.STDTHUB_REPORT_URL||'';return /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url)?url:''};
 const profileOK=x=>/^[a-zA-Z0-9_-]{4,32}$/.test(x);
 function entries(){const a=[];try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith(PREFIX)){try{const value=JSON.parse(localStorage.getItem(k));if(value&&value.id)a.push(value)}catch{}}}}catch{}return a.sort((x,y)=>x.clientTime-y.clientTime)}
 function show(msg){const e=document.getElementById('report-status');if(e)e.textContent=msg}
 function status(){let n=entries().filter(e=>e.keyword===profile).length;show(!profile?'กรอก Keyword ก่อนเริ่มทำข้อสอบ':!endpoint()?'ยังไม่ได้ตั้งค่า Apps Script · รอส่ง '+n+' รายงาน':n?'รอส่ง/ยืนยัน '+n+' รายงาน':'ไม่มีรายงานค้างส่ง')}
 function init(){
  if(!panel())return;
  panel().innerHTML='<div class="report-title">รายงานผลทางอีเมล</div><form id="report-form"><label for="report-keyword">Keyword ผู้เรียน</label><input id="report-keyword" type="password" autocomplete="off" maxlength="32" minlength="4" required placeholder="กรอก Keyword"><button class="btn secondary" type="submit">เลือก / สลับผู้เรียน</button></form><div id="report-current" class="muted"></div><p class="report-note">เมื่อส่งข้อสอบ คะแนนและรายละเอียดคำตอบจะถูกส่งให้ผู้ดูแลทางอีเมล</p><div id="report-status" role="status" aria-live="polite"></div><button id="report-retry" type="button" class="btn secondary">ส่งรายงานที่ค้าง</button><button id="report-exit" type="button" class="btn secondary">ออกจากผู้เรียน</button>';
  document.getElementById('report-current').textContent=profile?'กำลังใช้ Keyword ที่กรอกในแท็บนี้':'ยังไม่ได้เลือกผู้เรียน';
  document.getElementById('report-exit').hidden=!profile;
  document.getElementById('report-form').onsubmit=e=>{e.preventDefault();const value=document.getElementById('report-keyword').value.trim();if(!profileOK(value)){show('Keyword ต้องเป็นตัวอักษรอังกฤษ ตัวเลข หรือ _ - 4–32 ตัว');return}try{sessionStorage.setItem(PROFILE,value)}catch{show('เบราว์เซอร์ไม่อนุญาตบันทึกผู้เรียน กรุณาเปิดการจัดเก็บ');return}if(value!==profile)location.reload();else{status();flush(true)}};
  document.getElementById('report-exit').onclick=()=>{try{sessionStorage.removeItem(PROFILE);location.reload()}catch{show('ออกจากผู้เรียนไม่ได้')}};
  document.getElementById('report-retry').onclick=()=>flush(true);
  status();
 }
 function key(base){return profile?base+':learner:'+profile:base}
 function ensure(){if(profileOK(profile)){if(entries().length>=MAX_QUEUE){show('คิวรายงานเต็ม กรุณาส่งรายงานค้างก่อน');return false}return true;}show('กรุณากรอก Keyword ก่อนเริ่มทำข้อสอบ');document.getElementById('report-keyword')?.focus();return false}
 function uuid(){return crypto.randomUUID?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')}
 function enqueue(subject,attempt){
  if(!profileOK(profile))return false;
  const data={id:uuid(),keyword:profile,subject,clientTime:attempt.time,answers:attempt.details.map(d=>({id:d.id,answer:d.answer??null}))};
  try{if(entries().length>=MAX_QUEUE){show('คิวรายงานเต็ม กรุณาส่งคิวก่อนทำข้อสอบใหม่');return false}localStorage.setItem(PREFIX+data.id,JSON.stringify(data));}catch{show('บันทึกรายงานลงคิวไม่ได้ พื้นที่จัดเก็บอาจเต็ม');return false}
  status();flush(false);return true;
 }
 // Only random report IDs are checked by JSONP; never put keyword or answers in a URL.
 function receipt(id){return new Promise((resolve)=>{
  if(!endpoint()){resolve('unknown');return}
  const callback='stdHubReceipt_'+uuid().replaceAll('-','');
  const script=document.createElement('script');let done=false;
  const finish=value=>{if(done)return;done=true;clearTimeout(timer);script.remove();delete window[callback];resolve(value)};
  window[callback]=v=>finish(v&&v.id===id&&['sent','rejected','pending','unknown'].includes(v.status)?v.status:'unknown');
  script.onerror=()=>finish('unknown');
  const timer=setTimeout(()=>finish('unknown'),10000);
  script.src=endpoint()+'?action=receipt&id='+encodeURIComponent(id)+'&callback='+callback+'&t='+Date.now();document.head.appendChild(script);
 })}
 async function flush(force){
  if(busy)return;if(!endpoint()){status();return;}if(!navigator.onLine){show('ออฟไลน์ · เก็บรายงานรอส่งเมื่อออนไลน์');return}
  if(!force&&Date.now()<nextTry)return;
  busy=true;nextTry=Date.now()+30000;
  try{
   // Only send the active learner's queue. Switching profiles never mixes reports.
   for(const data of entries().filter(e=>e.keyword===profile)){
    show('กำลังส่งและรอใบยืนยัน…');
    let state=await receipt(data.id);
    if(state==='unknown'){
     const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),20000);try{await fetch(endpoint(),{method:'POST',mode:'no-cors',credentials:'omit',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(data),signal:controller.signal});}catch{show('ส่งไม่สำเร็จ · เก็บคิวไว้');break;}finally{clearTimeout(timeout);}
     state=await receipt(data.id);
    }
    if(state==='sent'){localStorage.removeItem(PREFIX+data.id);show('ยืนยันส่งอีเมลแล้ว');}
    else if(state==='rejected'){show('รายงานถูกปฏิเสธ · ตรวจ Keyword และการตั้งค่า Apps Script (ข้อมูลยังอยู่ในคิว)');break}
    else{show('ยังไม่ได้รับการยืนยัน · เก็บคิวไว้และลองใหม่ภายหลัง');break}
   }
  }finally{busy=false;if(!entries().some(e=>e.keyword===profile))show('ไม่มีรายงานค้างส่ง · ส่งสำเร็จเมื่อได้รับใบยืนยันเท่านั้น')}
 }
 window.addEventListener('online',()=>flush(true));window.addEventListener('load',()=>{init();flush(false)});setInterval(()=>{if(entries().some(e=>e.keyword===profile))flush(false)},60000);
 return {key,ensure,enqueue};
})();
