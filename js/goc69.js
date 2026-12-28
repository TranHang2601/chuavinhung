(()=>{
'use strict';
const {read,write,kind,img}=window.saved69;
const $=id=>document.getElementById(id),list=$('list69'),filters=document.querySelectorAll('[data-filter]');
const types={news:'Tin tức',video:'Video',qa:'Hỏi đáp'};
const fold=v=>String(v||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d');
let filter='all';
function add(parent,tag,cls='',text=''){
 const el=document.createElement(tag);el.className=cls;el.textContent=text;parent.append(el);return el;
}
function youtube(url){
 const u=new URL(url,document.baseURI),host=u.hostname.replace(/^(www|m|music)\./,'');
 const id=host==='youtu.be'?u.pathname.slice(1):['youtube.com','youtube-nocookie.com'].includes(host)?u.searchParams.get('v')||u.pathname.split('/')[2]:'';
 return /^[\w-]{11}$/.test(id)?'https://img.youtube.com/vi/'+id+'/hqdefault.jpg':'';
}
function card(grid,r,k){
 const row=add(grid,'article');
 if(k==='qa'){
  row.className='question69';
  add(row,'span','bubble69','?').setAttribute('aria-hidden','true');
 }else{
 const pic=add(row,'div','pic'),image=add(pic,'img');
 const fallback='images/ngoichua3.jpg';
 const sources=[...new Set([img(r.cover),k==='video'&&youtube(r.url),fallback].filter(Boolean))];
 image.alt='';image.loading='lazy';image.onerror=()=>{if(sources.length)image.src=sources.shift();else image.hidden=true};
 image.src=sources.shift();

 if(k==='video')add(pic,'i');
 }
 const copy=add(row,'div','copy');add(copy,'label','',r.cat||types[k]);
 const a=add(add(copy,'h3'),'a','',r.title||types[k]);a.href=r.url;
 if(a.origin!==location.origin){a.target='_blank';a.rel='noopener noreferrer'}
 const b=add(row,'button','fav');b.append($('love69').querySelector('svg').cloneNode(true));
 b.title='Bỏ lưu';b.setAttribute('aria-label','Bỏ lưu '+r.title);
 b.onclick=()=>{if(confirm('Bỏ “'+r.title+'” khỏi Góc của tôi?'))write(read().filter(x=>x.url!==r.url))};
}
function draw(){
 const rows=read().filter(r=>types[kind(r)]),q=fold($('search69').value.trim());
 $('summary69').textContent=rows.length+' nội dung đã lưu trên trình duyệt này';
 filters.forEach(b=>b.setAttribute('aria-pressed',String(filter===b.dataset.filter)));
 list.replaceChildren();
 Object.entries(types).forEach(([k,title],i)=>{
  if(filter!=='all'&&filter!==k)return;
  const selected=rows.filter(r=>kind(r)===k&&fold([r.title,r.type,r.cat].join(' ')).includes(q));
  if(!selected.length)return;
  const section=add(list,'section','group'),h=add(section,'h2','',title);
  add(h,'small','',selected.length);add(h,'span');
  const grid=add(section,'div','cards g'+i);selected.forEach(r=>card(grid,r,k));
 });
 if(!list.children.length){
  const msg=add(list,'div','empty69',q?'Không tìm thấy nội dung phù hợp.':'Chọn “Lưu lại” ở bài viết, video hoặc câu hỏi để xem tại đây.');
  const links=add(msg,'div');
  for(const [name,path] of [['Tin tức','tin-tuc'],['Video','video'],['Hỏi đáp','hoi-dap']])add(links,'a','',name).href=path+'.html';
 }
}
filters.forEach(b=>b.onclick=()=>{filter=b.dataset.filter;draw()});
$('search69').oninput=draw;window.addEventListener('favorites69',draw);draw();
// V68 chỉ lưu type, title và url. Bổ sung thông tin một lần khi nguồn công khai khả dụng.
async function upgrade(k){
 const old=read().filter(r=>!r.kind&&kind(r)===k);
 if(!old.length)return;
 const source=k==='news'?'news':'videos';
 const direct=async()=>{
  const response=await fetch('https://chuavinhhung-web-default-rtdb.asia-southeast1.firebasedatabase.app/'+source+'.json?orderBy=%22hidden%22&endAt=false',{signal:AbortSignal.timeout(10000)});
  if(!response.ok)throw Error();
  return response.json();
 };
 const data=await (window.VH36?VH36.read(source,direct):direct());
 const entries=Object.entries(data||{}).filter(([,v])=>v&&!v.hidden);
 const rows=read();let changed=false;
 for(const r of rows){
  if(r.kind||kind(r)!==k)continue;
  const u=new URL(r.url,location.href),id=u.searchParams.get('id'),slug=u.searchParams.get('slug');
  const match=entries.find(([key,v])=>k==='news'?id?key===id:slug&&(v.slug===slug||key===slug):v.url===r.url)
   ||entries.find(([,v])=>v.title===r.title);
  if(!match&&!youtube(r.url))continue;
  const v=match?.[1]||{},gallery=Object.values(v.gallery||{})[0];
  r.kind=k;r.cover=img(k==='video'?v.thumbnail||v.image||youtube(r.url):v.image||gallery?.url||gallery);
  r.cat=types[k];changed=true;
 }
 if(changed)write(rows,true);
}
for(const k of ['news','video'])upgrade(k).catch(()=>{});
})();
