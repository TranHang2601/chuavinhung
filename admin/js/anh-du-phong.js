/* Chùa Vĩnh Hưng • Xử lý anh-du-phong. Giữ nguyên tên trường khi đồng bộ với Firebase. */
(() => {
    document.addEventListener('error',e=>{
        const img=e.target;
        if(!img.matches?.('#overview-recent-news-list img,#news-table-body img,#video-table-body img'))return;
        const icon=document.createElement('span');
        icon.className='av-placeholder fa-regular fa-image';
        icon.setAttribute('aria-label','Chưa có hình');
        icon.setAttribute('role','img');
        img.replaceWith(icon);
    },true);
    const date = new Intl.DateTimeFormat('vi-VN', {weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Ho_Chi_Minh'});
    const paint=()=>{const d=date.format(new Date());document.getElementById('av-date').textContent=d.charAt(0).toUpperCase()+d.slice(1)};
    paint(); document.addEventListener('visibilitychange',paint);
    document.querySelectorAll('.av-metrics [role=button]').forEach(card=>card.addEventListener('keydown',e=>{
        if(e.key==='Enter'||e.key===' '){e.preventDefault();card.click()}
    }));
    document.querySelectorAll('#admin-sidebar .tab-btn,#mobile-quick-nav [data-nav-target]').forEach(btn=>btn.addEventListener('click',()=>window.scrollTo(0,0)));
    document.querySelectorAll('[id^="modal-"] button[onclick^="close"]').forEach(b=>{
        if(!b.textContent.trim()&&!b.hasAttribute('aria-label'))b.setAttribute('aria-label','Đóng');
    });
})();
