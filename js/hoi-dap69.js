window.VHQuestions69=(()=>{
 const text=v=>typeof v==='string'?v.trim():'';
    function stamp(v){
        if(!v||!['string','number'].includes(typeof v))return 0;
        let t=Number(v);
        if(!Number.isFinite(t))t=Date.parse(v);
        if(t>0 && t<1e11)t*=1000;
        return t>0&&t<=8.64e15?t:0;
    }

 function list(data){
  return Object.entries(data||{}).filter(([,q])=>q&&q.hidden!==true&&text(q.hidden).toLowerCase()!=='true'&&
    (q.approved===true||q.approved==='true')&&text(q.question)&&text(q.answer))
    .map(([key,q])=>({...q,key})).sort((a,b)=>stamp(b.created_at)-stamp(a.created_at)||b.key.localeCompare(a.key));
 }
 const url=q=>'hoi-dap.html?cau-hoi='+encodeURIComponent(q.key);
 const save=q=>save67('Hỏi đáp',q.question,url(q),{kind:'qa',cat:q.category||'Phật pháp'});
 return {list,url,save};
})();
