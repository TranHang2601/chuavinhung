// Tên và thứ tự mặc định. Dùng chung để Admin và trang chủ luôn khớp nhau.
window.VH49=(()=>{
 const names={hero:'Banner & tháp','dang-ky':'Đăng ký Phật sự','gioi-thieu':'Giới thiệu chùa','su-kien':'Lịch hoạt động sắp tới','tin-tuc':'Tin tức & Phật sự','an-nhien':'Một phút an nhiên','phat-phap':'Video & Pháp thoại','hoi-dap':'Hỏi đáp Phật pháp','ghe-chua':'Ghé thăm chùa'};
 const defaults={
  events:[],
  quotes:['Bình yên không phải là nơi không có sóng gió, mà là nơi tâm ta vẫn an nhiên giữa những đổi thay.','Một lời nói dịu dàng có thể làm nhẹ đi một ngày dài của ai đó.','Bước thật chậm giữa sân chùa, ta nghe cả tiếng lá khẽ chạm nhau.'].map(text=>({text})),
  faq:[
   ['Quy y Tam Bảo là gì?','Quy y Tam Bảo là trở về nương tựa Phật, Pháp và Tăng, học cách sống tỉnh thức và nuôi dưỡng lòng từ bi.'],
   ['Có thể thực tập chánh niệm trong đời sống hằng ngày thế nào?','Bạn có thể bắt đầu từ một việc quen thuộc như đi bộ. Cảm nhận bàn chân chạm đất và nhẹ nhàng đưa sự chú ý về từng bước đi mỗi khi tâm xao lãng.'],
   ['Lần đầu đến chùa nên chuẩn bị gì?','Bạn nên chọn trang phục kín đáo, giữ sự yên lặng trong chánh điện và hỏi người hướng dẫn khi chưa rõ nghi thức.'],
   ['Làm sao để đăng ký Phật sự?','Chọn Đăng ký Phật sự ở đầu trang, chọn nội dung đang mở, điền thông tin và chờ thông báo gửi thành công.']
  ].map(([question,answer])=>({question,answer}))
 };
 function config(raw={}){
  raw=raw||{};
  const keys=Object.keys(names),list=k=>Array.isArray(raw[k])?raw[k]:[];
  // V52 dùng thứ tự mới cho cấu hình cũ và giữ các công tắc hiện có.
  // Sau lần lưu đầu tiên, ưu tiên thứ tự kéo thả trong Admin.
  const saved=raw.layout52===true?list('order').filter(x=>keys.includes(x)):[];
  const value={layout52:true,order:[...new Set([...saved,...keys])],off:list('off').filter(x=>keys.includes(x))};
  for(const k of Object.keys(defaults))value[k]=structuredClone(list(k).length?list(k).filter(r=>r&&typeof r==='object'):defaults[k]);
  return value;
 }
 // Chỉ dựng liên kết nội bộ. Đường dẫn sao chép từ Live Server cũng dùng được trên web.
 function articleURL(input){
  const value=String(input||'').trim();
  if(!value)return '';
  let slug=value;
  if(/[/?#:]/.test(value)){
   try{
    const url=new URL(value,location.origin+'/');
    if(!/^https?:$/.test(url.protocol)||!/^\/chi-tiet-tin-tuc(?:\.html)?\/?$/i.test(url.pathname))return '';
    slug=(url.searchParams.get('slug')||'').trim();
   }catch{return ''}
  }
  if(!slug||slug.length>500||/[\s/?#:<>"\\]/.test(slug))return '';
  return 'chi-tiet-tin-tuc.html?slug='+encodeURIComponent(slug);
 }
 return {config,names,articleURL};
})();
