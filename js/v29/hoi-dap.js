/* Chùa Vĩnh Hưng • Xử lý hoi-dap. Giữ nguyên tên trường khi đồng bộ với Firebase. */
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
    id('og-url').content=location.href;
    id('og-image').content=new URL('images/ngoichua3.jpg',location.href).href;
    function db(){
        if(!window.firebase?.database)return null;
        if(!firebase.apps.length)firebase.initializeApp({databaseURL:DB});
        return firebase.database();
    }
    // Theo dõi thay đổi trực tiếp và tải dự phòng qua HTTP.
    function watch(key,render,container){
        let active=false,loaded=false,busy=false,last;
        function receive(data){
            const sig=JSON.stringify(data);
            if(loaded&&last===sig)return;
            render(data||{});last=sig;loaded=true;
        }
        async function fallback(){
            if(active||busy)return;
            busy=true;
            const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),8000);
            try{
                const batches=await Promise.all([true,'true'].map(async flag=>{
                    const url=DB+'/'+key+'.json?orderBy=%22approved%22&equalTo='+encodeURIComponent(JSON.stringify(flag));
                    const res=await fetch(url,{signal:ctl.signal,cache:'no-store'});
                    if(!res.ok)throw Error('HTTP '+res.status);
                    return await res.json();
                }));
                if(!active)receive({...batches[0],...batches[1]});
            }catch{
                if(!active&&!loaded){
                    const retry=make('button','text-link','Thử lại');
                    retry.onclick=fallback;
                    id(container).replaceChildren(make('p','muted','Chưa tải được dữ liệu.'),retry);
                }
            }finally{clearTimeout(timer);busy=false;}
        }
        function init(){
            try{
                const approved=db().ref(key).orderByChild('approved');
                const batches=new Map();
                // Hỗ trợ cả cờ boolean và chuỗi trong dữ liệu cũ.
                for(const flag of [true,'true']){
                    approved.equalTo(flag).on('value',snap=>{
                        batches.set(flag,snap.val()||{});
                        if(batches.size===2){
                            active=true;
                            receive({...batches.get(true),...batches.get('true')});
                        }
                    },()=>{batches.delete(flag);active=false;fallback()});
                }
            }catch{fallback()}
        }
        document.addEventListener('DOMContentLoaded',init,{once:true});
        setTimeout(fallback,3500);
        window.addEventListener('online',fallback);
        setInterval(()=>{if(!document.hidden)fallback()},45000);
    }
    const items=obj=>Object.values(obj||{}).filter(x=>x&&!hidden(x));
    function external(raw){
        const s=cleanUrl(raw);
        return /^https?:\/\//i.test(s)?s:'';
    }
    function link(label,url,cls='text-link'){
        const a=make('a',cls,label);a.href=url;
        if(external(url)){a.target='_blank';a.rel='noopener noreferrer'}
        return a;
    }
    function photo(url,alt,backup=''){
        const wrap=make('span','picture'),img=new Image();
        wrap.append(icon('lotus'));img.loading='lazy';img.alt=alt;
        const pool=[...new Set([url,backup].map(x=>cleanUrl(x,true)).filter(Boolean))];
        function next(){if(pool.length)img.src=pool.shift();else img.remove()}
        img.onerror=next;
        if(pool.length){wrap.append(img);next()}
        return wrap;
    }
    function modal(name){
        const dlg=make('dialog','popup');dlg.setAttribute('aria-label',name);
        const close=make('button','round dismiss');close.setAttribute('aria-label','Đóng');
        close.type='button';close.append(icon('close'));close.onclick=()=>dlg.close();
        dlg.append(close);document.body.append(dlg);
        dlg.onclick=e=>{if(e.target===dlg){const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close()}};
        return dlg;
    }
    let page=1;
    function paginate(list,size,render,target){
        const max=Math.ceil(list.length/size);
        page=Math.max(1,Math.min(page,max));
        const nav=id('pagination');nav.hidden=max<2;nav.replaceChildren();
        for(const step of [-1,1]){
            const b=make('button','round');b.append(icon(step<0?'prev':'next'));
            b.disabled=page+step<1||page+step>max;b.setAttribute('aria-label',step<0?'Trang trước':'Trang sau');
            b.onclick=()=>{page+=step;render();id(target).scrollIntoView({block:'start'})};
            nav.append(b);
            if(step<0)nav.append(make('span','','Trang '+page+' / '+max));
        }
        return list.slice((page-1)*size,page*size);
    }
    function match(value){return fold(id('find').value).split(' ').every(term=>fold(value).includes(term))}
    // Chuyển nội dung đã soạn thành bài đọc và xử lý ảnh.
    function renderBody(host, html) {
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
                const video = plugin ? plugin[1] === 'video' : /\/(?:videos?|reel|watch)(?:\/|$)/i.test(target.pathname);
                src = new URL('https://www.facebook.com/plugins/' + (video ? 'video' : 'post') + '.php');
                src.searchParams.set('href', target.href);
                src.searchParams.set('width', '500');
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
                    node.textContent.trim() === attr('href').trim()) {
                    el.replaceChildren(icon('fb'), 'Xem trên Facebook', icon('arrow'));
                    el.className = 'facebook-link';const frame=embed(el.href);if(frame)parent.append(frame);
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
        host.replaceChildren(out);
    }
    const picBox=modal('Ảnh phóng to'),large=make('img'),caption=make('p');
    picBox.classList.add('theater');picBox.append(large,caption);
    function inlinePhoto(url,alt){
        const btn=make('button','zoom');
        btn.setAttribute('aria-label','Xem ảnh '+(alt||'phóng to'));
        btn.append(photo(url,alt||''),icon('zoom'));
        btn.onclick=()=>{large.src=url;large.alt=alt||'';caption.textContent=alt||'';picBox.showModal()};
        return btn;
    }
    function answerView(raw){
        const body=make('div','article-content');
        const html=String(raw).match(/^<div data-vh-answer="1">([\s\S]*)<\/div>$/);
        if(html){
            renderBody(body,html[1]);
            for(const image of body.querySelectorAll('.photo-caption,.zoom')){
                const space=image.nextSibling;
                if(space?.nodeType===3 && !space.data.trim() &&
                    (!image.nextElementSibling || image.nextElementSibling.matches('p,div,h2,h3,blockquote,ul,ol,.zoom')))space.remove();
            }
        }
        else body.append(make('p','qa-plain',raw));
        return body;
    }
    function searchable(raw){
        if(!String(raw).startsWith('<div data-vh-answer="1">'))return raw;
        const t=document.createElement('template');t.innerHTML=raw;
        return t.content.textContent;
    }
    const dailyQuotes = [
        { quote: "Tâm bình thế giới bình. Khi buông bỏ được phiền não, an lạc tự khắc hiện tiền.", author: "Lời Phật Dạy" },
        { quote: "Quá khứ không còn, tương lai chưa tới, hiện tại là khoảnh khắc duy nhất để chúng ta sống tỉnh thức.", author: "Kinh Trung Bộ" },
        { quote: "Hận thù không thể diệt hận thù, chỉ có tình thương mới diệt được hận thù. Đó là định luật ngàn thu.", author: "Kinh Pháp Cú" },
        { quote: "Thắng vạn quân không bằng thắng chính mình. Thắng chính mình là chiến công oanh liệt nhất.", author: "Kinh Pháp Cú" }
    ];
    const dlg=modal('Gửi câu hỏi');
    dlg.append(id('form-template').content.cloneNode(true));
    const cats=['Giáo lý Phật Pháp','Nghi thức & Tu tập','Nhân quả & Đạo đức','Đời sống & Gia đình'];
    for(const c of cats){id('category').add(new Option(c,c));id('topic').add(new Option(c,c))}
    let questions=[],index=0;
    const expanded=new Set(),waiting=new Set(),liked=new Set();
    function quote(){
        const line=dailyQuotes[index++%dailyQuotes.length];
        id('wisdom').textContent='“'+line.quote+'”';id('source').textContent='— '+line.author;
    }
    quote();id('change').onclick=quote;
    id('ask').onclick=()=>{dlg.showModal();id('name').focus()};
    if(location.hash==='#gui-cau-hoi')id('ask').click();
    id('question-form').onsubmit=async e=>{
        e.preventDefault();
        const name=id('name').value.trim(),question=id('question').value.trim(),send=id('send');
        if(!name||!question){id('notice').textContent='Vui lòng điền tên và câu hỏi.';return}
        if(send.disabled)return;
        send.disabled=true;id('notice').textContent='Đang gửi…';
        const data={name,question,category:id('topic').value,approved:false,answer:'',likes:0,created_at:Date.now()};
        const form=e.currentTarget;
        for(const el of form.elements)el.disabled=true;
        try{
            await db().ref('questions').push().set(data);
            form.reset();dlg.close();id('notice').textContent='';
            id('status').textContent='Đã gửi câu hỏi. Câu hỏi sẽ hiển thị sau khi được duyệt và giải đáp.';
        }catch{id('notice').textContent='Chưa gửi được. Vui lòng kiểm tra kết nối và thử lại.'}
        finally{for(const el of form.elements)el.disabled=false}
    };
    async function like(q,b){
        if(waiting.has(q.key)||liked.has(q.key))return;
        waiting.add(q.key);b.disabled=true;
        try{
            const result=await db().ref('questions/'+q.key+'/likes').transaction(v=>(Number(v)||0)+1);
            if(!result.committed)throw Error();
            liked.add(q.key);id('status').textContent='Cảm ơn bạn đã đánh giá lời giải đáp.';
        }catch{id('status').textContent='Chưa lưu được đánh giá. Vui lòng thử lại.'}
        finally{waiting.delete(q.key);draw()}
    }
    let requested69=new URLSearchParams(location.search).get('cau-hoi');
    function draw(){
        const list=questions.filter(q=>(!id('category').value||id('category').value===q.category)&&match([q.name,q.question,q.searchText].join(' ')));
        const root=id('questions');root.replaceChildren();
        if(requested69){
            const pos=list.findIndex(q=>q.key===requested69);
            if(pos>=0){
                page=1+Math.floor(pos/+id('size').value);
                expanded.add(requested69);
            }else{
                id('status').textContent='Câu hỏi đã lưu hiện không có trong danh sách công khai.';
                id('status').scrollIntoView({block:'center'});
            }
        }
        const slice=paginate(list,+id('size').value,draw,'tools');
        if(!list.length)root.append(make('p','empty',questions.length?'Không tìm thấy câu phù hợp. Hãy đổi từ khóa hoặc chủ đề.':'Chưa có câu hỏi được giải đáp.'));
        for(const q of slice){
            const row=make('details','qa'),heading=make('summary'),content=make('div','answer');
            const label=make('span','qa-title');label.append(make('small','',q.category||'Phật pháp'),make('strong','',q.question));
            heading.append(label,icon('plus'));
            const b=make('button','text-link',(liked.has(q.key)?'Đã đánh giá':'Hữu ích')+' · '+(Number(q.likes)||0));
            b.prepend(icon('lotus'));b.disabled=waiting.has(q.key)||liked.has(q.key);b.onclick=()=>like(q,b);
            content.append(make('span','muted','Người hỏi · '+(q.name||'Ẩn danh')),answerView(q.answer),b);
            if(window.save67){
                const save=VHQuestions69.save(q);
                const actions=make('div','qaActions69');actions.append(b,save);content.append(actions);
            }
            row.append(heading,content);row.open=expanded.has(q.key);
            row.ontoggle=()=>{if(row.isConnected)row.open?expanded.add(q.key):expanded.delete(q.key)};
            root.append(row);
            if(q.key===requested69)requestAnimationFrame(()=>row.scrollIntoView({block:'start'}));
            if(!row.open&&!id('find').value)reveal(row);
        }
        requested69=null;
    }
    id('find').oninput=id('category').onchange=id('size').onchange=()=>{page=1;draw()};
    watch('questions',data=>{
        questions=VHQuestions69.list(data).map(q=>({...q,searchText:searchable(q.answer)}));
        const counts=new Map();
        for(const q of questions)if(q.category)counts.set(q.category,(counts.get(q.category)||0)+1);
        const stats=id('stats');stats.replaceChildren();
        for(const [name,num] of [['Câu đã giải đáp',questions.length],['Người hỏi',new Set(questions.map(q=>text(q.name).toLowerCase()).filter(Boolean)).size],['Lượt hữu ích',questions.reduce((n,q)=>n+(Number(q.likes)||0),0)],['Chủ đề nổi bật',[...counts].sort((a,b)=>b[1]-a[1])[0]?.[0]||'—']]){
            const row=make('div','line');row.append(make('span','muted',name),make('strong','',num));stats.append(row);
        }
        draw();
    },'questions');

})();
