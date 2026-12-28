const kinh68=(()=>{
 const db='https://chuavinhhung-web-default-rtdb.asia-southeast1.firebasedatabase.app/';
 async function get(path){
  const r=await fetch(db+path+'.json',{cache:'no-store',signal:AbortSignal.timeout(12000)});
  if(!r.ok)throw Error('Chưa tải được dữ liệu.');
  return r.json();
 }
 const sample='Trước khi bước vào sân chùa, ta thử dừng lại một chút. Đặt hai bàn chân thật nhẹ xuống đất, thả lỏng đôi vai và lắng nghe một hơi thở.\n\nGió lay cành lá. Một vệt nắng chạm vào bậc thềm. Những điều nhỏ bé ấy vẫn ở đây, chỉ là đôi khi ta đi quá vội.\n\nThở vào, ta biết mình đang thở vào. Thở ra, ta mỉm cười.\n---\nTrên lối về, hãy thử đi chậm trong vài bước đầu tiên. Lắng nghe tiếng chân mình và cảm nhận gió lướt qua tay.\n\nKhi trở lại với công việc, ta vẫn có thể dành một phút như thế cho mình.';
 function legacy(d){
  const rows=d?(d.items||[]):window.sachMau67;
  const items=Object.fromEntries(rows.map(([title,author,url],i)=>['old'+i,{title,author,url,cat:'Kinh điển',mode:/\.pdf([?#]|$)/i.test(url)?'pdf':'link'}]));
  if(!d)items.demo68={title:'Một phút an nhiên',author:'Bài đọc mẫu',cat:'Tu học',mode:'text'};
  return items;
 }
 async function catalog(){
  const c=await get('vh68Books/catalog');
  return c?c.items||{}:legacy(await get('vh67Books').catch(()=>null));
 }
 function safe(url){
  if(!url)return '';
  try{
   const u=new URL(url,new URL('./',location.href));
   if(u.protocol==='https:'||u.origin===location.origin&&u.protocol==='http:')return u.href;
  }catch{}
  return '';
 }
 function voice(){
  return window.speechSynthesis?.getVoices().find(v=>v.localService&&/^vi(-|_|$)/i.test(v.lang));
 }
 const noVoice='Thiết bị chưa có giọng tiếng Việt cục bộ. Hãy cài giọng tiếng Việt và thử lại.';
 return {sample,get,catalog,legacy,safe,voice,noVoice};
})();
