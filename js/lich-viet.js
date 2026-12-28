// Lịch Việt Nam UTC+7. Tính ngày sóc theo chuỗi xấp xỉ thiên văn Meeus.
// Mốc ngày là số ngày từ 01/01/1970. Không dùng lịch Trung Quốc (UTC+8).
(() => {
  const DAY=86400000, rad=Math.PI/180, sin=x=>Math.sin(x*rad);
  const start=(y,m,d=1)=>Date.UTC(y,m,d)/DAY;
  const today=()=>Math.floor((Date.now()+7*3600000)/DAY);
  function moon(k){
    const t=k/1236.85, u=t*t, v=u*t, e=1-.002516*t-.0000074*u;
    const m=2.5534+29.1053567*k-.0000014*u-.00000011*v;
    const p=201.5643+385.81693528*k+.0107582*u+.00001238*v-.000000058*u*u;
    const f=160.7108+390.67050284*k-.0016118*u-.00000227*v+.000000011*u*u;
    const w=124.7746-1.5637558*k+.0020672*u+.00000215*v;
    const jd=2451550.09765+29.530588853*k+.0001337*u-.00000015*v+.00000000073*u*u
      -.4072*sin(p)+.17241*e*sin(m)+.01608*sin(2*p)+.01039*sin(2*f)
      +.00739*e*sin(p-m)-.00514*e*sin(p+m)+.00208*e*e*sin(2*m)
      -.00111*sin(p-2*f)-.00057*sin(p+2*f)+.00056*e*sin(2*p+m)
      -.00042*sin(3*p)+.00042*e*sin(m+2*f)+.00038*e*sin(m-2*f)
      -.00024*e*sin(2*p-m)-.00017*sin(w)-.00007*sin(p+2*m)
      +.00004*(sin(2*p-2*f)+sin(3*m))+.00003*(sin(p+m-2*f)+sin(2*p+2*f)-sin(p+m+2*f)+sin(p-m+2*f))
      +.00002*(sin(p-m-2*f)-sin(3*p+m)+sin(4*p))
      +.000325*sin(299.77+.107408*k-.009173*u)+.000165*sin(251.88+.016321*k)
      +.000164*sin(251.83+26.651886*k)+.000126*sin(349.42+36.412478*k)
      +.00011*sin(84.66+18.206239*k)+.000062*sin(141.74+53.303771*k)
      +.00006*sin(207.14+2.453732*k)+.000056*sin(154.84+7.30686*k)
      +.000047*sin(34.52+27.261239*k)+.000042*sin(207.19+.121824*k)
      +.00004*sin(291.34+1.844379*k)+.000037*sin(161.72+24.198154*k)
      +.000035*sin(239.56+25.513099*k)+.000023*sin(331.55+3.592518*k);
    const y=t*100, dt=y<5?63.86+.3345*y:y<50?62.92+.32217*y+.005589*y*y:-20+32*((180+y)/100)**2-.5628*(100-y);
    return Math.floor(jd-2440587.5+7/24-dt/86400);
  }
  // Trung khí tại nửa đêm Việt Nam. Tháng 11 chứa đông chí.
  function sector(day){
    const t=(day-10957.5-7/24)/36525;
    const m=357.52911+35999.05029*t-.0001537*t*t;
    const lng=280.46646+36000.76983*t+.0003032*t*t+(1.914602-.004817*t-.000014*t*t)*sin(m)
      +(.019993-.000101*t)*sin(2*m)+.000289*sin(3*m)-.00569-.00478*sin(125.04-1934.136*t);
    return Math.floor(((lng%360)+360)%360/30);
  }
  function winter(y){
    let k=Math.floor((start(y,11,31)-10962)/29.530588853);
    while(moon(k+1)<=start(y,11,31)) k++;
    while(sector(moon(k))>=9) k--;
    return k;
  }
  const months=[];
  for(let y=1998;y<=2050;y++){
    const a=winter(y), b=winter(y+1);
    let offset=0;
    for(let k=a;k<b;k++){
      const day=moon(k);
      const leap=b-a===13 && !offset && sector(day)===sector(moon(k+1));
      if(leap) offset=1;
      const index=10+k-a-offset;
      months.push({day,leap,month:index%12+1,year:y+Math.floor(index/12)});
    }
  }
  function lunar(n){
    let i=months.length-1;
    while(months[i].day>n) i--;
    const m=months[i];
    return {...m,day:n-m.day+1};
  }
  const can='Giáp Ất Bính Đinh Mậu Kỷ Canh Tân'.split(' ');
  const chi='Tý Sửu Dần Mão Thìn Tỵ Ngọ Mùi Thân Dậu Tuất Hợi'.split(' ');
  const yearName=y=>can[(y+6)%10]+' '+chi[(y+8)%12];
  const el=id=>document.getElementById('lv-'+id);
  const dateLabel=n=>new Date(n*DAY).toLocaleDateString('vi-VN',{timeZone:'UTC',weekday:'long',day:'2-digit',month:'2-digit',year:'numeric'});
  const lunarLabel=l=>l.day+' tháng '+l.month+(l.leap?' nhuận':'')+' · '+yearName(l.year);
  // Ngày lễ theo âm lịch Bắc truyền. Sửa danh sách theo dạng 'ngày/tháng'.
  // Nguồn tham khảo: phatgiao.org.vn, các bài d12599, d105937, d104781.
  const festivals={
    '1/1':'Vía Đức Phật Di Lặc đản sinh',
    '15/1':'Lễ Thượng Nguyên',
    '8/2':'Kỷ niệm Đức Phật Thích Ca xuất gia',
    '15/2':'Kỷ niệm Đức Phật Thích Ca nhập Niết bàn',
    '19/2':'Vía Bồ Tát Quán Thế Âm đản sinh',
    '21/2':'Vía Bồ Tát Phổ Hiền',
    '16/3':'Vía Bồ Tát Chuẩn Đề',
    '4/4':'Vía Bồ Tát Văn Thù Sư Lợi',
    '15/4':'Đại lễ Phật đản',
    '19/6':'Vía Bồ Tát Quán Thế Âm thành đạo',
    '13/7':'Vía Bồ Tát Đại Thế Chí',
    '14/7':'Lễ Tự tứ',
    '15/7':'Lễ Vu Lan báo hiếu',
    '30/7':'Vía Bồ Tát Địa Tạng',
    '19/9':'Vía Bồ Tát Quán Thế Âm xuất gia',
    '30/9':'Vía Đức Phật Dược Sư',
    '17/11':'Vía Đức Phật A Di Đà',
    '8/12':'Kỷ niệm Đức Phật Thích Ca thành đạo'
  };
  function festival(n,l){
    if(l.leap)return '';
    // Nếu tháng thiếu, lấy ngày cuối tháng cho lễ ngày 30.
    const day=l.day===29 && lunar(n+1).day===1 && festivals['30/'+l.month] ? 30 : l.day;
    return festivals[day+'/'+l.month] || '';
  }
  window.Lich49={today,lunar,festival,lunarLabel,dateLabel,DAY};
  // Trang chủ chỉ dùng ngày âm của từng hoạt động. Lịch tháng nằm trong Tổng quan.
  if(!document.getElementById('lich-viet'))return;
  const note=document.createElement('p');
  note.id='lv-event';
  el('lunar').after(note);
  const key=document.createElement('span');
  key.className='lv-festival-key';
  key.textContent='Lễ Phật giáo';
  document.querySelector('#lich-viet .lv-key').append(key);
  let current=today(), chosen=current;
  function draw(n){
    chosen=n;
    const d=new Date(n*DAY),y=d.getUTCFullYear(),m=d.getUTCMonth(),a=start(y,m),b=start(y,m+1);
    el('title').textContent='Tháng '+(m+1)+' / '+y;
    el('prev').disabled=a<=start(2000,0);
    el('next').disabled=b>=start(2051,0);
    el('solar').textContent=dateLabel(n);
    const sheet=el('sheet');
    if(sheet){
      el('weekday').textContent=d.toLocaleDateString('vi-VN',{weekday:'long',timeZone:'UTC'});
      el('number').textContent=d.getUTCDate();
      el('period').textContent='Tháng '+(m+1)+' năm '+y;
      sheet.hidden=false;
    }
    const selected=lunar(n), name=festival(n,selected);
    el('lunar').textContent=lunarLabel(selected);
    const home=!!document.getElementById('lich-phat-giao');
    note.textContent=name || (home ? (selected.day===15?'Ngày rằm':selected.day===1?'Ngày mùng 1':'Chọn ngày màu hồng để xem tên lễ.') : '');
    note.classList.toggle('lv-hint',!name);
    note.hidden=!home&&!name;
    const grid=el('days');
    grid.replaceChildren();
    for(let i=a;i<b;i++){
      const l=lunar(i),btn=document.createElement('button');
      btn.type='button';
      if(i===a)btn.style.gridColumnStart=(i+3)%7+1;
      btn.textContent=i-a+1;
      const sub=document.createElement('small');
      sub.textContent=l.day===1||i===a?l.day+'/'+l.month+(l.leap?'N':''):l.day;
      btn.append(sub);
      btn.setAttribute('aria-label',dateLabel(i)+', âm lịch '+lunarLabel(l));
      btn.setAttribute('aria-pressed',String(i===n));
      if(i===current)btn.setAttribute('aria-current','date');
      if(l.day===1||l.day===15)btn.className='lv-mark';
      const eventName=festival(i,l);
      if(eventName){
        btn.classList.add('lv-festival');
        btn.title=eventName;
        btn.setAttribute('aria-label',btn.getAttribute('aria-label')+', '+eventName);
      }
      btn.onclick=()=>{draw(i);grid.children[i-a].focus({preventScroll:true})};
      grid.append(btn);
    }
  }
  function move(step){
    const d=new Date(chosen*DAY);
    draw(start(d.getUTCFullYear(),d.getUTCMonth()+step));
  }
  el('prev').onclick=()=>move(-1);
  el('next').onclick=()=>move(1);
  el('today').onclick=()=>draw(today());
  function refresh(){
    const now=today();
    if(current===now)return;
    const follow=chosen===current;
    current=now;
    draw(follow?now:chosen);
    const header=document.getElementById('av-date');
    if(header)header.textContent=dateLabel(now);
  }
  draw(current);
  setInterval(refresh,60000);
  document.addEventListener('visibilitychange',refresh);
})();
