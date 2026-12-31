/* Chùa Vĩnh Hưng • Quản trị video • Các hàm dùng chung dữ liệu và quyền trong he-thong.js. */
async function loadVideos() {
            try {
                const snapshot = await database.ref('videos').once('value');
                videosData = snapshot.val() || {};
                document.getElementById('stat-video-count').textContent = Object.keys(videosData).length;
                renderVideoTable();
            } catch (err) { console.error("Lỗi tải video:", err); }
        }

function changeVideoPerPage(val) { videoPerPage = parseInt(val); currentVideoPage = 1; renderVideoTable(); }

function changeVideoPage(page) { currentVideoPage = page; renderVideoTable(); }

function renderVideoTable() {
            const tbody = document.getElementById('video-table-body');
            const countInfo = document.getElementById('video-count-info');
            const paginationContainer = document.getElementById('video-pagination-container');
            if (!tbody) return;
            tbody.innerHTML = '';

            const keys = Object.keys(videosData).filter(k => dsVisible('video', videosData[k]) && dsMatch('video', videosData[k].title, videosData[k].url)).sort((a, b) => (videosData[b].created_at || 0) - (videosData[a].created_at || 0));
            const totalVideos = keys.length;

            if (totalVideos === 0) {
                tbody.innerHTML = `<tr><td colspan="7" class="py-8 text-center text-slate-400">Không có video phù hợp.</td></tr>`;
                if (countInfo) countInfo.textContent = "Hiển thị 0 / 0 video";
                if (paginationContainer) paginationContainer.innerHTML = '';
                return;
            }

            const totalPages = Math.ceil(totalVideos / videoPerPage);
            if (currentVideoPage > totalPages) currentVideoPage = totalPages;
            if (currentVideoPage < 1) currentVideoPage = 1;

            const startIndex = (currentVideoPage - 1) * videoPerPage;
            const endIndex = Math.min(startIndex + videoPerPage, totalVideos);
            const paginatedKeys = keys.slice(startIndex, endIndex);

            if (countInfo) countInfo.textContent = `${startIndex + 1}–${endIndex} / ${totalVideos} video`;

            let html = '';
            paginatedKeys.forEach((key, index) => {
                const item = videosData[key];
                const actualIndex = startIndex + index + 1;
                const dateStr = item.created_at ? new Date(item.created_at).toLocaleDateString('vi-VN') : 'Mới';
                const isHidden = item.hidden === true;
                const statusBadge = isHidden 
                    ? `<button type="button" title="${isHidden ? 'Hiện lại' : 'Ẩn khỏi trang công khai'}" onclick="toggleHideVideo('${encodeURIComponent(key).replace(/'/g,'%27')}')" class="cursor-pointer px-3 py-1.5 bg-rose-100 text-rose-700 hover:bg-rose-200 rounded-xl font-bold text-xs shadow-sm inline-block transition"><i class="fa-solid fa-eye-slash mr-1"></i>Đang ẩn</button>` 
                    : `<button type="button" title="${isHidden ? 'Hiện lại' : 'Ẩn khỏi trang công khai'}" onclick="toggleHideVideo('${encodeURIComponent(key).replace(/'/g,'%27')}')" class="cursor-pointer px-3 py-1.5 bg-emerald-100 text-emerald-800 hover:bg-emerald-200 rounded-xl font-bold text-xs shadow-sm inline-block transition"><i class="fa-solid fa-eye mr-1"></i>Hiển thị</button>`;

                html += `
                    <tr class="hover:bg-slate-50/80 transition border-b border-slate-100">
                        <td class="py-3.5 px-4 text-center font-mono text-slate-400 text-xs">${actualIndex}</td>
                        <td class="py-3.5 px-4 text-center">
                            <div class="w-16 h-12 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 mx-auto shadow-sm">
                                <img src="${regEsc(item.thumbnail || 'https://placehold.co/150x100/f1f5f9/64748b?text=Video')}" alt="Thumb" class="w-full h-full object-cover">
                            </div>
                        </td>
                        <td class="py-3.5 px-4 font-bold text-slate-900">${regEsc(item.title || '')}</td>
                        <td class="py-3.5 px-4"><a href="${regEsc(writer.safe(item.url))}" target="_blank" rel="noopener noreferrer" class="text-xs text-blue-600 underline font-mono truncate max-w-[140px] block">Xem video ↗</a></td>
                        <td class="py-3.5 px-4 text-xs text-slate-600 font-medium">${dateStr}</td>
                        <td class="py-3.5 px-4 text-center">${statusBadge}</td>
                        <td class="py-3.5 px-4 text-center">
                            <div class="flex items-center justify-center gap-1.5">
                                <button onclick="editVideo('${encodeURIComponent(key).replace(/'/g,'%27')}')" class="px-3.5 py-2 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-xl text-xs font-bold transition shadow-sm"><i class="fa-solid fa-pen mr-1"></i> Sửa</button>
                                <button onclick="deleteVideo('${encodeURIComponent(key).replace(/'/g,'%27')}')" class="px-3.5 py-2 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-xl text-xs font-bold transition shadow-sm"><i class="fa-solid fa-trash mr-1"></i> Xóa</button>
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
                let pagHtml = `<div class="text-xs text-slate-500 font-medium">Trang ${currentVideoPage} / ${totalPages}</div>`;
                pagHtml += `<div class="flex items-center gap-1.5 flex-wrap justify-center">`;
                pagHtml += `<button onclick="changeVideoPage(${currentVideoPage - 1})" ${currentVideoPage === 1 ? 'disabled class="px-3.5 py-2 bg-slate-100 text-slate-300 rounded-xl text-xs font-bold cursor-not-allowed"' : 'class="px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold transition shadow-xs"'}>Trước</button>`;
                for (let p = 1; p <= totalPages; p++) {
                    if (p === 1 || p === totalPages || (p >= currentVideoPage - 1 && p <= currentVideoPage + 1)) {
                        pagHtml += `<button onclick="changeVideoPage(${p})" class="px-3.5 py-2 ${p === currentVideoPage ? 'bg-amber-600 text-white shadow-md' : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'} rounded-xl text-xs font-bold transition shadow-xs">${p}</button>`;
                    } else if (p === currentVideoPage - 2 || p === currentVideoPage + 2) {
                        pagHtml += `<span class="px-2 text-slate-400">...</span>`;
                    }
                }
                pagHtml += `<button onclick="changeVideoPage(${currentVideoPage + 1})" ${currentVideoPage === totalPages ? 'disabled class="px-3.5 py-2 bg-slate-100 text-slate-300 rounded-xl text-xs font-bold cursor-not-allowed"' : 'class="px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold transition shadow-xs"'}>Tiếp</button>`;
                pagHtml += `</div>`;
                paginationContainer.innerHTML = pagHtml;
            }
        }

function extractYoutubeId(raw) {
        try {
            const u=new URL(raw);
            const host=u.hostname.replace(/^(?:www\.|m\.|music\.)/,'');
            const paths=u.pathname.split('/').filter(Boolean);
            let key;
            if (host==='youtu.be') key=paths[0];
            else if (['youtube.com','youtube-nocookie.com'].includes(host)) {
                key=u.searchParams.get('v');
                if (!key && ['embed','shorts','live','v'].includes(paths[0])) key=paths[1];
                if (!key && paths[0]==='u') key=paths[2];
            }
            return /^[\w-]{11}$/.test(key || '') ? key : '';
        } catch { return ''; }
    }
const vc70=(()=>{
 const $=id=>document.getElementById(id), root=$('vc70'),thumb=$('video-thumbnail'),url=$('video-url'),video=$('vc-video'),button=$('video-form').querySelector('[type=submit]');
 let mode='youtube',blob='',run=0,busy=false,automatic=false;
 function note(value,error=false){
    const el=$('vc-status');el.dataset.error=String(error);el.textContent=value;
    if(error)el.scrollIntoView({block:'nearest'});
 }
 function wait(value){busy=value;button.disabled=value;root.inert=value}
 function release(){
   video.pause();video.removeAttribute('src');video.load();$('vc-local').hidden=true;
   if(blob)URL.revokeObjectURL(blob);blob='';
   $('vc-file').value='';$('vc-tip').hidden=false;
 }
 function modeTo(name){
    mode=name;
    $('vc-min').disabled=$('vc-sec').disabled=mode!=='time';
    root.querySelectorAll('[data-vc]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.vc===mode)));
    root.querySelectorAll('[data-pane]').forEach(el=>el.hidden=el.dataset.pane!==mode);
    $('vc-images').hidden=mode==='youtube';$('vc-player').replaceChildren();
    if(mode!=='time')release();
 }
 function reset(){
    ++run;wait(false);modeTo('youtube');note('');automatic=false;
    $('vc-min').value=$('vc-sec').value='0';$('vc-upload').value='';
    $('video-thumb-preview-img').removeAttribute('src');
    $('video-thumb-preview-wrap').classList.add('hidden');
    $('modal-video').firstElementChild.scrollTop=0;
 }
 function preview(src,auto=false){
    automatic=auto;note('');
    const img=$('video-thumb-preview-img'),wrap=$('video-thumb-preview-wrap');
    img.onerror=null;
    if(!writer.safe(src)){wrap.classList.add('hidden');img.removeAttribute('src');return}
    img.onerror=()=>{wrap.classList.add('hidden');note('Không tải được ảnh bìa. Hãy chọn ảnh khác.',true)};
    img.src=src;wrap.classList.remove('hidden');
 }
 function youtube(force){
    const key=extractYoutubeId(url.value.trim());
    if(!key){
        if(automatic){thumb.value='';preview('')}
        if(force)note('Hãy nhập liên kết YouTube hợp lệ trước.',true);
        return;
    }
    if(force||!thumb.value.trim()||automatic){
        thumb.value='https://img.youtube.com/vi/'+key+'/hqdefault.jpg';
        preview(thumb.value,true);
    }
 }
 function seek(){
    const min=$('vc-min').valueAsNumber,sec=$('vc-sec').valueAsNumber;
    if(!Number.isSafeInteger(min)||min<0||!Number.isInteger(sec)||sec<0||sec>59)return note('Nhập phút từ 0 và giây từ 0 đến 59.',true);
    const t=min*60+sec;note('');
    if(blob){
        if(!Number.isFinite(video.duration)||t>=video.duration)return note('Mốc này nằm ngoài thời lượng video hoặc tệp chưa đọc xong.',true);
        video.pause();video.currentTime=t;return;
    }
    const id=extractYoutubeId(url.value.trim());
    if(!id)return note('Nhập link YouTube hoặc chọn tệp video gốc.',true);
    const frame=document.createElement('iframe');
    frame.title='Xem video tại mốc đã chọn';frame.allowFullscreen=true;
    frame.src='https://www.youtube-nocookie.com/embed/'+id+'?start='+t+'&playsinline=1';
    frame.referrerPolicy='strict-origin-when-cross-origin';
    const link=document.createElement('a');
    link.href='https://www.youtube.com/watch?v='+id+'&t='+t+'s';
    link.target='_blank';link.rel='noopener noreferrer';link.textContent='Mở tại mốc này trên YouTube ↗';
    $('vc-player').replaceChildren(frame,link);
 }
 async function upload(getFile){
    if(busy)return;
    const ticket=++run;
    wait(true);note('Đang tạo ảnh bìa…');
    try{
      const file=await getFile();
      if(ticket!==run)return;
      const result=await compressAndConvertToWebP(file,1200,0.82);
      if(ticket!==run)return;
      const src=await uploadToImageKit(result.file);
      if(ticket!==run)return;
      thumb.value=src;preview(src);note('Đã tải ảnh bìa. Bấm Lưu video để áp dụng.');
      $('video-thumb-preview-wrap').scrollIntoView({block:'nearest'});
    }catch(e){if(ticket===run)note('Không tạo được ảnh bìa. '+e.message,true)}
    finally{if(ticket===run)wait(false)}
 }
 root.querySelectorAll('[data-vc]').forEach(b=>b.onclick=()=>modeTo(b.dataset.vc));
 $('vc-seek').onclick=seek;
 $('vc-release').onclick=release;
 $('vc-file').onchange=e=>{
    const file=e.target.files[0];if(!file)return;
    release();$('vc-player').replaceChildren();note('');
    blob=URL.createObjectURL(file);video.src=blob;
    $('vc-local').hidden=false;$('vc-tip').hidden=true;
    video.onloadedmetadata=()=>{if(blob)seek()};
 };
 video.onerror=()=>{if(blob)note('Trình duyệt không đọc được video này. Hãy chọn tệp khác hoặc ảnh chụp.',true)};
 video.ontimeupdate=()=>{if(blob&&!video.paused){$('vc-min').value=Math.floor(video.currentTime/60);$('vc-sec').value=Math.floor(video.currentTime%60)}};
 $('vc-grab').onclick=()=>{
    if(!blob||video.readyState<2||video.seeking)return note('Vui lòng đợi hình ảnh hiện lên.',true);
    video.pause();
    upload(async()=>{
        const c=document.createElement('canvas'),s=Math.min(1,1200/Math.max(video.videoWidth,video.videoHeight));
        c.width=Math.round(video.videoWidth*s);c.height=Math.round(video.videoHeight*s);
        c.getContext('2d').drawImage(video,0,0,c.width,c.height);
        const data=await new Promise(resolve=>c.toBlob(resolve,'image/png'));
        if(!data)throw Error('Không đọc được khung hình.');
        return new File([data],'bia-video.png',{type:data.type});
    });
 };
 $('vc-upload').onchange=e=>{
    const file=e.target.files[0];e.target.value='';if(file)upload(()=>file);
 };
 document.addEventListener('paste',e=>{
    if($('modal-video').classList.contains('hidden')||busy)return;
    const file=Array.from(e.clipboardData?.files||[]).find(f=>f.type.startsWith('image/'));
    if(file){e.preventDefault();upload(()=>file)}
 });
 url.addEventListener('input',()=>$('vc-player').replaceChildren());
 return {reset,preview,youtube,note,wait,get busy(){return busy},get run(){return run}};
})();
function onVideoUrlChange(){vc70.youtube(false)}
function autoExtractYoutubeThumb(){vc70.youtube(true)}
function previewVideoThumb(src){vc70.preview(src)}

function openVideoModal() {
            vc70.reset();
            document.getElementById('video-modal-title').textContent = "Thêm Video Mới";
            document.getElementById('video-key').value = '';
            document.getElementById('video-title').value = '';
            document.getElementById('video-date').value = new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Ho_Chi_Minh'});
            document.getElementById('video-url').value = '';
            document.getElementById('video-thumbnail').value = '';
            document.getElementById('video-thumb-preview-wrap').classList.add('hidden');
            document.getElementById('modal-video').classList.remove('hidden');
        }

function closeVideoModal() { vc70.reset(); document.getElementById('modal-video').classList.add('hidden'); }

function editVideo(key) {
            vc70.reset();
            const item = videosData[key];
            if (!item) return;
            document.getElementById('video-modal-title').textContent = "Chỉnh Sửa Video";
            document.getElementById('video-key').value = key;
            document.getElementById('video-title').value = item.title || '';
            if (item.created_at) {
                document.getElementById('video-date').value = new Date(item.created_at).toLocaleDateString('sv-SE',{timeZone:'Asia/Ho_Chi_Minh'});
            } else {
                document.getElementById('video-date').value = new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Ho_Chi_Minh'});
            }
            document.getElementById('video-url').value = item.url || '';
            document.getElementById('video-thumbnail').value = item.thumbnail || '';
            if(item.thumbnail)vc70.preview(item.thumbnail,/^https:\/\/img\.youtube\.com\/vi\/[\w-]{11}\/hqdefault\.jpg$/.test(item.thumbnail));
            else vc70.youtube(true);
            document.getElementById('modal-video').classList.remove('hidden');
        }

async function saveVideo(e) {
            e.preventDefault();
            const key = document.getElementById('video-key').value;
            const title = document.getElementById('video-title').value.trim();
            const dateVal = document.getElementById('video-date').value;
            const url = document.getElementById('video-url').value.trim();
            const thumbnail = document.getElementById('video-thumbnail').value.trim();
            
            if(vc70.busy||currentAdminRole==='viewer')return;
            if(!extractYoutubeId(url))return vc70.note('Liên kết YouTube không hợp lệ.',true);
            if(!thumbnail)return vc70.note('Cần chọn ảnh bìa video.',true);
            const rev=vc70.run;
            vc70.wait(true);
            const ok=await validCover70(thumbnail);
            if(rev!==vc70.run)return;
            if(title!==document.getElementById('video-title').value.trim()||dateVal!==document.getElementById('video-date').value){
                vc70.wait(false);return vc70.note('Thông tin đã thay đổi. Hãy bấm Lưu video lần nữa.',true);
            }
            if(!ok||document.getElementById('video-url').value.trim()!==url){
                vc70.wait(false);return vc70.note('Vui lòng kiểm tra lại liên kết và ảnh bìa.',true);
            }
            let timestamp = Date.now();
            if (dateVal) {
                const old=key&&videosData[key]?.created_at;
                const zone={timeZone:'Asia/Ho_Chi_Minh'};
                timestamp=old&&new Date(old).toLocaleDateString('sv-SE',zone)===dateVal?old:
                    Date.parse(dateVal+'T'+new Date().toLocaleTimeString('en-GB',zone)+'+07:00');
            }

            const payload = { title, url, thumbnail, created_at: timestamp };
            try {
                if (key) {
                    payload.hidden = videosData[key]?.hidden || false;
                    await database.ref(`videos/${key}`).update(payload);
                    showToast("Cập nhật video thành công!");
                } else {
                    await database.ref('videos').push(payload);
                    showToast("Thêm video mới thành công!");
                }
                if(rev===vc70.run)closeVideoModal();
                loadVideos();
            } catch (err) {
                if(rev===vc70.run){vc70.wait(false);vc70.note('Lỗi lưu video. '+err.message,true)}
            }
        }

async function toggleHideVideo(key) {
            if (currentAdminRole === 'viewer') return showToast("Không có quyền chỉnh sửa!", true);
            const currentHidden = videosData[key]?.hidden || false;
            try {
                await database.ref(`videos/${key}/hidden`).set(!currentHidden);
                showToast(!currentHidden ? "Đã ẩn video" : "Đã hiện video");
                loadVideos();
            } catch (err) {
                showToast("Lỗi: " + err.message, true);
            }
        }

async function deleteVideo(key) {
            if (currentAdminRole === 'viewer') return showToast("Không có quyền xóa!", true);
            const ok = await promptConfirm("Bạn có chắc chắn muốn xóa video này?");
            if (ok) {
                try {
                    await database.ref(`videos/${key}`).remove();
                    showToast("Đã xóa video!");
                    loadVideos();
                } catch (err) {
                    showToast("Lỗi xóa video: " + err.message, true);
                }
            }
        }
