/* Chùa Vĩnh Hưng • Xử lý chi-tiet-tin-tuc. Giữ nguyên tên trường khi đồng bộ với Firebase. */
(() => {
    "use strict";
    const DB='https://chuavinhhung-web-default-rtdb.asia-southeast1.firebasedatabase.app';
    const id=name=>document.getElementById(name);
    const text=value=>typeof value==='string'?value.trim():'';
    const make=(tag,cls='',value='')=>{
        const el=document.createElement(tag);
        if(cls) el.className=cls;
        if(value!=='') el.textContent=value;
        return el;
    };
    function icon(name){
        const ns='http://www.w3.org/2000/svg', s=document.createElementNS(ns,'svg'), use=document.createElementNS(ns,'use');
        s.setAttribute('class','icon i-'+name);
        s.setAttribute('viewBox','0 0 24 24');
        s.setAttribute('aria-hidden','true');
        use.setAttribute('href','#ic-'+name);
        s.append(use);return s;
    }
    function cleanUrl(raw,image=false){
        const s=text(raw);
        if (!s || /[\u0000-\u001f]/.test(s)) return '';
        if(image && /^data:image\/(?:png|jpe?g|gif|avif|webp);base64,[a-z\d+/=]+$/i.test(s)) return s;
        try{
            const u=new URL(s,document.baseURI);
            if(!image && /^(tel:|mailto:)$/.test(u.protocol))return s;
            return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password ? s : '';
        }catch{return '';}
    }
    const reduced=matchMedia('(prefers-reduced-motion:reduce)');
    function motion(){
        let saved='';
        try{saved=localStorage.getItem('vinhhung.home.motion');}catch{}
        const on=saved==='on'||(saved!=='off'&&!reduced.matches);
        document.documentElement.dataset.motion=on?'on':'off';
        return on;
    }
    motion();
    reduced.addEventListener?.('change',motion);
    window.addEventListener('storage',motion);
    const reveals='IntersectionObserver' in window ? new IntersectionObserver(entries=>{
        let n=0;
        for(const e of entries){
            if(!e.isIntersecting) continue;
            const el=e.target;
            reveals.unobserve(el);
            if(document.documentElement.dataset.motion==='off'||!el.animate||el.matches(':focus-within'))continue;
            const fx=el.animate([{opacity:.38,translate:'0 20px'},{opacity:1,translate:'0 0'}],{
                duration:540,delay:Math.min(n++,3)*68,easing:'cubic-bezier(.16,.72,.23,1)',fill:'backwards'
            });
            el.addEventListener('focusin',()=>fx.cancel(),{once:true});
        }
    }):null;
    function reveal(el){if(el)reveals?.observe(el);}
    reveal(document.querySelector('.vh-motto'));
    reveal(document.querySelector('.footer-grid'));
    const fold=s=>text(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/\s+/g,' ');
    const slugify=s=>fold(s).replace(/[^a-z0-9 -]/g,'').replace(/[ -]+/g,'-').replace(/^-|-$/g,'');
    const trimSlug=s=>text(s).replace(/^\/+|\/+$/g,'');
    const normTag=s=>trimSlug(s)==='tuoi-tre-quy-y'?'tuoi-tre':trimSlug(s);
    const shortText=(s,n)=>s.length<=n?s:s.slice(0,n).replace(/\s+\S*$/,'').trim()+'…';
    const hidden=row=>row?.hidden===true || text(row?.hidden).toLowerCase()==='true';
    const dateFormat=new Intl.DateTimeFormat('vi-VN',{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'Asia/Ho_Chi_Minh'});
    function stamp(v){
        if(!v||!['string','number'].includes(typeof v))return 0;
        let t=Number(v);
        if(!Number.isFinite(t))t=Date.parse(v);
        if(t>0 && t<1e11)t*=1000;
        return t>0&&t<=8.64e15?t:0;
    }
    function plain(html){
        // Chỉ lấy văn bản để tìm kiếm, loại đường dẫn ảnh do trình soạn thảo chèn vào.
        const template=make('template');
        template.innerHTML=text(html);
        const f=template.content;
        f.querySelectorAll('script,style,iframe,template,object,svg,noscript,a[data-img-preview]').forEach(el=>el.remove());
        f.querySelectorAll('p,div,br,li,h1,h2,h3,h4,tr,td').forEach(el=>el.after(' '));
        return f.textContent.replace(/:::[a-z]*[\s\S]*?:::/gi,' ').replace(/!\[[^\]]*\]\([^)]+\)/g,' ')
            .replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/[*#_\x60]+/g,'').replace(/\s+/g,' ').trim();
    }
    function gallery(row){
        const values=typeof row.gallery==='object'&&row.gallery ? Object.values(row.gallery) : [];
        return [...new Set(values.map(x=>cleanUrl(typeof x==='string'?x:x?.url,true)).filter(Boolean))];
    }
    let tags=new Map(), topics=new Map(), stories=[], slugCounts=new Map(), activeKeys=new Set();
    const knownTags=new Map([['thong-bao','Thông báo'],['tin-tuc','Tin tức'],['tuoi-tre','Tuổi trẻ'],['quy-y','Quy y'],['khoa-tu','Khóa tu'],['bat-quan-trai','Bát Quan Trai'],['phat-dan','Phật đản']]);
    const PRESET_TAG_COLORS = [
            { bg: '#fef3c7', text: '#92400e', border: '#fcd34d' },
            { bg: '#e0f2fe', text: '#0369a1', border: '#bae6fd' },
            { bg: '#dcfce7', text: '#166534', border: '#86efac' },
            { bg: '#ffe4e6', text: '#be123c', border: '#fecdd3' },
            { bg: '#f3e8ff', text: '#6b21a8', border: '#d8b4fe' },
            { bg: '#ffedd5', text: '#9a3412', border: '#fdba74' },
            { bg: '#ccfbf1', text: '#115e59', border: '#5eead4' },
            { bg: '#fce7f3', text: '#831843', border: '#fbcfe8' }
        ];

        function tagColors({name:tagName,hue}) {
            
            if(Number.isInteger(hue))return {bg:'hsl('+hue+' 90% 95%)',text:'hsl('+hue+' 79% 26%)',border:'hsl('+hue+' 74% 76%)'};
            if (!tagName) return PRESET_TAG_COLORS[0];
            const lower = tagName.toLowerCase().trim();
            
            if (lower.includes('quy y')) {
                return PRESET_TAG_COLORS[1];
            } else if (lower.includes('tuổi trẻ') || lower.includes('tuoi tre')) {
                return PRESET_TAG_COLORS[2];
            } else if (lower.includes('bát quan trai') || lower.includes('bat quan trai')) {
                return PRESET_TAG_COLORS[3];
            } else if (lower.includes('tin tức') || lower.includes('tin tuc') || lower.includes('chung') || lower === 'tin-tuc') {
                return PRESET_TAG_COLORS[0];
            }

            let hash = 0;
            for (let i = 0; i < lower.length; i++) {
                hash = lower.charCodeAt(i) + ((hash << 5) - hash);
            }
            const index = Math.abs(hash) % (PRESET_TAG_COLORS.length - 1) + 1;
            return PRESET_TAG_COLORS[index];
        }

        function colorTag(node,topic){
        const colors=tagColors(topic);
        node.style.backgroundColor=colors.bg;
        node.style.color=colors.text;
        node.style.borderColor=colors.border;
        return node;
    }
    function setTags(data){
        tags=new Map();topics=new Map();
        for(const [key,t] of Object.entries(data||{})){
            if(!t||hidden(t))continue;
            const slug=normTag(t.slug||key);
            const name=text(t.name)||text(t)||knownTags.get(slug)||slug.replace(/-/g,' ');
            if(!slug)continue;
            const entry={slug,name,hue:t.hue};
            tags.set(normTag(key),entry);tags.set(slug,entry);
            if(!['tin-tuc','all'].includes(slug)) topics.set(slug,entry);
        }
    }
    function topic(item){
        if(item.tag && item.tag!=='tin-tuc' && tags.has(item.tag))return tags.get(item.tag);
        if(!item.notice) return {slug:'tin-tuc',name:'Tin tức'};
        const key=item.tag && item.tag!=='tin-tuc'?item.tag:'thong-bao';
        const name=knownTags.get(key)||key.charAt(0).toLocaleUpperCase('vi-VN')+key.slice(1).replace(/-/g,' ');
        return tags.get(key)||{slug:key,name};
    }

    // Lọc và chuẩn hóa bài trước khi hiển thị. Giữ bộ lọc hidden trong truy vấn Firebase.
    function parseNews(data){
        stories=[];slugCounts=new Map();activeKeys=new Set();
        for(const [key,row] of Object.entries(data||{})){
            if(!row||hidden(row)||!text(row.title))continue;
            const title=text(row.title);
            const oldSlug=slugify(title);
            const slug=trimSlug(row.slug)||oldSlug||key;
            const notice=row.category==='thong-bao';
            const date=stamp(row.created_at)||stamp(row.createdAt);
            stories.push({key,slug,oldSlug,notice,date,tag:normTag(row.tag),title,content:text(row.content),image:cleanUrl(row.image,true),
                gallery:gallery(row),explicit:trimSlug(row.slug),summary:row.summary||row.excerpt?plain(text(row.summary)||text(row.excerpt)):''});
            slugCounts.set(slug,(slugCounts.get(slug)||0)+1);activeKeys.add(key);
        }
        stories.sort((a,b)=>b.date-a.date);
    }
    function excerpt(item){
        if(item.plain===undefined)item.plain=plain(item.content);
        return item.plain;
    }
    function articleUrl(item){
        const unique=slugCounts.get(item.slug)===1 && (!activeKeys.has(item.slug)||item.key===item.slug);
        return 'chi-tiet-tin-tuc.html?'+(unique?'slug='+encodeURIComponent(item.slug):'id='+encodeURIComponent(item.key));
    }
    function dateLine(item){
        const time=make('time');
        if(item.date){
            time.dateTime=new Date(item.date).toISOString();
            time.append(icon('calendar'),dateFormat.format(item.date));
        }
        return time;
    }
    function meta(item){
        const row=make('div','item-meta');
        const t=topic(item);
        row.append(colorTag(make('span','label'+(item.notice?' notice':''),t.name),t));
        if(item.date)row.append(dateLine(item));
        return row;
    }

    function thumbnail(item,priority=false){
        const frame=make('div','thumbnail');
        frame.append(icon('lotus'));
        const pool=[...new Set([item.image,...item.gallery.slice(0,2),'images/ngoichua6.jpg','images/ngoichua3.jpg'].filter(Boolean))];
        const img=new Image();
        img.alt='';img.decoding='async';
        if(priority)img.fetchPriority='high';else img.loading='lazy';
        img.onerror=()=>{if(pool.length)img.src=pool.shift();else img.remove();};
        img.src=pool.shift();frame.append(img);
        return frame;
    }
    const feedback=id('feedback');
    function announce(title,desc,button,action){
        feedback.replaceChildren(icon('lotus'),make('h2','',title),make('p','',desc));
        if(button){
            const btn=make('button','btn wine',button);
            btn.type='button';
            btn.addEventListener('click',action);
            feedback.append(btn);
        }
        feedback.hidden=false;
    }
    // Hai luồng độc lập. Thẻ bị thiếu không ngăn hiển thị tin.
    const sources=['news','tags'].map(path=>({path,live:false,version:0,busy:false,waiting:true}));
    const valid=data=>data===null || (typeof data==='object' && typeof data.error!=='string');
    function receive(source,value){
        source.waiting=false;
        if(source.path==='tags')setTags(value);else parseNews(value);
        if(!sources[0].waiting)render(source.path);
    }
    async function read(source){
        if(source.busy||source.live)return;
        const rev=source.version;
        source.busy=true;
        const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),7000);
        let value;
        try{
            const direct=async()=>{
                const response=await fetch(DB+'/'+source.path+'.json'+(source.path==='news'?'?orderBy=%22hidden%22&endAt=false':''),{signal:ctrl.signal,cache:'no-store'});
                if(!response.ok)throw Error();
                return await response.json();
            };
            value=window.VH36?await VH36.read(source.path,direct):await direct();
            if(!valid(value))throw Error();
        }catch{
            if(!source.live&&source.version===rev&&source.path==='news'&&source.waiting){
                announce('Chưa tải được bài viết','Vui lòng kiểm tra kết nối và thử lại.','Thử lại',()=>{
                    feedback.replaceChildren(make('div','spinner'),'Đang tải bài viết…');refresh();
                });
            }
            return;
        }finally{clearTimeout(timer);source.busy=false;}
        if(!source.live && source.version===rev){
            const digest=JSON.stringify(value);
            if(source.waiting || source.digest!==digest){source.digest=digest;receive(source,value);}
        }
    }
    function refresh(){if(!document.hidden)sources.forEach(read);}
    function startFeed(){
        // Nhánh thời gian thực V35 dùng khi chạy trên máy hoặc tắt Worker.
        if(window.VH36){VH36.follow(refresh,60000);return;}
        const watchdog=setTimeout(refresh,3300);
        function connect(){
            clearTimeout(watchdog);
            let db;
            try{
                if(window.firebase?.database){
                    if(!firebase.apps.length)firebase.initializeApp({databaseURL:DB});
                    db=firebase.database();
                }
            }catch{}
            sources.forEach(source=>{
                if(!db){read(source);return;}
                const timer=setTimeout(()=>read(source),3800);
                function fallback(){clearTimeout(timer);source.live=false;source.digest=undefined;read(source);}
                try{
                    (source.path==='news'?db.ref('news').orderByChild('hidden').endAt(false):db.ref(source.path)).on('value',snapshot=>{
                        const value=snapshot.val();
                        if(!valid(value)){fallback();return;}
                        clearTimeout(timer);
                        source.version++;source.live=true;
                        receive(source,value);
                    },fallback);
                }catch{fallback();}
            });
        }
        if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',connect,{once:true});else connect();
        setInterval(refresh,45000);
        window.addEventListener('online',refresh);
        document.addEventListener('visibilitychange',refresh);
    }

    // Chuyển nội dung đã soạn thành bài đọc và xử lý ảnh.
    function renderBody(host, html) {
 // V65 • Phân loại bằng đường dẫn. Không đọc nội dung bên trong iframe Facebook.
 function fbKind65(url){
   const u=new URL(url),p=u.pathname.replace(/\/+$/,'');
   if(u.protocol!=='https:'||u.port||u.username||u.password||!/^(?:(?:www|web|m)\.)?facebook\.com$/i.test(u.hostname))return 'button';
   if(/^\/(?:share|groups|events|stories|photo|photo\.php|plugins|sharer|dialog|login)(?:\/|$)/i.test(p))return 'button';
   if(/^\/(?:[^/]+\/)?(?:reel|videos?|watch)\/[\w.-]+$/i.test(p)||
     (/^\/(?:watch|video\.php)$/i.test(p)&&u.searchParams.get('v')))return 'video';
   if(/^\/(?:[^/]+\/)?posts\/[\w.-]+$/i.test(p)||
     (/^\/(?:permalink|story)\.php$/i.test(p)&&u.searchParams.get('story_fbid')&&u.searchParams.get('id')))return 'post';
   return 'button'
 }
 function fbControls65(box,frame,auto){
   if(!frame)return;
   const toggle=document.createElement('button');
   toggle.type='button';
   toggle.style.cssText='display:inline-flex;align-items:center;justify-content:center;min-height:44px;margin:4px 0 4px 6px;padding:8px 12px;color:#315c78;background:#edf4f8;border:0;border-radius:10px;cursor:pointer;font-family:inherit;line-height:1.4;font-size:14px;font-weight:600;vertical-align:middle';
   toggle.textContent='Thu gọn';toggle.setAttribute('aria-expanded','true');
   box.append(toggle);
   let timer,watch;
   function stop(){
     clearTimeout(timer);watch?.disconnect();
     document.removeEventListener('securitypolicyviolation',blocked);
     frame.removeEventListener('load',stop);
     frame.removeEventListener('error',fail);
   }
   function fail(){stop();frame.remove();toggle.remove()}
   function blocked(e){
     if(['frame-src','child-src'].includes(e.effectiveDirective)&&e.disposition==='enforce'&&
       (e.blockedURI===frame.src||e.blockedURI==='https://www.facebook.com'))fail()
   }
   function start(){
     if(!frame.isConnected){stop();return}
     watch?.disconnect();
     // Chỉ tính thời gian khi khung sắp vào vùng nhìn thấy.
     frame.loading='eager';
     timer=setTimeout(fail,15000);
   }
   function monitor(){
     if(!auto)return;
     if(navigator.onLine===false){fail();return}
     frame.addEventListener('load',stop);
     frame.addEventListener('error',fail);
     document.addEventListener('securitypolicyviolation',blocked);
     if('IntersectionObserver' in window){
       watch=new IntersectionObserver(entries=>{
         if(!frame.isConnected)stop();
         else if(entries.some(e=>e.isIntersecting))start()
       },{rootMargin:'300px'});
       watch.observe(frame)
     }else queueMicrotask(start)
   }
   monitor();
   toggle.onclick=()=>{
     if(frame.parentNode){
       stop();frame.remove();toggle.textContent='Hiện lại';toggle.setAttribute('aria-expanded','false')
     }else{
       monitor();if(!toggle.parentNode)return;box.prepend(frame);toggle.textContent='Thu gọn';toggle.setAttribute('aria-expanded','true')
     }
   };
 }

        // Phân tích nội dung trong template bất hoạt. Chỉ dựng lại các thẻ và thuộc tính được phép.
        const tpl = document.createElement('template');
        tpl.innerHTML = typeof html === 'string' ? html : '';
        const out = document.createDocumentFragment();
        const allowed = new Set(('p div br hr h2 h3 blockquote b strong i em u s del ins mark small sup sub ' +
            'span a abbr cite q code pre kbd ol ul li dl dt dd figure figcaption table caption thead tbody tfoot tr td th').split(' '));
        const omit = new Set(('script style title link meta base template noscript object embed applet form input select textarea ' +
            'button audio video source track canvas frame frameset xmp plaintext').split(' '));
        const aliases = new Map([
            ['h1','h2'], ['h4','h3'], ['h5','h3'], ['h6','h3'], ['strike','s'], ['font','span'],
            ['center','div'], ['section','div'], ['article','div'], ['address','div']
        ]);

        function photo(src, alt) {
            const url = cleanUrl(src || '', true);
            return url ? inlinePhoto(url, (alt || '').trim()) : null;
        }
        function setLink(a, raw, blank) {
            const url = cleanUrl(raw || '');
            if (!url) return false;
            a.href = url;
            if (blank || (/^https?:$/.test(a.protocol) && a.origin !== location.origin)) {
                a.target = '_blank';
                a.rel = 'noopener noreferrer';
            }
            return true;
        }
        function secureURL(raw) {
            try {
                const url = new URL(raw.startsWith('//') ? 'https:' + raw : raw);
                if (url.protocol === 'https:' && !url.username && !url.password && !url.port) return url;
            } catch {}
            return null;
        }
        // Chỉ giữ ID video/địa chỉ bài viết. Không sao chép mã nhúng hay srcdoc từ trình soạn thảo.
        function embed(raw) {
            const url = secureURL((raw || '').trim());
            if (!url) return null;
            const { hostname, pathname, searchParams } = url;
            const facebook = /^(?:(?:www|m|web)\.)?facebook\.com$/;
            let src, title, cls, height = 0;
            if (/^(?:(?:www|m|music)\.)?youtube(?:-nocookie)?\.com$/.test(hostname) || hostname === 'youtu.be') {
                const id = hostname === 'youtu.be' ? pathname.split('/')[1]
                    : /^\/watch\/?$/.test(pathname) ? searchParams.get('v')
                    : pathname.match(/^\/(?:embed|shorts|live|v)\/([^/]+)/)?.[1];
                if (!/^[\w-]{11}$/.test(id || '')) return null;
                src = new URL('https://www.youtube-nocookie.com/embed/' + id);
                const start = searchParams.get('start') || searchParams.get('t') || '';
                if (/^\d{1,6}s?$/.test(start)) src.searchParams.set('start', String(parseInt(start,10)));
                title = 'Video YouTube trong bài viết';
                cls = 'embed-youtube';
            } else if (facebook.test(hostname)) {
                const plugin = pathname.match(/^\/plugins\/(post|video)\.php$/);
                const target = plugin ? secureURL(searchParams.get('href')) : url;
                if (!target || !facebook.test(target.hostname) || target.pathname === '/' ||
                    /^\/(?:plugins|dialog|login|l\.php|sharer|sharer\.php)(?:\/|$)/i.test(target.pathname)) return null;
                const video = plugin ? plugin[1] === 'video' : fbKind65(target.href)==='video'||/\/(?:videos?|reel|watch)(?:\/|$)/i.test(target.pathname);
                src = new URL('https://www.facebook.com/plugins/' + (video ? 'video' : 'post') + '.php');
                src.searchParams.set('href', target.href);
                src.searchParams.set('width', String(Math.max(250,Math.min(500,host.clientWidth||document.documentElement.clientWidth-40))));
                src.searchParams.set('show_text', video ? 'false' : 'true');
                title = video ? 'Video Facebook trong bài viết' : 'Bài viết Facebook';
                cls = 'embed-facebook' + (video ? ' embed-facebook-video' : '');
                if (!video) height = 540;
            } else return null;
            const frame = make('iframe', 'article-embed ' + cls);
            frame.title = title;
            frame.loading = 'lazy';
            frame.referrerPolicy = 'strict-origin-when-cross-origin';
            frame.allow = 'encrypted-media; picture-in-picture; fullscreen';
            frame.allowFullscreen = true;
            frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation allow-popups');
            if (height) frame.height = String(height);
            frame.src = src.href;
            return frame;
        }

        function format(source, el) {
            const st = source.style;
            const alignment = source.localName === 'center' ? 'center' :
                (st.textAlign || source.getAttribute('align') || '').toLowerCase();
            if (/^(left|center|right|justify|start|end)$/.test(alignment)) el.style.textAlign = alignment;
            if (/^(bold|bolder|[6-9]00)$/.test(st.fontWeight)) el.style.fontWeight = 'bold';
            if (st.fontStyle === 'italic') el.style.fontStyle = 'italic';
            if (/^(?:underline|line-through)(?: (?:underline|line-through))?$/.test(st.textDecorationLine)) {
                el.style.textDecorationLine = st.textDecorationLine;
            }
            // Giữ màu chữ đủ đậm trên nền sáng. Bỏ màu nền, kiểu định vị và kích thước cố định.
            const color = st.color || (source.localName === 'font' ? source.getAttribute('color') : '');
            if (color) {
                const probe = document.createElement('span');
                probe.style.color = color;
                const rgb = probe.style.color.match(/^rgb\((\d+), (\d+), (\d+)\)$/);
                if (rgb) {
                    const [r,g,b] = rgb.slice(1).map(channel => {
                        const s = Number(channel)/255;
                        return s <= .04045 ? s/12.92 : ((s+.055)/1.055)**2.4;
                    });
                    if (r*.2126 + g*.7152 + b*.0722 < .17) el.style.color = rgb[0];
                }
            }
        }

        function children(source, parent) {
            for (const node of source.childNodes) {
                if (node.nodeType === 3) { parent.append(document.createTextNode(node.data)); continue; }
                if (node.nodeType !== 1 || node.namespaceURI !== 'http://www.w3.org/1999/xhtml') continue;
                const raw = node.localName;
                if (omit.has(raw)) continue;
                const attr = name => node.getAttribute(name) || '';
                if (raw === 'img') {
                    const img = photo(attr('src') || attr('data-src') || attr('data-original'), attr('alt'));
                    if (img) parent.append(img);
                    continue;
                }
                if (raw === 'iframe' || (attr('data-href') && /\bfb-(post|video)\b/.test(attr('class')))) {
                    const frame = embed(raw === 'iframe' ? attr('src') : attr('data-href'));
                    if (frame) {
                        if (frame.height && /^\d{3,4}$/.test(attr('height'))) {
                            frame.height = String(Math.max(220,Math.min(980, Number(attr('height')))));
                        }
                        parent.append(frame);
                    } else if (raw !== 'iframe') children(node, parent);
                    continue;
                }
                if (raw === 'a' && node.hasAttribute('data-img-preview')) {
                    const img = photo(attr('data-img-preview') || attr('href'), node.querySelector('img')?.alt || attr('data-caption') || attr('title'));
                    if (img) {
                        parent.append(img);
                        if(attr('data-caption'))parent.append(make('span','photo-caption',attr('data-caption')));
                        continue;
                    }
                }
                const tag = aliases.get(raw) || raw;
                if (!allowed.has(tag)) { children(node, parent); continue; }
                const el = make(tag);
                if (tag === 'a') {
                    // Ảnh phóng to có phím điều khiển riêng nên cần đặt ngoài liên kết.
                    if (node.querySelector('img,iframe') || !setLink(el, attr('href'), attr('target') === '_blank')) {
                        children(node, parent);
                        continue;
                    }
                }
                if ((tag === 'a' || tag === 'abbr') && attr('title')) el.title = attr('title');
                if (tag === 'ol' && /^-?\d{1,6}$/.test(attr('start'))) el.start = Number(attr('start'));
                if (tag === 'th' || tag === 'td') {
                    for (const name of ['rowspan','colspan']) {
                        if (/^[1-9]\d?$/.test(attr(name))) el.setAttribute(name,attr(name));
                    }
                    if (tag === 'th' && /^(?:row|col|rowgroup|colgroup)$/.test(attr('scope'))) el.scope = attr('scope');
                }
                format(node,el);
                children(node,el);
                if (tag === 'a' && /^https?:$/.test(el.protocol) &&
                    /^(?:[a-z0-9-]+\.)?facebook\.com$/.test(el.hostname) &&
                    (node.textContent.trim() === attr('href').trim() ||
                     ['auto','button','embed'].includes(attr('data-vh-fb')))) {
                    el.replaceChildren(icon('fb'), 'Xem trên Facebook', icon('arrow'));
                    el.className = 'facebook-link';
                    const mode=attr('data-vh-fb');
                    const auto=mode==='auto';
                    const frame=mode==='button'||(auto&&fbKind65(el.href)==='button')?null:embed(el.href);
                    if(auto||mode==='button'||mode==='embed'){
                        const box=make('span');
                        box.style.cssText='display:block;max-width:100%;margin:12px 0';
                        el.style.cssText='min-height:44px;max-width:100%;box-sizing:border-box;vertical-align:middle';
                        if(frame){
                            frame.style.maxWidth='min(100%, 500px)';
                            frame.style.width='100%';
                            box.append(frame)
                        }
                        box.append(el);
                        fbControls65(box,frame,auto);
                        parent.append(box);
                        continue;
                    }
                    if(frame)parent.append(frame);
                }
                if (tag === 'table') {
                    const wrap = make('div','table-wrap');
                    wrap.tabIndex = 0;
                    wrap.setAttribute('role','region');
                    wrap.setAttribute('aria-label',el.caption?.textContent.trim() || 'Bảng thông tin');
                    wrap.append(el);
                    parent.append(wrap);
                } else parent.append(el);
            }
        }

        if (tpl.content.childElementCount) children(tpl.content, out);
        else {
            // Một số bài cũ chỉ chứa văn bản, không có các thẻ định dạng của trình soạn thảo.
            for (const line of tpl.content.textContent.trim().split(/\r?\n/)) {
                const text = line.trim();
                if (!text) continue;
                const marker = text.match(/^(#{1,3}|>)\s+/);
                const tag = !marker ? 'p' : marker[1] === '>' ? 'blockquote' : marker[1] === '###' ? 'h3' : 'h2';
                out.append(make(tag,'',marker ? text.slice(marker[0].length) : text));
            }
        }
        if (!out.textContent.trim() && !out.querySelector('img, .photo, iframe, table')) {
            out.replaceChildren(make('p','','Đang cập nhật nội dung…'));
        }
        compactAlbums(out);
        for(const img of out.querySelectorAll('img[data-album-src]')){
            if(!img.closest('.vh-album'))img.src=img.dataset.albumSrc;
        }
        host.replaceChildren(out);
    }

    // Giữ nguyên các đoạn chữ, chỉ gộp chuỗi ảnh liền nhau.
    function compactAlbums(root){
        const blank=n=>n && ((n.nodeType===3 && !n.textContent.replace(/[\s\u200b]/g,'')) || n.nodeName==='BR');
        const photo=n=>n?.matches?.('.photo.inline');
        // Các bài cũ có thể bọc từng ảnh trong một đoạn riêng.
        for(const p of root.querySelectorAll('p,div')){
            if(p.parentNode && p.querySelector(':scope > .photo.inline') &&
                [...p.childNodes].every(n=>blank(n)||photo(n)||n.matches?.('.photo-caption'))){
                p.replaceWith(...p.childNodes);
            }
        }
        for(const first of root.querySelectorAll('.photo.inline')){
            if(first.closest('.vh-album,figure,table,a'))continue;
            const items=[];
            let cur=first;
            while(photo(cur)){
                const caption=cur.nextSibling?.matches?.('.photo-caption')?cur.nextSibling:null;
                const item={photo:cur,caption,spaces:[]};
                items.push(item);
                cur=(caption||cur).nextSibling;
                while(blank(cur)){item.spaces.push(cur);cur=cur.nextSibling}
            }
            if(items.length<2)continue;
            const album=make('span','vh-album'),stage=make('span','vh-stage'),count=make('span','vh-count');
            album.setAttribute('role','group');album.setAttribute('aria-label','Bộ ảnh trong bài');
            count.setAttribute('aria-live','polite');
            first.before(album);album.append(stage);
            let current=0, start=null;
            function display(i){
                current=(i+items.length)%items.length;
                items.forEach(({slide,photo},j)=>{
                    slide.hidden=j!==current;
                    const img=photo.querySelector('img');
                    if(!slide.hidden && img && !img.hasAttribute('src'))img.src=img.dataset.albumSrc;
                });
                count.textContent=(current+1)+' / '+items.length;
            }
            items.forEach((item,i)=>{
                const {photo,caption,spaces}=item;
                const slide=item.slide=make('span','vh-slide');
                if(i<items.length-1)spaces.forEach(s=>s.remove());
                const img=photo.querySelector('img');

                img.onerror=()=>{
                    if(!img.hasAttribute('src'))return;
                    photo.replaceWith(make('span','vh-missing','Ảnh này không tải được.'));
                };
                slide.append(photo);
                if(caption)slide.append(caption);
                stage.append(slide);
            });
            for(const dir of [-1,1]){
                const b=make('button',dir<0?'vh-back':'vh-forward',dir<0?'‹':'›');
                b.type='button';b.setAttribute('aria-label',dir<0?'Ảnh trước':'Ảnh tiếp theo');
                b.onclick=()=>display(current+dir);stage.append(b);
            }
            album.append(count);
            album.onkeydown=e=>{
                if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
                    e.preventDefault();display(current+(e.key==='ArrowLeft'?-1:1));
                    if(e.target.closest('.photo'))items[current].photo.focus({preventScroll:true});
                }
            };
            stage.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
            stage.addEventListener('touchend',e=>{
                if(!start)return;
                const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
                start=null;
                if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.4){
                    if(e.cancelable)e.preventDefault();
                    display(current+(dx<0?1:-1));
                }
            },{passive:false});
            display(0);
        }
    }

    const params=new URLSearchParams(location.search), reader=id('reading-grid'), related=id('related');
    const viewer=id('image-lightbox-modal'), stage=id('viewport'), large=id('lightbox-img');
    let current=null, postSignature='', photos=[], selected=0, zoom=1;
    let fontScale=0, shown=[], rotation=0, timer, paused=!motion(), isVisible=false;
    function selectedStory(){
        const key=text(params.get('id')), slug=trimSlug(params.get('slug'));
        if(key){
            const byKey=stories.find(item=>item.key===key);
            if(byKey || !slug)return byKey;
        }
        if(slug)return stories.find(item=>item.explicit===slug)||stories.find(item=>item.key===slug)||stories.find(item=>item.oldSlug===slug);
        return params.has('id')||params.has('slug')?null:stories[0];
    }
    try{
        const ref=new URL(document.referrer);
        if(ref.origin===location.origin && /\/tin-tuc(?:\.html)?$/.test(ref.pathname)){
            const back=new URL('tin-tuc.html',location.href);
            for(const k of ['page','tag','q','category'])if(ref.searchParams.has(k))back.searchParams.set(k,ref.searchParams.get(k));
            id('back-to-list').href=back.href;
        }
    }catch{}
    function applySize(){
        id('news-content').style.setProperty('--font-step',fontScale+'px');
        id('smaller').disabled=fontScale<=-2;id('larger').disabled=fontScale>=6;
    }
    try{fontScale=Math.min(6,Math.max(-2,Number(localStorage.getItem('vh.read.scale'))||0));}catch{}
    applySize();
    for(const [button,step] of [['smaller',-2],['larger',2]])id(button).onclick=()=>{
        fontScale+=step;applySize();
        try{localStorage.setItem('vh.read.scale',fontScale);}catch{}
    };
    function setMeta(item){
        const title=item?item.title+' | Chùa Vĩnh Hưng':'Bài viết không khả dụng | Chùa Vĩnh Hưng';
        document.title=title;id('og-title').content=title;
        const description=item?shortText(item.summary||excerpt(item),160)||item.title:'Tin tức và thông báo tại Chùa Vĩnh Hưng.';
        id('og-description').content=id('meta-desc').content=description;
        const url=item?new URL(articleUrl(item),location.href).href:new URL('tin-tuc.html',location.href).href;
        id('og-url').content=url;
        const image=item?.image||item?.gallery[0];
        id('og-image').content=new URL(image && !image.startsWith('data:')?image:'images/ngoichua3.jpg',location.href).href;
        id('facebook').href='https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(url);
        id('zalo').href='https://zalo.me/share?url='+encodeURIComponent(url)+'&title='+encodeURIComponent(title);
    }
    let toast;
    function copyNotice(ok){
        clearTimeout(toast);
        const field=id('manual');
        field.hidden=ok;
        id('copy-note').textContent=ok?'Đã sao chép liên kết.':'Vui lòng sao chép đường dẫn dưới đây.';
        if(ok)toast=setTimeout(()=>{id('copy-note').textContent='';},2600);
        else { field.value=id('og-url').content; field.focus(); field.select(); }
    }
    id('copy').onclick=async()=>{
        try{await navigator.clipboard.writeText(id('og-url').content);copyNotice(true);}
        catch{
            const field=id('manual');field.value=id('og-url').content;
            field.hidden=false;field.focus();field.select();
            let copied=false;try{copied=document.execCommand('copy');}catch{}
            copyNotice(copied);if(copied)id('copy').focus();
        }
    };
    if(navigator.share){
        id('native').hidden=false;
        id('native').onclick=async()=>{
            try{await navigator.share({title:current.title,url:id('og-url').content});}
            catch(error){if(error.name!=='AbortError')copyNotice(false);}
        };
    }
    // Dùng cùng một trình xem cho ảnh bìa, ảnh chèn và bộ ảnh.
    function inlinePhoto(src,alt='',type='inline'){
        const url=cleanUrl(src,true);
        if(!url)return null;
        const wrap=make('span','photo zoomable '+type);
        wrap.tabIndex=0;wrap.setAttribute('role','button');wrap.setAttribute('aria-haspopup','dialog');
        wrap.setAttribute('aria-label','Phóng to ảnh'+(alt?' '+alt:''));
        const img=new Image();
        img.alt=alt;img.decoding='async';
        if(type==='cover'){img.id='news-image';img.fetchPriority='high';}
        else img.loading='lazy';
        wrap.append(img,icon('zoom'));
        img.onerror=()=>{
            wrap.remove();
            if(type==='cover' && !id('news-image-wrapper').children.length)id('news-image-wrapper').hidden=true;

        };
        if(type==='inline')img.dataset.albumSrc=new URL(url,document.baseURI).href;
        else img.src=url;
        wrap.onclick=()=>openImage(img);
        wrap.onkeydown=e=>{
            if(e.key==='Enter'||e.key===' '){e.preventDefault();openImage(img);}
        };
        return wrap;
    }

    function fillArticle(item){
        id('news-title').textContent=item.title;
        const cover=id('news-image-wrapper');
        cover.replaceChildren();
        const main=inlinePhoto(item.image,item.title,'cover');
        if(main)cover.append(main);
        cover.hidden=!main;
        renderBody(id('news-content'),item.content);
        const body=id('news-content'),toc=id('news-toc');
        const headings=[...body.querySelectorAll('h2,h3')].filter(el=>el.textContent.trim());
        toc.hidden=headings.length<2;toc.open=false;
        toc.querySelector('nav').replaceChildren(...headings.map((el,i)=>{
            const a=make('a','',el.textContent.trim());el.id='muc-'+(i+1);a.href='#'+el.id;
            if(el.localName==='h3')a.className='subheading';
            return a;
        }));
    }
    function resizeZoom(target){
        const reset=target===1;
        const x=(stage.scrollLeft+stage.clientWidth/2)/(stage.scrollWidth||1);
        const y=(stage.scrollTop+stage.clientHeight/2)/(stage.scrollHeight||1);
        zoom=Math.max(.5,Math.min(3,target));
        id('zoom-level-indicator').textContent=Math.round(zoom*100)+'%';
        id('more').disabled=zoom>=3;id('less').disabled=zoom<=.5;
        if(!large.naturalWidth||!large.naturalHeight||!viewer.open)return;
        const factor=Math.min(stage.clientWidth/large.naturalWidth,stage.clientHeight/large.naturalHeight,1)*zoom;
        large.style.width=(large.naturalWidth*factor)+'px';large.style.height=(large.naturalHeight*factor)+'px';
        stage.scrollLeft=reset?0:stage.scrollWidth*x-stage.clientWidth/2;
        stage.scrollTop=reset?0:stage.scrollHeight*y-stage.clientHeight/2;
    }
    function imageAt(n){
        if(!photos.length)return;
        selected=(n+photos.length)%photos.length;
        const img=photos[selected];
        id('prev-image').hidden=id('next-image').hidden=photos.length<2;
        id('counter').textContent=(selected+1)+' / '+photos.length;
        id('caption').textContent=large.alt=img.alt||'';
        zoom=1;large.style.removeProperty('width');large.style.removeProperty('height');
        large.src=img.dataset.albumSrc||img.currentSrc||img.src;
        resizeZoom(1);
    }
    function openImage(img){
        const images=[...reader.querySelectorAll('span.zoomable img')];
        photos=[...new Map(images.map(node=>[node.dataset.albumSrc||node.src,node])).values()];
        if(!viewer.open)viewer.showModal();
        imageAt(photos.findIndex(el=>(el.dataset.albumSrc||el.src)===(img.dataset.albumSrc||img.src)));
    }
    large.onload=()=>resizeZoom(zoom);
    large.onerror=()=>{if(viewer.open)id('caption').textContent='Không tải được ảnh.';};
    large.ondblclick=()=>resizeZoom(zoom===1?2:1);
    id('prev-image').onclick=()=>imageAt(selected-1);
    id('next-image').onclick=()=>imageAt(selected+1);
    id('less').onclick=()=>resizeZoom(zoom-.25);
    id('more').onclick=()=>resizeZoom(zoom+.25);
    id('normal').onclick=()=>resizeZoom(1);
    id('close-image').onclick=()=>viewer.close();
    viewer.addEventListener('close',()=>{
        photos=[];large.removeAttribute('src');schedule();
    });
    viewer.addEventListener('keydown',e=>{
        if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();imageAt(selected+(e.key==='ArrowLeft'?-1:1));}
        if(e.key==='+'||e.key==='=')resizeZoom(zoom+.25);
        if(e.key==='-')resizeZoom(zoom-.25);
    });
    window.addEventListener('resize',()=>{if(viewer.open)resizeZoom(zoom);},{passive:true});
    let touch=null;
    stage.addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null;},{passive:true});
    stage.addEventListener('touchend',e=>{
        if(zoom!==1||!touch||!e.changedTouches.length)return;
        const x=e.changedTouches[0].clientX-touch.clientX, y=e.changedTouches[0].clientY-touch.clientY;
        if(Math.abs(x)>52&&Math.abs(x)>Math.abs(y)*1.5)imageAt(selected+(x>0?-1:1));
        touch=null;
    },{passive:true});
    stage.addEventListener('click',e=>{if(e.target===stage)viewer.close();});
    function schedule(){
        clearTimeout(timer);
        if(shown.length<=4 || paused || !isVisible || document.hidden || viewer.open || related.contains(document.activeElement) || related.matches(':hover'))return;
        timer=setTimeout(()=>{rotation=(rotation+1)%shown.length;drawRelated();},7500);
    }
    function drawRelated(){
        const rail=id('related-news-container');
        const rows=[];
        for(let i=0;i<Math.min(4,shown.length);i++){
            const item=shown[(rotation+i)%shown.length];
            const a=make('a','mini'),desc=make('div','mini-copy');
            a.href=articleUrl(item);
            desc.append(make('h3','',item.title));
            if(item.date)desc.append(dateLine(item));
            a.append(thumbnail(item),desc);rows.push(a);
        }
        rail.replaceChildren(...rows);
        related.hidden=!shown.length;
        document.querySelector('.rotation').hidden=shown.length<=4;
        const btn=id('pause-article');
        btn.replaceChildren(icon(paused?'play':'pause'));
        btn.setAttribute('aria-label',paused?'Tiếp tục chuyển bài':'Tạm dừng chuyển bài');
        schedule();
    }
    id('prev-article').onclick=()=>{rotation=(rotation-1+shown.length)%shown.length;drawRelated();};
    id('next-article').onclick=()=>{rotation=(rotation+1)%shown.length;drawRelated();};
    id('pause-article').onclick=()=>{paused=!paused;drawRelated();};
    for(const event of ['mouseenter','mouseleave','focusin','focusout'])related.addEventListener(event,()=>requestAnimationFrame(schedule));
    document.addEventListener('visibilitychange',schedule);
    if('IntersectionObserver' in window)new IntersectionObserver(entries=>{isVisible=entries[0].isIntersecting;schedule();}).observe(related);
    else isVisible=true;
    function render(){
        const item=selectedStory();
        current=item||null;
        setMeta(current);
        if(!item){
            clearTimeout(timer);shown=[];postSignature='';
            if(viewer.open)viewer.close();
            reader.hidden=id('reading').hidden=true;
            for(const key of ['news-title','news-content','article-meta-info','news-image-wrapper','related-news-container','copy-note'])id(key).replaceChildren();
            id('manual').value='';id('manual').hidden=true;
            announce('Không tìm thấy bài viết','Bài viết có thể đã được ẩn hoặc đường dẫn đã thay đổi.','Xem danh sách tin',()=>location.assign('tin-tuc.html'));
            return;
        }
        feedback.hidden=true;reader.hidden=id('reading').hidden=false;
        const sig=JSON.stringify([item.key,item.title,item.image,item.content,item.gallery]);
        if(sig!==postSignature){
            if(viewer.open)viewer.close();
            postSignature=sig;
            fillArticle(item);
            id('news-title').dataset.cover69=item.image||item.gallery[0]||id('news-content').querySelector('img')?.src||'';
            id('news-title').dataset.cat69=topic(item).name;
        }
        const metadata=meta(item);
        metadata.querySelector('.label').id='news-tag-badge';
        const time=metadata.querySelector('time');if(time)time.id='news-date';
        const words=excerpt(item).split(/\s+/).filter(Boolean).length;
        if(words>0){
            const est=make('span','duration');
            est.append(icon('clock'),Math.max(1,Math.ceil(words/215))+' phút đọc');metadata.append(est);
        }
        id('article-meta-info').replaceChildren(...metadata.childNodes);
        const matchTag=row=>tags.get(row.tag)?.slug||row.tag||topic(row).slug;
        const tag=matchTag(item);
        const rank=other=>matchTag(other)===tag?0:other.notice===item.notice?1:2;
        shown=stories.filter(row=>row.key!==item.key).sort((a,b)=>rank(a)-rank(b));
        rotation=0;drawRelated();
    }

    startFeed();
})();
