(async()=>{
 'use strict';
 const $=id=>document.getElementById(id),paper=$('paper68'),note=$('note68'),params=new URLSearchParams(location.search);
 const id=params.get('id'),preview=params.get('preview'),synth=window.speechSynthesis;
 let book,body='',pdf,pages=[],index=0,segments=[],at=0,generation=0,running=false,paused=false,showPDF=false,rendering=0,current;
 const url=()=>kinh68.safe(book?.url);
 const source=()=>{
  if(!url())return;
  const a=document.createElement('a');a.href=url();a.target='_blank';a.rel='noopener noreferrer';a.textContent=book.mode==='link'?'Mở nguồn sách':'Mở bản PDF';note.append(' ',a);
 };
 function split(text,max){
  const rows=[];
  let rest=text.trim();
  while(rest.length>max){
   const part=rest.slice(0,max),i=Math.max(part.lastIndexOf('. '),part.lastIndexOf('! '),part.lastIndexOf('? '),part.lastIndexOf('\n'));
   const n=i>max/2?i+1:part.lastIndexOf(' ')+1||max;
   rows.push(rest.slice(0,n));rest=rest.slice(n);
  }
  if(rest)rows.push(rest);
  return rows;
 }
 function state(status){
  $('play68').innerHTML='<svg aria-hidden="true" viewBox="0 0 20 20" width="20" height="20" fill="currentColor"><path d="'+(running?'M4 3h4v14H4zM12 3h4v14h-4z':'M5 2l13 8-13 8z')+'"/></svg>';
  $('play68').setAttribute('aria-label',running?'Tạm dừng':paused?'Tiếp tục':'Nghe sách');
  $('status68').textContent=status;
  $('step68').textContent=segments.length?'Đoạn '+Math.min(at+1,segments.length)+' / '+segments.length:'';
  $('progress68').value=segments.length?at/segments.length:0;
 }
 function clear(){for(const span of segments)span.style.backgroundColor=''}
 function stop(reset=true){
  generation++;running=paused=false;synth?.cancel();current=null;
  if(reset){at=0;clear()}state('Nghe sách');
 }
 function speak(){
  const voice=kinh68.voice();
  if(!voice){note.textContent=kinh68.noVoice;source();stop();return}
  if(!segments.length)return;
  if(at>=segments.length)at=0;
  const token=++generation,span=segments[at];
  running=true;paused=false;state('Đang nghe sách');clear();span.style.backgroundColor='#ffebaf';
  const details=span.closest('details');if(details)details.open=true;
  const box=span.getBoundingClientRect();if(box.top<78||box.bottom>innerHeight)span.scrollIntoView({block:'center'});
  const u=current=new SpeechSynthesisUtterance(span.textContent);
  u.voice=voice;u.lang='vi-VN';u.rate=parseFloat($('speed68').value);
  u.onerror=()=>{if(token===generation){stop(false);note.textContent='Không phát được giọng đọc. Vui lòng thử lại.'}};
  u.onend=async()=>{
   if(token!==generation)return;
   if(++at<segments.length)return speak();
   clear();running=false;state('Đã đọc xong trang');
   if($('auto68').checked&&index+1<count()){
    await display(index+1);
    if(generation===token+1&&segments.length)speak();
   }
  };
  synth.speak(u);
 }
 $('play68').onclick=()=>{
  if(running){stop(false);paused=true;state('Tạm dừng');return}
  speak();
 };
 $('stop68').onclick=()=>stop();
 window.addEventListener('pagehide',()=>stop());
 const count=()=>showPDF?pdf.numPages:pages.length;
 function addText(host,text){
  for(const line of text.split(/\n+/).filter(x=>x.trim())){
   const p=document.createElement('p');
   for(const part of split(line,160)){
    const span=document.createElement('span');span.textContent=part;p.append(span);segments.push(span);
   }
   host.append(p);
  }
 }
 async function display(page){
  stop();const ticket=++rendering;segments=[];index=page;
  paper.replaceChildren();$('listen68').hidden=true;$('pages68').hidden=false;
  $('back68').disabled=!index;$('nextPage68').disabled=index>=count()-1;
  $('page68').textContent='Trang '+(index+1)+' / '+count();
  note.textContent='';source();
  if(showPDF){
   try{
    const pg=await pdf.getPage(page+1);
    if(rendering!==ticket)return;
    const natural=pg.getViewport({scale:1}),scale=Math.min(1800/natural.width,2400/natural.height,Math.max(720,paper.clientWidth*2)/natural.width);
    const viewport=pg.getViewport({scale}),canvas=document.createElement('canvas');
    canvas.width=viewport.width;canvas.height=viewport.height;
    paper.append(canvas);
    await pg.render({canvasContext:canvas.getContext('2d'),viewport}).promise;
    const lines=await pg.getTextContent();if(rendering!==ticket)return;
    const text=lines.items.map(x=>(x.str||'')+(x.hasEOL?'\n':' ')).join('').trim();
    if(text){
     const details=document.createElement('details');details.innerHTML='<summary>Văn bản trích xuất</summary>';paper.append(details);addText(details,text);
    }else note.prepend('Trang này không có văn bản để đọc thành tiếng. ');
    pg.cleanup();
   }catch{if(ticket===rendering)note.prepend('Không hiển thị được trang này. ');return}
  }else addText(paper,pages[index]);
  $('listen68').hidden=!segments.length;state('Nghe sách');
 }
 for(const [button,delta] of [['back68',-1],['nextPage68',1]])$(button).onclick=()=>{display(index+delta);$('tools68').scrollIntoView({block:'center'})};
 let size=innerWidth<600?18:21;
 function resize(delta){size=Math.max(15,Math.min(36,size+delta));paper.style.setProperty('--size',size+'px')}
 $('sm68').onclick=()=>resize(-2);$('lg68').onclick=()=>resize(2);
 try{
  kinh68.voice();
  if(preview&&/^vh68-\d+$/.test(preview)){
   ({book,body}=JSON.parse(sessionStorage.getItem(preview)));
   window.opener=null;
  }else{
   if(!/^[-\w]{1,100}$/.test(id))throw Error();
   book=await kinh68.get('vh68Books/catalog/items/'+id);
   if(!book&&id==='demo68'){book=(await kinh68.catalog())[id];if(book)body=kinh68.sample}
   if(!book&&/^old\d+$/.test(id))book=(await kinh68.catalog())[id];
   if(!book)throw Error();
   if(!body&&['both','text'].includes(book.mode))body=await kinh68.get('vh68Books/body/'+id);
   $('tools68').append(save67(book.author||'Kinh sách',book.title,'doc-sach.html?id='+id));
  }
  $('name68').textContent=book.title;document.title=book.title+' | Chùa Vĩnh Hưng';
  $('by68').textContent=[preview?'XEM TRƯỚC':'',book.author,book.cat].filter(Boolean).join(' · ');
  if(!body&&['text','both'].includes(book.mode))throw Error();
  if(book.mode==='link'){note.textContent='';source();return}
  if(body){
   pages=body.split(/^---\s*$/m).flatMap(p=>split(p,1300));
   if(!pages.length)throw Error();
   await display(0);
  }
  async function openPDF(){
   if(!url())throw Error();
   const lib=await import('./pdf68/pdf.min.mjs');
   lib.GlobalWorkerOptions.workerSrc=new URL('js/pdf68/pdf.worker.min.mjs',location.href).href;
   pdf=await lib.getDocument({url:url(),isEvalSupported:false,useWasm:false}).promise;
  }
  if(book.mode==='pdf'){await openPDF();showPDF=true;await display(0)}
  if(book.mode==='both'){
   const b=document.createElement('button');b.textContent='Xem PDF';$('tools68').prepend(b);
   b.onclick=async()=>{
    stop();b.disabled=true;
    try{if(!pdf)await openPDF();showPDF=!showPDF;b.textContent=showPDF?'Bản chữ':'Xem PDF';await display(0)}
    catch{note.textContent='Chưa tải được PDF. ';source()}
    finally{b.disabled=false}
   };
  }
 }catch{note.textContent=book?'Không mở được nội dung tại đây. Kiểm tra tệp và quyền đọc.':'Không tìm thấy sách hoặc kết nối bị gián đoạn.';source()}
})();
