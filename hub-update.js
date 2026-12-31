'use strict';
(() => {
 const status=document.getElementById('cache-status');
 if(!('serviceWorker' in navigator)||location.protocol==='file:'){status.textContent='V4 · เปิดผ่านไฟล์';return}
 let old=!!navigator.serviceWorker.controller;
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(old){old=false;location.reload()}else old=true});
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(async reg=>{await reg.update().catch(()=>{});await navigator.serviceWorker.ready;status.textContent='V4 · พร้อมใช้งานออฟไลน์'}).catch(()=>{status.textContent='V4 · ยังไม่พร้อมออฟไลน์'});
})();
