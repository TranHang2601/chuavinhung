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

function openTagManagerModal() {
            renderTagManagerList();
            document.getElementById('modal-tag-manager').classList.remove('hidden');
        }

function closeTagManagerModal() {
            document.getElementById('modal-tag-manager').classList.add('hidden');
        }

async function handleAddNewTag(e) {
            e.preventDefault();
            const nameInput = document.getElementById('new-tag-name');
            const name = nameInput.value.trim();
            if (!name) return;
            const slug = generateSlug(name);
            for (const k in tagsData) {
                if (tagsData[k].slug === slug || tagsData[k].name.toLowerCase() === name.toLowerCase()) {
                    showToast("Thẻ tag này đã tồn tại trong hệ thống!", true);
                    return;
                }
            }
            try {
                if(!slug||['tin-tuc','thong-bao','constructor','prototype','__proto__'].includes(slug))return showToast('Tên thẻ không hợp lệ hoặc đã được dành riêng.',true);
                await database.ref(`tags/${slug}`).set({ name, slug, hue:nextTagHue() });
                nameInput.value = '';
                showToast("Đã thêm thẻ và gán màu mới.");
                await loadTags(); renderTagStatistics();renderNewsTable();renderOverviewRecentNews();
            } catch (err) {
                showToast("Lỗi khi thêm tag: " + err.message, true);
            }
        }

function renderTagManagerList() {
            const container = document.getElementById('tag-list-container');
            if (!container) return;
            container.innerHTML = '';
            const keys = Object.keys(tagsData);
            if (keys.length === 0) {
                container.innerHTML = `<p class="text-xs text-slate-400 text-center py-4">Chưa có thẻ tag nào.</p>`;
                return;
            }
            let html = '';
            keys.forEach(key => {
                const tag = tagsData[key];
                const styleObj = getTagStyleObject(tag.name);
                html += `
                    <div class="flex flex-wrap items-center justify-between gap-2 p-3 bg-white rounded-xl border border-slate-200 shadow-xs">
                        <div class="flex flex-wrap items-center gap-2 sm:space-x-3">
                            <span class="px-3 py-1 rounded-lg text-xs font-bold border" style="background-color: ${styleObj.bg}; color: ${styleObj.text}; border-color: ${styleObj.border}">
                                ${regEsc(tag.name)}
                            </span>
                            <span class="text-[11px] text-slate-400 font-mono">slug: ${regEsc(tag.slug || key)}</span>
                        </div>
                        <button onclick="deleteTag('${encodeURIComponent(key).replace(/'/g,'%27')}')" class="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl text-xs font-bold transition shadow-xs"><i class="fa-solid fa-trash mr-1"></i> Xóa</button>
                    </div>
                `;
            });
            container.innerHTML = html;
        }

async function deleteTag(key) {
            const confirmDel = await promptConfirm("Bạn có chắc chắn muốn xóa thẻ tag này?");
            if (confirmDel) {
                try {
                    await database.ref(`tags/${key}`).remove();
                    showToast("Đã xóa thẻ tag!");
                    await loadTags();
                } catch (err) {
                    showToast("Lỗi khi xóa thẻ tag: " + err.message, true);
                }
            }
        }
