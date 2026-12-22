/* Chùa Vĩnh Hưng • Xử lý index. Giữ nguyên tên trường khi đồng bộ với Firebase. */
// Mỗi khối dữ liệu hoạt động độc lập. Không ghi vào dữ liệu của trang quản trị.
(() => {
    'use strict';
    const BASE = 'https://chuavinhhung-web-default-rtdb.asia-southeast1.firebasedatabase.app';
    const id = name => document.getElementById(name);
    const all = query => [...document.querySelectorAll(query)];
    const text = s => typeof s === 'string' ? s.trim() : '';
    const make = (tag, cls, value) => {
        const el = document.createElement(tag);
        if (cls) el.className = cls;
        if (value) el.textContent = value;
        return el;
    };
    // Mặc định theo cài đặt hệ điều hành. Ưu tiên lựa chọn riêng của người xem.
    const systemMotion = matchMedia('(prefers-reduced-motion:reduce)');
    const preferenceKey = 'vinhhung.home.motion';
    let choice;
    try { choice = localStorage.getItem(preferenceKey); } catch {}
    const reducedMotion = new EventTarget();
    const motionButton = id('motion-toggle');
    function syncMotion() {
        const on = choice === 'on' || (choice !== 'off' && !systemMotion.matches);
        if (reducedMotion.matches === !on) return;
        reducedMotion.matches = !on;
        document.documentElement.dataset.motion = on ? 'on' : 'off';
        id('vh-motion-on').media = on ? 'all' : 'not all';
        id('vh-motion-off').media = on ? 'not all' : 'all';
        motionButton.querySelector('span').textContent = on ? 'Tắt hiệu ứng' : 'Bật hiệu ứng';
        motionButton.hidden = false;
        reducedMotion.dispatchEvent(new Event('change'));
    }
    motionButton.addEventListener('click', () => {
        choice = reducedMotion.matches ? 'on' : 'off';
        try { localStorage.setItem(preferenceKey,choice); } catch {}
        syncMotion();
    });
    systemMotion.addEventListener?.('change',syncMotion);
    syncMotion();

    function icon(name) {
        const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
        const use = document.createElementNS(svg.namespaceURI,'use');
        use.setAttribute('href','#ic-' + name);
        svg.setAttribute('aria-hidden','true');
        svg.setAttribute('class','icon i-' + name);
        svg.setAttribute('viewBox','0 0 24 24');
        svg.append(use);
        return svg;
    }
    function link(value, image = false) {
        const raw = text(value);
        if (!raw || /[\u0000-\u001f]/.test(raw)) return '';
        if (image && /^data:image\/(?:jpe?g|png|gif|webp|avif);base64,[a-z\d+/=]+$/i.test(raw)) return raw;
        try {
            const url = new URL(raw,document.baseURI);
            if (/^https?:$/.test(url.protocol) && !url.username && !url.password) return raw;
        } catch {}
        return '';
    }
    function read(path) {
        if(window.VH36 && ['news','videos'].includes(path))return VH36.read(path==='news'?'home-news':path,()=>direct(path));
        return direct(path);
    }
    async function direct(path) {
        const ctrl = new AbortController();
        const stop = setTimeout(()=>ctrl.abort(),9000);
        try {
            const response = await fetch(BASE+'/'+path+'.json'+(['news','videos'].includes(path)?'?orderBy=%22hidden%22&endAt=false':''),{signal:ctrl.signal,cache:'no-cache'});
            if (!response.ok) throw Error('HTTP '+response.status);
            const data = await response.json();
            if (typeof data?.error === 'string') throw Error('Lỗi dữ liệu');
            return data;
        } finally { clearTimeout(stop); }
    }
    function database() {
        try {
            if (!window.firebase?.database) return null;
            if (!firebase.apps.length) firebase.initializeApp({databaseURL:BASE});
            return firebase.database();
        } catch { return null; }
    }
    // Ảnh thật được ưu tiên. Chỉ chuyển mỗi nguồn dự phòng một lần.
    function picture(parent, sources, alt='') {
        const urls = [...new Set(sources.map(value=>link(value,true)).filter(Boolean))];
        parent.append(icon('lotus'));
        if (!urls.length) return;
        const image = new Image();
        image.loading = 'lazy';
        image.decoding = 'async';
        image.alt = alt;
        const next = () => {
            if (!urls.length) { image.remove(); return; }
            image.src = urls.shift();
        };
        image.onerror = next;
        image.onload = () => {
            if (image.naturalWidth < 150 && urls.length && /\/(?:maxres|sd|hq|mq)?default\./.test(image.src)) next();
        };
        next();
        parent.append(image);
    }
    function initGallery() {
        let photos = all('.scene');
        const controls = document.querySelector('.gallery-controls');
        // Đổi ảnh bằng lớp mờ chồng nhau, giữ nguyên khi người xem bấm dừng.
        const hero=document.querySelector('.hero'), status=id('gallery-status');
        const loaded=()=>photos.filter(node=>node.complete && node.naturalWidth);
        let delay=8000;
        let active, timer, inView=true;
        function schedule() {
            clearTimeout(timer);
            const running=!reducedMotion.matches;
            status.setAttribute('aria-live',running?'off':'polite');
            const canPlay=running && !controls.hidden && !document.hidden && inView;
            hero.classList.toggle('still',!canPlay);
            if (canPlay) timer=setTimeout(()=>step(1),delay);
        }
        function select(photo) {
            const ready=loaded();
            active=ready.includes(photo)?photo:ready[0];
            for (const node of photos) {
                node.hidden=!ready.includes(node);
                node.classList.toggle('ready',node===active);
            }
            controls.hidden=ready.length<2;
            const fmt=n=>String(n).padStart(2,'0');
            status.textContent=fmt(ready.indexOf(active)+1)+' / '+fmt(ready.length);
            schedule();
        }
        function step(direction) {
            const ready=loaded();
            if (!ready.length) return;
            select(ready[(ready.indexOf(active)+direction+ready.length)%ready.length]);
        }
        // Giữ ảnh gốc đến khi tải được banner mới. Bỏ qua ảnh hỏng.
        function bind(img){
            img.addEventListener('load',()=>select(active||photos[0]));
            img.addEventListener('error',()=>select(active));
        }
        photos.forEach(bind);
        // V46 • Ảnh nổi độc lập với danh sách ảnh nền. Dữ liệu cũ mặc định hiện tháp.
        const tower=hero.querySelector('.thap-vo-uu');
        const originalTower=tower.src;
        function applyTower(data){
            // Các giá trị đều tính theo phần trăm. Không nhận chuỗi CSS từ dữ liệu.
            for(const device of ['desktop','mobile']){
                const cfg=data[device==='mobile'?'towerMobile':'towerDesktop'];
                for(const [key,min,max,def] of [['size',55,140,100],['x',-35,35,0],['y',-35,35,0]]){
                    const value=Number.isFinite(cfg?.[key])?Math.max(min,Math.min(max,cfg[key])):def;
                    tower.style.setProperty('--'+device+'-'+key,key==='size'?String(value/100):value+'%');
                }
            }
            const visible=data.towerVisible!==false;
            tower.hidden=!visible;
            hero.classList.toggle('an-thap',!visible);
            if(!visible)return;
            const url=typeof data.tower==='string' && /^https:\/\//i.test(data.tower) && link(data.tower,true) || originalTower;
            tower.classList.toggle('anh-rieng',url!==originalTower);
            if(tower.src===url)return;
            tower.onerror=()=>{tower.onerror=null;tower.classList.remove('anh-rieng');tower.src=originalTower};
            tower.src=url;
        }
        function applyImages(){
            const data=window.vhHomeImages;
            if(!data)return;
            applyTower(data);
            if(Number.isInteger(data.seconds)&&data.seconds>=3&&data.seconds<=60)delay=data.seconds*1000;
            schedule();
            if(!Array.isArray(data.banners))return;
            const list=data.banners.filter(v=>typeof v==='string'&&
                (/^https:\/\//i.test(v)||['ngoichua4.jpg','ngoichua3.jpg'].includes(v)));
            const next=list.map((url,i)=>{
                const img=new Image();
                img.alt='';img.hidden=true;img.className='scene';
                img.decoding='async';img.referrerPolicy='no-referrer';
                img.fetchPriority=i?'low':'high';
                img.src=url.startsWith('ngoichua')?'images/'+url:url;
                return img;
            });
            // Ưu tiên đúng thứ tự đã lưu, kể cả khi ảnh sau tải nhanh hơn.
            async function show(){
                for(const img of next){
                    if(!img.complete)await new Promise(done=>{
                        img.onload=img.onerror=done;
                        setTimeout(done,7000);
                    });
                    if(!img.naturalWidth)continue;
                    if(window.vhHomeImages!==data)return;
                    photos=next;
                    photos.forEach(bind);
                    hero.querySelector('.scenery').replaceChildren(...photos);
                    select(img);
                    return;
                }
            }
            show();
        }
        window.addEventListener('vh:images',applyImages);
        applyImages();
        id('hero-next').onclick=()=>step(1);
        id('hero-prev').onclick=()=>step(-1);
        document.addEventListener('visibilitychange',schedule);
        reducedMotion.addEventListener?.('change',schedule);
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(entries=>{
                inView=entries[0].isIntersecting;
                schedule();
            }).observe(hero);
        }
        select(photos[0]);
        const about=document.querySelector('.about-photo .inset');
        const original=about.querySelector('img');
        const replace = () => {
            original.remove();
            picture(about,['images/ngoichua3.jpg'],original.alt);
        };
        if (original.complete && !original.naturalWidth) replace();
        else original.addEventListener('error',replace,{once:true});
    }
    // Lấy văn bản từ trình soạn thảo cũ, không nhúng HTML vào trang.
    function summary(value) {
        const source = text(value).slice(0,14000)
            .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,' ')
            .replace(/<[^>]*>/g,' ')
            .replace(/!\[[^\]]*\]\([^)]+\)/g,' ')
            .replace(/\[([^\]]+)\]\([^)]+\)/g,'$1')
            .replace(/[*#_~`]+/g,'');
        const parser=make('textarea');
        parser.innerHTML=source.replace(/</g,'&lt;');
        const out=parser.value.replace(/\s+/g,' ').trim();
        return out.length<=156 ? out : out.slice(0,156).replace(/\s+\S*$/,'')+'…';
    }
    function stamp(value) {
        if (!value || !['string','number'].includes(typeof value)) return 0;
        let n = Number(value);
        if (!Number.isFinite(n)) n=Date.parse(value);
        if (n>0 && n<1e11) n*=1000;
        return n>0 && n<=8.64e15 ? n : 0;
    }
    function visible(data) {
        return Object.entries(data || {}).filter(([,row])=>
            row && typeof row==='object' && row.hidden!==true && row.hidden!=='true' && text(row.title))
            .map(([key,row])=>({...row,key,date:stamp(row.created_at)}))
            .sort((a,b)=>b.date-a.date);
    }
    const formatDate=new Intl.DateTimeFormat('vi-VN',{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'Asia/Ho_Chi_Minh'});
    function metadata(item,tag,notice=false) {
        const line=make('div','meta');
        if (tag) line.append(make('span','category'+(notice?' notice':''),tag));
        if (item.date) {
            const date=make('time');
            date.dateTime=new Date(item.date).toISOString();
            date.append(icon('calendar'),formatDate.format(item.date));
            line.append(date);
        }
        return line;
    }
    function card(item) {
        const story=make('article','story');
        const a=make('a');
        a.href='chi-tiet-tin-tuc.html?slug='+encodeURIComponent(text(item.slug)||item.key);
        const cover=make('div','cover');
        picture(cover,[item.image,...(Array.isArray(item.gallery)?item.gallery.slice(0,2):[]),'images/ngoichua6.jpg']);
        const notice=item.category==='thong-bao';
        a.append(cover,metadata(item,notice?'Thông báo':'Tin tức',notice),make('h3','',text(item.title)));
        const brief=summary(item.content);
        if (brief) a.append(make('p','excerpt',brief));
        story.append(a);
        return story;
    }
    function youtube(raw) {
        try {
            const u=new URL(raw,document.baseURI);
            const host=u.hostname.replace(/^(?:www\.|m\.|music\.)/,'');
            const paths=u.pathname.split('/').filter(Boolean);
            let key;
            if (host==='youtu.be') key=paths[0];
            else if (['youtube.com','youtube-nocookie.com'].includes(host)) {
                key=u.searchParams.get('v');
                if (!key && ['embed','shorts','live','v'].includes(paths[0])) key=paths[1];
                if (!key && paths[0]==='u') key=paths[2];
            }
            return /^[\w-]{11}$/.test(key || '') ? key : '';
        } catch { return ''; }
    }
    // V56 • Dùng danh sách công khai đã sắp theo ngày đăng giảm dần.
    function video(item,newest) {
        const a=make('a','film56');
        a.href=link(item.url);
        a.rel='noopener noreferrer';
        a.target='_blank';
        a.setAttribute('aria-label',(newest?'Mới nhất · ':'')+text(item.title)+' (mở video trong thẻ mới)');
        const cover=make('div','poster56');
        picture(cover,window.vhAnhVideo(youtube(item.url),true,item.thumbnail,item.image));
        if(newest) cover.append(make('span','latest56','Mới nhất'));
        const play=make('span','play56');
        play.append(icon('play'));
        cover.append(play);
        a.append(cover);
        const date=make('time');
        if(item.date){
            date.dateTime=new Date(item.date).toISOString();
            date.textContent=formatDate.format(item.date);
        }
        a.append(date,make('h3','',text(item.title)));
        return a;
    }
    // Cuộn tự nhiên trên điện thoại. Nút điều hướng dịch từng video.
    const films=id('home-video-container'), filmNav=id('v56-nav');
    const [prevFilm,nextFilm]=filmNav.querySelectorAll('button');
    function updateFilms(){
        const max=films.scrollWidth-films.clientWidth;
        filmNav.hidden=max<=1 || !films.querySelector('.film56');
        if(filmNav.hidden)return;
        const x=Math.max(0,Math.min(max,films.scrollLeft));
        prevFilm.disabled=x<=1;
        nextFilm.disabled=x>=max-1;
        const bar=filmNav.querySelector('span');
        bar.style.width=100*films.clientWidth/films.scrollWidth+'%';
        bar.style.transform='translateX('+100*x/films.clientWidth+'%)';
    }
    function stepFilm(dir){
        if(films.children.length<2)return;
        const step=films.children[1].offsetLeft-films.children[0].offsetLeft;
        films.scrollBy({left:step*dir,behavior:reducedMotion.matches?'instant':'smooth'});
    }
    prevFilm.onclick=()=>stepFilm(-1);
    nextFilm.onclick=()=>stepFilm(1);
    films.addEventListener('scroll',updateFilms,{passive:true});
    window.addEventListener('resize',updateFilms,{passive:true});
    if(window.ResizeObserver)new ResizeObserver(updateFilms).observe(films);
    const track=id('tin-tuc-container');
    const controls=id('news-controls');
    // V48 • Mỗi lần trượt một bài. Hai đầu có bản đệm để vuốt liền qua điểm nối.
    const smallNews=matchMedia('(max-width:759px)');
    let stories=[], first=0, visibleCount=0, pad=0, settleTimer;
    const wrapIndex=i=>(i%stories.length+stories.length)%stories.length;
    function stride(){
        const [a,b]=track.children;
        return b?b.getBoundingClientRect().left-a.getBoundingClientRect().left:0;
    }
    function markNews(slot){
        first=wrapIndex(slot-pad);
        const label=(first+1)+' / '+stories.length;
        if(id('news-position').textContent!==label)id('news-position').textContent=label;
        Array.from(track.children).forEach((page,i)=>{
            page.inert=i<slot||i>=slot+visibleCount;
        });
    }
    function placeNews(){
        if(!stories.length)return;
        clearTimeout(settleTimer);
        visibleCount=Math.min(smallNews.matches?1:3,stories.length);
        pad=stories.length>visibleCount?visibleCount:0;
        if(!pad)first=0;
        track.style.setProperty('--columns',visibleCount);
        const pages=[];
        for(let i=-pad;i<stories.length+pad;i++){
            const page=make('div','news-page');
            page.append(card(stories[wrapIndex(i)]));
            pages.push(page);
        }
        track.replaceChildren(...pages);
        controls.hidden=!pad;
        id('tin-tuc').classList.toggle('scrollable',!!pad);
        alignNews();
    }
    function renderNews(items){
        stories=items;
        first=0;
        placeNews();
    }
    function alignNews(){
        if(!stories.length){controls.hidden=true;return}
        const slot=pad+first;
        track.scrollTo({left:slot*stride(),behavior:'instant'});
        markNews(slot);
        scheduleNews();
    }
    function settleNews(){
        if(!pad||touching)return;
        const slot=Math.round(track.scrollLeft/stride());
        if(!Number.isFinite(slot))return;
        first=wrapIndex(slot-pad);
        // Đổi sang bộ bài giống hệt ở giữa, không chạy ngược về đầu.
        if(slot!==pad+first)alignNews();
        else markNews(slot);
    }
    function shiftNews(direction){
        if(!pad)return;
        settleNews();
        const slot=pad+first+direction;
        track.scrollTo({left:slot*stride(),behavior:reducedMotion.matches?'instant':'smooth'});
    }
    id('news-prev').onclick=()=>shiftNews(-1);
    id('news-next').onclick=()=>shiftNews(1);
    smallNews.addEventListener('change',placeNews);
    // Tự chuyển từng tin đã tải, không gọi lại Firebase.
    const newsArea=id('tin-tuc');
    let newsTimer, onScreen=!('IntersectionObserver' in window), hovering=false, touching=false;
    function scheduleNews(){
        clearTimeout(newsTimer);
        const run=onScreen && !document.hidden && !reducedMotion.matches && !hovering &&
            !touching && !newsArea.matches(':focus-within') && !controls.hidden;
        id('news-position').setAttribute('aria-live',run?'off':'polite');
        if(!run)return;
        newsTimer=setTimeout(()=>shiftNews(1),6000);
    }
    if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{
        onScreen=entry.intersectionRatio>=0.2;
        scheduleNews();
    },{threshold:[0,0.2]}).observe(track);
    newsArea.addEventListener('pointerenter',e=>{hovering=e.pointerType==='mouse';scheduleNews()});
    newsArea.addEventListener('pointerleave',()=>{hovering=false;scheduleNews()});
    newsArea.addEventListener('pointerdown',()=>{touching=true;scheduleNews()});
    for(const type of ['pointerup','pointercancel'])window.addEventListener(type,()=>{
        if(touching){touching=false;clearTimeout(settleTimer);settleTimer=setTimeout(settleNews,180);scheduleNews()}
    });
    newsArea.addEventListener('focusin',scheduleNews);
    newsArea.addEventListener('focusout',()=>requestAnimationFrame(scheduleNews));
    document.addEventListener('visibilitychange',scheduleNews);
    reducedMotion.addEventListener('change',scheduleNews);
    track.addEventListener('scroll',()=>{
        clearTimeout(settleTimer);
        settleTimer=setTimeout(settleNews,120);
        scheduleNews();
    },{passive:true});
    track.addEventListener('scrollend',settleNews);
    window.addEventListener('resize',alignNews,{passive:true});
    // Nếu một mục tải lỗi, các mục khác vẫn hoạt động.
    const broken=new Set();
    // Dựng danh sách tin hoặc video ở trang chủ. Chỉ truy vấn nội dung công khai.
    async function loadFeed(path) {
        const news=path==='news';
        const host=news?track:id('home-video-container');
        const name=news?'tin tức':'video';
        function status(message,retry=false) {
            const box=make('div','fetch-status',message);
            box.setAttribute('role','status');
            if(retry) {
                const button=make('button');
                button.type='button';
                button.append(icon('refresh'),'Thử lại');
                button.onclick=()=>loadFeed(path);
                box.append(button);
            }
            host.replaceChildren(box);
        }
        broken.delete(path);
        host.setAttribute('aria-busy','true');
        status('Đang tải '+name+'…');
        try {
            const records=visible(await read(path));
            if (news) {
                if (!records.length) status('Hiện chưa có bài viết mới.');
                else renderNews(records.slice(0,8));
            } else {
                const videos=records.filter(item=>link(item.url));
                const items=videos.slice(0,4);
                if(!items.length) status('Hiện chưa có video.');
                else host.replaceChildren(...items.map((item,i)=>video(item,i===0)));
            }
        } catch (error) {
            console.warn('Không tải được '+path,error);
            broken.add(path);
            status('Chưa tải được '+name+(/HTTP (401|403)/.test(error.message)?'. Firebase từ chối quyền đọc.':'. Vui lòng thử lại sau.'),true);
        } finally {
            host.setAttribute('aria-busy','false');
            if (news) requestAnimationFrame(alignNews);
            else updateFilms();
            addReveals(host);
        }
    }
    window.addEventListener('online',()=>[...broken].forEach(loadFeed));

    // Theo dõi riêng từng khóa để vẫn dùng được khi Firebase chỉ cấp quyền đọc ở nút con.
    const pollers = new Set();
    // Theo dõi thay đổi trực tiếp và tải dự phòng qua HTTP.
    function watch(path,update,failed=()=>{}) {
        const db=database();
        let live=false, loading=null, revision=0;
        function check() {
            if (live) return Promise.resolve(true);
            if (loading) return loading;
            const version=revision;
            loading=read(path).then(value=>{
                if (!live && revision===version) update(value);
                return true;
            }).catch(()=>{
                if (!live && revision===version) failed();
                return false;
            }).finally(()=>{loading=null;});
            return loading;
        }
        function fallback() {
            live=false;
            pollers.add(check);
            check();
        }
        if (!db) fallback();
        else {
            const timer=setTimeout(fallback,4700);
            try {
                db.ref(path).on('value', snapshot=>{
                    clearTimeout(timer);
                    live=true;
                    revision++;
                    pollers.delete(check);
                    update(snapshot.val());
                },()=>{clearTimeout(timer);fallback();});
            } catch { clearTimeout(timer);fallback(); }
        }
        return { check, live:()=>live };
    }
    function refresh() {
        if (document.visibilityState!=='hidden' && navigator.onLine) pollers.forEach(fn=>fn());
    }
    setInterval(refresh,12000);
    document.addEventListener('visibilitychange',refresh);
    window.addEventListener('online',refresh);
    const notice=id('closedFormModal');
    const updateScroll=()=>document.documentElement.classList.toggle('has-dialog',!!document.querySelector('.form-box[open],#closedFormModal[open]'));
    function show(dialog) {
        if (!dialog.open) dialog.showModal();
        updateScroll();
    }
    function close(dialog) {
        if (dialog.open) dialog.close();
        updateScroll();
    }
    all('.form-box,#closedFormModal').forEach(dialog=>{
        dialog.addEventListener('close',updateScroll);
        dialog.addEventListener('click',event=>{
            if (event.target.closest('[data-close]')) close(dialog);
            else if (event.target===dialog) {
                const r=dialog.getBoundingClientRect();
                if(event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom) close(dialog);
            }
        });
    });
    // Firebase có thể trả về từng khóa vào các thời điểm khác nhau.
    // Chỉ hiện các mục đã xác nhận mở. Một lỗi không ảnh hưởng hai mục còn lại.
    const regButtons=all('button[data-form]');
    const options=id('reg-options'), feedback=id('reg-feedback'), statusLine=id('reg-status'), retry=id('reg-retry');
    function renderAvailability() {
        const count=regButtons.filter(button=>!button.hidden).length;
        const waiting=regButtons.some(button=>button.dataset.state==='wait');
        const errors=regButtons.filter(button=>button.dataset.state==='error');
        options.hidden=count===0;
        options.dataset.count=String(count);
        retry.hidden=errors.length===0;
        feedback.hidden=count>0 && !errors.length;
        const text=errors.length
            ? 'Chưa kiểm tra được đăng ký '+errors.map(button=>button.querySelector('strong').textContent).join(', ')+'.'
            : waiting ? 'Đang kiểm tra các mục đăng ký…' : count ? '' : 'Hiện chùa tạm ngưng nhận đăng ký trực tuyến.';
        if (statusLine.textContent!==text) statusLine.textContent=text;
    }
    retry.addEventListener('click',async()=>{
        if (retry.disabled) return;
        retry.disabled=true;
        retry.textContent='Đang kiểm tra…';
        try { await Promise.all(Array.from(pollers,check=>check())); }
        finally {
            retry.disabled=false;
            retry.textContent='Thử lại';
        }
    });
    function message(form,name,offline=false) {
        notice.dataset.formKey=form;
        id('closedFormTitle').textContent=offline?'Chưa thể mở biểu mẫu':'Tạm ngưng đăng ký '+name;
        id('closedFormMessage').textContent=offline
            ?'Chưa kiểm tra được trạng thái đăng ký. Quý Phật tử vui lòng kiểm tra kết nối rồi thử lại.'
            :'Chùa hiện tạm ngưng nhận đăng ký '+name+'. Quý Phật tử vui lòng liên hệ chùa hoặc quay lại sau.';
        show(notice);
    }
    function initForm(button) {
        const {form,stem}=button.dataset;
        const label=button.querySelector('strong').textContent;
        const modal=id(stem+'Modal'), iframe=id(stem+'Iframe');
        const name=stem[0].toUpperCase()+stem.slice(1);
        button.setAttribute('aria-label','Đăng ký '+label);
        function state(status) {
            button.dataset.state=status;
            button.hidden=status!=='open';
            renderAvailability();
            if (status==='closed' && modal.open) {
                close(modal);
                message(form,label);
            } else if (status==='open' && notice.open && notice.dataset.formKey===form) {
                close(notice);
            }
        }
        const watcher=watch('settings/registration_forms/'+form,
            v=>state(v===null || v===true ? 'open':'closed'),()=>state('error'));
        let pending=false;
        async function openForm() {
            if (pending || modal.open || button.hidden || button.dataset.state!=='open') return;
            if (!watcher.live()) {
                // Giữ nguyên vị trí nút khi đọc lại trạng thái qua REST.
                pending=true;
                button.setAttribute('aria-busy','true');
                try { await watcher.check(); }
                finally {
                    pending=false;
                    button.removeAttribute('aria-busy');
                }
            }
            if (document.querySelector('dialog[open]')) return;
            if (!navigator.onLine || button.dataset.state!=='open') {
                message(form,label,button.dataset.state!=='closed');
                return;
            }
            if (!iframe.hasAttribute('src')) iframe.src=iframe.dataset.src;
            show(modal);
        }
        window.addEventListener('message',event=>{
            if (modal.open && event.origin===location.origin && event.source===iframe.contentWindow &&
                event.data?.type==='vh:close-form' && event.data?.form===form) close(modal);
        });
        // Xóa phiếu đã gửi sau khi đóng, để lần sau hiện biểu mẫu trống.
        modal.addEventListener('close',()=>{
            if (modal.open || !iframe.hasAttribute('src')) return;
            try {
                if (iframe.contentDocument?.getElementById('app')?.dataset.state==='success')
                    iframe.removeAttribute('src');
            } catch { /* Biểu mẫu cũ khác nguồn. */ }
        });
        button.addEventListener('click',openForm);
        window['open'+name+'Modal']=openForm;
        window['close'+name+'Modal']=()=>close(modal);
    }
    window.closeClosedFormModal=()=>close(notice);
    // Chuyển động theo nhịp cuộn. Nội dung luôn đọc được nếu trình duyệt thiếu API hiệu ứng.
    const moving = new Map();
    const entered = new WeakSet();
    const selectors = '.forms,.section-head,.about-photo,.about-text,.talk,.footer-grid>div';
    function appear(el, delay, fromTop) {
        if (!el.animate || el.matches(':focus-within') || moving.has(el) || reducedMotion.matches) return;
        const wide = innerWidth >= 950;
        const side = wide && el.matches('.about-photo') ? -1 : wide && el.matches('.about-text') ? 1 : 0;
        const distance = el.matches('.section-head,.forms') ? 32 : 54;
        const start = {
            opacity:el.matches('.forms') ? .52 : .12,
            translate:side ? 60*side+'px 0' : '0 '+(fromTop ? -1 : 1)*distance+'px'
        };
        const end = { opacity:1, translate:'0 0' };
        if (el.matches('.about-photo')) {
            start.scale='.94';
            end.scale='1';
        }
        const fx=el.animate([start,end], {
            duration:el.matches('.forms') ? 660 : 900, delay,
            easing:'cubic-bezier(.18,.74,.22,1)',fill:'backwards'
        });
        moving.set(el,fx);
        fx.onfinish=fx.oncancel=()=>{
            if (moving.get(el)!==fx) return;
            moving.delete(el);
            const rect=el.getBoundingClientRect();
            if (rect.bottom<0 || rect.top>innerHeight) entered.delete(el);
        };
    }
    // Mỗi lần một khối rời hẳn màn hình, cho phép chạy lại khi cuộn trở về.
    const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries=>{
        let order=0;
        for (const entry of entries) {
            const el=entry.target;
            if (!entry.isIntersecting) {
                if (!moving.has(el)) entered.delete(el);
                continue;
            }
            if (entry.intersectionRatio < .1 || entered.has(el) || reducedMotion.matches) continue;
            entered.add(el);
            appear(el,Math.min(order++,3)*100,entry.boundingClientRect.top < innerHeight*.24);
        }
    },{threshold:[0,.1]}) : null;
    function addReveals(root) {
        if (!observer || reducedMotion.matches) return;
        root.querySelectorAll(selectors).forEach(node=>observer.observe(node));
    }
    document.addEventListener('focusin',event=>{
        const el=event.target.closest(selectors);
        if (el) moving.get(el)?.cancel();
    });
    addReveals(document);
    const hero=document.querySelector('.hero');
    const scenery=hero.querySelector('.scenery');
    const heroCopy=hero.querySelector('.hero-text');
    const photo=document.querySelector('.inset');
    const titles=all('.kicker');
    const galleries=[id('tin-tuc-container'),id('home-video-container')];
    const limit=n=>Math.max(0,Math.min(n,1));
    let frame=0;
    function movePhotos() {
        frame=0;
        if (reducedMotion.matches) return;
        // Đọc vị trí trước, rồi mới ghi các biến CSS. Không can thiệp cách cuộn mặc định.
        const height=innerHeight, small=innerWidth<760;
        const r=hero.getBoundingClientRect(), b=photo.getBoundingClientRect();
        const rows=galleries.map(el=>el.getBoundingClientRect());
        const heads=titles.map(el=>el.getBoundingClientRect());
        const amount=limit(scrollY/Math.max(r.height,1));
        scenery.style.setProperty('--scenic-shift',(amount*(small?10:18)).toFixed(2)+'px');
        heroCopy.style.setProperty('--vh-lift',(-amount*(small?30:52)).toFixed(2)+'px');
        if (b.bottom>=0 && b.top<=height) {
            const pos=limit((height-b.top)/(height+b.height));
            photo.style.setProperty('--photo-shift',((pos-.5)*64).toFixed(2)+'px');
        }
        heads.forEach((rect,i)=>{
            if (rect.bottom<0 || rect.top>height) return;
            titles[i].style.setProperty('--stroke',(.14+.86*limit((height-rect.top)/(height*.36))).toFixed(3));
        });
        rows.forEach((rect,i)=>{
            if (rect.bottom<0 || rect.top>height) return;
            const zoom=1+.13*(1-limit((height-rect.top)/(height*.68)));
            galleries[i].style.setProperty('--frame-zoom',zoom.toFixed(4));
        });
    }
    function layoutMotion() {
        if (!frame && !reducedMotion.matches) frame=requestAnimationFrame(movePhotos);
    }
    window.addEventListener('scroll',layoutMotion,{passive:true});
    window.addEventListener('resize',layoutMotion,{passive:true});
    window.addEventListener('pageshow',layoutMotion);
    if ('ResizeObserver' in window) new ResizeObserver(layoutMotion).observe(document.body);
    reducedMotion.addEventListener('change',()=>{
        if (reducedMotion.matches) {
            observer?.disconnect();
            moving.forEach(fx=>fx.cancel());
            moving.clear();
            all(selectors).forEach(node=>entered.delete(node));
            scenery.style.removeProperty('--scenic-shift');
            photo.style.removeProperty('--photo-shift');
            heroCopy.style.removeProperty('--vh-lift');
            titles.forEach(node=>node.style.removeProperty('--stroke'));
            galleries.forEach(node=>node.style.removeProperty('--frame-zoom'));
        } else {
            addReveals(document);
            layoutMotion();
        }
    });
    layoutMotion();

    initGallery();
    loadFeed('news');
    loadFeed('videos');
    function start() {
        regButtons.forEach(initForm);
    }
    if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',start,{once:true});
    else start();
})();
