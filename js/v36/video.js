/* Chùa Vĩnh Hưng • Xử lý video. Giữ nguyên tên trường khi đồng bộ với Firebase. */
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
        const enabled=()=>key!=='monks'||!id('nhan-su').hidden;
        function receive(data){
            const sig=JSON.stringify(data);
            if(loaded&&last===sig)return;
            render(data||{});last=sig;loaded=true;
        }
        async function fallback(){
            if(active||busy||!enabled())return;
            busy=true;
            const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),8000);
            try{
                const direct=async()=>{
                    const res=await fetch(DB+'/'+key+'.json'+'?orderBy=%22hidden%22&endAt=false',{signal:ctl.signal,cache:'no-store'});
                    if(!res.ok)throw Error();
                    return await res.json();
                };
                const data=window.VH36?await VH36.read(key,direct):await direct();
                if(!active)receive(data);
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
                db().ref(key).orderByChild('hidden').endAt(false).on('value',snap=>{active=true;receive(snap.val())},()=>{active=false;fallback()});
            }catch{fallback()}
        }
        if(window.VH36){
            const tick=VH36.follow(fallback,({monks:300000,about_config:120000,footer_config:180000})[key]||60000,enabled);
            if(key==='monks')window.addEventListener('vh-open-monks',tick);
            return;
        }
        if(key==='monks'){
            let started=false;
            function open(){if(enabled()&&!started){started=true;init();setTimeout(fallback,3500)}}
            window.addEventListener('vh-open-monks',open);
            document.addEventListener('DOMContentLoaded',open,{once:true});
            window.addEventListener('online',fallback);
            setInterval(()=>{if(!document.hidden)fallback()},300000);
            return;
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
    function photo(sources,alt){
        const wrap=make('span','picture'),img=new Image();
        wrap.append(icon('lotus'));img.loading='lazy';img.alt=alt;
        const pool=[...new Set(sources.map(x=>cleanUrl(x,true)).filter(Boolean))];
        function next(){if(pool.length)img.src=pool.shift();else img.remove()}
        img.onerror=next;
        img.onload=()=>{if(img.naturalWidth<150 && pool.length && /\/(?:maxres|sd|hq|mq)?default\./.test(img.src)) next()};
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
    const screen=modal('Xem pháp thoại'),box=make('div','cinema');
    screen.classList.add('theater');screen.append(box);
    screen.onclose=()=>box.replaceChildren();
    let videos=[],playing='';
    function play(v,key){
        playing=v.url;
        const player=make('iframe');player.title=v.title;
        player.src='https://www.youtube-nocookie.com/embed/'+key+'?autoplay=1&playsinline=1';
        player.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';player.allowFullscreen=true;
        player.referrerPolicy='strict-origin-when-cross-origin';
        const direct=link('Mở trên YouTube',v.url);direct.append(icon('out'));
        box.replaceChildren(player,make('h2','section-title',v.title),direct);screen.showModal();
    }
    function draw(){
        const list=videos.filter(v=>match(v.title)),old=id('sort').value==='old';
        if(old)list.reverse();
        id('heading').textContent=id('find').value?list.length+' kết quả':old?'Video cũ nhất':'Video mới nhất';
        const grid=id('films');
        grid.replaceChildren();
        const slice=paginate(list,10,draw,'videoTools69');
        if(!list.length)grid.append(make('p','empty',videos.length?'Không tìm thấy video. Hãy thử từ khóa khác.':'Chưa có video.'));
        const stage=make('div','stage69'),queue=make('div','queue69'),more=make('div','grid69');
        if(slice.length)grid.append(stage);
        if(slice.length===1)stage.classList.add('single69');
        if(slice.length>4)grid.append(make('h2','more69','Khám phá thêm'),more);
        slice.forEach((v,i)=>{
            const key=youtube(v.url),card=make('div');
            card.className='clip69 '+(!i?'spot69':i<4?'side69':'tile69');
            
            const pic=photo(window.vhAnhVideo(key,i===0,v.thumbnail,v.image),'');
            const playBtn=make('span','disc');playBtn.append(icon('play'));pic.append(playBtn);
            const copy=make('div','caption69'),date=stamp(v.created_at);
            const meta=make('span','muted',date?dateFormat.format(date):'Pháp thoại');meta.prepend(icon(date?'calendar':'lotus'));
            
            if(v===videos[0])meta.prepend(make('span','latest69','Mới nhất'));
            copy.append(meta,make('h3','',v.title));
            const action=key?make('button','','Xem video'):link('Mở video',v.url);
            action.className='view67';
            action.setAttribute('aria-label',action.textContent+' · '+v.title);
            if(key)action.onclick=()=>play(v,key);
            action.replaceChildren(icon(key?'play':'out'),document.createTextNode(key?'Xem ngay':'Mở video'));
            const tools=make('span','actions67');
            tools.append(action);
            if(window.save67)tools.append(window.save67('Video',v.title,v.url,{kind:'video',cover:window.vhAnhVideo(key,false,v.thumbnail,v.image)[0],cat:'Video'}));
            copy.append(tools);card.append(pic,copy);if(!i)stage.append(card);
            else if(i<4){if(i===1)stage.append(queue);queue.append(card)}
            else more.append(card);
            reveal(card);
        });
    }
    id('find').oninput=id('sort').onchange=()=>{page=1;draw()};
    watch('videos',data=>{
        videos=items(data).map(x=>({...x,title:text(x.title)||'Pháp thoại',url:external(x.url)})).filter(x=>x.url).sort((a,b)=>stamp(b.created_at)-stamp(a.created_at));
        if(screen.open&&!videos.some(v=>v.url===playing))screen.close();
        draw();
    },'films');

})();
