(()=>{
'use strict';
const key='vh67.favorites',heart=document.querySelector('#love69'),count=heart.querySelector('b');
function valid(url){
 try{const u=new URL(url,location.href);return typeof url==='string'&&!!url&&(u.protocol==='https:'||u.protocol==='http:'&&u.origin===location.origin)}catch{return false}
}
function read(){
 try{const data=JSON.parse(localStorage.getItem(key));return Array.isArray(data)?data.filter(r=>valid(r?.url)):[]}catch{return []}
}
function refresh(){
 const a=read().filter(r=>["news","video","qa"].includes(kind(r))),n=a.length;count.hidden=!n;count.textContent=n>99?'99+':n;
 heart.setAttribute('aria-label','Góc của tôi · '+n+' mục đã lưu');
 document.querySelectorAll('[data-save69]').forEach(b=>{
  const saved=a.some(r=>r.url===b.dataset.save69);
  b.textContent=saved?'♥ Đã lưu':'♡ Lưu lại';b.setAttribute('aria-pressed',String(saved));
 });
 window.dispatchEvent(new Event('favorites69'));
}
function write(rows,quiet=false){
 try{localStorage.setItem(key,JSON.stringify(rows))}catch{if(!quiet)alert('Không lưu được. Hãy kiểm tra bộ nhớ trình duyệt.');return}
 refresh();
}
function kind(r){return r.kind||(r.type==='Video'?'video':r.type==='Bài viết'?'news':null)}
function img(v){return valid(v)&&v.length<3000?v:''}
window.saved69={read,write,kind,img};
window.save67=(type,title,url,extra={})=>{
 const b=document.createElement('button');b.type='button';b.className='tool67';b.dataset.save69=url;
 const saved=read().some(r=>r.url===url);
 b.textContent=saved?'♥ Đã lưu':'♡ Lưu lại';b.setAttribute('aria-pressed',String(saved));
 b.onclick=()=>{
  const rows=read(),next=rows.filter(r=>r.url!==url);
  if(next.length===rows.length)next.unshift({type,title,url,...extra,cover:img(extra.cover)});
  write(next);
 };
 return b;
};
window.addEventListener('storage',e=>{if(!e.key||e.key===key)refresh()});
window.addEventListener('pageshow',refresh);refresh();
})();
