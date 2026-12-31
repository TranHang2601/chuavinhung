// V49 • Chỉ ghi nhánh homepage. Không ghi đè liên hệ, banner hoặc cấu hình tháp.
(()=>{
 const $=id=>document.getElementById('h49-'+id),root=$('editor'),save=$('save'),reset=$('reset');
 const {names,config}=VH49;
 const node=(tag,text='',cls='')=>{const e=document.createElement(tag);e.textContent=text;e.className=cls;return e};
 const button=(text,run,title=text)=>{const b=node('button',text);b.type='button';b.title=title;b.setAttribute('aria-label',title);b.onclick=run;return b};
 const msg=text=>$('status').textContent=text;
 const ref=()=>database.ref('footer_config/homepage');
 let data,revision,dirty=false,busy=false,owner;
 function change(){dirty=true;save.disabled=false;msg('Chưa lưu thay đổi')}
 function move(key,to){
  if(!editable('home')||to<0||to>=data.order.length)return;
  data.order.splice(data.order.indexOf(key),1);data.order.splice(to,0,key);
  order();change();
 }
 function order(){
  const list=$('list');list.replaceChildren();
  data.order.forEach((key,i)=>{
   const row=node('div','','h49-row'),handle=node('span','⠿','h49-grip'),label=node('span',names[key]);
   row.dataset.key=key;
   const up=button('↑',()=>move(key,i-1),'Đưa lên · '+names[key]),down=button('↓',()=>move(key,i+1),'Đưa xuống · '+names[key]);
   up.disabled=!i;down.disabled=i===data.order.length-1;
   const toggle=button('',()=>{
    data.off=data.off.includes(key)?data.off.filter(x=>x!==key):[...data.off,key];
    state();change();
   },'Hiển thị · '+names[key]);
   toggle.setAttribute('role','switch');
   function state(){
    const on=!data.off.includes(key);
    toggle.setAttribute('aria-checked',on);row.classList.toggle('h49-muted',!on);
   }
   state();
   // Kéo bằng chuột hoặc chạm vào tay nắm, phần còn lại vẫn cuộn bình thường.
   handle.onpointerdown=e=>{
    if(e.button!==0||!editable('home'))return;
    handle.setPointerCapture(e.pointerId);row.classList.add('h49-drag');
    let target=i,frame,y=e.clientY;
    const track=()=>{
     const step=y<80?-9:y>innerHeight-85?9:0;
     if(step)window.scrollBy(0,step);
     let distance=Infinity;
     [...list.children].forEach((r,j)=>{
      const rect=r.getBoundingClientRect(),d=Math.abs(rect.top+rect.height/2-y);
      if(d<distance){target=j;distance=d}
      r.classList.remove('h49-target');
     });
     list.children[target].classList.add('h49-target');
     frame=requestAnimationFrame(track);
    };
    track();handle.onpointermove=ev=>y=ev.clientY;
    handle.onlostpointercapture=()=>{cancelAnimationFrame(frame);order()};
    handle.onpointerup=ev=>{
     cancelAnimationFrame(frame);handle.onlostpointercapture=null;
     handle.releasePointerCapture(ev.pointerId);if(target!==i)move(key,target);else order();
    };
   };
   row.append(handle,label,up,down,toggle);list.append(row);
  });
 }
 // Mỗi dòng gồm tên trường, nhãn, loại ô nhập và độ dài tối đa.
 const spec={
  events:['Lịch hoạt động',30,'Lịch đã qua ngày được ẩn cả ở đây và trên trang chủ. Hiện tối đa 4 hoạt động từ hôm nay theo giờ Việt Nam.',[['title','Tên hoạt động'],['date','Ngày dương','date'],['time','Giờ (tùy chọn)','time'],['place','Địa điểm (tùy chọn)'],['article','Link bài viết hoặc slug (tùy chọn)','text',1500]]],
  quotes:['Một phút an nhiên',20,'Tối đa 20 câu · Đổi câu mỗi phút.',[]],

 };
 let refreshEvents=()=>{};
 function refreshDay(){if(!busy)refreshEvents()}
 document.addEventListener('visibilitychange',refreshDay);
 window.addEventListener('focus',refreshDay);
 function midnight(){
   const day=86400000;
   setTimeout(()=>{refreshDay();midnight()},day-(Date.now()+7*3600000)%day+100);
 }
 midnight();
 function group(k,panel){
  const [title,max,hint,fields]=spec[k],rows=data[k],details=node('details'),summary=node('summary'),body=node('div');
  details.append(summary,node('p',hint),body);panel.append(details);
  let drawnDay;
  if(k==='events')refreshEvents=()=>{if(drawnDay!==Lich49.today())paint()};
  function paint(){
   drawnDay=Lich49.today();
   const visible=k==='events'?rows.filter(r=>!(Date.parse(r.date)/Lich49.DAY<drawnDay)):rows;
   summary.textContent=title+' ('+visible.length+')';body.replaceChildren();
   visible.forEach((row,i)=>{
    // Mỗi câu chiếm một hàng. Số thứ tự tự cập nhật sau khi xóa.
    if(k==='quotes'){
     const line=node('div','','h55-line'),input=node('input'),num=i+1;
     input.type='text';input.required=true;input.maxLength=320;
     input.setAttribute('aria-label','Câu '+num);
     input.placeholder='Nhập câu chia sẻ';
     input.value=String(row.text||'').replace(/[\r\n]+/g,' ').normalize('NFC');
     function validate(){input.setCustomValidity(input.value.trim()?'':'Hãy nhập nội dung câu.')}
     input.oninput=()=>{row.text=input.value.trim().normalize('NFC');validate();change()};
     validate();
     const remove=button('×',()=>{rows.splice(rows.indexOf(row),1);change();paint()},'Xóa câu '+num);
     line.append(node('span',num+'.'),input,remove);body.append(line);
     return;
    }
    const card=node('div','','h49-card'),head=node('div');
    head.append(node('strong','Mục '+(i+1)),button('Xóa',()=>{rows.splice(rows.indexOf(row),1);change();paint()}));
    card.append(head);
    for(const [key,name,type='text',limit=120] of fields){
     const label=node('label',name),field=node(type==='textarea'?'textarea':'input');
     if(type!=='textarea')field.type=type;
     field.maxLength=limit;field.value=row[key]||'';field.required=!name.includes('tùy chọn');
     const note=node('small');
     let picker;
     if(key==='article'){
      field.placeholder='Dán link chi tiết hoặc nhập slug';
      picker=node('select');
      picker.setAttribute('aria-label','Chọn bài viết cho hoạt động '+(i+1));
      function populate(){
       picker.replaceChildren(new Option('Chọn bài đã đăng hoặc dán link bên dưới',''),new Option('Gỡ liên kết','-'));
       if(typeof newsData!=='undefined'&&allowed('news')){
        for(const [id,post] of Object.entries(newsData||{})){
         if(!post?.title||String(post.hidden)==='true')continue;
         const href=VH49.articleURL(post.slug||id);
         if(href)picker.add(new Option(post.title,href));
        }
       }
       picker.value=VH49.articleURL(field.value);if(picker.selectedIndex<0)picker.selectedIndex=0;
      }
      populate();picker.onfocus=populate;
      picker.onchange=()=>{
       if(!picker.value)return;
       field.value=picker.value==='-'?'':picker.value;
       field.dispatchEvent(new Event('input'));
      };

      const selectLabel=node('label','Bài viết liên quan (tùy chọn)');
      selectLabel.append(picker);card.append(selectLabel);
     }
     function check(){
      field.setCustomValidity(field.required&&!field.value.trim()?'Vui lòng nhập nội dung':'');
      if(key==='article'){
       const href=VH49.articleURL(field.value);
       const invalid=field.value.trim()&&!href;
       field.setCustomValidity(invalid?'Hãy dán link chi tiết có ?slug= hoặc nhập slug bài viết.':'');
       note.textContent=invalid?'Đường dẫn chưa hợp lệ.':href?'Bấm vào hoạt động sẽ mở bài viết trên website chùa.':'Để trống nếu chưa có bài viết.';
       picker.value=href;if(picker.selectedIndex<0)picker.selectedIndex=0;
      }
      if(key==='date')note.textContent='';
      if(key==='date'&&field.value&&field.validity.valid){
       const n=Date.parse(field.value)/Lich49.DAY;
       note.textContent='Âm lịch · '+Lich49.lunarLabel(Lich49.lunar(n))+(n<Lich49.today()?' · Đã qua':'');
      }
     }
     if(type==='date'){field.min=new Date(drawnDay*Lich49.DAY).toISOString().slice(0,10);field.max='2050-12-31'}
     field.oninput=()=>{row[key]=field.value.trim();check();change()};check();
     label.append(field,note);card.append(label);
    }
    if(!editable('home'))card.inert=true;body.append(card);
   });
   const add=button(k==='quotes'?'+ Thêm câu':k==='events'?'+ Thêm hoạt động':'+ Thêm mục',()=>{rows.push({});change();paint();body.querySelector(k==='quotes'?'.h55-line:last-of-type input':'.h49-card:last-of-type :is(input,textarea)').focus()});
   add.disabled=!editable('home')||visible.length>=max;
   if(k==='events'&&!visible.length)body.append(node('p','Chưa có hoạt động sắp tới.'));
   body.append(add);
   if(!rows.length&&k==='quotes')body.append(node('p','Khi lưu sẽ dùng nội dung mặc định. Muốn ẩn, tắt phần này ở danh sách bố cục.'));
  }
  paint();
 }
 function render(){
  const left=node('div'),right=node('div'),list=node('div');list.id='h49-list';
  left.append(node('h3','Thứ tự hiển thị'),node('p','Kéo ⠿ hoặc bấm mũi tên. Công tắc xanh là đang bật.'),list,button('Khôi phục thứ tự gốc',()=>{data.order=config().order;order();change()}));
  right.append(node('h3','Nội dung trang chủ'),node('p','Mở từng mục để chỉnh sửa.'));
  Object.keys(spec).forEach(k=>group(k,right));
  right.append(node('h3','Hỏi đáp Phật pháp'),node('p','Trang chủ tự lấy 4 câu hỏi mới nhất đã duyệt, có câu trả lời và đang hiển thị. Chỉnh sửa trong mục Hỏi đáp Phật pháp.'));
  right.append(button('Quản lý logo, banner và tháp →',()=>switchTab('footer')));
  root.replaceChildren(left,right);order();
  $('preview').disabled=false;
  const locked=!editable('home');root.inert=false;
  if(locked)root.querySelectorAll('button,input,textarea,select').forEach(el=>el.disabled=true);
  save.disabled=true;reset.disabled=locked;dirty=false;
  msg(locked?'Chỉ được xem':'');
 }
 async function load(){
  if(busy||!allowed('home'))return;
  busy=true;$('preview').disabled=true;save.disabled=reset.disabled=true;root.inert=true;msg('Đang tải…');
  try{
   const uid=account.uid,raw=(await ref().once('value')).val();
   if(uid!==account?.uid||!allowed('home'))return;
   owner=uid;revision=raw?.revision||0;data=config(raw);render();
  }catch{msg('Chưa đọc được cấu hình. Bấm Hủy thay đổi để tải lại.');reset.disabled=false}
  finally{busy=false}
 }
 window.openHome49=()=>{if(owner!==account.uid||!dirty)load()};
 reset.onclick=()=>{if(!dirty||confirm('Bỏ các chỉnh sửa chưa lưu?'))load()};
 save.onclick=async()=>{
  if(busy||!editable('home')||owner!==account.uid)return;
  const bad=root.querySelector(':invalid');
  if(bad){bad.closest('details').open=true;bad.reportValidity();return}
  if(data.order.every(k=>data.off.includes(k)))return msg('Hãy bật ít nhất một phần.');
  busy=true;root.inert=true;reset.disabled=save.disabled=true;msg('Đang lưu…');
  try{
   const payload={...data,revision:revision+1};
   delete payload.faq; // Giữ nguyên dữ liệu câu hỏi trang chủ cũ trong bản ghi.
   // Chặn lưu đè nếu quản trị viên khác vừa cập nhật.
   const result=await ref().transaction(old=>old&&(old.revision||0)!==revision?undefined:{...old,...payload});
   if(!result.committed){msg('Có bản mới. Hủy thay đổi để tải lại trước khi sửa.');return}
   revision++;data=config(payload);render();msg('Đã lưu. Trang chủ có thể cần vài phút để cập nhật.');
  }catch{msg('Chưa lưu được. Kiểm tra mạng và quyền Cấu hình liên hệ.')}
  finally{busy=false;root.inert=!editable('home');save.disabled=!dirty||root.inert;reset.disabled=root.inert}
 };
 window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
 // Xem ngay bản đang chỉnh, không lưu vào Firebase hay bộ nhớ trình duyệt.
 const dialog=document.getElementById('preview50'),screen=document.getElementById('screen50');
 const modes=dialog.querySelectorAll('[data-size]'),info=dialog.querySelector('footer');
 let frame,width=innerWidth<768?390:1366;
 function fit(){
  if(!frame||!dialog.open)return;
  const scale=Math.min(1,screen.clientWidth/width);
  const h=Math.min(width===390?844:1050,Math.floor(screen.clientHeight/scale));
  Object.assign(frame.style,{width:width+'px',height:h+'px',transform:'translate(-50%,-50%) scale('+scale+')'});
  modes.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.size===width)));
 }
 modes.forEach(b=>b.onclick=()=>{
  const doc=frame?.contentDocument;
  const current=doc&&[...doc.querySelectorAll('main>section')].find(s=>s.getBoundingClientRect().bottom>110&&s.offsetHeight);
  width=+b.dataset.size;fit();
  if(current)requestAnimationFrame(()=>frame?.contentWindow.scrollTo({top:Math.max(0,current.getBoundingClientRect().top+frame.contentWindow.scrollY-80),behavior:'instant'}));
 });
 new ResizeObserver(fit).observe(screen);
 document.getElementById('close50').onclick=()=>dialog.close();
 dialog.onclose=()=>{screen.replaceChildren();frame=null};
 $('preview').onclick=()=>{
  if(busy||!data||!allowed('home'))return;
  const bad=root.querySelector(':invalid');
  if(bad){bad.closest('details').open=true;bad.reportValidity();return}
  if(data.order.every(k=>data.off.includes(k)))return msg('Hãy bật ít nhất một phần.');
  dialog.showModal();info.textContent='Đang tải…';
  frame=document.createElement('iframe');frame.title='Trang chủ đang chỉnh sửa';
  frame.vhDraft50=structuredClone(data);
  frame.onload=()=>{
   if(!frame)return;
   info.textContent=frame.contentDocument?.getElementById('an-nhien')?'Chỉ xem thử · Đóng để tiếp tục chỉnh sửa hoặc lưu.':'Chưa tải được trang chủ. Kiểm tra kết nối và chế độ bảo trì.';
  };
  frame.src='../index.html';screen.replaceChildren(frame);fit();
 };
})();
