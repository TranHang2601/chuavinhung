/* Chùa Vĩnh Hưng • Quản trị tang-ni • Các hàm dùng chung dữ liệu và quyền trong he-thong.js. */
async function loadMonks() {
            try {
                const snapshot = await database.ref('monks').once('value');
                monksData = snapshot.val() || {};
                renderMonkTable();
            } catch (err) { console.error("Lỗi tải chư tăng ni:", err); }
        }

function renderMonkTable() {
            const tbody = document.getElementById('monk-table-body');
            if (!tbody) return;
            tbody.innerHTML = '';
            const keys = Object.keys(monksData).sort((a, b) => (monksData[a].order || 999) - (monksData[b].order || 999));

            if (keys.length === 0) {
                document.getElementById('monk-count-info').textContent = '0 hồ sơ';
                document.getElementById('ds-no-monk').hidden = true;
                tbody.innerHTML = `<tr><td colspan="5" class="py-8 text-center text-slate-400">Chưa có thông tin chư tăng ni.</td></tr>`;
                return;
            }

            let html = '';
            keys.forEach((key) => {
                const item = monksData[key];
                const avatarHtml = `
                    <div class="monk-photo w-16 h-16 rounded-full overflow-hidden border-2 border-rose-200 bg-slate-100 mx-auto shadow-sm relative flex items-center justify-center text-[10px] leading-tight text-slate-500">
                        <span>Đang tải…</span>
                    </div>`;

                html += `
                    <tr class="hover:bg-slate-50/80 transition border-b border-slate-100 draggable-row" draggable="true" data-key="${regEsc(key)}">
                        <td class="py-3.5 px-4 text-center text-slate-400 cursor-grab"><i class="fa-solid fa-grip-vertical"></i></td>
                        <td class="py-3.5 px-4 text-center">${avatarHtml}</td>
                        <td class="py-3.5 px-4">
                            <div class="font-bold text-slate-900">${regEsc(item.name || '')}</div>
                            ${item.halap ? `<div class="text-xs text-amber-700 font-medium">Tôn hiệu: ${regEsc(item.halap)}</div>` : ''}
                        </td>
                        <td class="py-3.5 px-4 text-xs font-bold text-rose-700">${regEsc(item.role || '')}</td>
                        <td class="py-3.5 px-4 text-center">
                            <div class="flex items-center justify-center gap-1.5">
                                <button onclick="editMonk('${encodeURIComponent(key).replace(/'/g,'%27')}')" class="px-3.5 py-2 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-xl text-xs font-bold transition shadow-sm"><i class="fa-solid fa-pen mr-1"></i> Sửa</button>
                                <button onclick="deleteMonk('${encodeURIComponent(key).replace(/'/g,'%27')}')" class="px-3.5 py-2 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-xl text-xs font-bold transition shadow-sm"><i class="fa-solid fa-trash mr-1"></i> Xóa</button>
                            </div>
                        </td>
                    </tr>
                `;
            });
            tbody.innerHTML = html;
            keys.forEach((key, index) => renderMonkPhoto(tbody.rows[index].querySelector('.monk-photo'), monksData[key]));
            setupMonkTableDragDrop();
            dsSearch('monk');
        }

async function renderMonkPhoto(box, item) {
            const urls = getMonkPhotoSources(item);
            for (const url of urls) {
                try {
                    const img = await loadMonkPhoto(url);
                    if (!box.isConnected) return;
                    const crop = getMonkCrop(img, url === item.original_image || !item.original_image ? item : {});
                    const percent = px => (px / MONK_CROP_SIZE * 100) + '%';
                    img.alt = 'Ảnh đại diện ' + (item.name || '');
                    img.draggable = false;
                    Object.assign(img.style, {
                        position: 'absolute', maxWidth: 'none',
                        width: percent(crop.width), height: percent(crop.height),
                        left: percent(crop.x - MONK_CROP_EDGE), top: percent(crop.y - MONK_CROP_EDGE)
                    });
                    box.replaceChildren(img);
                    return;
                } catch {
                    // Nếu ảnh gốc không mở được, thử trường avatar cũ.
                }
            }
            box.textContent = urls.length ? 'Lỗi ảnh' : 'Chưa có ảnh';
            box.title = urls.length ? 'Bấm Sửa để kiểm tra đường dẫn hoặc tải lại ảnh.' : 'Chưa có đường dẫn ảnh.';
        }

function setupMonkTableDragDrop() {
            const rows = document.querySelectorAll('#monk-table-body .draggable-row');
            let draggedRow = null;

            rows.forEach(row => {
                row.addEventListener('dragstart', () => {
                    draggedRow = row;
                    row.classList.add('dragging');
                });
                row.addEventListener('dragend', () => {
                    row.classList.remove('dragging');
                    draggedRow = null;
                    saveNewMonkOrders();
                });
                row.addEventListener('dragover', (e) => {
                    e.preventDefault();
                    if (draggedRow && draggedRow !== row) {
                        const tbody = document.getElementById('monk-table-body');
                        const rect = row.getBoundingClientRect();
                        const next = (e.clientY - rect.top) > (rect.height / 2);
                        if (next) tbody.insertBefore(draggedRow, row.nextSibling);
                        else tbody.insertBefore(draggedRow, row);
                    }
                });
            });
        }

async function saveNewMonkOrders() {
            const rows = document.querySelectorAll('#monk-table-body .draggable-row');
            const updates = {};
            rows.forEach((row, index) => {
                const key = row.getAttribute('data-key');
                updates[`${key}/order`] = index + 1;
            });
            try {
                await database.ref('monks').update(updates);
                showToast("Đã lưu thứ tự sắp xếp Chư Tăng Ni!");
                loadMonks();
            } catch (err) {
                console.error("Lỗi lưu thứ tự:", err);
            }
        }

function openMonkModal() {
            if (monkSaving) return;
            ++monkPhotoRequest;
            monkPhotoFile = null;
            monkCropChanged = false;
            monkFileInvalid = false;
            topcvImage = null;
            isDraggingCrop = false;
            setMonkReading(false);
            document.getElementById('monk-modal-title').textContent = "Thêm thành viên";
            document.getElementById('monk-form').reset();
            document.getElementById('monk-key').value = '';
            document.getElementById('monk-original-image').value = '';
            bioComposer.reset('');bioPanel(false);
            document.getElementById('topcv-crop-canvas').width = 220;
            document.getElementById('topcv-preview-canvas').width = MONK_CROP_SIZE;
            document.getElementById('zoom-value-label').textContent = '100%';
            showMonkPhotoLink('');
            monkPhotoStatus('Chưa chọn ảnh. Bấm Tải ảnh gốc để chọn ảnh đại diện.');
            document.getElementById('modal-monk').classList.remove('hidden');
        }

function closeMonkModal() {
            if (monkSaving) return;
            ++monkPhotoRequest;
            monkPhotoFile = null;
            topcvImage = null;
            document.getElementById('modal-monk').classList.add('hidden');
        }

async function editMonk(key) {
            const item = monksData[key];
            if (!item || monkSaving) return;
            openMonkModal();
            document.getElementById('monk-modal-title').textContent = "Chỉnh sửa hồ sơ";
            document.getElementById('monk-key').value = key;
            document.getElementById('monk-name').value = item.name || '';
            document.getElementById('monk-role').value = item.role || '';
            document.getElementById('monk-halap').value = item.halap || '';
            bioComposer.reset(item.bio||'');
            const urls = getMonkPhotoSources(item);
            if (!urls.length) return;
            const request = monkPhotoRequest;
            showMonkPhotoLink(urls[0]);
            setMonkReading(true);
            monkPhotoStatus('Đang mở ảnh đã lưu…');
            for (const url of urls) {
                let img;
                try { img = await loadMonkPhoto(url); }
                catch {
                    if (request !== monkPhotoRequest) return;
                    continue;
                }
                if (request !== monkPhotoRequest) return;
                topcvImage = img;
                document.getElementById('monk-original-image').value = url;
                showMonkPhotoLink(url);
                setMonkCrop(url === item.original_image || !item.original_image ? item : {});
                monkCropChanged = false;
                setMonkReading(false);
                monkPhotoStatus(url === urls[0] ? 'Đã mở ảnh. Có thể căn lại khung và lưu mà không cần tải ảnh lên lần nữa.' :
                    'Không mở được ảnh gốc. Đang dùng ảnh đại diện dự phòng.', url !== urls[0]);
                return;
            }
            setMonkReading(false);
            monkPhotoStatus('Không mở được ảnh đã lưu. Kiểm tra đường dẫn hoặc bấm Tải ảnh gốc để thay ảnh.', true);
        }

async function saveMonk(e) {
            e.preventDefault();
            if (monkSaving || monkReading || monkFileInvalid) return;
            const key = document.getElementById('monk-key').value;
            const form = document.getElementById('monk-form');
            const payload = {
                name: document.getElementById('monk-name').value.trim(),
                role: document.getElementById('monk-role').value.trim(),
                halap: document.getElementById('monk-halap').value.trim(),
                bio: writer.clean(document.getElementById('monk-bio-editor').innerHTML).trim()
            };

            monkSaving = true;
            form.inert = true;
            const button = form.querySelector('[type="submit"]');
            button.disabled = true;
            button.textContent = 'Đang lưu…';
            let stage = 'lưu dữ liệu vào Firebase';
            try {
                const original = document.getElementById('monk-original-image');
                if (monkPhotoFile) {
                    stage = 'tải ảnh lên ImageKit';
                    monkPhotoStatus('Đang tải ảnh lên ImageKit…');
                    original.value = await uploadToImageKit(monkPhotoFile);
                    monkPhotoFile = null; // Nếu Firebase lỗi, lần thử sau dùng lại URL này.
                    showMonkPhotoLink(original.value);
                }
                if (!key || monkCropChanged) {
                    if (topcvImage && !original.value) throw new Error('Chưa có đường dẫn ảnh. Hãy chọn lại ảnh.');
                    const previous = key ? monksData[key] : null;
                    if (!previous || original.value !== (previous.original_image || previous.avatar || '')) {
                        payload.original_image = original.value;
                        payload.avatar = original.value;
                    }
                    if (topcvImage) {
                        payload.crop_scale = topcvScale;
                        payload.crop_offsetX = topcvOffsetX;
                        payload.crop_offsetY = topcvOffsetY;
                    }
                }
                stage = 'lưu dữ liệu vào Firebase';
                monkPhotoStatus('Đang lưu thông tin thành viên…');
                if (key) {
                    // Giữ nguyên các trường ảnh cũ nếu chỉ sửa thông tin bằng chữ.
                    await database.ref(`monks/${key}`).update(payload);
                } else {
                    payload.order = Object.keys(monksData).length + 1;
                    await database.ref('monks').push(payload);
                }
            } catch (err) {
                const message = 'Chưa lưu thành viên. Lỗi ' + stage + ': ' + err.message;
                monkPhotoStatus(message, true);
                showToast(message, true);
                return;
            } finally {
                monkSaving = false;
                form.inert = false;
                button.disabled = false;
                button.textContent = 'Lưu thông tin';
            }
            closeMonkModal();
            showToast(key ? "Cập nhật thông tin thành viên thành công!" : "Thêm thành viên mới thành công!");
            await loadMonks();
        }

async function deleteMonk(key) {
            if (await promptConfirm("Xóa thành viên này khỏi danh sách Chư Tăng Ni?")) {
                await database.ref(`monks/${key}`).remove();
                showToast("Đã xóa thành viên!");
                loadMonks();
            }
        }
