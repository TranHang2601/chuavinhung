/* Chùa Vĩnh Hưng • Xử lý tin-tuc. Giữ nguyên tên trường khi đồng bộ với Firebase. */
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


    const input=id('search-input'), grid=id('news-grid'), pager=id('pagination'), sub=id('sub-tags');
    const buttons=[...document.querySelectorAll('[data-cat]')];
    const filterBar=id('filters'), listing=filterBar.parentElement;
    function measureFilters(){
        document.documentElement.style.setProperty('--filter-height',filterBar.offsetHeight+'px');
    }
    if(window.ResizeObserver)new ResizeObserver(measureFilters).observe(filterBar);
    else window.addEventListener('resize',measureFilters);
    measureFilters();
    function showFirstResult(smooth=false){
        const delta=listing.getBoundingClientRect().top-parseFloat(getComputedStyle(filterBar).top);
        if(delta < -1)window.scrollBy({top:delta,behavior:smooth&&motion()?'smooth':'instant'});
    }
    const pageSize=10;
    let category='all', tag='', page=1, searchTimer;
    const baseUrl=new URL(location.href);
    id('og-url').content=baseUrl.origin+baseUrl.pathname;
    id('og-image').content=new URL('images/ngoichua3.jpg',document.baseURI).href;
    function restore(){
        const params=new URLSearchParams(location.search);
        tag=normTag(params.get('tag'));
        const cat=params.get('category');
        category=tag?'thong-bao':buttons.some(b=>b.dataset.cat===cat)?cat:'all';
        input.value=params.get('q')||'';
        page=Math.max(1,Number.parseInt(params.get('page'),10)||1);
        sync();
    }
    function remember(){
        const url=new URL(location.href);
        for(const [k,v] of [['category',category!=='all'?category:''],['tag',tag],['q',input.value.trim()],['page',page>1?page:'']]){
            if(v)url.searchParams.set(k,v);else url.searchParams.delete(k);
        }
        try{if(url.href!==location.href)history.replaceState(null,'',url);}catch{}
    }
    function sync(){
        buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cat===category)));
        id('clear').hidden=!input.value;
        sub.hidden=category!=='thong-bao';
        if(sub.hidden)return;
        const available=new Map(topics);
        for(const row of stories)if(row.notice){
            const t=topic(row);
            if(!available.has(t.slug))available.set(t.slug,t);
        }
        const all=[{slug:'',name:'Tất cả thông báo'},...available.values()];
        const focused=sub.contains(document.activeElement)?document.activeElement.dataset.tag:null;
        const previousLeft=sub.scrollLeft;
        sub.replaceChildren(...all.map(t=>{
            const b=make('button','tag',t.name);
            b.type='button';b.dataset.tag=t.slug;
            if(t.slug)colorTag(b,t);
            b.setAttribute('aria-pressed',String(t.slug===tag));
            b.onclick=()=>{tag=t.slug;page=1;render('filter');};
            return b;
        }));
        sub.scrollLeft=previousLeft;
        const chosen=sub.querySelector('[aria-pressed=true]');
        if(chosen && (chosen.offsetLeft<sub.scrollLeft||chosen.offsetLeft+chosen.offsetWidth>sub.scrollLeft+sub.clientWidth)){
            sub.scrollLeft=chosen.offsetLeft-(sub.clientWidth-chosen.offsetWidth)/2;
        }
        if(focused!==null)[...sub.children].find(b=>b.dataset.tag===focused)?.focus({preventScroll:true});
    }
    function reset(){
        category='all';tag='';page=1;input.value='';render('filter');buttons[0].focus({preventScroll:true});
    }
    buttons.forEach(button=>button.onclick=()=>{
        category=button.dataset.cat;tag='';page=1;render('filter');
    });
    input.addEventListener('input',()=>{
        id('clear').hidden=!input.value;
        clearTimeout(searchTimer);
        searchTimer=setTimeout(()=>{page=1;render('search');},130);
    });
    id('search-form').onsubmit=e=>{e.preventDefault();clearTimeout(searchTimer);page=1;render('search');input.blur();};
    id('clear').onclick=()=>{input.value='';input.focus();page=1;render('search');};
    id('reset').onclick=reset;
    function pagination(total){
        pager.replaceChildren();
        pager.hidden=total<2;
        if(pager.hidden)return;
        function button(target,direction=''){
            const b=make('button','round',direction?'':String(target));
            b.type='button';
            if(direction){
                b.append(icon(direction));b.setAttribute('aria-label',direction==='prev'?'Trang trước':'Trang tiếp');
                b.disabled=target<1 || target>total;
            }else{
                b.setAttribute('aria-label','Trang '+target);
                if(page===target)b.setAttribute('aria-current','page');
            }
            b.onclick=()=>{
                page=target;render('page');
                showFirstResult(true);
                grid.querySelector('a')?.focus({preventScroll:true});
            };
            pager.append(b);
        }
        button(page-1,'prev');
        const count=Math.min(total,innerWidth<420?3:innerWidth<580?5:7);
        const from=Math.max(1,Math.min(page-Math.floor(count/2),total-count+1));
        for(let i=from;i<from+count;i++)button(i);
        button(page+1,'next');
        if(total>count)pager.append(make('span','of-pages','Trang '+page+' / '+total));
    }
    function tile(row,lead){
        const article=make('article',lead?'story feature':'story');
        const a=make('a','story-link');
        a.href=articleUrl(row);
        const pic=thumbnail(row,lead);
        const body=make('div','story-copy');
        const title=make('h2','post-title',row.title);
        body.append(meta(row),title);
        const description=shortText(row.summary||excerpt(row),lead?238:148);
        if(description && description!==row.title)body.append(make('p','post-desc',description));
        const more=make('span','read-more',lead?'Đọc bài viết':'Đọc tiếp');
        more.append(icon('arrow'));
        body.append(more);
        a.append(pic,body);
        article.append(a);
        return article;
    }
    let currentTotal=0, lastWidth=innerWidth;
    function render(what){
        sync();
        if(sources[0].waiting)return;
        const terms=fold(input.value).split(' ').filter(Boolean);
        const results=stories.filter(item=>{
            if(category==='tin-tuc' && item.notice || category==='thong-bao'&&!item.notice)return false;
            const t=topic(item);
            if(tag && t.slug!==tag && item.tag!==tag)return false;
            if(!terms.length)return true;
            if(!item.haystack)item.haystack=fold([item.title,item.summary,excerpt(item)].join(' '));
            const search=item.haystack+' '+fold(t.name);
            return terms.every(term=>search.includes(term));
        });
        currentTotal=Math.ceil(results.length/pageSize);
        page=Math.min(page,Math.max(1,currentTotal));
        remember();
        const start=(page-1)*pageSize;
        const narrowed=category!=='all'||!!terms.length;
        id('count').parentElement.hidden=!narrowed||!results.length;
        id('count').textContent=results.length+' bài viết'+(terms.length?' phù hợp':'');
        grid.setAttribute('aria-busy','false');
        reveals?.disconnect();
        const cards=results.slice(start,start+pageSize).map((row,i)=>tile(row,i===0));
        grid.replaceChildren(...cards);
        if(what!=='search')cards.forEach(el=>reveal(el));
        reveal(document.querySelector('.vh-motto'));reveal(document.querySelector('.footer-grid'));
        pagination(currentTotal);
        if(!stories.length)announce('Chưa có bài viết','Mời quý Phật tử quay lại sau.','Về trang chủ',()=>location.assign('index.html'));
        else if(!results.length)announce('Chưa tìm thấy bài phù hợp','Bạn có thể thử từ khóa khác hoặc xem tất cả bài viết.','Xem tất cả',reset);
        else feedback.hidden=true;
        if(what==='filter'||what==='search')showFirstResult();
    }
    window.addEventListener('popstate',()=>{restore();render('filter');});
    window.addEventListener('resize',()=>{if(innerWidth!==lastWidth){lastWidth=innerWidth;pagination(currentTotal);}},{passive:true});
    restore();

    startFeed();
})();
