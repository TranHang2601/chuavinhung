/* Chùa Vĩnh Hưng • Xử lý dang-ky. Giữ nguyên tên trường khi đồng bộ với Firebase. */
// Chỉ đọc đúng công tắc của mẫu này. Xác nhận lại với máy chủ ngay trước khi ghi.
(() => {
    'use strict';
    const DB='https://chuavinhhung-web-default-rtdb.asia-southeast1.firebasedatabase.app';
    const $=id=>document.getElementById(id);
    const app=$('app'), form=app.querySelector('form'), entry=$('entry'), notice=$('notice'), review=$('review-dialog');
    const key=app.dataset.form, path='settings/registration_forms/'+key;
    const isVow=key==='quyy', isPeace=key==='cauan';
    const people=$('people-container');
    const value=id=>$(id).value.trim();
    const create=(tag,label)=>{
        const node=document.createElement(tag);
        if (label!=null) node.textContent=label;
        return node;
    };
    const setIcon=(container,name)=>container.querySelector('use').setAttribute('href','#i-'+name);
    let gate='loading', live=false, revision=0, reading=false, retryAt=0;
    let pending=null, saved=false, sending=false, checking=false;
    const enabled=val=>val===null || val===true;
    const topOfForm=()=>window.scrollTo({top:0,behavior:'instant'});
    function view(status) {
        app.dataset.state=status;
        entry.hidden=status!=='open';
        $('success').hidden=status!=='success';
        notice.hidden=status==='open'||status==='success';
        if (notice.hidden) return;
        const closed=status==='closed', error=status==='error';
        setIcon(notice,closed?'lock':error?'error':'wait');
        $('notice-title').textContent=closed?'Tạm ngưng đăng ký '+app.dataset.title:
            error?'Chưa kiểm tra được trạng thái':'Đang kiểm tra đăng ký…';
        $('notice-text').textContent=closed?
            'Chùa hiện tạm ngưng nhận đăng ký trực tuyến. Quý Phật tử có thể quay lại sau hoặc liên hệ văn phòng chùa.':
            error?'Vui lòng kiểm tra kết nối rồi thử lại. Thông tin chưa được gửi.':'';
        $('retry').hidden=!error;
        notice.querySelector('.return-link').hidden=status==='loading';
    }
    let approved='';
    function warnDuplicate(hash){
        approved=hash;
        showError($('send-error'),'Danh sách hiện tại đã có phiếu cùng họ tên và số điện thoại người đăng ký. Quý Phật tử vui lòng kiểm tra lại. Chỉ bấm “Vẫn gửi thêm” nếu thực sự cần gửi một phiếu khác.');
        $('send-error').scrollIntoView({block:'nearest'});
        return false;
    }
    async function submitChecked(record){
        if(!window.crypto?.subtle){
            if(!window.confirm('Không thể kiểm tra trùng trên kết nối này. Quý Phật tử vẫn muốn gửi?'))return false;
            await request(app.dataset.path,record);return true;
        }
        const hash=await registrationKey68(key,record.sender||record);
        if(!review.open||pending!==record||gate!=='open')return false;
        if(!hash){await request(app.dataset.path,record);return true}
        const marker='vh68Index/'+key+'/'+hash;
        if(approved===hash){
            await request(app.dataset.path,record);
            return true;
        }
        // Ghi phiếu và dấu kiểm tra cùng lúc để tránh hai máy gửi đồng thời.
        const id='-'+Array.from(crypto.getRandomValues(new Uint8Array(19)),n=>'0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz-'[n%64]).join('');
        const updates={[app.dataset.path+'/'+id]:record,[marker]:{id,ok:true}};
        const ctl=new AbortController(),timeout=setTimeout(()=>ctl.abort(),18000);
        try{
            const result=await fetch(DB+'/.json?print=silent',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(updates),signal:ctl.signal});
            if(result.ok)return true;
            if([401,403].includes(result.status)){
                try{if(await request(marker+'/ok')===true)return warnDuplicate(hash)}
                catch(e){
                    if(![401,403].includes(e.status))throw e;
                    if(!confirm('Chưa kiểm tra được đăng ký trùng. Quý Phật tử vẫn muốn gửi?'))return false;
                    await request(app.dataset.path,record);return true;
                }
            }
            throw Error('Chưa gửi được phiếu.');
        }finally{clearTimeout(timeout)}
    }
    function gateTo(next) {
        if(next==='closed')approved='';
        if (next===gate) return;
        const wasOpen=gate==='open';
        gate=next;
        if (saved) {
            $('restart').hidden=next!=='open';
            return;
        }
        if (next!=='open') {
            pending=null;
            if (review.open) review.close();
        }
        view(next);
        if (wasOpen && !sending) { topOfForm(); notice.focus({preventScroll:true}); }
    }
    // Khi mở trong trang chủ, chỉ đóng đúng cửa sổ của mẫu hiện tại.
    if (self!==top) document.querySelectorAll('.return-link').forEach(link=>{
        link.querySelector('span').textContent='Đóng biểu mẫu';
        link.addEventListener('click',e=>{
            if (!window.frameElement?.closest('dialog.form-box')) return;
            e.preventDefault();
            parent.postMessage({type:'vh:close-form',form:key},location.origin);
        });
    });

    // Gửi yêu cầu dữ liệu. Kiểm tra phản hồi trước khi cập nhật màn hình.
    async function request(node,body) {
        const writing=body!==undefined, controller=new AbortController();
        const timer=setTimeout(()=>controller.abort(),writing?18000:7000);
        try {
            const res=await fetch(DB+'/'+node+'.json',{
                method:writing?'POST':'GET',cache:'no-store',signal:controller.signal,
                ...(writing?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})
            });
            if (!res.ok) throw Object.assign(new Error('Không thể kết nối Firebase.'),{status:res.status});
            const data=await res.json();
            if (writing && (typeof data?.name!=='string'||!data.name)) throw Error('Chưa nhận được mã đăng ký.');
            return data;
        } finally { clearTimeout(timer); }
    }
    // Kiểm tra công tắc mở và đóng đăng ký do admin quản lý.
    async function readStatus() {
        if (reading || checking || sending) return;
        reading=true;
        const before=revision;
        $('retry').disabled=true;
        try {
            const raw=await request(path);
            if (before===revision) gateTo(enabled(raw)?'open':'closed');
        } catch {
            if (before===revision) { live=false; gateTo('error'); }
        } finally {
            reading=false;
            $('retry').disabled=false;
        }
    }
    const backup=()=>{live=false;revision++;readStatus();};
    const startup=setTimeout(backup,3000);
    function listen() {
        try {
            const sdk=window.firebase;
            if (!sdk?.database) { clearTimeout(startup); backup(); return; }
            if (!sdk.apps.length) sdk.initializeApp({databaseURL:DB});
            sdk.database().ref(path).on('value',snapshot=>{
                clearTimeout(startup);
                live=true;
                revision++;
                retryAt=Date.now()+60000;
                gateTo(enabled(snapshot.val())?'open':'closed');
            },()=>{clearTimeout(startup);backup();});
        } catch { clearTimeout(startup);backup(); }
    }
    $('retry').onclick=readStatus;
    window.addEventListener('offline',()=>{ live=false; revision++; gateTo('error'); });
    window.addEventListener('online',readStatus);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden) readStatus();});
    window.addEventListener('pageshow',e=>{ if(e.persisted) readStatus(); });
    setInterval(()=>{
        if (document.hidden || !navigator.onLine || (live && Date.now()<retryAt)) return;
        retryAt=Date.now()+60000;
        readStatus();
    },10000);
    document.addEventListener('DOMContentLoaded',listen,{once:true});

    // Tạo mã riêng cho từng dòng để chọn lịch ở một dòng không ảnh hưởng dòng khác.
    let seq=0;
    function renumber() {
        const list=[...people.children];
        list.forEach((row,i)=>{
            row.querySelector('.ordinal').textContent=String(i+1).padStart(2,'0');
            const remove=row.querySelector('.remove');
            remove.hidden=list.length===1;
            remove.setAttribute('aria-label','Xóa '+row.querySelector('h3').textContent.toLowerCase());
        });
        $('total').textContent=list.length+(isPeace?' người':' vị');
    }
    function addPerson(focus=false) {
        const row=$('person-template').content.firstElementChild.cloneNode(true);
        const n=++seq;
        row.querySelectorAll('.field').forEach(field=>{
            const control=field.querySelector('input,select');
            control.name=control.id=control.className+'-'+n;
            field.querySelector('label').htmlFor=control.id;
        });
        row.querySelectorAll('[type=radio]').forEach(input=>input.name='person_calendar_'+n);
        row.querySelector('.remove').onclick=()=>{
            if (people.childElementCount<2) return;
            const other=row.nextElementSibling || row.previousElementSibling;
            row.remove(); renumber(); other.querySelector('.person-name').focus();
        };
        people.append(row);
        renumber();
        if (focus) row.querySelector('.person-name').focus();
    }
    if (people) {
        addPerson();
        $('add-person').onclick=()=>addPerson(true);
    } else {
        const today=new Date();
        $('ngaySinh').max=[today.getFullYear(),String(today.getMonth()+1).padStart(2,'0'),String(today.getDate()).padStart(2,'0')].join('-');
    }
    function validateInput(input) {
        const error=input.closest('.field')?.querySelector('.error');
        if (!error) return true;
        const text=input.value.trim();
        let reason='';
        if (input.type==='checkbox'&&!input.checked) reason='Vui lòng xác nhận lời phát nguyện trước khi đăng ký.';
        else if (input.required&&!text) reason=input.tagName==='SELECT'?'Vui lòng chọn giới tính.':'Vui lòng điền mục này.';
        else if (input.type==='date' && !input.validity.valid) reason='Vui lòng chọn ngày sinh hợp lệ, không vượt quá hôm nay.';
        else if (input.type==='tel' && !/^\+?\d{7,15}$/.test(text.replace(/[\s().-]/g,''))) reason='Vui lòng kiểm tra lại số điện thoại.';
        else if (/[<>]/.test(text)) reason='Vui lòng bỏ dấu ngoặc nhọn < và > trong nội dung.';
        error.id='error-'+input.id;
        error.textContent=reason;
        error.hidden=!reason;
        if (reason) {
            input.setAttribute('aria-invalid','true');
            input.setAttribute('aria-describedby',error.id);
        } else {
            input.removeAttribute('aria-invalid');
            input.removeAttribute('aria-describedby');
        }
        return !reason;
    }
    form.addEventListener('input',e=>{
        if(e.target.hasAttribute('aria-invalid')) validateInput(e.target);
        $('form-error').hidden=true;
    });
    // Tạo phiếu theo đúng cấu trúc Firebase. Không đổi tên trường nếu chưa sửa Rules.
    function collect() {
        if (isVow) {
            const raw=value('ngaySinh');
            return {hoTen:value('hoTen'),ngaySinh:raw.split('-').reverse().join('/'),ngaySinhRaw:raw,
                gioiTinh:value('gioiTinh'),sdt:value('sdt'),diaChi:value('diaChi'),
                camKet:$('camKet').checked,createdAt:{'.sv':'timestamp'}};
        }
        const sender={name:value('sender_name'),phapdanh:value('sender_phapdanh'),
            phone:value('sender_phone'),address:value('sender_address'),note:value('sender_note')};
        const age=isPeace?'birth':'death';
        const members=[...people.children].map(row=>{
            const read=cls=>row.querySelector('.person-'+cls).value.trim();
            return {name:read('name'),phapdanh:read('phapdanh'),gender:read('gender'),[age]:read(age),
                calendarType:row.querySelector('input[type=radio]:checked').value};
        });
        const now=Date.now();
        return {id:(isPeace?'CA_':'CS_')+now,created_at:now,timestamp:new Date(now).toLocaleString('vi-VN'),
            sender,[isPeace?'members':'deceased']:members};
    }
    function renderSummary(host,record) {
        host.replaceChildren();
        function group(title,rows) {
            const section=create('section'), list=create('dl');
            for(const [key,val] of rows) if(val) list.append(create('dt',key),create('dd',val));
            section.append(create('h3',title),list);
            host.append(section);
        }
        if(isVow) {
            group('Người đăng ký',[['Họ và tên',record.hoTen],['Ngày sinh',record.ngaySinh],
                ['Giới tính',record.gioiTinh],['Điện thoại',record.sdt],['Địa chỉ',record.diaChi],['Phát nguyện','Quy y Tam Bảo và giữ gìn Ngũ giới']]);
            return;
        }
        const s=record.sender;
        group('Người đăng ký',[['Họ và tên',s.name],['Pháp danh',s.phapdanh],['Điện thoại',s.phone],['Địa chỉ',s.address],['Lời nguyện',s.note]]);
        (record.members||record.deceased).forEach((person,i)=>{
            group((isPeace?'Thành viên ':'Hương linh ')+(i+1),[
                ['Họ và tên',person.name],['Pháp danh',person.phapdanh],['Giới tính',person.gender],
                [isPeace?'Năm sinh / tuổi':'Năm mất / tuổi thọ',person.birth||person.death],['Loại lịch',person.calendarType]
            ]);
        });
    }
    function showError(el,text) {
        el.textContent=text;
        el.hidden=false;
    }
    form.addEventListener('submit',e=>{
        e.preventDefault();
        if (gate!=='open' || sending || saved || review.open) return;
        const invalid=[...form.querySelectorAll('input,select,textarea')].filter(el=>!validateInput(el));
        $('form-error').hidden=true;
        if (invalid.length) {
            showError($('form-error'),'Vui lòng kiểm tra các mục được đánh dấu.');
            invalid[0].focus();
            invalid[0].scrollIntoView({block:'center'});
            return;
        }
        approved='';busy(false);pending=collect();
        renderSummary($('review-content'),pending);
        $('send-error').hidden=true;
        review.showModal();
        review.querySelector('.review-body').scrollTop=0;
    });
    $('x').onclick=$('edit').onclick=()=>{ if(!sending) review.close(); };
    review.addEventListener('cancel',e=>{if(sending)e.preventDefault();});
    review.addEventListener('close',()=>{
        if (!review.open) {
            pending=null;
            $('review-content').replaceChildren();
        }
    });
    function busy(on) {
        sending=on;
        for (const id of ['x','edit','confirm','submitBtn']) $(id).disabled=on;
        $('confirm').querySelector('span').textContent=on?'Đang gửi…':approved?'Vẫn gửi thêm':'Xác nhận gửi';
        setIcon($('confirm'),on?'wait':'right');
        review.setAttribute('aria-busy',String(on));
    }
    $('confirm').addEventListener('click',async()=>{
        if (!pending || !review.open || gate!=='open' || sending || saved) return;
        busy(true);
        $('send-error').hidden=true;
        const record=pending;
        checking=true;
        revision++;
        try {
            const current=await request(path);
            // Bản đọc đến muộn không được phép mở lại một mẫu vừa bị tắt.
            if (!review.open || record!==pending || gate!=='open') return;
            if (!enabled(current)) {
                live=false;
                gateTo('closed');
                return;
            }
            checking=false;
            if(!await submitChecked(record))return;
            saved=true;
            pending=null;
            renderSummary($('receipt'),record);
            $('success').querySelector('details').open=false;
            $('restart').hidden=gate!=='open';
            review.close();
            form.reset();
            if (people) { people.replaceChildren(); addPerson(); }
            view('success');
            topOfForm();
            $('success').focus({preventScroll:true});
        } catch(error) {
            if (checking) {
                if (pending===record) {live=false; gateTo('error');}
            } else {
                const denied=error.status>=400 && error.status<500;
                const msg=denied?'Chưa lưu được đăng ký. Vui lòng kiểm tra lại hoặc liên hệ văn phòng chùa.':
                    'Chưa nhận được xác nhận từ chùa. Vui lòng kiểm tra với văn phòng chùa trước khi gửi lại để tránh đăng ký trùng.';
                showError(review.open?$('send-error'):$('form-error'),msg);
            }
        } finally {
            checking=false;
            busy(false);
        }
    });
    $('restart').onclick=()=>{
        if(gate!=='open' || sending) return;
        saved=false;
        $('receipt').replaceChildren();
        view('open');
        topOfForm();
        form.querySelector('input').focus({preventScroll:true});
    };
})();
