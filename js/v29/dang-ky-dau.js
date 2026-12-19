/* Chùa Vĩnh Hưng • Xử lý dang-ky-dau. Giữ nguyên tên trường khi đồng bộ với Firebase. */
document.documentElement.classList.toggle('embedded',self!==top || new URLSearchParams(location.search).get('embed')==='1');
