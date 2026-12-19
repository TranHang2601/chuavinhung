/* Chùa Vĩnh Hưng • Quản trị gioi-thieu • Các hàm dùng chung dữ liệu và quyền trong he-thong.js. */
function switchSubTabAbout(subTabName) {
            document.querySelectorAll('[id^="subtab-pane-"]').forEach(pane => pane.classList.add('hidden'));
            document.querySelectorAll('.subtab-btn').forEach(btn => btn.classList.remove('active'));
            document.getElementById(`subtab-pane-${subTabName}`).classList.remove('hidden');
            document.getElementById(`subtab-btn-${subTabName}`).classList.add('active');
        }

// Đọc nội dung Giới thiệu từ about_config và dựng từng thẻ mốc.
async function loadAboutConfigData() {
            try {
                const snapshot = await database.ref('about_config').once('value');
                let config = snapshot.val();
                if (!config) {
                    config = {
                        hero_title: "Hành Trình Về Miền Tịnh Lạc",
                        hero_subtitle: "Nơi tâm hồn lắng đọng giữa không gian ấm áp, thanh tịnh.",
                        quote_text: "Tâm tịnh thì cảnh tịnh, lòng yên thì đời an.",
                        quote_author: "Trưởng Lão Hòa Thượng Viện Chủ",
                        stages: [
                            { badge: "Giai Đoạn Khởi Khởi (1985)", subtitle: "Từ Ngôi Am Lá Sơ Sài Đến Đạo Tràng", desc: "Chùa Vĩnh Hưng được thành lập..." },
                            { badge: "Giai Đoạn Trùng Tu (2005)", subtitle: "Xây Dựng Ngôi Chánh Điện Trang Nghiêm", desc: "Với không gian kiến trúc hài hòa..." }
                        ],
                        architecture_items: []
                    };
                    if(currentAdminRole!=='viewer')await database.ref('about_config').set(config);
                }

                document.getElementById('about-hero-title').value = config.hero_title || '';
                document.getElementById('about-hero-subtitle').value = config.hero_subtitle || '';
                document.getElementById('about-quote-author').value = config.quote_author || '';
                document.getElementById('about-quote-text').value = config.quote_text || '';

                const container = document.getElementById('history-stages-container');
                container.innerHTML = '';
                if (config.stages && Array.isArray(config.stages)) {
                    config.stages.forEach(st => addHistoryStageItem(st));
                } else {
                    addHistoryStageItem();
                }

                if(config.arch_badge) document.getElementById('about-arch-badge').value = config.arch_badge || '';
                if(config.arch_title) document.getElementById('about-arch-title').value = config.arch_title || '';
                archComposer.reset(config.arch_desc||'');

                const archContainer = document.getElementById('architecture-items-container');
                archContainer.innerHTML = '';
                if (config.architecture_items && Array.isArray(config.architecture_items)) {
                    config.architecture_items.forEach(item => addArchItemRow(item));
                }
            } catch (err) {
                console.error("Lỗi tải cấu hình:", err);
            }
        }

function addArchItemRow(data = {}) {
            const container = document.getElementById('architecture-items-container');
            if (!container) return;
            const imgUrl = data.url || data.image || '';
            const div = document.createElement('div');
            div.className = "w-full aspect-square rounded-2xl overflow-hidden border-2 border-slate-200 bg-white relative group cursor-grab active:cursor-grabbing shadow-sm transition hover:shadow-md hover:border-amber-400 arch-item-card";
            div.draggable = true;

            div.addEventListener('dragstart', (e) => {
                e.dataTransfer.setData('text/plain', imgUrl);
                div.classList.add('opacity-40', 'border-dashed', 'border-rose-500');
                window.draggedArchCard = div;
            });

            div.addEventListener('dragend', () => {
                div.classList.remove('opacity-40', 'border-dashed', 'border-rose-500');
                window.draggedArchCard = null;
                document.querySelectorAll('.arch-item-card').forEach(c => c.classList.remove('border-t-4', 'border-amber-600'));
            });

            div.addEventListener('dragover', (e) => {
                e.preventDefault();
                if (window.draggedArchCard && window.draggedArchCard !== div) {
                    div.classList.add('border-t-4', 'border-amber-600');
                }
            });

            div.addEventListener('dragleave', () => {
                div.classList.remove('border-t-4', 'border-amber-600');
            });

            div.addEventListener('drop', (e) => {
                e.preventDefault();
                div.classList.remove('border-t-4', 'border-amber-600');
                if (window.draggedArchCard && window.draggedArchCard !== div) {
                    const rect = div.getBoundingClientRect();
                    const next = (e.clientX - rect.left) > (rect.width / 2);
                    if (next) {
                        container.insertBefore(window.draggedArchCard, div.nextSibling);
                    } else {
                        container.insertBefore(window.draggedArchCard, div);
                    }
                }
            });

            div.innerHTML = `
                <input type="hidden" class="arch-item-url" value="${regEsc(imgUrl)}">
                <img src="${regEsc(imgUrl || 'https://placehold.co/150x150/f1f5f9/64748b?text=Image')}" alt="Thắng cảnh" class="w-full h-full object-cover" onerror="this.src='https://placehold.co/150x150/f1f5f9/64748b?text=Image'">
                <button type="button" onclick="this.closest('.arch-item-card').remove()" class="absolute top-2 right-2 w-7 h-7 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center text-[10px] shadow-md transition opacity-90 hover:opacity-100 z-10" title="Xóa ảnh"><i class="fa-solid fa-xmark"></i></button>
            `;
            container.appendChild(div);
        }

function triggerArchBatchUpload() {
            document.getElementById('arch-batch-file-input').click();
        }

async function handleArchBatchUpload(event) {
            const files = event.target.files;
            if (!files || files.length === 0) return;
            showToast(`Đang nén và tải lên ${files.length} ảnh kiến trúc...`);
            await uploadImageKitBatch(files, url => addArchItemRow({ url }),
                "Tải và thêm ảnh vào bộ sưu tập kiến trúc thành công!");
            event.target.value = '';
        }

function addHistoryStageItem(data = {}) {
            const container = document.getElementById('history-stages-container');
            if (!container) return;

            let cleanDesc = data.desc || '';

            // Dùng details để thu gọn mà vẫn giữ nguyên nội dung chưa lưu của từng mốc.
            const div = document.createElement('details');
            div.className='history-stage-item';
            div.open=!container.children.length || !arguments.length;
            div.innerHTML = `
              <summary></summary>
              <div class="gt-stage space-y-4">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label class="block font-bold text-slate-800 text-xs uppercase mb-1.5">Tên mốc và năm</label>
                        <input type="text" class="stage-badge-input w-full px-4 sm:px-5 py-3 sm:py-3.5 border border-slate-300 rounded-xl outline-none bg-white font-semibold text-sm text-slate-900 shadow-inner" value="${regEsc(data.badge || '')}">
                    </div>
                    <div>
                        <label class="block font-bold text-slate-800 text-xs uppercase mb-1.5">Tiêu đề giai đoạn</label>
                        <input type="text" class="stage-subtitle-input w-full px-4 sm:px-5 py-3 sm:py-3.5 border border-slate-300 rounded-xl outline-none bg-white font-semibold text-sm text-slate-900 shadow-inner" value="${regEsc(data.subtitle || '')}">
                    </div>
                </div>
<div class="vh-compose">
 <div class="vh-comp-head"><strong>Nội dung giai đoạn</strong><button type="button" class="vh-review"><i class="fa-regular fa-eye"></i> Xem trước</button></div>
 <div class="vh-scroll">
 <div class="vh-tools" role="toolbar" aria-label="Định dạng Nội dung giai đoạn"></div>
 <div  class="w-prose vh-write stage-desc-editor" contenteditable="true" role="textbox" aria-label="Nội dung giai đoạn" aria-multiline="true"></div>
 </div>
 <div class="vh-meter"></div></div>
                <button type="button" class="gt-remove">Xóa mốc</button>
              </div>`;
            const badge=div.querySelector('.stage-badge-input');
            const title=div.querySelector('.stage-subtitle-input');
            const refresh=()=>{div.querySelector('summary').textContent=[badge.value.trim(),title.value.trim()].filter(Boolean).join(' · ')||'Mốc mới'};
            badge.addEventListener('input',refresh);
            title.addEventListener('input',refresh);
            refresh();
            div.querySelector('.gt-remove').onclick=()=>{
                if(confirm('Bỏ mốc này? Thay đổi sẽ có hiệu lực khi lưu lịch sử.')) div.remove();
            };
            container.appendChild(div);
            attachComposer(div.querySelector('.stage-desc-editor'),cleanDesc);
            if(!arguments.length) badge.focus();
        }

// Thu thập cả các mốc đang đóng. Chỉ ghi khi người dùng nhấn lưu.
async function saveAboutHistory(e) {
            e.preventDefault();
            if(currentAdminRole==='viewer')return showToast('Bạn chỉ có quyền xem.',true);
            try {
                const snapshot = await database.ref('about_config').once('value');
                let config = snapshot.val() || {};

                config.hero_title = document.getElementById('about-hero-title').value.trim();
                config.hero_subtitle = document.getElementById('about-hero-subtitle').value.trim();
                config.quote_author = document.getElementById('about-quote-author').value.trim();
                config.quote_text = document.getElementById('about-quote-text').value.trim();

                const stageItems = document.querySelectorAll('.history-stage-item');
                const stages = [];
                stageItems.forEach(item => {
                    const badge = item.querySelector('.stage-badge-input').value.trim();
                    const subtitle = item.querySelector('.stage-subtitle-input').value.trim();
                    const desc = writer.clean(item.querySelector('.stage-desc-editor').innerHTML).trim();
                    stages.push({ badge, subtitle, desc });
                });
                config.stages = stages;

                if(currentAdminRole!=='viewer')await database.ref('about_config').set(config);
                showToast("Đã lưu danh sách các giai đoạn lịch sử thành công!");
            } catch (err) {
                showToast("Lỗi khi lưu: " + err.message, true);
            }
        }

// Lưu thứ tự ảnh theo vị trí trên màn hình.
async function saveAboutArchitecture(e) {
            e.preventDefault();
            if(currentAdminRole==='viewer')return showToast('Bạn chỉ có quyền xem.',true);
            try {
                const snapshot = await database.ref('about_config').once('value');
                let config = snapshot.val() || {};

                config.arch_badge = document.getElementById('about-arch-badge').value.trim();
                config.arch_title = document.getElementById('about-arch-title').value.trim();
                config.arch_desc = writer.clean(document.getElementById('about-arch-desc').innerHTML).trim();

                const cards = document.querySelectorAll('.arch-item-card');
                const archItems = [];
                cards.forEach(card => {
                    const url = card.querySelector('.arch-item-url').value.trim();
                    if (url) archItems.push({ title: '', url });
                });
                config.architecture_items = archItems;

                if(currentAdminRole!=='viewer')await database.ref('about_config').set(config);
                showToast("Đã lưu bộ sưu tập Kiến trúc & Không gian thành công!");
            } catch (err) {
                showToast("Lỗi: " + err.message, true);
            }
        }
