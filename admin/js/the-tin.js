/* Chùa Vĩnh Hưng • Quản trị the-tin • Các hàm dùng chung dữ liệu và quyền trong he-thong.js. */
async function loadTags() {
            try {
                const snapshot = await database.ref('tags').once('value');
                tagsData = snapshot.val() || {};
                if (Object.keys(tagsData).length === 0) {
                    const defaultTags = {
                        'bat-quan-trai': { name: 'Khóa tu Bát Quan Trai', slug: 'bat-quan-trai' },
                        'tuoi-tre': { name: 'Khóa tu Tuổi trẻ', slug: 'tuoi-tre' },
                        'quy-y': { name: 'Quy y Tam Bảo', slug: 'quy-y' },
                    };
                    if(currentAdminRole!=='viewer')await database.ref('tags').set(defaultTags);
                    tagsData = defaultTags;
                }
                populateTagSelects();
                renderTagManagerList();
                // Tin và thẻ tải song song. Cập nhật tên, màu nếu thẻ về sau.
                renderTagStatistics();
                renderNewsTable();
                renderOverviewRecentNews();
            } catch (err) {
                console.error("Lỗi tải danh sách thẻ tag:", err);
            }
        }

function populateTagSelects() {
            const selectEl = document.getElementById('news-tag');
            if (!selectEl) return;
            selectEl.innerHTML = '';
            for (const key in tagsData) {
                const tag = tagsData[key];
                const opt = document.createElement('option');
                opt.value = tag.slug || key;
                opt.textContent = tag.name || key;
                selectEl.appendChild(opt);
            }
        }

// V32 • Dùng dialog để giữ tiêu điểm trong hộp, nhấn Esc để trở về.
const ttId=id=>document.getElementById(id);
function ttNote(text,error=false){
  const note=ttId('tt-note');
  note.textContent=text;
  note.classList.toggle('tt-error',error);
}
function openTagManagerModal(){
  if (!editable('news')) return;
  ttId('tt-filter').value='';
  ttNote('Hệ thống tự chọn màu cho thẻ mới.');
  renderTagManagerList();
  ttId('modal-tag-manager').showModal();
}
function closeTagManagerModal(){ttId('modal-tag-manager').close()}

async function handleAddNewTag(e){
  e.preventDefault();
  const input=ttId('new-tag-name'), name=input.value.trim(), slug=generateSlug(name);
  const submit=ttId('add-tag-form').querySelector('button');
  if(submit.disabled || !editable('news'))return;
  if(!slug||['tin-tuc','thong-bao','constructor','prototype','__proto__'].includes(slug))
    return ttNote('Vui lòng chọn tên thẻ khác.',true);
  if(Object.entries(tagsData).some(([id,t])=>id===slug||t.slug===slug||dsText(t.name)===dsText(name)))
    return ttNote('Tên hoặc mã thẻ này đã tồn tại.',true);
  submit.disabled=true;
  try{
    await database.ref('tags/'+slug).set({name,slug,hue:nextTagHue()});
    input.value='';
    ttId('tt-filter').value='';
    await loadTags();
    ttNote('Đã thêm thẻ “'+name+'”.');
    ttId('tag-list-container').scrollTop=0;
  }catch(err){ttNote('Không thêm được thẻ. Vui lòng thử lại.',true)}
  finally{submit.disabled=false}
}

// Đếm cả bài đang ẩn để người quản trị cân nhắc trước khi xóa.
function renderTagManagerList(){
  const list=ttId('tag-list-container'), query=dsText(ttId('tt-filter').value);
  const counts=new Map();
  for(const article of Object.values(newsData))
    if(article.tag) counts.set(article.tag,(counts.get(article.tag)||0)+1);
  list.replaceChildren();
  const all=Object.entries(tagsData);
  const found=all.filter(([id,t])=>dsText([t.name,t.slug||id].join(' ')).includes(query));
  ttId('tt-count').textContent=(query?found.length+' / ':'')+all.length+' thẻ';
  if(!found.length)list.textContent=query?'Không tìm thấy thẻ phù hợp.':'Chưa có thẻ nào.';
  for(const [id,t] of found){
    const row=document.createElement('li'), slug=t.slug||id, name=t.name||slug;
    const count=(counts.get(slug)||0)+(slug===id?0:counts.get(id)||0);
    const color=getTagStyleObject(name);
    row.innerHTML='<div><strong></strong><small></small></div><span></span><button type="button" class="tt-delete">Xóa</button>';
    const pill=row.querySelector('strong');
    pill.textContent=name;
    Object.assign(pill.style,{backgroundColor:color.bg,color:color.text,borderColor:color.border});
    row.querySelector('small').textContent=slug;
    row.querySelector('span').textContent=count+' bài';
    const del=row.querySelector('button');
    del.setAttribute('aria-label','Xóa thẻ '+name);
    del.onclick=()=>{
      const box=document.createElement('div');
      box.className='tt-confirm';
      box.innerHTML='<p></p><button type="button">Hủy</button><button type="button" class="tt-delete">Xác nhận xóa</button>';
      box.firstChild.textContent='Xóa thẻ “'+name+'”? '+(count?'Có '+count+' bài dùng thẻ này. Bài viết vẫn được giữ lại.':'');
      const [cancel,yes]=box.querySelectorAll('button');
      cancel.onclick=()=>{box.remove();del.hidden=false;del.focus()};
      yes.onclick=async()=>{
        if(!editable('news'))return;
        yes.disabled=cancel.disabled=true;
        try{
          await database.ref('tags/'+id).remove();
          await loadTags();
          ttNote('Đã xóa thẻ “'+name+'”.');
          ttId('tt-filter').focus();
        }catch(err){ttNote('Không thể xóa thẻ. Vui lòng thử lại.',true);yes.disabled=cancel.disabled=false}
      };
      del.hidden=true;
      row.append(box);
      cancel.focus();
    };
    list.append(row);
  }
}

// Khi ô tìm kiếm đang có chữ, trình duyệt có thể chỉ xóa chữ khi nhấn Esc.
// Xử lý tại hộp để một lần nhấn luôn đóng và trả tiêu điểm về nút mở.
ttId('modal-tag-manager').addEventListener('keydown',event=>{
  if(event.key==='Escape'){
    event.preventDefault();
    event.stopPropagation();
    closeTagManagerModal();
  }
});
