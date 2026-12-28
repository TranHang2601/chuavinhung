// Tải câu hỏi công khai khi người đọc đến gần mục Hỏi đáp.
(()=>{
 const $=id=>document.getElementById(id),{today,lunar,lunarLabel,DAY}=Lich49;
 const el=(tag,text)=>{const e=document.createElement(tag);e.textContent=text??'';return e};
 const main=$('noi-dung'),hero=main.querySelector('.hero'),reg=$('dang-ky');
 let cfg,day,observer,started=false;
 const faq=$('faq49');
 function excerpt(raw){
  let value=raw;
  if(raw.startsWith('<div data-vh-answer="1">')){
   const t=document.createElement('template');t.innerHTML=raw;
   t.content.querySelectorAll('script,style').forEach(n=>n.remove());
   t.content.querySelectorAll('p,br,li,blockquote,h2,h3,div').forEach(n=>n.after('\n'));
   value=t.content.textContent.trim().replace(/\n{3,}/g,'\n\n');
  }
  return value.length>420?value.slice(0,420).replace(/\s+\S*$/,'')+'…':value;
 }
 async function loadFaq(){
  if(started||cfg.off.includes('hoi-dap'))return;
  started=true;observer?.disconnect();
  faq.replaceChildren(el('p','Đang tải câu hỏi…'));
  const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),12000);
  try{
   const batches=await Promise.all([true,'true'].map(async flag=>{
    const res=await fetch('https://chuavinhhung-web-default-rtdb.asia-southeast1.firebasedatabase.app/questions.json?orderBy=%22approved%22&equalTo='+encodeURIComponent(JSON.stringify(flag)),{signal:ctl.signal,cache:'no-store'});
    if(!res.ok)throw Error();
    return res.json();
   }));
   const rows=VHQuestions69.list({...batches[0],...batches[1]}).slice(0,4);
   faq.replaceChildren();
   if(!rows.length)faq.append(el('p','Chưa có câu hỏi được giải đáp.'));
   for(const q of rows){
    const d=el('details'),link=el('a','Xem lời giải đáp →'),actions=el('div');
    link.href=VHQuestions69.url(q);actions.className='qaActions69';
    actions.append(link,VHQuestions69.save(q));
    d.append(el('summary',q.question),el('p',excerpt(q.answer)),actions);faq.append(d);
   }
  }catch{
   started=false;
   const retry=el('button','Thử lại');retry.type='button';retry.className='tool67';retry.onclick=loadFaq;
   faq.replaceChildren(el('p','Chưa tải được câu hỏi.'),retry);
  }finally{clearTimeout(timer)}
 }
 function watchFaq(){
  if(started)return;
  if(!('IntersectionObserver' in window)||location.hash==='#hoi-dap')return loadFaq();
  if(!observer)observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))loadFaq()},{rootMargin:'480px'});
  observer.observe($('hoi-dap'));
 }

 const date=n=>new Date(n*DAY).toLocaleDateString('vi-VN',{timeZone:'UTC',day:'2-digit',month:'2-digit',year:'numeric'});
 // Đọc danh sách đã tải, không truy vấn Firebase khi chuyển câu.
 let quoteTimer;
 function showQuote(i,animate=false){
  const q=cfg.quotes[i];
  // Ngắt theo ý câu mẫu trên màn hình rộng. Giữ nguyên nội dung do Admin nhập.
  // Ghép dấu tiếng Việt trước khi hiển thị, kể cả câu cũ được dán từ nguồn khác.
  const content=String(q.text||'').replace(/[\u200B\uFEFF]/g,'').normalize('NFC');
  const line=el('p','“'+content+'”');
  if(content==='Bình yên không phải là nơi không có sóng gió, mà là nơi tâm ta vẫn an nhiên giữa những đổi thay.'){
   const at=line.textContent.indexOf(' mà ');
   line.replaceChildren(line.textContent.slice(0,at),el('br'),line.textContent.slice(at));
  }
  document.querySelector('#an-nhien blockquote').replaceChildren(line);
  const block=document.querySelector('#an-nhien blockquote');
  if(animate&&block.animate&&document.documentElement.dataset.motion!=='off'&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
   block.animate([{opacity:.2},{opacity:1}],{duration:550});
 }
 function startQuotes(){
  clearInterval(quoteTimer);
  let i=0;
  showQuote(i);
  if(cfg.quotes.length>1&&!cfg.off.includes('an-nhien')){
   quoteTimer=setInterval(()=>{i=(i+1)%cfg.quotes.length;showQuote(i,true)},60000);
  }
 }
 function daily(){
  day=today();
  const lunarDate=n=>lunarLabel(lunar(n));
  const events=cfg.events.map(e=>({...e,n:Date.parse(e.date)/DAY})).filter(e=>e.n>=day).sort((a,b)=>a.n-b.n||String(a.time).localeCompare(String(b.time)));
  const box=$('events49');box.replaceChildren();
  for(const e of events.slice(0,4)){
   const item=el('article'),d=el('div'),info=el('div');
   d.append(el('b',date(e.n).slice(0,2)),el('small','Tháng '+date(e.n).slice(3,5)));
   info.append(el('small',(e.n===day?'Hôm nay':'Còn '+(e.n-day)+' ngày')+' · '+date(e.n)),el('h3',e.title),el('p','Âm lịch · '+lunarDate(e.n)),el('p',[e.time,e.place].filter(Boolean).join(' · ')));
   item.append(d,info);
   const href=VH49.articleURL(e.article);
   if(href){
    const a=el('a','Đọc bài viết →');
    a.href=href;a.setAttribute('aria-label','Đọc bài viết · '+e.title);
    info.append(a);item.classList.add('has-post');
   }
   box.append(item);
  }
  // Tự ẩn khi hết lịch, không thay đổi công tắc mà quản trị viên đã lưu.
  const hide=!events.length||cfg.off.includes('su-kien');
  $('su-kien').hidden=hide;
  $('su-kien').classList.toggle('off49',hide);
  const active=cfg.order.filter(k=>!cfg.off.includes(k)&&!(k==='su-kien'&&hide));
  // Chỉ nối nền tối với tranh chân trang nếu Video đứng cuối.
  main.classList.toggle('video-last56',active.at(-1)==='phat-phap');
  $('hoi-dap').classList.toggle('after-video',active[active.indexOf('hoi-dap')-1]==='phat-phap');
  reg.classList.toggle('separate49',active.indexOf('hero')<0||active.indexOf('dang-ky')!==active.indexOf('hero')+1);
 }
 // Bản nháp chỉ được truyền trong bộ nhớ từ khung Admin cùng nguồn.
 const draft=window.frameElement?.vhDraft50;
 if(draft){
  document.addEventListener('click',e=>{
   const link=e.target.closest('a');
   if(e.target.closest('[data-form]')||(link&&!link.getAttribute('href')?.startsWith('#'))){
    e.preventDefault();e.stopImmediatePropagation();
   }
  },true);
 }
 window.trangChu49=raw=>{
  if(draft)raw=draft;
  if(cfg&&!raw)return;
  cfg=VH49.config(raw);
  // Khi tắt khối đăng ký vẫn có thể mở trực tiếp qua nút trên đầu trang.
  let cursor=main.firstElementChild;
  for(const key of cfg.order){
   const node=key==='hero'?hero:$(key);node.classList.toggle('off49',cfg.off.includes(key));
   if(node!==cursor)main.insertBefore(node,cursor);
   cursor=node.nextElementSibling;
  }
  for(const [key,url] of [['gioi-thieu','gioi-thieu.html'],['tin-tuc','tin-tuc.html']]){
   const a=hero.querySelector('a[href="#'+key+'"],a[href="'+url+'"]');
   if(a)a.href=cfg.off.includes(key)?url:'#'+key;
  }
  if(!cfg.off.includes('hoi-dap'))watchFaq();
  startQuotes();daily();window.dispatchEvent(new Event('resize'));
  if(location.hash==='#dang-ky')reg.scrollIntoView();
 };
 function refreshDay(){if(cfg&&day!==today())daily()}
 setInterval(refreshDay,60000);
 document.addEventListener('visibilitychange',refreshDay);
})();
