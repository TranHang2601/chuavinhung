/* Chùa Vĩnh Hưng · Đổi giá trị OFFICIAL_HOST khi chuyển tên miền.
   Chỉ khai báo đúng tên máy chủ cần bảo trì, không gồm đường dẫn. */
(() => {
    'use strict';
    const OFFICIAL_HOST = 'chuavinhung.chuavinhhung.workers.dev';

    const page = window.location;
    if (!['https:', 'http:'].includes(page.protocol) || page.port ||
        page.hostname.toLowerCase() !== OFFICIAL_HOST.trim().toLowerCase()) return;

    const home = /^\/(?:index(?:\.html)?)?$/.test(page.pathname);
    const maintenance = /^\/bao-tri(?:\.html)?$/.test(page.pathname);
    if ((!home && !maintenance) || window.vinhhungMaintenanceConfigLoaded) return;
    window.vinhhungMaintenanceConfigLoaded = true;

    const databaseURL = 'https://chuavinhhung-web-default-rtdb.asia-southeast1.firebasedatabase.app';
    const key = 'settings/maintenance_mode';
    let navigating = false, live = false, pending = false, pollId = null, timeoutId;
    function apply(value) {
        if (navigating) return;
        const target = home && value === true ? '/bao-tri.html'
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
        if (pollId === null) pollId = setInterval(check, 30000);
        check();
    }
    try {
        const sdk = window.firebase;
        if (!sdk?.database) { fallback(); return; }
        if (!sdk.apps.length) sdk.initializeApp({databaseURL});
        timeoutId = setTimeout(fallback, 4500);
        sdk.database().ref(key).on('value', snap => {
            live = true;
            clearTimeout(timeoutId);
            if (pollId !== null) { clearInterval(pollId); pollId = null; }
            apply(snap.val());
        }, fallback);
    } catch { fallback(); }
})();
