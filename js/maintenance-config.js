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
        if (live || pending || navigating) return;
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
