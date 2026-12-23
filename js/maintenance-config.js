// V58 • Tạm dừng Realtime Database ở từng trang công khai, kể cả form trong iframe.
// Không đăng xuất khách, không xóa dữ liệu đang nhập. Thời gian tính bằng mili giây.
(()=>{
 'use strict';
 if(/^\/admin(?:\/|$)/i.test(location.pathname)||window.vhPublic58)return;
 const IDLE=5*60000, HIDDEN=60000;
 let last=Date.now(), hiddenAt=document.hidden?last:null, timer, stopped=null;
 const busy=()=>document.querySelector('#review-dialog[aria-busy="true"],#question-form #send:disabled') ||
    Array.from(document.querySelectorAll('#questions button:disabled')).some(b=>b.textContent.trim().startsWith('Hữu ích'));
 function plan(ms){
   clearTimeout(timer);
   timer=setTimeout(check,Math.max(1,ms));
 }
 function check(){
   if(stopped)return;
   // V36 đã tự xử lý tab ẩn trên sáu trang đọc qua Worker.
   if(hiddenAt!==null&&window.VH36?.follow)return;
   const ms=(hiddenAt===null?last+IDLE:hiddenAt+HIDDEN)-Date.now();
   if(ms>0)return plan(ms);
   if(busy())return plan(3000);
   const sdk=window.firebase;
   if(!sdk?.apps?.length||!sdk.database)return plan(15000);
   try{
     const db=sdk.database();
     db.goOffline();
     stopped=db;
   }catch{plan(15000)}
 }
 function wake(){
   if(document.hidden)return;
   last=Date.now();hiddenAt=null;
   if(stopped){
     try{stopped.goOnline();stopped=null}
     catch{setTimeout(wake,3000);return}
     window.dispatchEvent(new Event('vh58-online'));
   }
   plan(IDLE);
 }
 function visibility(){
   if(!document.hidden)return wake();
   if(hiddenAt===null)hiddenAt=Date.now();
   check();
 }
 window.vhPublic58={get paused(){return !!stopped}};
 for(const e of ['pointerdown','pointermove','touchstart','keydown','wheel','input','click','submit']){
   window.addEventListener(e,ev=>{
     if(!ev.isTrusted&&e!=='submit')return;
     if(e==='pointermove'&&!stopped&&Date.now()-last<1000)return;
     wake();
   },{passive:true,capture:true});
 }
 // Chỉ tính cuộn trang dọc, không tính chuyển ảnh hoặc băng tin tự chạy.
 let y=scrollY;
 window.addEventListener('scroll',()=>{if(scrollY!==y){y=scrollY;wake()}},{passive:true});
 document.addEventListener('visibilitychange',visibility);
 window.addEventListener('pageshow',visibility);
 window.addEventListener('focus',wake);
 check();
})();

/* Chùa Vĩnh Hưng · Đổi giá trị OFFICIAL_HOST khi chuyển tên miền.
   Chỉ khai báo đúng tên máy chủ cần bảo trì, không gồm đường dẫn. */
(() => {
    'use strict';
    const OFFICIAL_HOST = 'chuavinhung.chuavinhhung.workers.dev';

    const page = window.location;
    if (!['https:', 'http:'].includes(page.protocol) || page.port ||
        page.hostname.toLowerCase() !== OFFICIAL_HOST.trim().toLowerCase()) return;

    let path = page.pathname;
    try { path = decodeURIComponent(path); } catch {}
    path = path.replace(/\/+$/, '').toLowerCase();
    if (/(?:^|\/)admin(?:\.html|\/|$)/.test(path) || window.vinhhungMaintenanceConfigLoaded) return;
    const maintenance = /^\/bao-tri(?:\.html)?$/.test(path);
    window.vinhhungMaintenanceConfigLoaded = true;

    const databaseURL = 'https://chuavinhhung-web-default-rtdb.asia-southeast1.firebasedatabase.app';
    const key = 'settings/maintenance_mode';
    let navigating = false, live = false, pending = false, pollId = null, timeoutId;
    function apply(value) {
        if (navigating) return;
        const target = !maintenance && value === true ? '/bao-tri.html'
            : maintenance && (value === false || value === null) ? '/' : '';
        if (target) {
            navigating = true;
            page.replace(target);
        }
    }
    // Chỉ dùng REST nếu thư viện Firebase không tải được hoặc chưa trả dữ liệu.
    async function check() {
        if (window.vhPublic58?.paused || live || pending || navigating) return;
        pending = true;
        const controller = new AbortController();
        const stop = setTimeout(() => controller.abort(), 8000);
        try {
            const response = await fetch(databaseURL + '/' + key + '.json', {
                cache: 'no-store', signal: controller.signal
            });
            if (!response.ok) return;
            const value = await response.json();
            if (!live) apply(value);
        } catch {
            // Lỗi mạng không đồng nghĩa với việc Admin đã tắt bảo trì.
        } finally {
            clearTimeout(stop);
            pending = false;
        }
    }
    function fallback() {
        live = false;
        clearTimeout(timeoutId);
        if (pollId === null) pollId = setInterval(check, 15000);
        check();
    }
    window.addEventListener('vh58-online',check);
    window.addEventListener('online',check);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)check();});
    window.addEventListener('pageshow',e=>{if(e.persisted)fallback();});
    function connect() {
    try {
        const sdk = window.firebase;
        if (!sdk?.database) { fallback(); return; }
        if (!sdk.apps.length) sdk.initializeApp({databaseURL});
        timeoutId = setTimeout(fallback, 3200);
        sdk.database().ref(key).on('value', snap => {
            live = true;
            clearTimeout(timeoutId);
            if (pollId !== null) { clearInterval(pollId); pollId = null; }
            apply(snap.val());
        }, fallback);
    } catch { fallback(); }
    }
    if(document.readyState==='loading'){
        document.addEventListener('DOMContentLoaded',connect,{once:true});
        setTimeout(check,1800);
    }else connect();
})();
