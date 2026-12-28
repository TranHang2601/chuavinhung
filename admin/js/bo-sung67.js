'use strict';
const draft67=(()=>{
 const get=id=>document.getElementById(id),modal=get('modal-news');
 const fields=['title','slug','date','category','tag','input-image'];
 let key='',timer,dirty=false;
 function store(){
  clearTimeout(timer);
  if(!dirty||!key)return;
  try{
   const draft={content:writer.clean(writer.ed.innerHTML),time:Date.now()};
   for(const id of fields)draft[id]=get('news-'+id).value;
   localStorage.setItem(key,JSON.stringify(draft));dirty=false;
   get('draft-status67').textContent='Đã lưu nháp trên máy';
  }catch{get('draft-status67').textContent='Không lưu được nháp'}
 }
 function schedule(){
  if(!key||modal.classList.contains('hidden'))return;
  dirty=true;clearTimeout(timer);timer=setTimeout(store,900);
 }
 modal.addEventListener('input',schedule);modal.addEventListener('change',schedule);
 const changes=new MutationObserver(schedule);
 changes.observe(get('wysiwyg-editor'),{childList:true,subtree:true,characterData:true});
 window.addEventListener('pagehide',store);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)store()});
 function open(){
  changes.takeRecords();
  if(!account?.uid||!editable('news'))return;
  key='vh67:news:'+account.uid+':'+(get('news-key').value||'new');
  dirty=false;get('draft-status67').textContent='';
  let draft;
  try{draft=JSON.parse(localStorage.getItem(key))}catch{return}
  if(!draft)return;
  if(!confirm('Khôi phục nháp trên máy lúc '+new Date(draft.time).toLocaleString('vi-VN')+'? Chọn Hủy để dùng nội dung hiện tại.'))return;
  for(const id of fields){
   get('news-'+id).value=draft[id]||'';
   if(id==='category')onCategoryChange(draft.category);
  }
  const img=writer.safe(draft['input-image']||'');
  get('news-preview-container').classList.toggle('hidden',!img);
  if(img)get('news-preview-img').src=img;
  writer.ed.innerHTML=writer.clean(draft.content||'');writer.start();changes.takeRecords();
 }
 function close(saved=false){
  if(changes.takeRecords().length&&key)dirty=true;
  clearTimeout(timer);
  if(saved){try{localStorage.removeItem(key)}catch{}}
  else store();
  key='';dirty=false;
 }
 return {open,close}
})();
