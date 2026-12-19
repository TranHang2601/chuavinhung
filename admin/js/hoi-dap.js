/* Chùa Vĩnh Hưng • Quản trị hoi-dap • Các hàm dùng chung dữ liệu và quyền trong he-thong.js. */
async function loadQA() {
            try {
                database.ref('questions').on('value', (snapshot) => {
                    qaData = snapshot.val() || {};
                    let pendingCount = 0;
                    Object.keys(qaData).forEach(k => {
                        const item = qaData[k];
                        const hasAnswer = item.answer && item.answer.trim() !== '';
                        const isApproved = item.approved === true || item.approved === 'true';
                        if (!hasAnswer || !isApproved) pendingCount++;
                    });
                    const statEl = document.getElementById('stat-pending-qa');
                    if (statEl) statEl.textContent = pendingCount;
                    renderQATable();
                });
            } catch (err) {
                console.error("Lỗi tải hỏi đáp:", err);
            }
        }

function changeQAPerPage(val) { qaPerPage = parseInt(val); currentQAPage = 1; renderQATable(); }

function changeQAFilterStatus(val) { currentQAPage = 1; renderQATable(); }

function changeQAPage(page) { currentQAPage = page; renderQATable(); }

function renderQATable() {
            const tbody = document.getElementById('qa-table-body');
            const countInfo = document.getElementById('qa-count-info');
            const paginationContainer = document.getElementById('qa-pagination-container');
            const filterStatus = document.getElementById('qa-filter-status').value;
            if (!tbody) return;
            tbody.innerHTML = '';

            const keys = Object.keys(qaData).sort((a, b) => (qaData[b].created_at || 0) - (qaData[a].created_at || 0));
            const filteredKeys = keys.filter(key => {
                const q = qaData[key];
                if (!dsMatch('qa',q.name,q.question,q.answer,q.category)) return false;
                const item = qaData[key];
                const hasAnswer = item.answer && item.answer.trim() !== '';
                const isApproved = item.approved === true || item.approved === 'true';
                if (filterStatus === 'pending') return !hasAnswer || !isApproved;
                if (filterStatus === 'answered') return hasAnswer && isApproved;
                return true;
            });

            const totalQA = filteredKeys.length;
            if (totalQA === 0) {
                tbody.innerHTML = `<tr><td colspan="6" class="py-8 text-center text-slate-400">Không có câu hỏi phù hợp.</td></tr>`;
                if (countInfo) countInfo.textContent = "Hiển thị 0 / 0 câu hỏi";
                if (paginationContainer) paginationContainer.innerHTML = '';
                return;
            }

            const totalPages = Math.ceil(totalQA / qaPerPage);
            if (currentQAPage > totalPages) currentQAPage = totalPages;
            if (currentQAPage < 1) currentQAPage = 1;

            const startIndex = (currentQAPage - 1) * qaPerPage;
            const endIndex = Math.min(startIndex + qaPerPage, totalQA);
            const paginatedKeys = filteredKeys.slice(startIndex, endIndex);

            if (countInfo) countInfo.textContent = `${startIndex + 1}–${endIndex} / ${totalQA} câu hỏi`;

            let html = '';
            paginatedKeys.forEach((key, index) => {
                const item = qaData[key];
                const actualIndex = startIndex + index + 1;
                const hasAnswer = item.answer && item.answer.trim() !== '';
                const isApproved = item.approved === true || item.approved === 'true';

                let statusBadge = '';
                if (!hasAnswer) {
                    statusBadge = `<span class="px-3 py-1.5 bg-amber-100 text-amber-800 rounded-xl font-bold text-xs shadow-sm inline-block">Chờ trả lời</span>`;
                } else if (!isApproved) {
                    statusBadge = `<span class="px-3 py-1.5 bg-rose-100 text-rose-700 rounded-xl font-bold text-xs shadow-sm inline-block">Chờ duyệt</span>`;
                } else {
                    statusBadge = `<span class="px-3 py-1.5 bg-emerald-100 text-emerald-800 rounded-xl font-bold text-xs shadow-sm inline-block">Công khai</span>`;
                }

                html += `
                    <tr class="hover:bg-slate-50/85 transition border-b border-slate-100">
                        <td class="py-4 px-4 text-center font-mono text-slate-400 text-xs">${actualIndex}</td>
                        <td class="py-4 px-4 font-bold text-slate-900">${regEsc(item.name || 'Phật tử ẩn danh')}</td>
                        <td class="py-4 px-4 text-center">
                            <span class="px-2.5 py-1 bg-amber-50 text-amber-800 border border-amber-200 rounded-lg text-xs font-bold inline-block">
                                ${regEsc(item.category || 'Giáo lý Phật Pháp')}
                            </span>
                        </td>
                        <td class="py-4 px-4 font-medium text-slate-800">${regEsc(item.question || '')}</td>
                        <td class="py-4 px-4 text-center">${statusBadge}</td>
                        <td class="py-4 px-4 text-center">
                            <div class="inline-flex items-center justify-center gap-2">
                                <button onclick="openAnswerModal('${encodeURIComponent(key).replace(/'/g,'%27')}')" class="px-3.5 py-2 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-xl text-xs font-bold transition shadow-sm inline-flex items-center gap-1.5 whitespace-nowrap"><i class="fa-solid fa-pen-to-square"></i> ${hasAnswer ? 'Sửa' : 'Trả lời'}</button>
                                <button onclick="deleteQA('${encodeURIComponent(key).replace(/'/g,'%27')}')" class="px-3.5 py-2 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-xl text-xs font-bold transition shadow-sm inline-flex items-center gap-1.5 whitespace-nowrap"><i class="fa-solid fa-trash"></i> Xóa</button>
                            </div>
                        </td>
                    </tr>
                `;
            });
            tbody.innerHTML = html;

            if (paginationContainer && totalPages > 1) {
                let pagHtml = `<div class="text-xs text-slate-500 font-medium">Trang ${currentQAPage} / ${totalPages}</div>`;
                pagHtml += `<div class="flex items-center gap-1.5">`;
                pagHtml += `<button onclick="changeQAPage(${currentQAPage - 1})" ${currentQAPage === 1 ? 'disabled class="px-3.5 py-2 bg-slate-100 text-slate-300 rounded-xl text-xs font-bold cursor-not-allowed"' : 'class="px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold transition shadow-xs"'}>Trước</button>`;
                pagHtml += `<button onclick="changeQAPage(${currentQAPage + 1})" ${currentQAPage === totalPages ? 'disabled class="px-3.5 py-2 bg-slate-100 text-slate-300 rounded-xl text-xs font-bold cursor-not-allowed"' : 'class="px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold transition shadow-xs"'}>Tiếp</button>`;
                pagHtml += `</div>`;
                paginationContainer.innerHTML = pagHtml;
            } else if (paginationContainer) {
                paginationContainer.innerHTML = '';
            }
        }

function openAnswerModal(key) {
            const item = qaData[key];
            if (!item) return;
            document.getElementById('answer-qa-key').value = key;
            document.getElementById('qa-modal-author').textContent = item.name || 'Phật tử ẩn danh';
            document.getElementById('qa-modal-category').value = item.category || 'Giáo lý Phật Pháp';
            document.getElementById('qa-modal-question-input').value = item.question || '';
            const raw=String(item.answer||'');
            const rich=raw.match(/^<div data-vh-answer="1">([\s\S]*)<\/div>$/);
            const input=document.getElementById('qa-modal-answer-text');
            input.value=raw;
            if(rich){
                const t=document.createElement('template');
                t.innerHTML=rich[1];
                const root=t.content;
                root.querySelectorAll('script,style').forEach(el=>el.remove());
                for(const el of root.querySelectorAll('img,iframe,a')){
                    const url=el.getAttribute('data-img-preview')||el.getAttribute('href')||el.getAttribute('src')||'';
                    const label=el.getAttribute('data-caption')||el.getAttribute('alt')||el.textContent.trim();
                    el.replaceWith(label&&url&&label!==url?label+' ('+url+')':label||url);
                }
                root.querySelectorAll('br').forEach(el=>el.replaceWith('\n'));
                root.querySelectorAll('p,div,h1,h2,h3,li,blockquote,figure,tr,pre').forEach(el=>{el.before('\n');el.after('\n')});
                input.value=root.textContent.replace(/\u00a0/g,' ').replace(/\n{3,}/g,'\n\n').trim();
            }
            input.defaultValue=input.value;
            input.scrollTop=0;
            document.getElementById('qa-context').open=true;
            document.querySelector('.qa-work').scrollTop=0;
            document.getElementById('qa-modal-approve').checked = item.approved === true || item.approved === 'true' || false;
            document.getElementById('modal-answer-qa').classList.remove('hidden');
        }

function closeAnswerModal() {
            document.getElementById('modal-answer-qa').classList.add('hidden');
        }

async function saveAnswerQA(e) {
            e.preventDefault();
            const key = document.getElementById('answer-qa-key').value;
            const updatedQuestion = document.getElementById('qa-modal-question-input').value.trim();
            const updatedCategory = document.getElementById('qa-modal-category').value;
            const ed=document.getElementById('qa-modal-answer-text');
            if(!updatedQuestion){document.getElementById('qa-context').open=true;showToast('Vui lòng nhập câu hỏi.',true);return}
            if(!ed.value.replace(/[\s\u200b-\u200d\ufeff]/g,'')){
                ed.focus();showToast('Vui lòng nhập lời giải đáp.',true);return
            }
            const answer=ed.value.trim();
            const approved = document.getElementById('qa-modal-approve').checked;
            if (!key) return;
            try {
                await database.ref(`questions/${key}`).update({
                    question: updatedQuestion,
                    category: updatedCategory,
                    ...(ed.value===ed.defaultValue?{}:{answer}),
                    approved: approved
                });
                closeAnswerModal();
                showToast("Đã cập nhật câu hỏi, tag và câu trả lời thành công!");
            } catch (err) {
                showToast("Lỗi khi lưu: " + err.message, true);
            }
        }

async function deleteQA(key) {
            if (await promptConfirm("Bạn có chắc chắn muốn xóa câu hỏi này?")) {
                await database.ref(`questions/${key}`).remove();
                showToast("Đã xóa câu hỏi!");
            }
        }
