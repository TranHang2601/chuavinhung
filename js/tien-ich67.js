(()=>{
'use strict';
const $=id=>document.getElementById(id);
const store='vh67.favorites';
function node(tag,text,cls=''){
 const n=document.createElement(tag);n.className=cls;n.textContent=text;return n;
}
const saveButton=window.save67;
if($('news-content')){
 const panel=node('div','','actions67');$('news-content').before(panel);
 function refresh(){
  panel.replaceChildren(saveButton('Bài viết',$('news-title').textContent,location.href.split('#')[0],{kind:'news',cover:$('news-title').dataset.cover69,cat:$('news-title').dataset.cat69}));
 }
 new MutationObserver(refresh).observe($('news-title'),{childList:true});
 refresh();
}
})();
