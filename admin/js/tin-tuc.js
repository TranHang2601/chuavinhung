function newsCover70(body){
    const first=body.querySelector('a[data-img-preview],img');
    return writer.safe(first?.dataset.imgPreview||first?.getAttribute('src')||'');
}
function legacyNewsCover(item){
    if(item.image)return item.image;
    const t=document.createElement('template');
    t.innerHTML=item.content||'';
    return newsCover70(t.content)||'../images/ngoichua1.jpg';
}
function firstNewsCover(){
    const src=newsCover70(writer.ed);
    if(!src)return newsError70('Chưa có ảnh trong nội dung. Hãy chọn tệp hoặc dán URL ảnh.');
    document.getElementById('news-input-image').value=src;
    previewDirectUrl(src);
    document.getElementById('news-input-image').dispatchEvent(new Event('change',{bubbles:true}));
}
function newsError70(message){
    if(document.querySelector('#modal-news .writer.preview'))writer.preview();
    writer.panel(true);
    const error=document.getElementById('news-error70');
    error.textContent=message;
    document.getElementById('imagekit-dropzone').focus({preventScroll:true});
    error.scrollIntoView({block:'center'});
}
function validCover70(src){
    if(!writer.safe(src))return Promise.resolve(false);
    return new Promise(resolve=>{
        const img=new Image();
        const done=ok=>{clearTimeout(timer);img.onload=img.onerror=null;resolve(ok)};
        const timer=setTimeout(()=>done(false),12000);
        img.onload=()=>done(img.naturalWidth>0);
        img.onerror=()=>done(false);
        img.src=src;
    });
}
/* Chùa Vĩnh Hưng • Quản trị tin-tuc • Các hàm dùng chung dữ liệu và quyền trong he-thong.js. */
async function loadNews() {
            try {
                const snapshot = await database.ref('news').once('value');
                newsData = snapshot.val() || {};
                document.getElementById('stat-news-count').textContent = Object.keys(newsData).length;
                renderTagStatistics();
                renderNewsTable();
                renderOverviewRecentNews();
            } catch (err) { console.error("Lỗi tải tin tức:", err); }
        }

function renderOverviewRecentNews() {
            const container = document.getElementById('overview-recent-news-list');
            if (!container) return;
            const keys = Object.keys(newsData).sort((a, b) => (newsData[b].created_at || 0) - (newsData[a].created_at || 0)).slice(0, 3);
            if (keys.length === 0) {
                container.innerHTML = `<p class="text-xs text-slate-400 italic text-center py-6">Chưa có bài viết nào.</p>`;
                return;
            }
            let html = '';
            keys.forEach(key => {
                const item = newsData[key];
                const dateStr = item.created_at ? new Date(item.created_at).toLocaleDateString('vi-VN') : 'Mới';
                const authorName = item.author || 'Super Admin';
                const tagName = getDisplayTagName(item);
                const tagStyle = getTagStyleObject(tagName);

                html += `
                    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 sm:p-4 bg-slate-50/80 rounded-2xl border border-slate-200/70 hover:bg-slate-100 transition shadow-xs">
                        <div class="flex items-center space-x-3 sm:space-x-4 overflow-hidden min-w-0">
                            <div class="w-16 h-14 sm:w-24 sm:h-20 rounded-xl sm:rounded-2xl overflow-hidden border-2 border-slate-200 bg-slate-200 flex-shrink-0 shadow-sm">
                                <img src="${regEsc(legacyNewsCover(item))}" alt="Thumb" class="w-full h-full object-cover">
                            </div>
                            <div class="overflow-hidden space-y-1 sm:space-y-1.5 min-w-0">
                                <div class="flex flex-wrap items-center gap-1.5 sm:gap-2">
                                    <span class="px-2 sm:px-2.5 py-0.5 rounded-md text-[10px] sm:text-xs font-bold border inline-flex items-center gap-1 shadow-2xs uppercase" style="background-color: ${tagStyle.bg}; color: ${tagStyle.text}; border-color: ${tagStyle.border}">
                                        <i class="fa-solid fa-circle text-[6px]"></i> ${regEsc(tagName)}
                                    </span>
                                    <span class="text-[11px] sm:text-xs text-slate-500 font-semibold flex items-center gap-1">
                                        <i class="fa-regular fa-calendar text-xs"></i> ${dateStr}
                                    </span>
                                </div>
                                <h5 class="text-sm sm:text-base font-bold text-slate-900 truncate">${regEsc(item.title || '')}</h5>
                                <p class="text-[11px] sm:text-xs text-slate-500 font-medium truncate">Đăng bởi: ${regEsc(authorName)}</p>
                            </div>
                        </div>
                        <button onclick="editNews('${encodeURIComponent(key).replace(/'/g,'%27')}')" class="w-full sm:w-auto px-4 py-2 bg-white border border-slate-200 hover:bg-rose-50 hover:text-rose-600 rounded-xl text-xs font-bold transition shadow-xs flex-shrink-0 sm:ml-3">Sửa bài</button>
                    </div>
                `;
            });
            container.innerHTML = html;
        }

function changeNewsPerPage(val) { newsPerPage = parseInt(val); currentNewsPage = 1; renderNewsTable(); }

function changeNewsPage(page) { currentNewsPage = page; renderNewsTable(); }

// Các cột cuối là hiển thị, sửa và xóa. Kiểu điện thoại ở nut-tin.css.
function renderNewsTable() {
            const tbody = document.getElementById('news-table-body');
            const countInfo = document.getElementById('news-count-info');
            const paginationContainer = document.getElementById('news-pagination-container');
            if (!tbody) return;
            tbody.innerHTML = '';

            const keys = Object.keys(newsData).sort((a, b) => (newsData[b].created_at || 0) - (newsData[a].created_at || 0));
            
            let filteredKeys = keys.filter(key => {
                const item = newsData[key];
                return dsVisible('news', item) && (!dsTag || dsTag === (item.tag || 'tin-tuc')) && dsMatch('news',item.title,item.author || 'Super Admin');
            });

            const totalNews = filteredKeys.length;
            if (totalNews === 0) {
                tbody.innerHTML = `<tr><td colspan="7" class="py-8 text-center text-slate-400">Không tìm thấy bài viết nào.</td></tr>`;
                if (countInfo) countInfo.textContent = "Hiển thị 0 / 0 bài viết";
                if (paginationContainer) paginationContainer.innerHTML = '';
                return;
            }

            const totalPages = Math.ceil(totalNews / newsPerPage);
            if (currentNewsPage > totalPages) currentNewsPage = totalPages;
            if (currentNewsPage < 1) currentNewsPage = 1;

            const startIndex = (currentNewsPage - 1) * newsPerPage;
            const endIndex = Math.min(startIndex + newsPerPage, totalNews);
            const paginatedKeys = filteredKeys.slice(startIndex, endIndex);

            if (countInfo) countInfo.textContent = `${startIndex + 1}–${endIndex} / ${totalNews} bài viết`;

            let html = '';
            paginatedKeys.forEach((key, index) => {
                const item = newsData[key];
                const actualIndex = startIndex + index + 1;
                const dateStr = item.created_at ? new Date(item.created_at).toLocaleDateString('vi-VN') : 'Mới';
                const isHidden = item.hidden === true;
                const authorName = item.author || 'Super Admin';
                
                const tagName = getDisplayTagName(item);
                const tagStyle = getTagStyleObject(tagName);

                const statusBadge = isHidden 
                    ? `<button type="button" title="${isHidden ? 'Hiện lại' : 'Ẩn khỏi trang công khai'}" onclick="toggleHideNews('${encodeURIComponent(key).replace(/'/g,'%27')}')" class="cursor-pointer px-3 py-1.5 bg-rose-100 text-rose-700 hover:bg-rose-200 rounded-xl font-bold text-xs shadow-sm inline-block transition"><i class="fa-solid fa-eye-slash mr-1"></i>Đang ẩn</button>` 
                    : `<button type="button" title="${isHidden ? 'Hiện lại' : 'Ẩn khỏi trang công khai'}" onclick="toggleHideNews('${encodeURIComponent(key).replace(/'/g,'%27')}')" class="cursor-pointer px-3 py-1.5 bg-emerald-100 text-emerald-800 hover:bg-emerald-200 rounded-xl font-bold text-xs shadow-sm inline-block transition"><i class="fa-solid fa-eye mr-1"></i>Hiển thị</button>`;

                html += `
                    <tr class="hover:bg-slate-50/80 transition border-b border-slate-100">
                        <td class="py-3.5 px-4 text-center font-mono text-slate-400 text-xs">${actualIndex}</td>
                        <td class="py-3.5 px-4 text-center">
                            <div class="w-16 h-12 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 mx-auto shadow-sm">
                                <img src="${regEsc(legacyNewsCover(item))}" alt="Ảnh" class="w-full h-full object-cover">
                            </div>
                        </td>
                        <td class="py-3.5 px-4">
                            <div class="font-bold text-slate-900">${regEsc(item.title || '')}</div>
                            <div class="mt-1.5 flex items-center gap-2">
                                <span class="px-2.5 py-0.5 rounded-lg text-[11px] font-bold border inline-flex items-center gap-1 shadow-xs uppercase" style="background-color: ${tagStyle.bg}; color: ${tagStyle.text}; border-color: ${tagStyle.border}">
                                    <i class="fa-solid fa-tag text-[9px]"></i> ${regEsc(tagName)}
                                </span>
                            </div>
                        </td>
                        <td class="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap font-medium">${dateStr}</td>
                        <td class="py-3.5 px-4 text-xs font-semibold text-rose-950/80 whitespace-nowrap">${regEsc(authorName)}</td>
                        <td class="py-3.5 px-4 text-center">${statusBadge}</td>
                        <td class="py-3.5 px-4 text-center">
                            <div class="flex items-center justify-center gap-1.5">
                                <button onclick="editNews('${encodeURIComponent(key).replace(/'/g,'%27')}')" class="px-3.5 py-2 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-xl text-xs font-bold transition shadow-sm"><i class="fa-solid fa-pen mr-1"></i> Sửa</button>
                                <button onclick="deleteNews('${encodeURIComponent(key).replace(/'/g,'%27')}')" class="px-3.5 py-2 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-xl text-xs font-bold transition shadow-sm"><i class="fa-solid fa-trash mr-1"></i> Xóa</button>
                            </div>
                        </td>
                    </tr>
                `;
            });
            tbody.innerHTML = html;

            if (paginationContainer) {
                if (totalPages <= 1) {
                    paginationContainer.innerHTML = '';
                    return;
                }
                let pagHtml = `<div class="text-xs text-slate-500 font-medium">Trang ${currentNewsPage} / ${totalPages}</div>`;
                pagHtml += `<div class="flex items-center gap-1.5 flex-wrap justify-center">`;
                pagHtml += `<button onclick="changeNewsPage(${currentNewsPage - 1})" ${currentNewsPage === 1 ? 'disabled class="px-3.5 py-2 bg-slate-100 text-slate-300 rounded-xl text-xs font-bold cursor-not-allowed"' : 'class="px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold transition shadow-xs"'}>Trước</button>`;
                
                for (let p = 1; p <= totalPages; p++) {
                    if (p === 1 || p === totalPages || (p >= currentNewsPage - 1 && p <= currentNewsPage + 1)) {
                        pagHtml += `<button onclick="changeNewsPage(${p})" class="px-3.5 py-2 ${p === currentNewsPage ? 'bg-rose-600 text-white shadow-md' : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'} rounded-xl text-xs font-bold transition shadow-xs">${p}</button>`;
                    } else if (p === currentNewsPage - 2 || p === currentNewsPage + 2) {
                        pagHtml += `<span class="px-2 text-slate-400">...</span>`;
                    }
                }

                pagHtml += `<button onclick="changeNewsPage(${currentNewsPage + 1})" ${currentNewsPage === totalPages ? 'disabled class="px-3.5 py-2 bg-slate-100 text-slate-300 rounded-xl text-xs font-bold cursor-not-allowed"' : 'class="px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold transition shadow-xs"'}>Tiếp</button>`;
                pagHtml += `</div>`;
                paginationContainer.innerHTML = pagHtml;
            }
        }

function openNewsModal() {
            populateTagSelects();
            onCategoryChange('tin-tuc');
            document.getElementById('news-modal-title').textContent = "Thêm Bài Viết Mới";
            document.getElementById('news-key').value = '';
            document.getElementById('news-title').value = '';
            document.getElementById('news-slug').value = '';
            
            const todayStr = new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Ho_Chi_Minh'});
            document.getElementById('news-date').value = todayStr;

            document.getElementById('news-category').value = 'tin-tuc';
            document.getElementById('news-tag').selectedIndex = 0;
            document.getElementById('news-input-image').value = '';
            document.getElementById('news-preview-container').classList.add('hidden');
            document.getElementById('wysiwyg-editor').innerHTML = '';
            
            document.getElementById('modal-news').classList.remove('hidden');writer.start();draft67.open();
        }

function closeNewsModal() {
            draft67.close();
            document.getElementById('modal-news').classList.add('hidden');
            document.querySelector('#w-reader article').replaceChildren();
        }

function editNews(key) {
            populateTagSelects();
            const item = newsData[key];
            if (!item) return;
            document.getElementById('news-modal-title').textContent = "Chỉnh Sửa Bài Viết";
            document.getElementById('news-key').value = key;
            document.getElementById('news-title').value = item.title || '';
            document.getElementById('news-slug').value = item.slug || '';
            
            if (item.created_at) {
                const d = new Date(item.created_at);
                document.getElementById('news-date').value=d.toLocaleDateString('sv-SE',{timeZone:'Asia/Ho_Chi_Minh'});
            } else {
                document.getElementById('news-date').value = new Date().toISOString().split('T')[0];
            }

            document.getElementById('news-category').value = item.category || 'tin-tuc';
            onCategoryChange(item.category || 'tin-tuc');
            if (item.tag) document.getElementById('news-tag').value = item.tag;
            document.getElementById('news-input-image').value = item.image || '';
            if (item.image) {
                document.getElementById('news-preview-img').src = item.image;
                document.getElementById('news-preview-container').classList.remove('hidden');
            } else {
                document.getElementById('news-preview-container').classList.add('hidden');
            }
            writer.ed.innerHTML=writer.clean(item.content||'');

            document.getElementById('modal-news').classList.remove('hidden');writer.start();draft67.open();
        }

async function saveNews(e) {
            e.preventDefault();
            const key = document.getElementById('news-key').value;
            const title = document.getElementById('news-title').value.trim();
            const dateVal = document.getElementById('news-date').value;
            const slug = document.getElementById('news-slug').value.trim() || generateSlug(title);
            const category = document.getElementById('news-category').value;
            const tag = category === 'thong-bao' ? document.getElementById('news-tag').value : 'tin-tuc';
            const image = document.getElementById('news-input-image').value.trim();
            const content=writer.clean(writer.ed.innerHTML);
            if(!image)return newsError70('Cần chọn ảnh bìa trước khi lưu bài.');
            const previous=key?newsImageCount(writer.clean(newsData[key]?.content||'')):0;
            if(newsImageCount(content)>Math.max(NEWS_IMAGE_MAX,previous))
                return showToast('Nội dung bài viết chỉ được thêm tối đa 15 ảnh. Vui lòng bỏ bớt ảnh.',true);
            if(currentAdminRole==='viewer')return showToast('Tài khoản này chỉ được xem.',true);
            if(!title||!slug)return showToast('Vui lòng nhập tiêu đề và đường dẫn bài viết.',true);
            if(!writer.ed.textContent.trim()&&!writer.ed.querySelector('img,iframe,a[data-img-preview]'))return showToast('Vui lòng nhập nội dung bài viết.',true);
            if(!document.getElementById('dropzone-loading').classList.contains('hidden'))return showToast('Vui lòng chờ ảnh tải xong.',true);
            const button=document.getElementById('w-save');
            if(button.disabled)return;
            button.disabled=true;
            const form=document.getElementById('news-form');
            const snapshot=()=>JSON.stringify([writer.ed.innerHTML,...Array.from(form.elements,el=>el.value)]);
            const initial=snapshot();
            const ready=await validCover70(image);
            button.disabled=false;
            if(document.getElementById('modal-news').classList.contains('hidden')||document.getElementById('news-key').value!==key)return;
            if(initial!==snapshot())return showToast('Bài viết vừa thay đổi. Hãy bấm Lưu bài lần nữa.',true);
            if(image!==document.getElementById('news-input-image').value.trim()||!ready)return newsError70('Ảnh bìa chưa tải được. Kiểm tra đường dẫn hoặc chọn ảnh khác.');
            button.disabled=true;

            let timestamp = Date.now();
            if (dateVal) {
                const old=key&&newsData[key]?.created_at;
                const zone={timeZone:'Asia/Ho_Chi_Minh'};
                timestamp=old&&new Date(old).toLocaleDateString('sv-SE',zone)===dateVal?old:
                    Date.parse(dateVal+'T'+new Date().toLocaleTimeString('en-GB',zone)+'+07:00');
            }


            const author = account.name || 'Super Admin';
            const payload = {
                title, slug, category, tag, image, content, author,
                created_at: timestamp,
                updated_at: Date.now()
            };

            try {
                if (key) {
                    payload.hidden = newsData[key]?.hidden || false;
                    await database.ref(`news/${key}`).update(payload);
                    showToast("Cập nhật bài viết thành công!");
                } else {
                    await database.ref('news').push(payload);
                    showToast("Thêm bài viết mới thành công!");
                }
                draft67.close(true);closeNewsModal();
                loadNews();
            } catch (err) {
                showToast("Lỗi lưu bài viết: " + err.message, true);
            } finally {button.disabled=false}
        }

async function toggleHideNews(key) {
            if (currentAdminRole === 'viewer') return showToast("Không có quyền chỉnh sửa!", true);
            const currentHidden = newsData[key]?.hidden || false;
            try {
                await database.ref(`news/${key}/hidden`).set(!currentHidden);
                showToast(!currentHidden ? "Đã ẩn bài viết" : "Đã hiện bài viết");
                loadNews();
            } catch (err) {
                showToast("Lỗi thay đổi trạng thái: " + err.message, true);
            }
        }

async function deleteNews(key) {
            if (currentAdminRole === 'viewer') return showToast("Không có quyền xóa!", true);
            const ok = await promptConfirm("Bạn có chắc chắn muốn xóa bài viết này?");
            if (ok) {
                try {
                    await database.ref(`news/${key}`).remove();
                    showToast("Đã xóa bài viết!");
                    loadNews();
                } catch (err) {
                    showToast("Lỗi xóa bài viết: " + err.message, true);
                }
            }
        }
