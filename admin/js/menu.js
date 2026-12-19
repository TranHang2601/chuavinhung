/* Chùa Vĩnh Hưng • Quản trị menu • Các hàm dùng chung dữ liệu và quyền trong he-thong.js. */
async function loadMenu() {
            try {
                const snapshot = await database.ref('menu').once('value');
                menuData = snapshot.val() || {};
                renderMenuTable();
            } catch (err) { console.error("Lỗi tải menu:", err); }
        }

function orderedMenuKeys() {
            return Object.keys(menuData).sort((a, b) => (menuData[a].order ?? 99) - (menuData[b].order ?? 99));
        }

function renderMenuTable() {
            const tbody = document.getElementById('menu-table-body');
            if (!tbody) return;
            const keys = orderedMenuKeys();
            if (keys.length === 0) {
                tbody.innerHTML = '<tr><td colspan="6" class="py-8 text-center text-slate-400">Chưa có mục menu nào.</td></tr>';
                return;
            }
            const fragment = document.createDocumentFragment();
            const svg = id => `<svg class="vh-ico" aria-hidden="true" focusable="false" viewBox="0 0 24 24"><use href="#vh-i-${id}"></use></svg>`;
            keys.forEach((key, index) => {
                const item = menuData[key];
                const hidden = item.hidden === true;
                const row = document.createElement('tr');
                row.dataset.key = key;
                row.className = 'draggable-row hover:bg-slate-50/80 transition border-b border-slate-100';
                row.innerHTML = `
                    <td class="vh-menu-grip py-3.5 px-4 text-center text-slate-400"><i class="fa-solid fa-grip-vertical"></i></td>
                    <td class="vh-menu-title py-3.5 px-4 font-bold text-slate-900"></td>
                    <td class="vh-menu-path py-3.5 px-4 font-mono text-xs text-slate-600"></td>
                    <td class="vh-menu-order py-3.5 px-4 text-center font-bold text-slate-700">
                        <span class="vh-order-number"></span>
                        <div class="vh-menu-order-buttons">
                            <button type="button" data-move="-1">${svg('up')}</button>
                            <button type="button" data-move="1">${svg('down')}</button>
                        </div>
                    </td>
                    <td class="vh-menu-visibility py-3.5 px-4 text-center">
                        <button type="button" class="vh-menu-status" aria-pressed="${!hidden}">
                            ${hidden ? svg('eyeoff') + 'Đang ẩn' : svg('eye') + 'Hiển thị'}
                        </button>
                    </td>
                    <td class="vh-menu-actions py-3.5 px-4 text-center">
                        <div class="vh-row-actions">
                            <button type="button" class="vh-menu-edit">${svg('edit')}Sửa</button>
                            <button type="button" class="vh-menu-delete">${svg('delete')}Xóa</button>
                        </div>
                    </td>`;
                const title = item.title || 'Chưa đặt tên';
                row.querySelector('.vh-menu-title').textContent = title;
                row.querySelector('.vh-menu-path').textContent = item.url || '';
                row.querySelector('.vh-order-number').textContent = item.order ?? index + 1;
                const bind = (selector, label, action) => {
                    const el = row.querySelector(selector);
                    el.setAttribute('aria-label', label + ' ' + title);
                    el.addEventListener('click', () => {
                        if (editable('menu') && !menuMoving) action(key);
                    });
                };
                bind('.vh-menu-status', 'Hiển thị trên website mục', toggleHideMenu);
                bind('.vh-menu-edit', 'Sửa mục', editMenu);
                bind('.vh-menu-delete', 'Xóa mục', deleteMenu);
                row.querySelectorAll('[data-move]').forEach(button => {
                    const delta = Number(button.dataset.move);
                    button.setAttribute('aria-label', 'Chuyển ' + title + (delta < 0 ? ' lên trên' : ' xuống dưới'));
                    button.disabled = index + delta < 0 || index + delta >= keys.length;
                    button.addEventListener('click', () => moveMenuItem(key, delta));
                });
                fragment.appendChild(row);
            });
            tbody.replaceChildren(fragment);
            setupDragAndDrop('menu-table-body', 'menu');
        }

async function moveMenuItem(key, delta) {
            if (!editable('menu') || menuMoving) return;
            const keys = orderedMenuKeys();
            const from = keys.indexOf(key), to = from + delta;
            if (from < 0 || to < 0 || to >= keys.length) return;
            [keys[from], keys[to]] = [keys[to], keys[from]];
            const updates = {};
            keys.forEach((id, i) => {
                if (menuData[id].order !== i + 1) updates[id + '/order'] = i + 1;
            });
            const table = document.getElementById('menu-table-body');
            menuMoving = true;
            table.setAttribute('aria-busy', 'true');
            try {
                await database.ref('menu').update(updates);
                keys.forEach((id, i) => { if (menuData[id]) menuData[id].order = i + 1; });
                renderMenuTable();
                const row = [...table.rows].find(item => item.dataset.key === key);
                if (row && !desktopNav.matches && row.offsetHeight) {
                    const button = row.querySelector('[data-move="' + delta + '"]');
                    (button.disabled ? row.querySelector('[data-move]:not(:disabled)') : button)?.focus({ preventScroll: true });
                    row.scrollIntoView({ block: 'nearest' });
                }
                showToast('Đã chuyển mục đến vị trí ' + (to + 1) + '.');
            } catch {
                showToast('Chưa lưu được thứ tự. Hãy kiểm tra kết nối và thử lại.', true);
            } finally {
                menuMoving = false;
                table.removeAttribute('aria-busy');
            }
        }

function openMenuModal() {
            document.getElementById('menu-modal-title').textContent = "Thêm Mục Menu Mới";
            document.getElementById('menu-key').value = '';
            document.getElementById('menu-title').value = '';
            document.getElementById('menu-url').value = '';
            document.getElementById('menu-order').value = Object.keys(menuData).length + 1;
            document.getElementById('modal-menu').classList.remove('hidden');
        }

function closeMenuModal() { document.getElementById('modal-menu').classList.add('hidden'); }

function editMenu(key) {
            const item = menuData[key];
            if (!item) return;
            document.getElementById('menu-modal-title').textContent = "Chỉnh Sửa Mục Menu";
            document.getElementById('menu-key').value = key;
            document.getElementById('menu-title').value = item.title || '';
            document.getElementById('menu-url').value = item.url || '';
            document.getElementById('menu-order').value = item.order || 1;
            document.getElementById('modal-menu').classList.remove('hidden');
        }

async function saveMenu(e) {
            e.preventDefault();
            const key = document.getElementById('menu-key').value;
            const title = document.getElementById('menu-title').value.trim();
            const url = document.getElementById('menu-url').value.trim();
            const order = parseInt(document.getElementById('menu-order').value) || 1;

            try {
                if (key) {
                    await database.ref(`menu/${key}`).update({ title, url, order });
                    showToast("Cập nhật menu thành công!");
                } else {
                    await database.ref('menu').push({ title, url, order, hidden: false });
                    showToast("Thêm mục menu mới thành công!");
                }
                closeMenuModal();
                loadMenu();
            } catch (err) {
                showToast("Lỗi: " + err.message, true);
            }
        }

async function toggleHideMenu(key) {
            const currentHidden = menuData[key]?.hidden || false;
            try {
                await database.ref(`menu/${key}/hidden`).set(!currentHidden);
                showToast(!currentHidden ? "Đã ẩn mục menu" : "Đã hiện mục menu");
                loadMenu();
            } catch (err) {
                showToast("Lỗi: " + err.message, true);
            }
        }

async function deleteMenu(key) {
            const ok = await promptConfirm("Bạn có chắc chắn muốn xóa mục menu này?");
            if (ok) {
                try {
                    await database.ref(`menu/${key}`).remove();
                    showToast("Đã xóa mục menu!");
                    loadMenu();
                } catch (err) {
                    showToast("Lỗi: " + err.message, true);
                }
            }
        }

function setupDragAndDrop(tbodyId, firebaseNode) {
            const tbody = document.getElementById(tbodyId);
            if (!tbody) return;
            let draggedRow = null;

            tbody.querySelectorAll('tr.draggable-row').forEach(row => {
                row.draggable = desktopNav.matches;
                row.addEventListener('dragstart', e => {
                    if (!desktopNav.matches || menuMoving || !editable('menu')) { e.preventDefault(); return; }
                    draggedRow = row;
                    row.classList.add('dragging');
                });
                row.addEventListener('dragend', async () => {
                    if (draggedRow !== row) return;
                    row.classList.remove('dragging');
                    tbody.querySelectorAll('tr').forEach(r => r.classList.remove('drag-over'));
                    draggedRow = null;

                    const rows = tbody.querySelectorAll('tr.draggable-row');
                    const updates = {};
                    rows.forEach((r, idx) => {
                        const k = r.getAttribute('data-key');
                        if (k) updates[`${k}/order`] = idx + 1;
                    });
                    await database.ref(firebaseNode).update(updates);
                    showToast("Đã cập nhật thứ tự!");
                    if (firebaseNode === 'monks') loadMonks();
                    if (firebaseNode === 'menu') loadMenu();
                });
                row.addEventListener('dragover', (e) => {
                    e.preventDefault();
                    if (draggedRow && draggedRow !== row) {
                        row.classList.add('drag-over');
                    }
                });
                row.addEventListener('dragleave', () => {
                    row.classList.remove('drag-over');
                });
                row.addEventListener('drop', (e) => {
                    e.preventDefault();
                    row.classList.remove('drag-over');
                    if (draggedRow && draggedRow !== row) {
                        const rect = row.getBoundingClientRect();
                        const next = (e.clientY - rect.top) > (rect.height / 2);
                        tbody.insertBefore(draggedRow, next ? row.nextSibling : row);
                    }
                });
            });
        }
