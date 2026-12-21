// Ảnh bìa do nhà chùa chọn được ưu tiên. Với ảnh YouTube tự điền,
// thử bản lớn cho video nổi bật, giữ bản nhẹ cho danh sách nhỏ.
window.vhAnhVideo = function (key, featured, thumbnail, image) {
    const saved = [thumbnail, image].filter(Boolean);
    if (!key) return [...saved, 'images/ngoichua3.jpg'];
    const automatic = value => {
        try {
            const url = new URL(value, document.baseURI);
            const parts = url.pathname.split('/');
            return /^(?:img\.youtube\.com|i\d?\.ytimg\.com)$/.test(url.hostname)
                && ['vi','vi_webp'].includes(parts[1]) && parts[2] === key
                && /^(?:maxres|sd|hq|mq)?default\.(jpg|webp)$/i.test(parts[3]);
        } catch { return false; }
    };
    const base = 'https://img.youtube.com/vi/' + key + '/';
    const sizes = featured ? ['maxres','sd','hq'] : ['hq'];
    return [...saved.filter(value=>!automatic(value)),
        ...sizes.map(size=>base+size+'default.jpg'), ...saved, 'images/ngoichua3.jpg'];
};
