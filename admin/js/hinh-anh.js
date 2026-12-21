// V41 • Dùng chung quyền Cấu hình liên hệ. Firebase chỉ lưu đường dẫn đã chọn.
const vhPictures = (() => {
    const form = document.getElementById('vh-pictures');
    const grid = form.querySelector('.vh-pics-grid');
    const message = form.querySelector('output');
    const save = form.querySelector('[type=submit]');
    const cards = [];
    const seconds=form.querySelector('#vh-seconds');
    const add=form.querySelector('#vh-add');
    let serial=0, snapshot='', tower, toggle;
    const defaults=['ngoichua4.jpg','ngoichua3.jpg'];
    // Mỗi thiết bị lưu một nhóm riêng, chỉ ghi nhóm thực sự thay đổi.
    const fit=form.querySelector('#vh-fit'),canvas=fit.querySelector('.fit-canvas');
    const frame=fit.querySelector('iframe'),resetFit=fit.querySelector('#fit-reset');
    const ranges=[...fit.querySelectorAll('[data-axis]')];
    const devices=[...fit.querySelectorAll('[data-device]')];
    let device='desktop';
    function normalize(raw){
        const result={};
        for(const el of ranges){
            const key=el.dataset.axis, n=raw?.[key];
            result[key]=Number.isFinite(n)?Math.max(+el.min,Math.min(+el.max,Math.round(n))):key==='size'?100:0;
        }
        return result;
    }
    const layout={desktop:normalize(),mobile:normalize()};
    function paint(){
        if(!fit.open)return;
        const mobile=device==='mobile', cfg=layout[device], width=mobile?360:1366;
        devices.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.device===device)));
        resetFit.textContent='Đặt lại trên '+(mobile?'điện thoại':'máy tính');
        for(const el of ranges){
            const key=el.dataset.axis, val=cfg[key];
            el.value=val;
            const text=(key!=='size'&&val>0?'+':'')+val+'%';
            el.previousElementSibling.textContent=text;
            el.setAttribute('aria-valuetext',text);
        }
        const visible=toggle?.getAttribute('aria-checked')!=='false';
        fit.querySelector('.fit-note').textContent=(visible?'':'Tháp đang tắt trên trang chủ. ')+
            'Xem thử ở '+width+' px. Bấm Lưu hình ảnh để áp dụng.';
        if(!frame.hasAttribute('src'))frame.src='xem-thap.html?v=47';
        const doc=frame.contentDocument;
        const img=doc?.querySelector('.thap-vo-uu');
        if(!img||!tower)return;
        frame.style.width=width+'px';
        const hero=doc.querySelector('.hero');
        const bg=doc.querySelector('.scene');
        const src=cards[1]?.img.src||new URL('../images/ngoichua4.jpg',document.baseURI).href;
        if(bg.src!==src)bg.src=src;
        const custom=tower.img.getAttribute('src')!==tower.original;
        img.classList.toggle('anh-rieng',custom);
        if(img.src!==tower.img.src)img.src=tower.img.src;
        for(const key of ['x','y','size'])img.style.setProperty('--'+device+'-'+key,key==='size'?String(cfg.size/100):cfg[key]+'%');
        const height=Math.ceil(hero.getBoundingClientRect().bottom+22);
        const scale=Math.min(canvas.clientWidth/width,410/height,1);
        frame.style.height=height+'px';
        frame.style.transform='scale('+scale+') translateX(-50%)';
        canvas.style.height=Math.ceil(height*scale)+'px';
    }
    fit.ontoggle=paint;
    frame.onload=()=>{paint();frame.contentDocument?.fonts.ready.then(paint)};
    new ResizeObserver(paint).observe(canvas);
    devices.forEach(b=>b.onclick=()=>{device=b.dataset.device;paint()});
    ranges.forEach(el=>el.oninput=()=>{
        layout[device][el.dataset.axis]=+el.value;
        paint();pending();
    });
    resetFit.onclick=()=>{layout[device]=normalize();paint();pending()};
    const state=()=>({
        towerDesktop:layout.desktop,towerMobile:layout.mobile,
        tower:tower?.input.value.trim()||null,
        towerVisible:toggle?.getAttribute('aria-checked')!=='false',
        logo:cards[0].input.value.trim()||null,
        banners:cards.slice(1).map(c=>c.input.value.trim()||c.file),
        seconds:Number(seconds.value)
    });
    function sync(){
        document.getElementById('vh-count').textContent=cards.length-1;
        cards.slice(1).forEach((c,i)=>{
            c.panel.querySelector('h3').textContent='Banner '+(i+1);
            c.img.alt='Xem trước banner '+(i+1);
            c.up.hidden=i===0;
            c.down.hidden=i===cards.length-2;
            c.remove.hidden=cards.length===2;
            c.panel.querySelector('.vh-change').setAttribute('aria-label','Đổi hoặc thu gọn ảnh banner '+(i+1));
            grid.append(c.panel);
        });
        lock(false);paint();
    }
    let busy = false, ready = false;
    function report(text, error=false) {
        message.textContent = text;
        message.classList.toggle('bad',error);
    }
    function pending(){
        lock(false);
        report(save.disabled?'':'Có thay đổi chưa lưu.');
    }
    function lock(locked) {
        busy = locked;
        const disabled = busy || !ready || !editable('footer');
        form.querySelectorAll('input,button').forEach(el=>el.disabled=disabled);
        save.disabled = disabled || JSON.stringify(state())===snapshot;
    }
    function valid(value) {
        try {
            const u = new URL(value);
            return /^https:\/\//i.test(value) && !/[\s<>"']/.test(value) &&
                !u.username && !u.password && value.length<=2048;
        } catch {return false}
    }
    // Đợi trình duyệt đọc được ảnh trước khi cho phép ghi cấu hình.
    function preview(card) {
        const value=card.input.value.trim();
        const img=card.img;
        img.onload=paint;
        const rev=++card.rev;
        if(card.original) img.src=card.original;
        else img.removeAttribute('src');
        card.input.removeAttribute('aria-invalid');
        card.tip.textContent=value?'Đang kiểm tra ảnh…':'Ảnh mặc định';
        if (!value) {
            if(!card.original)card.tip.textContent='Chưa chọn ảnh';
            return Promise.resolve(!!card.original);
        }
        const check=new Image();
        check.referrerPolicy='no-referrer';
        return new Promise(resolve=>{
            const timeout=setTimeout(()=>finish(false),12000);
            function finish(ok) {
                clearTimeout(timeout);
                check.onload=check.onerror=null;
                if(rev!==card.rev)return resolve(false);
                if(ok) img.src=value;
                card.tip.textContent=ok?check.naturalWidth+' × '+check.naturalHeight+' px':'Không đọc được ảnh. Kiểm tra URL HTTPS.';
                card.input.setAttribute('aria-invalid',String(!ok));
                resolve(ok);
            }
            check.onload=()=>finish(check.naturalWidth>0);
            check.onerror=()=>finish(false);
            if(valid(value)) check.src=value;
            else finish(false);
        });
    }
    function create(value,logo=false,isTower=false) {
        const key=isTower?'tower':logo?'logo':'slide'+(++serial);
        const title=isTower?'Ảnh tháp':logo?'Logo chùa':'Banner';
        const file=isTower?'thap-vo-uu.webp':logo?'logo.png':defaults.includes(value)?value:'';
        const hint=isTower?'Nên dùng PNG hoặc WebP nền trong suốt, tỉ lệ dọc 3:4. Tắt hiển thị vẫn giữ ảnh đã chọn.':logo?'Ảnh vuông, nên dùng PNG nền trong':'Ảnh ngang, gợi ý 1920 × 1080 px';
        const panel=document.createElement('div');
        panel.className='vh-pic '+key;
        panel.innerHTML=`<div class="vh-pic-view"><img referrerpolicy="no-referrer" alt="Xem trước ${title}"></div>
          <div class="vh-pic-info"><h3>${title}</h3><small aria-live="polite"></small></div>
          <button class="vh-change" type="button" aria-expanded="false" aria-controls="edit-${key}">Đổi ảnh</button>
          <div hidden class="vh-edit" id="edit-${key}">
             <div class="vh-pic-buttons"><button type="button">Tải ảnh lên</button>
             <button type="button">Mặc định</button></div>
             <input type="file" hidden accept="image/png,image/jpeg,image/webp">
             <label for="pic-${key}">Hoặc dán đường dẫn ảnh</label>
             <input type="url" id="pic-${key}" placeholder="https://…" maxlength="2048" autocomplete="off" spellcheck="false">
             <p>${hint}</p>
          </div>`;
        (isTower?form.querySelector('.vh-tower-slot'):logo?form.querySelector('.vh-logo-slot'):grid).append(panel);
        const change=panel.querySelector('.vh-change'),editor=panel.querySelector('.vh-edit');
        function expand(open){
            editor.hidden=!open;
            change.setAttribute('aria-expanded',String(open));
            change.textContent=open?'Thu gọn':'Đổi ảnh';
        }
        change.onclick=()=>expand(editor.hidden);
        const [upload,reset]=editor.querySelectorAll('button');
        const [picker,input]=panel.querySelectorAll('input');
        input.value=value===file?'':value;
        input.oninvalid=()=>expand(true);
        const card={key,input,expand,panel,file,original:file?'../images/'+file:'',img:panel.querySelector('img'),tip:panel.querySelector('small'),rev:0};
        if(isTower){
            tower=card;
            toggle=document.createElement('button');
            toggle.type='button';
            toggle.className='vh-show-tower';
            toggle.setAttribute('role','switch');
            toggle.setAttribute('aria-label','Hiển thị tháp trên trang chủ');
            toggle.onclick=()=>{showTower(toggle.getAttribute('aria-checked')!=='true');pending()};
            panel.querySelector('.vh-pic-info').append(toggle);
            change.setAttribute('aria-label','Đổi hoặc thu gọn ảnh tháp');
        }else cards.push(card);
        reset.hidden=!file;
        if(!logo && !isTower){
            const tools=document.createElement('div');
            tools.className='vh-order';
            tools.innerHTML='<button type="button">↑ Lên</button><button type="button">↓ Xuống</button><button type="button">Xóa</button>';
            panel.append(tools);
            [card.up,card.down,card.remove]=tools.children;
            function move(offset){
                const i=cards.indexOf(card);
                if(busy||i+offset<1||i+offset>=cards.length)return;
                cards.splice(i,1);cards.splice(i+offset,0,card);sync();pending();
            }
            card.up.onclick=()=>move(-1);
            card.down.onclick=()=>move(1);
            card.remove.onclick=()=>{
                if(cards.length<=2||busy)return;
                card.cancel();panel.remove();cards.splice(cards.indexOf(card),1);sync();
                pending();
            };
        }
        preview(card);
        let timer;
        function changed(delay=0){
            clearTimeout(timer);
            card.rev++;
            pending();
            lock(false);
            if(delay)timer=setTimeout(()=>preview(card),delay);
            else preview(card);
        }
        card.cancel=()=>clearTimeout(timer);
        input.oninput=()=>changed(450);
        reset.onclick=()=>{input.value='';changed()};
        upload.onclick=()=>picker.click();
        picker.onchange=async()=>{
            const file=picker.files[0];
            picker.value='';
            if(!file||busy||!editable('footer'))return;
            if(!['image/png','image/jpeg','image/webp'].includes(file.type))return report('Chọn ảnh PNG, JPG hoặc WebP.',true);
            lock(true);
            report('Đang tải '+title+' lên ImageKit…');
            try {
                const result=await compressAndConvertToWebP(file,key==='logo'?640:1920,0.9);
                input.value=await uploadToImageKit(result.file);
                changed();
            }catch(e){report(e.message||'Tải ảnh thất bại.',true)}
            finally{lock(false)}
        };
    }
    function showTower(on){
        toggle.setAttribute('aria-checked',String(on));
        toggle.textContent=on?'Đang hiện':'Đang ẩn';paint();
    }
    seconds.oninput=pending;
    add.onclick=()=>{
        create('');sync();
        cards.at(-1).expand(true);
        cards.at(-1).panel.scrollIntoView({block:"nearest"});
        report('Tải ảnh lên hoặc dán đường dẫn cho banner mới.');
    };
    form.querySelector('#vh-default').onclick=()=>{
        cards.splice(1).forEach(c=>{c.cancel();c.panel.remove()});
        defaults.forEach(file=>create(file));
        seconds.value=8;sync();
        pending();
    };
    form.onsubmit=async e=>{
        e.preventDefault();
        if(!ready||busy||!editable('footer'))return;
        const dirty=[...cards,tower].filter(c=>c.input.value.trim()!==c.saved||!c.file&&!c.input.value.trim());
        if(JSON.stringify(state())===snapshot)return;
        lock(true);
        report('Đang kiểm tra và lưu ảnh…');
        try {
            const results=await Promise.all(dirty.map(c=>{c.cancel();return preview(c)}));
            if(results.includes(false)){
                const bad=dirty[results.indexOf(false)];
                bad.expand(true);
                bad.panel.scrollIntoView({block:'center'});
                return report('Ảnh chưa hợp lệ. Chưa lưu thay đổi.',true);
            }
            const patch=state();
            const prior=JSON.parse(snapshot);
            for(const k of Object.keys(patch))if(JSON.stringify(patch[k])===JSON.stringify(prior[k]))delete patch[k];
            await database.ref('footer_config/branding').update(patch);
            [...cards,tower].forEach(c=>{c.saved=c.input.value.trim();c.expand(false)});
            snapshot=JSON.stringify(state());
            report('Đã lưu hình ảnh. Trang công khai có thể cần vài phút để cập nhật.');
        }catch(e){report('Chưa lưu được. Kiểm tra quyền Firebase và kết nối mạng.',true)}
        finally{lock(false)}
    };
    lock(false);
    return {
        load(data){
            if(busy||ready&&JSON.stringify(state())!==snapshot)return;
            layout.desktop=normalize(data?.towerDesktop);
            layout.mobile=normalize(data?.towerMobile);
            cards.splice(0).forEach(c=>{c.cancel();c.panel.remove()});
            create(typeof data?.logo==='string'?data.logo:'',true);
            if(tower){tower.cancel();tower.panel.remove()}
            create(typeof data?.tower==='string'?data.tower:'',false,true);
            showTower(data?.towerVisible!==false);
            const list=Array.isArray(data?.banners)?data.banners.filter(v=>typeof v==='string'&&v):[];
            (list.length?list:defaults).forEach(file=>create(file));
            seconds.value=Number.isInteger(data?.seconds)?data.seconds:8;
            [...cards,tower].forEach(c=>{c.saved=c.input.value.trim();c.expand(false)});
            snapshot=JSON.stringify(state());
            sync();
            ready=true;
            lock(false);
            report(editable('footer')?'':'Tài khoản chỉ có quyền xem.');
        },
        error(){if(!ready)report('Không thể tải cấu hình ảnh. Hãy tải lại trang.',true)}
    };
})();
