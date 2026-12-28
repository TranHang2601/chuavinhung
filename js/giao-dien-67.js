// Dùng chung cho trang công khai và các phiếu đăng ký, không phụ thuộc Firebase.
(() => {
  'use strict';
  const admin = document.currentScript.hasAttribute('data-admin');
  const key = admin ? 'vh.admin.appearance.v67' : 'vh.appearance.v67';
  const options = { light: 'Sáng', dark: 'Tối', system: 'Hệ thống' };
  const media = matchMedia('(prefers-color-scheme: dark)');
  const root = document.documentElement;
  const meta = document.querySelector('meta[name="theme-color"]');
  const initialColor = meta?.content;
  const controls = [];
  let mode = 'light';
  function apply(value) {
    mode = Object.prototype.hasOwnProperty.call(options, value) ? value : 'light';
    const dark = mode === 'dark' || (mode === 'system' && media.matches);
    root.dataset.vhTheme = dark ? 'dark' : 'light';
    if (meta) meta.content = dark ? '#061519' : initialColor;
    for (const input of controls) {
      if (input.type === 'radio') input.checked = input.value === mode;
      else {
        input.value = mode;
        input.parentElement.dataset.mode = mode;
        input.title = 'Giao diện: ' + options[mode];
      }
    }
  }
  function restore() {
    try { apply(localStorage.getItem(key)); } catch { apply(mode); }
  }
  function change(event) {
    apply(event.target.value);
    try { localStorage.setItem(key, mode); } catch { /* Duyệt riêng tư */ }
  }
  restore();
  if (media.addEventListener) media.addEventListener('change', () => apply(mode));
  else media.addListener(() => apply(mode));
  window.addEventListener('storage', e => {
    if (e.key === key || e.key === null) restore();
  });
  window.addEventListener('pageshow', e => { if (e.persisted) restore(); });

  function picker() {
    const box = document.createElement('span');
    box.className = 'vh67-picker';
    box.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24">' +
      '<path class="night" d="M21 14A9 9 0 0 1 10 3a8 8 0 0 0 11 11Z"/>' +
      '<g class="day"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></g>' +
      '<g class="auto"><rect x="2" y="4" width="20" height="13" rx="2"/><path d="M12 17v3m-4 0h8"/></g></svg>';
    const select = document.createElement('select');
    select.setAttribute('aria-label', 'Chọn giao diện');
    for (const [value, label] of Object.entries(options)) select.add(new Option(label, value));
    select.addEventListener('change', change);
    controls.push(select);
    box.append(select);
    return box;
  }
  document.addEventListener('DOMContentLoaded', () => {
    if (admin) {
      for (const link of document.querySelectorAll('#vh-mobile-head > a, .vh-main-head > div:last-child > a')) {
        link.before(picker());
      }
      apply(mode);
      return;
    }
    const header = document.querySelector('#home-header .bar .main-cta');
    const menu = document.querySelector('#site-menu .menu-cta');
    const back = document.querySelector('#app .top .back');
    if (header) header.before(picker());
    if (back) back.before(picker());
    if (!header && !back && document.querySelector('.sao')) {
      const box = picker();
      box.classList.add('vh67-maintenance');
      document.body.prepend(box);
    }
    if (menu) {
      const group = document.createElement('fieldset');
      group.className = 'vh67-choice';
      group.innerHTML = '<legend>Giao diện</legend>';
      for (const [value, title] of Object.entries(options)) {
        const label = document.createElement('label');
        const input = document.createElement('input');
        input.type = 'radio';
        input.name = 'vh67-mode';
        input.value = value;
        input.addEventListener('change', change);
        controls.push(input);
        label.append(input, title);
        group.append(label);
      }
      menu.before(group);
    }
    apply(mode);
  });
})();
