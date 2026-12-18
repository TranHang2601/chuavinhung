// Điều hướng và thông tin liên hệ dùng chung. Chỉ đọc dữ liệu công khai.
(() => {
    'use strict';
    const databaseURL = 'https://chuavinhhung-web-default-rtdb.asia-southeast1.firebasedatabase.app';

    // Giới hạn cả thời gian tải phần thân, kể cả khi trình duyệt đã nhận HTTP 200.
    async function request(url, format, timeout = 6500) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeout);
        try {
            const response = await fetch(url, {
                signal: controller.signal,
                cache: 'no-cache',
                ...(format === 'text' ? { mode: 'same-origin' } : {})
            });
            if (!response.ok) {
                throw Object.assign(new Error('HTTP ' + response.status), { status: response.status });
            }
            return await response[format]();
        } finally {
            clearTimeout(timer);
        }
    }

    async function readMenuNode(name) {
        const data = await request(databaseURL + '/' + name + '.json', 'json');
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

    const readPublic = path => request(databaseURL + '/' + path + '.json','json');
    const scriptUrl = document.currentScript?.src;
    const base = scriptUrl ? new URL('../',scriptUrl) : new URL('.',document.baseURI);
    const nested = base.href !== new URL('.',document.baseURI).href;
    function projectPath(path) {
        if (path.startsWith('#')) {
            if (!home && /^#(?:dang-ky|gioi-thieu|phat-phap|tin-tuc)$/.test(path) && !byId(path.slice(1))) path='index.html'+path;
            else return path;
        }
        return nested ? new URL(path,base).href : path;
    }
    async function getFragment(path,part) {
        try {
            const raw = await request(new URL(path,base),'text',5000);
            if (/<!doctype|<html[\s>]|<body[\s>]/i.test(raw)) return null;
            const fragment=make('template');
            fragment.innerHTML=raw;
            if (!fragment.content.querySelector('[data-vh-part="' + part + '"]') ||
                fragment.content.querySelector('script,iframe,object,embed,base')) return null;
            if (nested) {
                for(const node of fragment.content.querySelectorAll('img[src]')) {
                    node.setAttribute('src',projectPath(node.getAttribute('src')));
                }
                for(const node of fragment.content.querySelectorAll('a[href]')) {
                    node.setAttribute('href',projectPath(node.getAttribute('href')));
                }
            }
            return fragment.content;
        } catch {
            return null;
        }
    }
    window.VHMain = { readMenu, readPublic };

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
    if (!document.querySelector('link[href*="vh-layout.css"]')) {
        const sheet=make('link');
        sheet.rel='stylesheet';
        sheet.href=projectPath('css/vh-layout.css?v=3');
        document.head.append(sheet);
    }
    const home = document.documentElement.hasAttribute('data-vh-home');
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
        link.href = projectPath(item.url);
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
    let rows = defaultRows;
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
        if (!home) all('a[href="#dang-ky"]',byId('header-container')).forEach(a=>a.href=projectPath('index.html#dang-ky'));
        window.addEventListener('resize',() => {
            if (mq.matches && drawer.open) close();
            requestFit();
        }, {passive:true});
        document.fonts?.ready.then(requestFit);
        document.fonts?.addEventListener?.('loadingdone',requestFit);
        drawNav();
    }
    function populateFooter(config) {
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
        if (contact.length) details.replaceChildren(...contact);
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
        const src=safeLink(config.map);
        if (/^https:\/\//i.test(src)) {
            const url=new URL(src);
            if (/^(?:(?:www|maps)\.)?google\.(com|com\.vn)$/i.test(url.hostname) &&
                (/^\/maps\/embed(?:\/|$)/.test(url.pathname) || url.searchParams.get('output')==='embed')) {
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
                encodeURIComponent('Chùa Vĩnh Hưng, '+address) : projectPath('lien-he.html');
            if (address) { direction.target='_blank'; direction.rel='noopener noreferrer'; }
            else { direction.removeAttribute('target'); direction.removeAttribute('rel'); }
        }
    }
    function initFooter() {
        if (!byId('contact-details')) return;
        logo(byId('footer-container'));
        byId('year').textContent=new Date().getFullYear();
        if (!home) {
            const top=byId('footer-container').querySelector('a[href="#top"]');
            if (top) top.addEventListener('click',event=>{ event.preventDefault(); window.scrollTo(0,0); });
        }
        drawNav();
        populateFooter(footerData);
        const foot = byId('home-footer');
        if (foot) document.dispatchEvent(new CustomEvent('vh:footer', {detail:foot}));
    }
    let footerData = {};
    let menuPromise, footerPromise;
    function refresh() {
        if (!menuPromise) menuPromise = readMenu().then(data=>{
            rows=menuRows(data) || defaultRows;
            drawNav();
        }).catch(()=>{ menuPromise=null; });
        if (!footerPromise) footerPromise = readPublic('footer_config').then(data=>{
            footerData=data || {};
            populateFooter(footerData);
        }).catch(()=>{ footerPromise=null; });
    }
    // Nạp từng phần độc lập để lỗi ở chân trang không ảnh hưởng đến menu.
    async function mount(part,init) {
        const container = byId(part+'-container');
        if (!container) return;
        const path='pages/'+part+'.html?v=3';
        const html = await getFragment(path,part);
        if (html) container.replaceChildren(html);
        else if (!container.childElementCount) {
            const bar=make('div');
            bar.className=part==='header'?'nav-fallback':'foot-fallback';
            bar.append(anchor({title:'Trang chủ',url:'index.html'}),document.createTextNode(' · '),anchor({title:'Liên hệ',url:'lien-he.html'}));
            container.append(bar);
        }
        init();
    }
    function start() {
        // Khởi tạo một lần cho cả các trang con đang dùng Firebase.
        if (window.firebase && firebase.apps && !firebase.apps.length) {
            try { firebase.initializeApp({databaseURL}); } catch {}
        }
        if (!byId('header-container') && !byId('footer-container')) return;
        if (byId('header-container')) setupScroll();
        refresh();
        mount('header',initHeader);
        mount('footer',initFooter);
        window.addEventListener('online',refresh);
    }
    window.initHeader=initHeader;
    window.loadHeaderContainer=()=>mount('header',initHeader);
    window.loadFooterContainer=()=>mount('footer',initFooter);
    window.loadHeaderDynamicMenus=()=>{menuPromise=null; refresh();return menuPromise;};
    window.loadFooterDynamicData=()=>{footerPromise=null; refresh();return footerPromise;};
    if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',start,{once:true});
    else start();
})();
