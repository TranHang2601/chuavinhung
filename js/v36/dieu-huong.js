/* Chùa Vĩnh Hưng • Menu và chân trang dùng chung. Liên kết hiện hành được đánh dấu theo trang. */
// Điều hướng và chân trang có sẵn trong trang chủ, cập nhật từ các mục công khai của Admin.
(() => {
    'use strict';
    // Chỉ dùng mã công khai của Cloudflare Web Analytics, không nhập API key.
    const webAnalyticsToken='';
    if(/^[a-f0-9]{32}$/i.test(webAnalyticsToken)&&location.protocol==='https:'&&self===top&&!['localhost','127.0.0.1'].includes(location.hostname)&&!document.querySelector('script[data-cf-beacon]')){
        const beacon=document.createElement('script');
        beacon.dataset.cfBeacon=JSON.stringify({token:webAnalyticsToken});
        beacon.src='https://static.cloudflareinsights.com/beacon.min.js';
        beacon.async=true;document.head.append(beacon);
    }
    const homePage=document.documentElement.hasAttribute('data-vh-home');
    const contactPage=document.currentScript.hasAttribute('data-contact');
    const databaseURL = 'https://chuavinhhung-web-default-rtdb.asia-southeast1.firebasedatabase.app';

    // Giới hạn cả thời gian tải phần thân, kể cả khi trình duyệt đã nhận HTTP 200.
    // Gửi yêu cầu dữ liệu. Kiểm tra phản hồi trước khi cập nhật màn hình.
    function request(url){
        const key=new URL(url).pathname.slice(1,-5);
        return window.VH36 ? VH36.read(key,()=>direct(url)) : direct(url);
    }
    async function direct(url, timeout = 6500) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeout);
        try {
            const response = await fetch(url, {
                signal: controller.signal,
                cache: 'no-cache'
            });
            if (!response.ok) {
                throw Object.assign(new Error('HTTP ' + response.status), { status: response.status });
            }
            return await response.json();
        } finally {
            clearTimeout(timer);
        }
    }

    async function readMenuNode(name) {
        const data = await request(databaseURL + '/' + name + '.json');
        if (data == null) return null;
        if (typeof data !== 'object' || typeof data.error === 'string') {
            throw new Error('Dữ liệu menu không hợp lệ.');
        }
        return Object.keys(data).length ? data : null;
    }

    async function readMenu() {
        // Admin ghi ở /menu. Không tra nhánh cũ khi quản trị viên đã ẩn hết các mục.
        try {
            const primary = await readMenuNode('menu');
            if (primary) return primary;
        } catch (error) {
            if (![401, 403, 404].includes(error.status)) throw error;
        }
        try {
            return await readMenuNode('menus');
        } catch (error) {
            if (error.status === 404) return null;
            throw error;
        }
    }

    const readPublic = path => request(databaseURL + '/' + path + '.json');
    const byId = id => document.getElementById(id);
    const all = (q, parent = document) => [...parent.querySelectorAll(q)];
    const make = (tag, text) => {
        const node = document.createElement(tag);
        if (text) node.textContent = text;
        return node;
    };
    const text = value => typeof value === 'string' ? value.trim() : '';
    function safeLink(raw) {
        const value = text(raw);
        if (!value || /[\u0000-\u001F]/.test(value)) return '';
        try {
            const url = new URL(value, document.baseURI);
            if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return '';
            return value;
        } catch { return ''; }
    }
    function glyph(id) {
        const node = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        const use = document.createElementNS(node.namespaceURI, 'use');
        node.setAttribute('class','icon');
        node.setAttribute('viewBox','0 0 24 24');
        node.setAttribute('aria-hidden','true');
        use.setAttribute('href','#vh-ic-' + id);
        node.append(use);
        return node;
    }
    function logo(root) {
        all('.real-logo',root).forEach(img => {
            const ready = () => { img.hidden = !img.naturalWidth; };
            img.addEventListener('load',ready);
            if (img.complete) ready();
        });
    }
    const known = /^(?:(?:\.\/)?pages\/|\/pages\/)(index|gioi-thieu|tin-tuc|video|lien-he|hoi-dap|chi-tiet-tin-tuc)\.html([?#].*)?$/i;
    function menuRows(data) {
        if (!data || typeof data !== 'object' || !Object.keys(data).length) return null;
        return Object.values(data)
            .filter(item => item && item.hidden !== true && item.hidden !== 'true' && text(item.title))
            .sort((a,b) => (Number(a.order ?? 99) || 0) - (Number(b.order ?? 99) || 0))
            .map(item => ({ title:text(item.title), url:safeLink(item.url).replace(known,'$1.html$2') }))
            .filter(item => item.url);
    }
    function anchor(item) {
        const link = make('a',item.title);
        link.href = !homePage && /^#(?:dang-ky|gioi-thieu|phat-phap|tin-tuc)$/.test(item.url) ? 'index.html'+item.url : item.url;
        const path = s => s.split('/').pop().replace(/\.html$/i,'') || 'index';
        const current = path(location.pathname);
        if (link.origin === location.origin && (!link.hash || link.hash === location.hash)
            && (path(link.pathname) === current || (current === 'chi-tiet-tin-tuc' && path(link.pathname) === 'tin-tuc'))) {
            link.setAttribute('aria-current','page');
        }
        return link;
    }
    const defaultRows = [
        ['Trang chủ','index.html'], ['Giới thiệu','gioi-thieu.html'], ['Tin tức & Khóa tu','tin-tuc.html'],
        ['Pháp thoại','video.html'], ['Hỏi đáp','hoi-dap.html'], ['Liên hệ','lien-he.html']
    ].map(([title,url])=>({title,url}));
    let rows = defaultRows,customLibrary=false;
    const mq = matchMedia('(min-width:1000px)');
    // Cho menu chiếm một hàng riêng khi không còn đủ chỗ cạnh logo.
    let pendingFrame = 0;
    function fitNav() {
        const bar=byId('home-header')?.querySelector('.bar');
        if (!bar) return;
        const nav=byId('site-nav'), list=byId('nav-items');
        bar.classList.remove('two-rows');
        if (mq.matches && list.children.length) {
            bar.classList.add('measuring');
            const separate=list.offsetWidth>nav.clientWidth+1;
            bar.classList.remove('measuring');
            bar.classList.toggle('two-rows',separate);
        }
        const height=bar.offsetHeight;
        const tooTall=mq.matches && height>innerHeight*.45;
        byId('header-container').classList.toggle('over-tall',tooTall);
        document.documentElement.style.setProperty('--vh-bar-height',(tooTall?0:height)+'px');
    }
    const requestFit=()=>{
        cancelAnimationFrame(pendingFrame);
        pendingFrame=requestAnimationFrame(fitNav);
    };
    function setupScroll() {
        const header=byId('header-container');
        let ticking=false;
        function paint() {
            const available=document.documentElement.scrollHeight-innerHeight;
            const fraction=available>0?Math.max(0,Math.min(1,scrollY/available)):0;
            header.classList.toggle('scrolled',scrollY>6);
            header.style.setProperty('--vh-read',fraction.toFixed(4));
            ticking=false;
        }
        function schedule() {
            if (!ticking) { ticking=true; requestAnimationFrame(paint); }
        }
        if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(document.body);
        window.addEventListener('scroll',schedule,{passive:true});
        window.addEventListener('resize',schedule,{passive:true});
        paint();
    }
    function drawNav() {
        if(!customLibrary&&!rows.some(row=>/(^|\/)thu-vien(\.html)?([?#]|$)/.test(row.url))){
            rows=[...rows,{title:'Thư viện',url:'thu-vien.html'}];
        }
        const list = byId('nav-items');
        if (list) {
            list.hidden = false;
            list.replaceChildren(...rows.map(anchor));
            byId('mobile-links').replaceChildren(...rows.map((item,index) => {
                const link = anchor(item);
                link.style.setProperty('--link-order',Math.min(index,6));
                link.append(glyph('next'));
                return link;
            }));
            byId('menu-toggle').hidden = !rows.length;
            requestFit();
        }
        const foot = byId('footer-links');
        if (foot) {
            foot.replaceChildren(...rows.map(anchor));
            foot.parentElement.hidden = !rows.length;
        }
    }
    function initHeader() {
        const drawer = byId('site-menu');
        if (!drawer || drawer.dataset.bound) return;
        drawer.dataset.bound = '1';
        logo(byId('header-container'));
        const toggle = byId('menu-toggle');
        const close = () => {
            if (drawer.open) drawer.close();
            toggle.setAttribute('aria-expanded','false');
            document.documentElement.classList.remove('vh-menu-open');
        };
        const show = () => {
            if (mq.matches || drawer.open) return;
            drawer.showModal();
            toggle.setAttribute('aria-expanded','true');
            document.documentElement.classList.add('vh-menu-open');
        };
        window.toggleMobileMenu = () => drawer.open ? close() : show();
        toggle.addEventListener('click',show);
        drawer.addEventListener('close',() => { if (!drawer.open) close(); });
        drawer.addEventListener('click',event => {
            if (event.target === drawer || event.target.closest('a,[data-close]')) close();
        });
        window.addEventListener('resize',() => {
            if (mq.matches && drawer.open) close();
            requestFit();
        }, {passive:true});
        document.fonts?.ready.then(requestFit);
        document.fonts?.addEventListener?.('loadingdone',requestFit);
        drawNav();
    }
    // Tận dụng dữ liệu liên hệ đã có, không mở thêm kết nối Firebase.
    let lastLogo='';
    function branding(data) {
        const url=typeof data?.logo==='string' && /^https:\/\//i.test(data.logo)?data.logo:'';
        if(lastLogo!==url){
            lastLogo=url;
            const image=new Image();
            image.referrerPolicy='no-referrer';
            image.onload=()=>{
                if(lastLogo!==url)return;
                all('.real-logo').forEach(node=>{
                    node.style.filter=url?'none':'';
                    node.style.borderRadius=url?'8px':'';
                    node.referrerPolicy='no-referrer';
                    node.onerror=()=>{
                        node.onerror=null;
                        node.style.filter=node.style.borderRadius='';
                        node.src='images/logo.png';
                    };
                    node.src=image.src;
                });
            };
            image.src=url||'images/logo.png';
        }
        if(homePage && data){
            window.vhHomeImages=data;
            window.dispatchEvent(new Event('vh:images'));
        }
    }
    // V56.2 • Chỉ áp dụng cho bản đồ nhúng ở chân trang trên màn hình nhỏ.
    // Đặt kích thước trước khi nạp Maps để iframe không co theo cột hoặc nội dung.
    const mapStyle=make('style',`
        @media (max-width: 960px) {
            #map-area.vh-map56:not([hidden]) {
                position:relative!important; display:block!important;
                box-sizing:border-box; width:100%!important; min-width:0;
                height:clamp(210px,55vw,280px)!important;
                padding:0!important; overflow:hidden;
            }
            #map-area.vh-map56 > iframe {
                display:block!important; position:absolute!important; inset:0!important;
                width:100%!important; height:100%!important;
                max-width:none!important; max-height:none!important;
                margin:0!important; padding:0!important; border:0!important;
                transform:none!important; scale:1!important; box-sizing:border-box;
            }
        }
    `);
    document.head.append(mapStyle);
    function populateFooter(config) {
        branding(config.branding);
        window.trangChu49?.(config.homepage);
        const details = byId('contact-details');
        if (!details) return;
        const contact = [];
        function row(key,ic,href) {
            const value = text(config[key]);
            if (!value) return;
            const block = make('p');
            const label = make(href ? 'a' : 'span', value);
            label.id='footer-dynamic-'+key;
            if (href) label.href=href;
            block.append(glyph(ic),label);
            contact.push(block);
        }
        const phone = text(config.phone);
        const first = phone.split(/\s+(?:-|–|—)\s+|[,;/|]/)[0].replace(/[^\d+]/g,'');
        const mail = text(config.email);
        row('address','pin');
        row('hours','clock');
        row('phone','phone',/^\+?\d{7,15}$/.test(first)? 'tel:'+first : '');
        row('email','mail',/^[^\s@?&#]+@[^\s@?&#]+$/.test(mail)? 'mailto:'+mail : '');
        if (contactPage || contact.length) details.replaceChildren(...contact);
        const socials=byId('social-links');
        socials.replaceChildren();
        for (const label of ['Facebook','YouTube','TikTok']) {
            const key=label.toLowerCase(), url=safeLink(config[key]);
            if (!url || !/^https?:\/\//i.test(url)) continue;
            const link=make('a');
            link.setAttribute('aria-label',label);
            link.title=label;
            link.id='footer-link-'+key;
            link.href=url;
            link.target='_blank';
            link.rel='noopener noreferrer';
            link.append(glyph(key));
            socials.append(link);
        }
        socials.hidden=!socials.children.length;
        const map=byId('map-area');
        map.replaceChildren();
        map.classList.remove('vh-map56');
        const src=safeLink(config.map);
        if (/^https:\/\//i.test(src)) {
            const url=new URL(src);
            if (/^(?:(?:www|maps)\.)?google\.(com|com\.vn)$/i.test(url.hostname) &&
                (/^\/maps\/embed(?:\/|$)/.test(url.pathname) || url.searchParams.get('output')==='embed')) {
                map.classList.add('vh-map56');
                map.hidden=false;
                const frame=make('iframe');
                frame.loading='lazy';
                frame.title='Bản đồ đến Chùa Vĩnh Hưng';
                frame.referrerPolicy='no-referrer-when-downgrade';
                frame.src=url.href;
                frame.allowFullscreen=true;
                map.append(frame);
            } else {
                const link=make('a','Xem bản đồ');
                link.href=url.href;
                link.target='_blank';
                link.rel='noopener noreferrer';
                link.append(glyph('out'));
                map.append(link);
            }
        }
        map.hidden=!map.children.length;
        if (byId('visit-photo')) byId('visit-photo').hidden=!map.hidden;
        const direction=byId('directions');
        if (direction) {
            const address=text(config.address);
            direction.replaceChildren(address?'Chỉ đường':'Liên hệ',glyph('out'));
            direction.href=address ? 'https://www.google.com/maps/dir/?api=1&destination='+
                encodeURIComponent('Chùa Vĩnh Hưng, '+address) : 'lien-he.html';
            if (address) { direction.target='_blank'; direction.rel='noopener noreferrer'; }
            else { direction.removeAttribute('target'); direction.removeAttribute('rel'); }
        }
    }
    function initFooter() {
        if (!byId('contact-details')) return;
        logo(byId('footer-container'));
        byId('year').textContent=new Date().getFullYear();
        drawNav();
        populateFooter(footerData);
    }
    let footerData = {};
    let menuPromise, footerPromise;
    function refresh() {
        if (!menuPromise) menuPromise = readMenu().then(data=>{
            customLibrary=Object.values(data||{}).some(item=>/(^|\/)thu-vien(\.html)?([?#]|$)/.test(item?.url||''));
            rows=menuRows(data) || defaultRows;
            drawNav();
        }).catch(()=>{ menuPromise=null; });
        if (!contactPage && !footerPromise) footerPromise = readPublic('footer_config').then(data=>{
            footerData=data || {};
            populateFooter(footerData);
        }).catch(()=>{ footerPromise=null; });
    }
    // Trang liên hệ đã lấy dữ liệu chân trang, tránh yêu cầu trùng.
    if(contactPage)window.refreshContactFooter=data=>{
        footerData=data||{};
        populateFooter(footerData);
    };
    function start() {
        setupScroll();
        refresh();
        initHeader();
        initFooter();
        window.addEventListener('online',refresh);
    }
    start();
})();

// Một lượt cho mỗi trình duyệt mỗi ngày Việt Nam. Không lưu định danh trên máy chủ.
(()=>{
 if(self!==top||new URLSearchParams(location.search).has("preview")||['localhost','127.0.0.1'].includes(location.hostname))return;
 async function count(){
  const hour=Math.floor(Date.now()/3600000),day=String(Math.floor((hour+7)/24));
  const key='vh68.visit';
  try{
   if(localStorage.getItem(key)===day||document.hidden)return;
   localStorage.setItem(key,day);
   const res=await fetch('https://chuavinhhung-web-default-rtdb.asia-southeast1.firebasedatabase.app/vh68Visits/h'+hour+'.json?print=silent',{
    method:'PUT',keepalive:true,body:JSON.stringify({hour,n:{'.sv':{increment:1}}})
   });
   if(!res.ok)throw Error();
  }catch{try{if(localStorage.getItem(key)===day)localStorage.removeItem(key)}catch{}}
 }
 function start(){if(navigator.locks)navigator.locks.request('vh68.visit',count).catch(()=>{});else count()}
 if(!document.hidden)start();
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)start()});
})();
