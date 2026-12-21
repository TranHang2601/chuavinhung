// V36 • Nếu đổi tên Worker, chỉ sửa địa chỉ EDGE. Đặt EDGE='' để dùng Firebase trực tiếp.
(()=>{
 'use strict';
 const EDGE='https://chuavinhhung-public.chuavinhhung.workers.dev';
 if(!EDGE||location.origin!=='https://chuavinhung.chuavinhhung.workers.dev')return;
 const pending=new Map();
 let retryAt=0;
 async function load(key){
   const ctl=new AbortController(), timer=setTimeout(()=>ctl.abort(),3500);
   try{
     const r=await fetch(EDGE+'/'+key,{credentials:'omit',signal:ctl.signal,redirect:'error'});
     if(!r.ok||!['HIT','MISS'].includes(r.headers.get('X-VH-Cache')))throw Error();
     const value=await r.json();
     if(value!==null&&(typeof value!=='object'||typeof value.error==='string'))throw Error();
     return value;
   }catch(e){retryAt=Date.now()+60000;throw e}
   finally{clearTimeout(timer)}
 }
 window.VH36={
   async read(key,direct){
     if(Date.now()>=retryAt){
       if(!pending.has(key))pending.set(key,load(key).finally(()=>pending.delete(key)));
       try{return await pending.get(key)}catch{}
     }
     return direct();
   },
   // Chỉ làm mới khi trang còn được sử dụng. Dừng khi tab ẩn.
   follow(fn,delay,enabled=()=>true){
     let last=0,seen=Date.now();
     const tick=()=>{
       const now=Date.now();
       if(document.hidden||!enabled()||now-seen>300000||now-last<delay)return;
       last=now;fn();
     };
     function wake(){seen=Date.now();tick()}
     for(const e of ['pointerdown','keydown','scroll','online','pageshow','visibilitychange'])
       (e==='visibilitychange'?document:window).addEventListener(e,wake,{passive:true});
     setInterval(tick,15000);tick();return tick;
   }
 };
})();
// Sáu trang chỉ đọc. Form nằm trong iframe riêng, không ngắt kết nối của form.
(()=>{
 if(!window.VH36)return;
 let timer,paused;
 function resume(){
  clearTimeout(timer);
  if(paused){paused.goOnline();paused=null}
 }
 function visibility(){
  resume();
  if(document.hidden)timer=setTimeout(()=>{
    if(document.hidden&&window.firebase?.apps?.length&&firebase.database){
      const db=firebase.database();
      db.goOffline();paused=db;
    }
  },60000);
 }
 document.addEventListener('visibilitychange',visibility);
 window.addEventListener('pageshow',visibility);
 visibility();
})();
