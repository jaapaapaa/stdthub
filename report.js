'use strict';
window.StdReport=(()=>{
 const SKEY='stdthub-v6-session', MODE='stdthub-v6-mode', PREFIX='stdthub-v6-report:', MAX_QUEUE=100;
 const endpoint=()=>{const u=window.STDTHUB_REPORT_URL||'';return /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(u)?u:''};
 const storageGet=(store,k)=>{try{return store.getItem(k)}catch{return null}};
 const parse=s=>{try{return JSON.parse(s)}catch{return null}};
 const hex=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>b.toString(16).padStart(2,'0')).join('');
 const validProfile=s=>s&&typeof s.keyword==='string'&&/^[A-Za-z0-9_-]{4,32}$/.test(s.keyword)&&/^[a-f0-9]{64}$/.test(s.token||'')&&Number.isFinite(s.expires)&&s.expires>Date.now();
 const tabMode=storageGet(sessionStorage,MODE);
 let profile=tabMode==='guest'?null:parse(storageGet(sessionStorage,SKEY))||parse(storageGet(localStorage,SKEY));
 if(!validProfile(profile))profile=null;
 let busy=false,nextTry=0,loginBusy=false;
 const $=id=>document.getElementById(id);
 const entries=()=>{const out=[];try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith(PREFIX)){const v=parse(localStorage.getItem(k));if(v&&v.id)out.push(v)}}}catch{}return out.sort((a,b)=>a.clientTime-b.clientTime)};
 const show=msg=>{if($('report-status'))$('report-status').textContent=msg};
 function status(){if(!profile){show('Guest · บันทึกผลเฉพาะในอุปกรณ์นี้');return}if(!validProfile(profile)){show('กรุณาเข้าสู่ระบบใหม่');return}show('ผู้เรียนลงทะเบียน · '+profile.keyword);}
 function setMode(next,remember=false){
  try{
   sessionStorage.removeItem(SKEY);localStorage.removeItem(SKEY);
   if(next){sessionStorage.setItem(MODE,'registered');(remember?localStorage:sessionStorage).setItem(SKEY,JSON.stringify(next));}
   else sessionStorage.setItem(MODE,'guest');
   location.reload();
  }catch{show('เบราว์เซอร์ไม่อนุญาตบันทึกข้อมูล กรุณาตรวจสอบการตั้งค่า')}
 }
 function receipt(action,id){return new Promise(resolve=>{
  if(!endpoint()){resolve({status:'unknown'});return}
  const cb='stdHubReceipt_'+hex(16),script=document.createElement('script');let ended=false;
  const finish=v=>{if(ended)return;ended=true;clearTimeout(timer);script.remove();delete window[cb];resolve(v)};
  window[cb]=v=>finish(v&&v.id===id?v:{status:'unknown'});
  script.onerror=()=>finish({status:'unknown'});
  const timer=setTimeout(()=>finish({status:'unknown'}),10000);
  script.src=endpoint()+'?action='+action+'&id='+encodeURIComponent(id)+'&callback='+cb+'&t='+Date.now();
  document.head.appendChild(script);
 })}
 async function post(data){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);
  try{await fetch(endpoint(),{method:'POST',mode:'no-cors',credentials:'omit',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(data),signal:controller.signal})}finally{clearTimeout(timer)}
 }
 async function login(keyword,password,remember){
  if(loginBusy)return;
  if(!endpoint()){show('ยังไม่ได้เปิดใช้งานบัญชีลงทะเบียน');return}
  if(!navigator.onLine){show('ต้องเชื่อมต่ออินเทอร์เน็ตเพื่อเข้าสู่ระบบครั้งแรก');return}
  if(!/^[A-Za-z0-9_-]{4,32}$/.test(keyword)||!/^[A-Za-z0-9]{7,64}$/.test(password)){show('กรุณาตรวจสอบ Keyword และ Password');return}
  loginBusy=true;const button=$('report-login');if(button)button.disabled=true;
  show('กำลังตรวจสอบข้อมูล…');
  try{
   // Browser generates high-entropy token. The server registers it only after verifying the password.
   // Token/password travel only in HTTPS POST body; poll status by an independent random id.
   const id=hex(16),token=hex(32);await post({action:'login',id,token,keyword,password});
   let result=await receipt('loginReceipt',id);
   if(result.status==='unknown'){await new Promise(r=>setTimeout(r,900));result=await receipt('loginReceipt',id)}
   if(result.status==='accepted'&&Number.isFinite(result.expires)&&result.expires>Date.now()){
    if(profile&&validProfile(profile)&&profile.token!==token)try{await post({action:'logout',token:profile.token})}catch{}
    setMode({keyword,token,expires:result.expires},remember);return
   }
   show(result.status==='locked'?'ลองรหัสผ่านผิดหลายครั้ง กรุณารอ 15 นาที':result.status==='denied'?'Keyword หรือ Password ไม่ถูกต้อง':'ยังตรวจสอบไม่ได้ กรุณาลองใหม่ภายหลัง');
  }catch{show('เชื่อมต่อไม่ได้ กรุณาลองใหม่')}
  finally{loginBusy=false;if(button)button.disabled=false;if($('report-password'))$('report-password').value=''}
 }
 async function leave(){
  const old=profile;profile=null;
  // Clear local session immediately; revocation is best effort if offline.
  try{sessionStorage.removeItem(SKEY);localStorage.removeItem(SKEY);sessionStorage.setItem(MODE,'guest')}catch{}
  if(old&&endpoint()&&navigator.onLine){try{await post({action:'logout',token:old.token})}catch{}}
  location.reload()
 }
 function init(){
  const panel=$('report-panel');if(!panel)return;
  panel.innerHTML='<div class="report-title">บัญชีผู้เรียน</div><div id="report-current" class="muted"></div><form id="report-form"><div class="report-fields"><label for="report-keyword">Keyword</label><input id="report-keyword" type="text" autocomplete="username" maxlength="32" required placeholder="กรอก Keyword"><label for="report-password">Password</label><div class="report-password-wrap"><input id="report-password" type="password" autocomplete="current-password" maxlength="64" required placeholder="กรอก Password"><button id="report-toggle" type="button" class="btn secondary">แสดง</button></div></div><label class="remember"><input id="report-remember" type="checkbox"> จดจำการเข้าสู่ระบบ 7 วัน</label><button id="report-login" class="btn" type="submit">เข้าสู่ระบบ</button><button id="report-guest" type="button" class="btn secondary">เข้าใช้งานแบบ Guest</button></form><div id="report-registered-actions"><button id="report-exit" type="button" class="btn secondary">ออกจากระบบ / สลับผู้เรียน</button></div><p class="report-note">บัญชีผู้เรียนลงทะเบียนมีการบันทึกและติดตามผลการเรียน</p><details class="report-privacy"><summary>ความเป็นส่วนตัว</summary><p>เมื่อผู้เรียนลงทะเบียนส่งข้อสอบ ระบบจะบันทึกผล คะแนน รายละเอียดคำตอบ เวลา และจำนวนรอบเพื่อแชร์ให้ผู้ดูแล ผู้เรียน Guest บันทึกคะแนนในอุปกรณ์นี้เท่านั้น ไม่แชร์ผลกับผู้ดูแล</p></details><div id="report-status" role="status" aria-live="polite"></div>';
  $('report-current').textContent=profile?'เข้าสู่ระบบแล้ว':'เลือกบัญชีลงทะเบียนหรือเรียนแบบ Guest';
  $('report-form').hidden=!!profile;$('report-registered-actions').hidden=!profile;
  $('report-form').onsubmit=e=>{e.preventDefault();const k=$('report-keyword').value.trim(),pw=$('report-password').value,remember=$('report-remember').checked;login(k,pw,remember)};
  $('report-toggle').onclick=()=>{const input=$('report-password'),showing=input.type==='text';input.type=showing?'password':'text';$('report-toggle').textContent=showing?'แสดง':'ซ่อน'};
  $('report-guest').onclick=()=>profile?leave():setMode(null);
  $('report-exit').onclick=()=>leave();
  status()
 }
 function key(base){return profile?base+':learner:'+profile.keyword:base}
 function ensure(){if(!profile)return true;if(!validProfile(profile)){show('หมดเวลาการเข้าสู่ระบบ กรุณาออกจากระบบและเข้าสู่ระบบใหม่');return false}if(entries().length>=MAX_QUEUE){show('พื้นที่พักข้อมูลเต็ม กรุณาเชื่อมต่ออินเทอร์เน็ตก่อนทำข้อสอบใหม่');return false}return true}
 function enqueue(subject,attempt){
  // Guest's results stay entirely local.
  if(!profile)return true;
  const data={id:hex(16),keyword:profile.keyword,subject,clientTime:attempt.time,answers:attempt.details.map(d=>({id:d.id,answer:d.answer??null}))};
  try{if(entries().length>=MAX_QUEUE)return false;localStorage.setItem(PREFIX+data.id,JSON.stringify(data))}catch{return false}
  flush(false);return true
 }
 async function flush(force){
  if(busy||!validProfile(profile)||!endpoint()||!navigator.onLine||(!force&&Date.now()<nextTry))return;
  busy=true;nextTry=Date.now()+30000;const active=profile;
  try{
   for(const data of entries().filter(e=>e.keyword===active.keyword)){
    if(!profile||profile.token!==active.token||!validProfile(active))break;
    let result=await receipt('receipt',data.id);
    if(result.status==='unknown'){
     try{await post({action:'report',id:data.id,token:active.token,subject:data.subject,clientTime:data.clientTime,answers:data.answers})}catch{break}
     result=await receipt('receipt',data.id);
    }
    if(result.status==='sent')localStorage.removeItem(PREFIX+data.id);else break
   }
  }catch{}finally{busy=false}
 }
 window.addEventListener('online',()=>flush(true));window.addEventListener('load',()=>{init();flush(false)});setInterval(()=>{if(profile&&entries().some(e=>e.keyword===profile.keyword))flush(false)},60000);
 return {key,ensure,enqueue};
})();
