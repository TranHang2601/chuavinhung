/* Chùa Vĩnh Hưng • Xử lý kich-hoat. Giữ nguyên tên trường khi đồng bộ với Firebase. */
let initialDevice='';
window.addEventListener('hashchange',()=>{if(location.hash.startsWith('#activate='))location.reload()});
if(location.hash.startsWith('#activate=')){
 const candidate=location.hash.slice(10);
 history.replaceState(null,'',location.pathname+location.search);
 if(/^[a-f0-9]{64}(?:\.[A-Za-z0-9_-]{3,480})?$/.test(candidate))initialDevice=candidate;
}
