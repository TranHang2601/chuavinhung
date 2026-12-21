/* Chùa Vĩnh Hưng • Xử lý lien-he. Giữ nguyên tên trường khi đồng bộ với Firebase. */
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
                    const res=await fetch(DB+'/'+key+'.json',{signal:ctl.signal,cache:'no-store'});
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
                db().ref(key).on('value',snap=>{active=true;receive(snap.val())},()=>{active=false;fallback()});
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
    watch('footer_config',data=>{
        window.refreshContactFooter(data);
        const left=make('section','contact-list'),right=make('section','map-panel');
        const address=text(data.address);
        left.append(make('h2','section-title','Chùa Vĩnh Hưng'));
        for(const [field,label,i] of [['address','Địa chỉ','pin'],['hours','Giờ mở cửa','clock'],['phone','Điện thoại','phone'],['email','Email','mail']]){
            const raw=text(data[field]);if(!raw)continue;
            const line=make('div','info'),desc=make('div'),badge=make('span','badge');badge.append(icon(i));
            desc.append(make('small','eyebrow',label));
            const values=field==='phone'?raw.split(/\s+[-–—]\s+|[,;/|]/):[raw];
            for(const value of values){
                const phone=value.replace(/[^\d+]/g,'');
                const href=field==='phone'&&/^\+?\d{7,15}$/.test(phone)?'tel:'+phone:field==='email'&&/^[^\s@?&#]+@[^\s@?&#]+$/.test(value)?'mailto:'+value:'';
                desc.append(href?link(value,href,'contact-action'):make('p','',value));
            }
            line.append(badge,desc);left.append(line);
        }
        if(left.childElementCount===1)left.append(make('p','muted','Thông tin liên hệ đang được cập nhật.'));
        const map=external(data.map),frame=id('map-area').querySelector('iframe');
        const destination=encodeURIComponent('Chùa Vĩnh Hưng, '+address);
        if(frame||address){
            const live=frame?.cloneNode(false)||make('iframe');live.title='Vị trí Chùa Vĩnh Hưng';live.allowFullscreen=true;
            if(!frame)live.src='https://www.google.com/maps?q='+destination+'&output=embed';
            right.append(live);
        }else right.append(photo('images/ngoichua3.jpg','Chùa Vĩnh Hưng'));
        const url=map&&!frame?map:address?'https://www.google.com/maps/dir/?api=1&destination='+destination:map;
        if(url){const go=link(address?'Chỉ đường đến chùa':'Mở bản đồ',url,'btn wine');go.append(icon('out'));left.append(go)}
        id('visit').replaceChildren(left,right);reveal(left);reveal(right);
        const links=id('channels');links.replaceChildren();
        for(const a of id('social-links').children){
            const copy=a.cloneNode(true);copy.removeAttribute('id');copy.append(a.title,icon('out'));links.append(copy);
        }
        id('networks').hidden=!links.children.length;
    },'visit');

})();
