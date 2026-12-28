(()=>{
'use strict';
const $=id=>document.getElementById(id);
const store='vh67.favorites';
function node(tag,text,cls=''){
 const n=document.createElement(tag);n.className=cls;n.textContent=text;return n;
}
function button(label,action){
 const b=node('button',label,'tool67');b.type='button';b.onclick=action;return b;
}
function read(){
 try{const a=JSON.parse(localStorage.getItem(store));return Array.isArray(a)?a:[]}catch{return []}
}
function valid(raw){
 try{const u=new URL(raw,location.href);return !!raw&&(u.protocol==='https:'||u.origin===location.origin&&/^https?:$/.test(u.protocol))}catch{return false}
}
function saveButton(type,title,url){
 const mark=()=>read().some(item=>item.url===url);
 const b=button('',()=>{
  const a=read().filter(i=>i.url!==url);
  if(!mark())a.unshift({type,title,url});
  try{localStorage.setItem(store,JSON.stringify(a));sync();if($('books67'))draw()}
  catch{alert('Trình duyệt không cho phép lưu. Vui lòng kiểm tra dung lượng và chế độ riêng tư.')}
 });
 function sync(){b.textContent=mark()?'♥ Đã lưu':'♡ Lưu lại';b.setAttribute('aria-pressed',String(mark()))}
 sync();return b;
}
window.save67=saveButton;
let books=[],saved=location.hash==='#da-luu';
const fold=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d');
function draw(){
 const host=$('books67');host.replaceChildren();
 $('shelf67').setAttribute('aria-pressed',String(!saved));
 $('mine67').setAttribute('aria-pressed',String(saved));
 $('hint67').textContent=saved?'Danh sách chỉ lưu trong trình duyệt này. Xóa dữ liệu trang sẽ xóa danh sách.':'Chọn bìa sách để đọc hoặc lưu vào Góc của tôi.';
 const query=fold($('search67').value.trim());
 $('types68').hidden=saved;
 const rows=saved?read():books.filter(b=>!$('types68').value||b.cat===$('types68').value);
 for(const r of rows){
  if(!valid(r?.url)||!fold(r.title+' '+r.type+' '+(r.cat||'')).includes(query))continue;
  const card=node('article',''),cover=node('div','','spine67');
  cover.setAttribute('aria-hidden','true');
  cover.innerHTML='<svg width="63%" viewBox="0 0 64 76" fill="none" stroke="#fbe1a0" stroke-width="1.7"><path d="M20 7h24M20 69h24M32 53Q12 37 32 17Q52 37 32 53ZM32 53Q9 53 9 27Q18 27 23 33M32 53Q55 53 55 27Q46 27 41 33M32 53Q10 59 3 40L12 41M32 53Q54 59 61 40L52 41"/></svg>';
  const info=node('div',''),a=node('a',r.title);
  a.href=r.url;a.target=r.external?'_blank':'_self';a.rel='noopener noreferrer';
  info.append(node('small',r.type),node('h2',''),node('small',r.cat||new URL(r.url,location.href).hostname));
  info.querySelector('h2').append(a);
  const bar=node('div','','actions67'),open=node('a',r.external?'Mở nguồn':r.type==='Video'?'Xem video':'Đọc ngay','tool67');
  open.href=a.href;open.target=a.target;open.rel=a.rel;
  bar.append(open,saveButton(r.type,r.title,r.url));info.append(bar);const front=node('a','','front68');front.href=a.href;front.target=a.target;front.rel=a.rel;front.setAttribute('aria-label','Mở '+r.title);
  front.append(cover);
  if(kinh68.safe(r.cover)){const image=new Image();image.loading='lazy';image.alt='Bìa '+r.title;image.onload=()=>front.replaceChildren(image);image.src=r.cover}
  card.append(front,info);host.append(card);
 }
 if(!host.children.length)host.append(node('p',query?'Không có kết quả phù hợp.':saved?'Bạn chưa lưu bài viết, video hay kinh sách nào.':'Chưa có sách trong thư viện.'));
}
if($('books67')){
 let loaded=false;
 async function load(){
  if(loaded||saved)return;
  loaded=true;
  let items;
  try{items=await kinh68.catalog()}catch{loaded=false;$('hint67').textContent='Chưa tải được sách. Hãy thử tải lại trang.';return}
  books=Object.entries(items).sort(([a],[b])=>Number(b==="demo68")-Number(a==="demo68")).map(([id,b])=>({title:b.title,type:b.author||'Kinh sách',cat:b.cat,cover:b.cover,external:b.mode==='link',url:b.mode==='link'?b.url:'doc-sach.html?id='+encodeURIComponent(id)}));
  for(const c of new Set(books.map(b=>b.cat)))$('types68').add(new Option(c,c));
  $('types68').onchange=draw;draw();
 }
 function tab(){saved=location.hash==='#da-luu';$('search67').value='';draw();load()}
 $('shelf67').onclick=()=>location.hash='kinh-sach';
 $('mine67').onclick=()=>location.hash='da-luu';
 $('search67').oninput=draw;
 window.addEventListener('hashchange',tab);window.addEventListener('storage',draw);window.addEventListener('pageshow',draw);
 tab();
}
if($('news-content')){
 const panel=node('div','','actions67');$('news-content').before(panel);
 const synth=window.speechSynthesis;
 let run=0,parts=[],i=0,voice;
 const speed=node('select','','tool67');speed.setAttribute('aria-label','Tốc độ đọc');
 for(const x of [.75,1,1.25,1.5])speed.add(new Option(x+'×',x,false,x===1));
 const play=button('Nghe bài viết',()=>{
  if(parts.length){
   if(synth.paused){synth.resume();play.textContent='Tạm dừng'}else{synth.pause();play.textContent='Tiếp tục'}
   return;
  }
  voice=synth.getVoices().find(v=>v.localService&&/^vi([-_]|$)/i.test(v.lang));
  if(!voice){alert('Thiết bị chưa có giọng tiếng Việt ngoại tuyến. Hãy cài giọng tiếng Việt trong cài đặt giọng nói của thiết bị.');return}
  const raw=$('news-title').textContent+'. '+$('news-content').innerText;
  parts=raw.trim().split(/(?<=[.!?…])\s+|\n+/).flatMap(s=>s.match(/.{1,150}(?:\s|$)|.{1,150}/gu)||[]);
  play.textContent='Tạm dừng';stop.hidden=false;next(++run);
 });
 function finish(){run++;parts=[];i=0;if(synth){synth.cancel();if(synth.paused)synth.resume()}play.textContent='Nghe bài viết';stop.hidden=true}
 const stop=button('Dừng',finish);stop.hidden=true;
 function next(n){
  if(n!==run)return;
  if(i>=parts.length)return finish();
  const say=new SpeechSynthesisUtterance(parts[i++]);say.voice=voice;say.lang=voice.lang;say.rate=+speed.value;
  say.onend=()=>next(n);say.onerror=()=>{if(run===n)finish()};synth.speak(say);
 }
 function refresh(){
  finish();panel.replaceChildren(saveButton('Bài viết',$('news-title').textContent,location.href.split('#')[0]));
  if(synth)panel.append(play,speed,stop);
 }
 new MutationObserver(refresh).observe($('news-title'),{childList:true});
 refresh();window.addEventListener('pagehide',finish);
}
const quote=document.querySelector('#an-nhien blockquote');
if(quote){
 const btn=button('Tạo thiệp hoa sen',async()=>{
  const words=quote.innerText.trim().split(/\s+/);if(!quote.textContent.trim())return;
  btn.disabled=true;
  try{
   const img=new Image();img.src='images/sen-51.webp';await img.decode();
   const c=document.createElement('canvas');c.width=1080;c.height=1350;
   const g=c.getContext('2d'),grad=g.createLinearGradient(0,0,0,1100);
   grad.addColorStop(0,'#e0f4ee');grad.addColorStop(1,'#fff');g.fillStyle=grad;g.fillRect(0,0,1080,1350);
   g.drawImage(img,0,1074,1080,276);g.textAlign='center';
   g.fillStyle='#14796d';g.font='bold 29px sans-serif';g.fillText('MỘT PHÚT AN NHIÊN',540,154);
   g.fillStyle='#be8b4d';g.fillRect(462,203,156,3);
   let size=70,lines;
   do{
    g.font='italic '+size+'px Lora, serif';lines=[''];
    for(const word of words){
     let s=(lines.at(-1)+' '+word).trim();
     if(g.measureText(s).width>870&&lines.at(-1))lines.push(word);else lines[lines.length-1]=s;
    }
    if(lines.length*size*1.48<665||size<=20)break;
    size-=2;
   }while(true);
   g.fillStyle='#123f39';lines.forEach((l,i)=>g.fillText(l,540,592+(i-(lines.length-1)/2)*size*1.48,880));
   g.font='bold 36px Lora, serif';g.fillText('Chùa Vĩnh Hưng',540,995);
   const dialog=node('dialog','','card67'),preview=node('img',''),down=node('a','Tải thiệp','tool67');
   preview.alt=words.join(' ');down.href=preview.src=c.toDataURL('image/jpeg',.91);down.download='An-nhien.jpg';
   const actions=node('div','','actions67');actions.append(down,button('Đóng',()=>dialog.close()));
   dialog.append(preview,actions);document.body.append(dialog);dialog.onclose=()=>dialog.remove();dialog.showModal();
  }catch{alert('Chưa tạo được thiệp. Hãy kiểm tra ảnh hoa sen và thử lại.')}finally{btn.disabled=false}
 });
 const bar=node('div','','actions67');bar.append(btn);quote.after(bar);
}
})();
