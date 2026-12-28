(()=>{
 'use strict';
 const el=id=>document.getElementById(id), stats=el('stats68');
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
})();

(()=>{
 const toggle=document.getElementById('lv-toggle'),month=document.getElementById('lv-month');
 if(!toggle||!month)return;
 toggle.addEventListener('click',()=>{
  month.hidden=!month.hidden;
  toggle.setAttribute('aria-expanded',String(!month.hidden));
  if(!month.hidden)month.scrollIntoView({block:'nearest'});
 });
})();
document.getElementById('lv-close')?.addEventListener('click',()=>{
 const toggle=document.getElementById('lv-toggle');
 if(toggle.getAttribute('aria-expanded')==='true')toggle.click();
 toggle.focus({preventScroll:true});
 toggle.scrollIntoView({block:'center'});
});
