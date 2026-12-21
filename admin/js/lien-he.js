/* Chùa Vĩnh Hưng • Quản trị lien-he • Các hàm dùng chung dữ liệu và quyền trong he-thong.js. */
async function loadFooterConfigData() {
            try {
                const snapshot = await database.ref('footer_config').once('value');
                let config = snapshot.val();
                if (!config) {
                    config = {
                        address: "Khu Phố Vĩnh Hiệp, Phường Tân Triều, Thành Phố Đồng Nai",
                        hours: "04:30 - 21:00 hằng ngày",
                        phone: "(028) 3812 3456",
                        email: "chuavinhhungtantrieu@gmail.com",
                        youtube: "http://www.youtube.com/@chuavinhhung-tantrieu4686",
                        tiktok: "https://www.tiktok.com/@chuavinhhung_0107",
                        facebook: "https://www.facebook.com/chuavinhhungTT?locale=vi_VN",
                        map: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3725.305608677682!2d105.8601!3d20.9801!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMjDCsDU4JzQ4LjQiTiAxMDXCsDUxJzM2LjQiEw!5e0!3m2!1svi!2svn!4v1620000000000!5m2!1svi!2svn"
                    };
                    if(currentAdminRole==='super')await database.ref('footer_config').update(config);
                }
                vhPictures.load(config.branding);
                document.getElementById('footer-address').value = config.address || '';
                document.getElementById('footer-hours').value = config.hours || '';
                document.getElementById('footer-phone').value = config.phone || '';
                document.getElementById('footer-email').value = config.email || '';
                document.getElementById('footer-youtube').value = config.youtube || '';
                document.getElementById('footer-tiktok').value = config.tiktok || '';
                document.getElementById('footer-facebook').value = config.facebook || '';
                if (document.getElementById('footer-map')) {
                    document.getElementById('footer-map').value = config.map || '';
                }
            } catch (err) {
                vhPictures.error();
                console.error("Lỗi tải cấu hình footer:", err);
            }
        }

function toggleFooterEditMode() {
            if (currentAdminRole === 'viewer') {
                showToast("Tài khoản theo dõi không có quyền chỉnh sửa!", true);
                return;
            }
            isFooterEditable = !isFooterEditable;
            const inputs = document.querySelectorAll('.footer-input');
            const editBtnText = document.getElementById('footer-btn-text');
            const saveBtn = document.getElementById('btn-save-footer');

            inputs.forEach(input => {
                input.disabled = !isFooterEditable;
                if (isFooterEditable) {
                    input.classList.remove('bg-slate-100', 'cursor-not-allowed');
                    input.classList.add('bg-slate-50/50');
                } else {
                    input.classList.add('bg-slate-100', 'cursor-not-allowed');
                    input.classList.remove('bg-slate-50/50');
                }
            });

            if (isFooterEditable) {
                editBtnText.textContent = "Hủy chỉnh sửa";
                saveBtn.classList.remove('hidden');
            } else {
                editBtnText.textContent = "Chỉnh sửa";
                saveBtn.classList.add('hidden');
                loadFooterConfigData();
            }
        }

async function saveFooterConfig(e) {
            e.preventDefault();
            if (currentAdminRole === 'viewer') {
                showToast("Tài khoản theo dõi không có quyền lưu thay đổi!", true);
                return;
            }
            const address = document.getElementById('footer-address').value.trim();
            const hours = document.getElementById('footer-hours').value.trim();
            const phone = document.getElementById('footer-phone').value.trim();
            const email = document.getElementById('footer-email').value.trim();
            const youtube = document.getElementById('footer-youtube').value.trim();
            const tiktok = document.getElementById('footer-tiktok').value.trim();
            const facebook = document.getElementById('footer-facebook').value.trim();
            const map = document.getElementById('footer-map').value.trim();

            const footerPayload = { address, hours, phone, email, youtube, tiktok, facebook, map };
            try {
                await database.ref('footer_config').update(footerPayload);
                showToast("Đã lưu và cập nhật Cấu Hình Footer thành công!");
                toggleFooterEditMode();
            } catch (err) {
                showToast("Lỗi khi lưu footer: " + err.message, true);
            }
        }
