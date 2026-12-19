// Bộ lọc tại máy, chỉ dùng danh sách đã tải theo quyền của tài khoản.
let dsTag = '';
function dsText(value) {
  return String(value ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').trim();
}
function dsMatch(tab, ...values) {
  const query = dsText(document.getElementById(tab + '-search').value);
  return !query || dsText(values.join(' ')).includes(query);
}
function dsVisible(tab, item) {
  const mode = document.getElementById(tab + '-visibility').value;
  return !mode || (mode === 'hide') === (item.hidden === true);
}
function dsSearch(tab) {
  if (tab === 'news') { currentNewsPage = 1; return renderNewsTable(); }
  if (tab === 'video') { currentVideoPage = 1; return renderVideoTable(); }
  if (tab === 'qa') { currentQAPage = 1; return renderQATable(); }
  // Giữ nguyên mọi dòng để khi xóa từ khóa không mất thứ tự hồ sơ.
  const rows = document.querySelectorAll('#monk-table-body tr[data-key]');
  const filtered = !!document.getElementById('monk-search').value.trim();
  let count = 0;
  for (const row of rows) {
    const m = monksData[row.dataset.key];
    row.hidden = !dsMatch('monk',m.name,m.halap,m.role);
    row.draggable = !filtered && currentAdminRole !== 'viewer';
    if (!row.hidden) count++;
  }
  document.getElementById('monk-count-info').textContent = count + ' / ' + rows.length + ' hồ sơ';
  document.getElementById('ds-no-monk').hidden = !rows.length || count > 0;
}

// Số trên thẻ tính toàn bộ kho tin. Tìm kiếm và trạng thái lọc tiếp trong thẻ đã chọn.
function renderTagStatistics() {
  const box = document.getElementById('tag-stats-pills');
  const names = new Map([['','Tất cả'],['tin-tuc','Tin tức chung']]);
  for (const [id,t] of Object.entries(tagsData)) names.set(t.slug || id,t.name || id);
  const items = Object.values(newsData);
  const counts = new Map([['',items.length]]);
  for (const item of items) {
    const id = item.tag || 'tin-tuc';
    if (!names.has(id)) names.set(id,getDisplayTagName(item));
    counts.set(id, (counts.get(id) || 0) + 1);
  }
  if (!names.has(dsTag)) dsTag = '';
  box.replaceChildren();
  for (const [id,name] of names) {
    const el = document.createElement('button');
    el.type = 'button';
    el.setAttribute('aria-pressed',String(dsTag === id));
    el.textContent = name + ' · ' + (counts.get(id) || 0);
    const color = getTagStyleObject(name);
    if (id) Object.assign(el.style,{backgroundColor:color.bg,color:color.text,borderColor:color.border});
    el.onclick = () => {
      dsTag = id;
      for (const btn of box.children) btn.setAttribute('aria-pressed',String(btn === el));
      dsSearch('news');
    };
    box.append(el);
  }
}
