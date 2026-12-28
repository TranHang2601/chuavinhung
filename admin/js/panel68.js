(()=>{
 'use strict';
 const el=id=>document.getElementById(id), root=el('tab-sec-books'), stats=el('stats68');
 const escape=x=>{const n=document.createElement('span');n.textContent=x??'';return n.innerHTML};
 const fmt=n=>n.toLocaleString('vi-VN');
 let period=1,offset=0,seq=0;
 window.analytics68=async()=>{
  const ticket=++seq,day=86400000,now=Date.now()+7*3600000,today=Math.floor(now/day)*day;
  const date=t=>new Date(t).toISOString().slice(0,10).split('-').reverse().join('/');
  const month=(t,delta=0)=>Date.UTC(new Date(t).getUTCFullYear(),new Date(t).getUTCMonth()+delta,1);
  const week=today-((new Date(today).getUTCDay()+6)%7)*day;
  const start=[today+offset*day,week+7*offset*day,month(today,offset)][period];
  const end=[start+day,start+7*day,month(start,1)][period];
  stats.innerHTML='<div class="box">Đang tải thống kê…</div>';
  try{
   const h=t=>Math.floor(t/3600000)-7;
   async function range(a,b){
    const snap=await database.ref('vh68Visits').orderByKey().startAt('h'+h(a)).endAt('h'+(h(b)-1)).once('value');
    return snap.val()||{};
   }
   const from=Math.min(week,month(today));
   const counts=await range(from,today+day);
   if(start<from)Object.assign(counts,await range(start,Math.min(from,end)));
   if(ticket!==seq)return;
   function total(a,b){
    let n=0;for(let i=h(a);i<h(b);i++)n+=Number(counts['h'+i]?.n)||0;
    return n;
   }
   const step=period?day:day/8, bars=[];
   for(let t=start;t<end;t+=step)bars.push({value:total(t,t+step),label:period===2?date(t).slice(0,2):period===1?['T2','T3','T4','T5','T6','T7','CN'][bars.length]:bars.length*3+'h'});
   const peak=Math.max(1,...bars.map(b=>b.value));
   stats.innerHTML=`<div class="box"><div class="row"><div><h2>Thống kê truy cập</h2><small>Khách ước tính theo trình duyệt</small></div><div class="tabs">${['Ngày','Tuần','Tháng'].map((s,i)=>'<button aria-pressed="'+(i===period)+'">'+s+'</button>').join('')}</div></div>
   <div class="numbers">${['Hôm nay','Tuần này','Tháng này'].map((s,i)=>'<div class="stat">'+s+'<strong>'+fmt(total([today,week,month(today)][i],today+day))+'</strong></div>').join('')}</div>
   <div class="row"><b>${period?'Khách theo ngày':'Khách theo khung 3 giờ'}</b><small><button id="prev68" aria-label="Kỳ trước">‹</button> ${date(start)}${period?' – '+date(end-day):''} <button id="next68" aria-label="Kỳ sau" ${offset===0?'disabled':''}>›</button></small></div>
   <div class="barwrap"><div class="bars" style="min-width:${bars.length*40}px">${bars.map(b=>'<div style="height:'+90*b.value/peak+'%;width:'+58/bars.length+'%"><b>'+fmt(b.value)+'</b><span>'+b.label+'</span></div>').join('')}</div></div>
   <div class="row"><small>Giờ Việt Nam · Tổng tuần, tháng cộng theo ngày</small><button id="fresh68">↻ Làm mới</button></div></div>`;
   stats.querySelectorAll('.tabs button').forEach((b,i)=>b.onclick=()=>{period=i;offset=0;analytics68()});
   el('prev68').onclick=()=>{offset--;analytics68()};el('next68').onclick=()=>{offset++;analytics68()};el('fresh68').onclick=analytics68;
  }catch{if(ticket===seq)stats.innerHTML='<div class="box">Chưa tải được thống kê. Kiểm tra quyền vh68Visits. <button onclick="analytics68()">Thử lại</button></div>'}
 };
 const ref=path=>database.ref('vh68Books/'+path),read=async path=>(await ref(path).once('value')).val();
 let items,cats,first,active=0;
 const label={text:'Văn bản',pdf:'Tệp PDF',both:'PDF kèm văn bản',link:'Liên kết'};
 window.manage68=async()=>{
  if(account?.role!=='super')return;
  const token=++active;
  root.innerHTML='<div class="box">Đang tải sách…</div>';
  try{
   const [c,hidden,groups]=await Promise.all(['catalog','hidden','groups'].map(read));
   const initial=c?c.items||{}:kinh68.legacy((await database.ref('vh67Books').once('value')).val());
   if(token!==active)return;
   first=!c;items={...initial,...hidden};
   cats=[...new Set([...(groups||['Kinh điển','Tu học']),...Object.values(items).map(b=>b.cat)])];
   list();
  }catch{root.innerHTML='<div class="box">Không tải được danh mục. Kiểm tra quyền Firebase. <button onclick="manage68()">Thử lại</button></div>'}
 };
 function options(){return cats.map(c=>'<option>'+escape(c)+'</option>').join('')}
 function list(){
  root.innerHTML=`<div class="box"><div class="row"><div><h2>Quản lý sách</h2><small>Thư viện kinh sách</small></div><button class="pill" id="new68">＋ Thêm sách</button></div>
  <div class="filters"><input id="find68" type="search" placeholder="Tìm tên sách, tác giả…" aria-label="Tìm sách"><select id="cat68" aria-label="Lọc thể loại"><option value="">Tất cả thể loại</option>${options()}</select><button id="groups68">Quản lý thể loại</button></div>
  <div class="book head"><span>Tên sách</span><span>Thể loại</span><span>Trạng thái</span><span>Thao tác</span></div><div id="list68"></div></div>`;
  function draw(){
   const host=el('list68');host.replaceChildren();
   for(const [id,b] of Object.entries(items)){
    if(el('cat68').value&&b.cat!==el('cat68').value||!(b.title+' '+b.author).toLowerCase().includes(el('find68').value.trim().toLowerCase()))continue;
    const row=document.createElement('div');row.className='book';
    row.innerHTML=`<div class="name"><div class="mini" style="background:#144f46">❖</div><div>${escape(b.title)}<br><small>${escape(b.author)}</small></div></div><span class="dim">${escape(b.cat)}</span><span class="tag">${b.hidden?'Đang ẩn':'Đang hiện'}</span><div class="links"><button>Sửa</button><button>Xóa</button></div>`;
    if(b.cover){const img=new Image();img.className='mini';img.loading='lazy';img.src=kinh68.safe(/^https:/i.test(b.cover)?b.cover:'../'+b.cover);row.querySelector('.mini').replaceWith(img)}
    row.querySelector('button').onclick=async()=>{try{edit(id,b,first&&id==='demo68'?kinh68.sample:await read('body/'+id)||'')}catch{alert('Chưa tải được nội dung sách.')}};
    row.querySelector('button:last-child').onclick=()=>{if(confirm('Xóa sách “'+b.title+'” khỏi thư viện?'))commit(id,null,null)};
    host.append(row);
   }
   if(!host.children.length)host.textContent='Chưa có sách phù hợp.';
  }
  el('find68').oninput=el('cat68').onchange=draw;draw();
  el('new68').onclick=()=>edit(ref('catalog/items').push().key,{mode:'text'},'');
  el('groups68').onclick=async()=>{
   const raw=prompt('Các thể loại cách nhau bằng dấu phẩy. Giữ lại thể loại đang có sách.',cats.join(', '));
   if(raw===null)return;
   const next=[...new Set(raw.split(',').map(s=>s.trim()).filter(Boolean))];
   if(!next.length||next.some(s=>s.length>60)||Object.values(items).some(b=>!next.includes(b.cat)))return alert('Cần ít nhất một thể loại, tối đa 60 ký tự mỗi tên. Không xóa thể loại đang có sách.');
   try{await ref('groups').set(next);cats=next;list()}catch{alert('Không lưu được thể loại.')}
  };
 }
 async function commit(id,b,text){
  if(account?.role!=='super')return;
  const patch={'catalog/configured':true,['catalog/items/'+id]:b&&!b.hidden?b:null,['hidden/'+id]:b?.hidden?b:null,['body/'+id]:text||null};
  if(first&&items.demo68&&id!=='demo68')patch['body/demo68']=kinh68.sample;
  if(first)for(const [k,v] of Object.entries(items))if(k!==id&&!v.hidden)patch['catalog/items/'+k]=v;
  try{await ref('').update(patch);showToast('Đã cập nhật thư viện.');await manage68()}
  catch{alert('Chưa lưu được. Kiểm tra kết nối và quyền Firebase.')}
 }
 function edit(id,b,text){
  let mode=b.mode;
  root.innerHTML=`<form class="box" id="form68"><div class="row"><h2>${items[id]?'Sửa':'Thêm'} sách</h2><button type="button" id="close68" aria-label="Đóng">✕</button></div>
  <div class="fields"><label>Tên sách<input required maxlength="160" id="title68"></label><label>Thể loại<select id="group68">${options()}</select></label>
  <label>Tác giả hoặc dịch giả<input id="author68" maxlength="120"></label><label>Hiển thị<select id="visibility68"><option>Đang hiện</option><option>Đang ẩn</option></select></label></div>
  <label>Ảnh bìa (tùy chọn)<input id="cover68" placeholder="https://… hoặc sach/bia.webp" maxlength="1200"></label>
  <b>Hình thức đọc</b><div class="modes">${Object.entries(label).map(([k,v])=>'<button type="button" data-mode="'+k+'">'+v+'</button>').join('')}</div>
  <label><span id="source68">Đường dẫn PDF</span><input id="url68" placeholder="sach/ten.pdf hoặc https://…" maxlength="1500"></label>
  <label>Văn bản dùng để nghe<textarea rows="6" maxlength="500000" id="text68" placeholder="Dán nội dung sách hoặc phần chữ đã nhận dạng từ bản scan…"></textarea></label>
  <div class="row"><small>Ưu tiên PDF trong thư mục sach/. Mỗi dòng riêng có ba dấu gạch ngang --- để ngắt trang.</small><button type="button" id="test68">▷ Nghe thử</button></div>
  <div class="row" style="border-top:1px solid #dde7ec;margin-top:18px;padding-top:12px"><button type="button" id="cancel68">Hủy</button><div><button type="button" id="preview68">Xem trước</button><button class="pill" id="save68">Lưu sách</button></div></div></form>`;
  for(const k of ['title','author','cover','url'])el(k+'68').value=b[k]||'';
  el('visibility68').selectedIndex=b.hidden?1:0;el('text68').value=text;
  if(b.cat)el('group68').value=b.cat;
  const modes=root.querySelectorAll('[data-mode]');
  function change(k){
   mode=k;modes.forEach(e=>e.setAttribute('aria-pressed',String(e.dataset.mode===k)));
   el('source68').textContent=k==='link'?'Liên kết nguồn':'Đường dẫn PDF';
   el('url68').parentElement.hidden=k==='text';el('url68').required=k!=='text';
   el('text68').parentElement.hidden=el('test68').hidden=['pdf','link'].includes(k);
   el('text68').required=!el('test68').hidden;
  }
  modes.forEach(e=>e.onclick=()=>change(e.dataset.mode));change(mode);
  el('cancel68').onclick=el('close68').onclick=()=>{window.speechSynthesis?.cancel();list()};
  kinh68.voice();
  el('test68').onclick=()=>{
   const voice=kinh68.voice();if(!voice)return alert(kinh68.noVoice);
   if(!el('text68').value.trim())return alert('Hãy nhập nội dung để nghe thử.');
   speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(el('text68').value.slice(0,180));u.lang='vi-VN';u.voice=voice;speechSynthesis.speak(u);
  };
  async function submit(preview){
   if(!el('form68').reportValidity())return;
   const val=k=>el(k+'68').value.trim();
   const book={mode,title:val('title'),author:val('author'),cover:val('cover'),cat:val('group'),hidden:!!el('visibility68').selectedIndex,url:mode==='text'?'':val('url')};
   const body=el('test68').hidden?'':val('text');
   if(!book.title||!el('test68').hidden&&!body||mode!=='text'&&!book.url)return alert('Vui lòng nhập đủ thông tin.');
   if([book.url,book.cover].some(x=>x&&(!/^(https:\/\/[^\s]+|sach\/[\w.-]+)$/i.test(x)||!kinh68.safe(x))))return alert('Dùng đường dẫn HTTPS hoặc sach/ten-tep.');
   window.speechSynthesis?.cancel();
   if(preview){
    const key='vh68-'+Date.now();
    try{sessionStorage.setItem(key,JSON.stringify({book,body}));const win=window.open('../doc-sach.html?preview='+key,'_blank');sessionStorage.removeItem(key);if(!win)alert('Hãy cho phép mở cửa sổ xem trước.')}
    catch{alert('Không thể xem trước. Kiểm tra bộ nhớ trình duyệt.')}
    return;
   }
   if(items[id]&&text&&!body&&!confirm('Chuyển định dạng sẽ bỏ phần văn bản đã lưu. Tiếp tục?'))return;
   const save=el('save68');save.disabled=true;await commit(id,book,body);save.disabled=false;
  }
  el('preview68').onclick=()=>submit(true);
  el('form68').onsubmit=e=>{e.preventDefault();submit(false)};
 }
})();
