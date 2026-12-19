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

function extractYoutubeId(url) {
            if (!url) return null;
            const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=|shorts\/)([^#\&\?]*).*/;
            const match = url.match(regExp);
            return (match && match[2].length === 11) ? match[2] : null;
        }

function onVideoUrlChange(url) {
            const vidId = extractYoutubeId(url);
            if (vidId) {
                const thumbUrl = `https://img.youtube.com/vi/${vidId}/hqdefault.jpg`;
                document.getElementById('video-thumbnail').value = thumbUrl;
                previewVideoThumb(thumbUrl);
            }
        }

function autoExtractYoutubeThumb() {
            const url = document.getElementById('video-url').value;
            onVideoUrlChange(url);
        }

function previewVideoThumb(url) {
            if (url && url.startsWith('http')) {
                document.getElementById('video-thumb-preview-img').src = url;
                document.getElementById('video-thumb-preview-wrap').classList.remove('hidden');
            } else {
                document.getElementById('video-thumb-preview-wrap').classList.add('hidden');
            }
        }

function openVideoModal() {
            document.getElementById('video-modal-title').textContent = "Thêm Video Mới";
            document.getElementById('video-key').value = '';
            document.getElementById('video-title').value = '';
            document.getElementById('video-date').value = new Date().toISOString().split('T')[0];
            document.getElementById('video-url').value = '';
            document.getElementById('video-thumbnail').value = '';
            document.getElementById('video-thumb-preview-wrap').classList.add('hidden');
            document.getElementById('modal-video').classList.remove('hidden');
        }

function closeVideoModal() { document.getElementById('modal-video').classList.add('hidden'); }

function editVideo(key) {
            const item = videosData[key];
            if (!item) return;
            document.getElementById('video-modal-title').textContent = "Chỉnh Sửa Video";
            document.getElementById('video-key').value = key;
            document.getElementById('video-title').value = item.title || '';
            if (item.created_at) {
                document.getElementById('video-date').value = new Date(item.created_at).toISOString().split('T')[0];
            } else {
                document.getElementById('video-date').value = new Date().toISOString().split('T')[0];
            }
            document.getElementById('video-url').value = item.url || '';
            document.getElementById('video-thumbnail').value = item.thumbnail || '';
            previewVideoThumb(item.thumbnail);
            document.getElementById('modal-video').classList.remove('hidden');
        }

async function saveVideo(e) {
            e.preventDefault();
            const key = document.getElementById('video-key').value;
            const title = document.getElementById('video-title').value.trim();
            const dateVal = document.getElementById('video-date').value;
            const url = document.getElementById('video-url').value.trim();
            const thumbnail = document.getElementById('video-thumbnail').value.trim();
            
            let timestamp = Date.now();
            if (dateVal) {
                const old=key&&newsData[key]?.created_at;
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
                closeVideoModal();
                loadVideos();
            } catch (err) {
                showToast("Lỗi lưu video: " + err.message, true);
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
