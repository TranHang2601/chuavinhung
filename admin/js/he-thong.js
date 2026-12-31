/* Chùa Vĩnh Hưng • Xử lý he-thong. Giữ nguyên tên trường khi đồng bộ với Firebase. */
const firebaseConfig = {
 apiKey:window.VH_WEB_KEY||'DAN_API_KEY_WEB_VAO_DAY',projectId:'chuavinhhung-web',authDomain:'chuavinhhung-web.firebaseapp.com',
            databaseURL: "https://chuavinhhung-web-default-rtdb.asia-southeast1.firebasedatabase.app"
        };

        if (!firebase.apps.length) {
            firebase.initializeApp(firebaseConfig);
        }

        const database = firebase.database();
        
        let newsData = {};
        let videosData = {};
        let monksData = {};
        let menuData = {};
        let qaData = {};
        let tagsData = {};
        let adminAccountsData = {};
        let confirmResolver = null;
let currentAdminRole='';
        let insertMedia = null;
        let activeTooltip = null;
        let overviewPieChartInstance = null;
        
        let currentNewsPage = 1;
        let newsPerPage = 10;
        let currentVideoPage = 1;
        let videoPerPage = 10;
        let currentQAPage = 1;
        let qaPerPage = 10;

        /* TOPCV CROPPER STATE */
        let topcvImage = null;
        let topcvScale = 1;
        let topcvOffsetX = 0;
        let topcvOffsetY = 0;
        let isDraggingCrop = false;
        let monkPhotoRequest = 0;
        let monkPhotoFile = null;
        let monkReading = false;
        let monkFileInvalid = false;
        let monkSaving = false;
        let monkCropChanged = false;

        // Đặt URL Worker tại đây để dùng chung cho mọi trình duyệt. Chỉ Worker giữ khóa riêng.
        const IMAGEKIT_DEFAULT_AUTH_URL = 'https://chuavinhhung-imagekit.chuavinhhung.workers.dev';
        const IMAGEKIT_AUTH_STORAGE = 'vinhhung_imagekit_auth_url';
        let imageKitAccess = null;
        const UPLOAD_VIEW = 'vinhhung_upload_view_v1';
        let imageKitEpoch = 0;
        let imageKitQueue = Promise.resolve();

        const PRESET_TAG_COLORS = [
            { bg: '#fef3c7', text: '#92400e', border: '#fcd34d' },
            { bg: '#e0f2fe', text: '#0369a1', border: '#bae6fd' },
            { bg: '#dcfce7', text: '#166534', border: '#86efac' },
            { bg: '#ffe4e6', text: '#be123c', border: '#fecdd3' },
            { bg: '#f3e8ff', text: '#6b21a8', border: '#d8b4fe' },
            { bg: '#ffedd5', text: '#9a3412', border: '#fdba74' },
            { bg: '#ccfbf1', text: '#115e59', border: '#5eead4' },
            { bg: '#fce7f3', text: '#831843', border: '#fbcfe8' }
        ];

        const TAB_LABELS = {
            overview: 'Tổng quan',
            gioithieu: 'Quản lý giới thiệu',
            news: 'Tin tức & thông báo',
            videos: 'Video & pháp thoại',
            qa: 'Hỏi đáp Phật pháp',
            monks: 'Chư Tăng Ni',
            phattuc: 'Danh sách Phật tử',
            menu: 'Quản lý menu',
            home: 'Giao diện trang chủ', footer: 'Cấu hình liên hệ',
            permissions: 'Quản lý phân quyền',
            settings: 'Cài đặt hệ thống'
        };

        function nextTagHue(){
            const hues=[39,148,196,270,352,25,173,325,...Object.values(tagsData).map(t=>t.hue).filter(Number.isInteger)];
            let best=-1,hue=0;
            for(let h=0;h<360;h++){
                const gap=Math.min(...hues.map(k=>Math.min(Math.abs(k-h),360-Math.abs(k-h))));
                if(gap>best){best=gap;hue=h}
            }
            return hue;
        }
        function getTagStyleObject(tagName) {
            const hue=Object.values(tagsData).find(t=>t.name===tagName)?.hue;
            if(Number.isInteger(hue))return {bg:'hsl('+hue+' 90% 95%)',text:'hsl('+hue+' 79% 26%)',border:'hsl('+hue+' 74% 76%)'};
            if (!tagName) return PRESET_TAG_COLORS[0];
            const lower = tagName.toLowerCase().trim();
            
            if (lower.includes('quy y')) {
                return PRESET_TAG_COLORS[1];
            } else if (lower.includes('tuổi trẻ') || lower.includes('tuoi tre')) {
                return PRESET_TAG_COLORS[2];
            } else if (lower.includes('bát quan trai') || lower.includes('bat quan trai')) {
                return PRESET_TAG_COLORS[3];
            } else if (lower.includes('tin tức') || lower.includes('tin tuc') || lower.includes('chung') || lower === 'tin-tuc') {
                return PRESET_TAG_COLORS[0];
            }

            let hash = 0;
            for (let i = 0; i < lower.length; i++) {
                hash = lower.charCodeAt(i) + ((hash << 5) - hash);
            }
            const index = Math.abs(hash) % (PRESET_TAG_COLORS.length - 1) + 1;
            return PRESET_TAG_COLORS[index];
        }

        function getDisplayTagName(item) {
            if (!item) return 'Tin Tức';
            const tag = item.tag;
            if (tag === 'tin-tuc' || !tag) return 'Tin Tức';
            if (tag === 'thong-bao') return 'Thông Báo';
            if (tagsData[tag] && tagsData[tag].name) return tagsData[tag].name;
            for (const k in tagsData) {
                if (tagsData[k].slug === tag) return tagsData[k].name;
            }
            if (item.category === 'thong-bao') return 'Thông Báo';
            return tag;
        }

        // --- CẬP NHẬT THỐNG KÊ VÀ BIỂU ĐỒ TRÒN PHẬT TỬ Ở TỔNG QUAN ---
        async function updateOverviewPhatTuStats() {
 if(!canRecords)return;
            try {
                const [cauSieuList, cauAnList, quyYList] = await Promise.all([
                    fetchRegistrationRecords('causieu'),
                    fetchRegistrationRecords('cauan'),
                    fetchRegistrationRecords('quyy')
                ]);

                const cSieu = cauSieuList.length;
                const cAn = cauAnList.length;
                const qY = quyYList.length;
                const total = cSieu + cAn + qY;

                const pctSieu = total > 0 ? Math.round((cSieu / total) * 100) : 0;
                const pctAn = total > 0 ? Math.round((cAn / total) * 100) : 0;
                const pctQuyY = total > 0 ? (100 - pctSieu - pctAn) : 0;

                const elSieuCount = document.getElementById('overview-stat-causieu-count');
                const elSieuPct = document.getElementById('overview-stat-causieu-pct');
                const elAnCount = document.getElementById('overview-stat-cauan-count');
                const elAnPct = document.getElementById('overview-stat-cauan-pct');
                const elQuyYCount = document.getElementById('overview-stat-quyy-count');
                const elQuyYPct = document.getElementById('overview-stat-quyy-pct');
                const elTotalCount = document.getElementById('overview-stat-total-count');
                const elCenterTotal = document.getElementById('overview-phattuc-total-center');

                if (elSieuCount) elSieuCount.textContent = cSieu;
                if (elSieuPct) elSieuPct.textContent = `${pctSieu}%`;
                if (elAnCount) elAnCount.textContent = cAn;
                if (elAnPct) elAnPct.textContent = `${pctAn}%`;
                if (elQuyYCount) elQuyYCount.textContent = qY;
                if (elQuyYPct) elQuyYPct.textContent = `${pctQuyY}%`;
                if (elTotalCount) elTotalCount.textContent = total;
                if (elCenterTotal) elCenterTotal.textContent = total;

                const canvas = document.getElementById('overview-phattuc-pie-chart');
                if (canvas && typeof Chart !== 'undefined') {
                    const ctx = canvas.getContext('2d');
                    if (overviewPieChartInstance) {
                        overviewPieChartInstance.destroy();
                    }

                    const chartData = total > 0 ? [cSieu, cAn, qY] : [1];
                    const chartBgColors = total > 0
                        ? ['#f59e0b', '#0ea5e9', '#10b981']
                        : ['#e2e8f0'];
                    const chartLabels = total > 0
                        ? ['Cầu Siêu', 'Cầu An', 'Quy Y']
                        : ['Chưa có dữ liệu'];

                    overviewPieChartInstance = new Chart(ctx, {
                        type: 'doughnut',
                        data: {
                            labels: chartLabels,
                            datasets: [{
                                data: chartData,
                                backgroundColor: chartBgColors,
                                borderColor: '#ffffff',
                                borderWidth: 3,
                                hoverOffset: 6
                            }]
                        },
                        options: {
                            responsive: true,
                            maintainAspectRatio: false,
                            cutout: '66%',
                            plugins: {
                                legend: { display: false },
                                tooltip: {
                                    enabled: total > 0,
                                    callbacks: {
                                        label: function(context) {
                                            const label = context.label || '';
                                            const val = context.parsed || 0;
                                            const pct = total > 0 ? Math.round((val / total) * 100) : 0;
                                            return ` ${label}: ${val} lượt (${pct}%)`;
                                        }
                                    }
                                }
                            }
                        }
                    });
                }
            } catch (err) {
                console.error("Lỗi cập nhật thống kê Phật tử ở Tổng Quan:", err);
            }
        }

        function compressAndConvertToWebP(file, maxWidth = 1200, quality = 0.82) {
            return new Promise((resolve, reject) => {
                if (!file || !file.type.startsWith('image/')) {
                    reject(new Error("Tệp chọn không phải là hình ảnh hợp lệ!"));
                    return;
                }
                const reader = new FileReader();
                reader.readAsDataURL(file);
                reader.onload = (event) => {
                    const img = new Image();
                    img.src = event.target.result;
                    img.onload = () => {
                        const canvas = document.createElement('canvas');
                        let width = img.width;
                        let height = img.height;
                        if (width > maxWidth) {
                            height = Math.round((height * maxWidth) / width);
                            width = maxWidth;
                        }
                        canvas.width = width;
                        canvas.height = height;
                        const ctx = canvas.getContext('2d');
                        ctx.drawImage(img, 0, 0, width, height);

                        canvas.toBlob((blob) => {
                            if (!blob) {
                                reject(new Error("Lỗi khi chuyển đổi Canvas sang Blob WebP!"));
                                return;
                            }
                            const webpFileName = file.name.replace(/\.[^/.]+$/, "") + ".webp";
                            const webpFile = new File([blob], webpFileName, { type: "image/webp", lastModified: Date.now() });
                            const savedPercent = Math.round(((file.size - webpFile.size) / file.size) * 100);
                            resolve({
                                file: webpFile,
                                originalSize: file.size,
                                compressedSize: webpFile.size,
                                savedPercent: savedPercent > 0 ? savedPercent : 0,
                                dataUrl: canvas.toDataURL('image/webp', quality)
                            });
                        }, 'image/webp', quality);
                    };
                    img.onerror = () => reject(new Error("Không thể đọc tệp hình ảnh!"));
                };
                reader.onerror = () => reject(new Error("Lỗi khi đọc tệp dữ liệu!"));
            });
        }

const v19id=id=>document.getElementById(id);
let profileRef=null,account=null,leaving=false,authReady=false,canRecords=false;
const authMsg=m=>v19id('login-msg').textContent=m;
function authProblem(err){
 const errors={'auth/invalid-api-key':'Kiểm tra Web API Key trong admin/firebase-config.js.',
 'auth/api-key-not-valid.-please-pass-a-valid-api-key.':'Web API Key chưa đúng.',
 'auth/network-request-failed':'Chưa kết nối được Firebase, hãy kiểm tra mạng.',
 'auth/operation-not-allowed':'Bật Email/Password trong Firebase Authentication.',
 'auth/too-many-requests':'Quá nhiều yêu cầu. Vui lòng thử lại sau.'};
 authMsg(err?.vh35||errors[err?.code]||'Không đăng nhập được. Kiểm tra mã PIN hoặc mật khẩu dự phòng.');
}
// Đăng nhập quản trị. Không lưu PIN hoặc mật khẩu trong mã nguồn.
async function beginAuth(){
 for(const key of ['vinhhung_admin_logged','vinhhung_admin_role','vinhhung_admin_name','vh_live_id'])sessionStorage.removeItem(key);
 if(!window.VH_WEB_KEY||window.VH_WEB_KEY.startsWith('DAN_'))return authMsg('Chưa cài Web API Key. Xem hướng dẫn V19.');
 try{
   const auth=firebase.auth();auth.languageCode='vi';
   await auth.setPersistence(firebase.auth.Auth.Persistence.SESSION);
   if(window.VH_TRANSITION&&initialDevice&&auth.currentUser)await auth.signOut();
   authReady=true;
   auth.onAuthStateChanged(user=>{
     if(leaving)return;
     if(!user){
        idleVH58.stop();
        if(account){logoutAdmin();return}
        v19id('login-submit').disabled=false;
        if(loginMode==="pin" && v19id("login-pass").value.length===6)v19id("login-pass").dispatchEvent(new Event("input"));
        return;
     }
     v19id('login-submit').disabled=true;
     if(!idleVH58.begin(user.uid))return;
     authMsg('Đang kiểm tra quyền quản trị…');
     profileRef=database.ref('vh19_staff/'+user.uid);
     profileRef.on('value',snap=>{
        if(leaving||auth.currentUser?.uid!==user.uid)return;
        const a=snap.val();
        if(!a||!['super','editor','viewer'].includes(a.role)||typeof a.name!=='string'){
           return denyAccess('Tài khoản chưa được cấp quyền. Liên hệ quản trị viên để kiểm tra UID.');
        }
        if(account){
           if(JSON.stringify(account.access)!==JSON.stringify(a.access)||account.role!==a.role||account.records!==a.records||account.name!==a.name)location.reload();
           return;
        }
        initialDevice='';
        account={...a,uid:user.uid};canRecords=allowed('phattuc');
        document.body.classList.toggle('no-records',!canRecords);
        v19id('login-pass').value='';
        authMsg('');
        showAdminWorkspace(a.role);
     },()=>denyAccess('Không đọc được quyền. Hãy kiểm tra Rules và UID trong vh19_staff.'));
   },authProblem);
 }catch(err){authProblem(err)}
}
async function denyAccess(message){
 if(account)return logoutAdmin();
 profileRef?.off();profileRef=null;clearImageKitSession();
 authMsg(message);await firebase.auth().signOut();v19id('login-submit').disabled=false;
}
async function unlockAdmin(e){
 e.preventDefault();if(!authReady||v19id('login-submit').disabled)return;
 v19id('login-submit').disabled=true;authMsg('Đang đăng nhập…');
 v19id('legacy35').disabled=v19id('change-login').disabled=true;
 v19id('login-pass').readOnly=true;
 try{
  clearImageKitSession();
  const pass=v19id('login-pass').value;
  if(loginMode==='pin'){
   v19id('login-pass').value='';
   const {token}=await pinAPI('login',{pin:pass});
   await firebase.auth().signInWithCustomToken(token);
  }else if(loginMode==='legacy'){
   v19id('login-pass').value='';
   await firebase.auth().signInWithEmailAndPassword(...await pinCredentials(device(),pass));
  }else await firebase.auth().signInWithEmailAndPassword(v19id('login-mail').value.trim(),pass);
 }catch(err){authProblem(err);v19id('login-submit').disabled=false}
 finally{v19id('legacy35').disabled=v19id('change-login').disabled=false;v19id('login-pass').readOnly=false}
}
async function resetVHPassword(){
 const mail=v19id('login-mail');if(!mail.reportValidity()||!authReady)return;
 try{await firebase.auth().sendPasswordResetEmail(mail.value.trim())}
 catch(e){if(e.code!=='auth/user-not-found')return authProblem(e)}
 authMsg('Nếu email đã đăng ký, hãy kiểm tra hộp thư và thư rác để đặt lại mật khẩu.');
}
async function logoutAdmin(){
 if(leaving)return;
 leaving=true;idleVH58.stop();profileRef?.off();liveAdmin.stop();clearImageKitSession();
 document.body.style.visibility='hidden';
 try{await firebase.auth().signOut()}finally{
   // Không giữ kết nối nếu trình duyệt hoãn tải lại do có bản nháp.
   try{database.goOffline()}catch{}
   location.reload()
 }
}

        const liveAdmin=(()=>{
 const box=document.getElementById('liveAdmin'),title=box.querySelector('strong'),list=box.querySelector('div');
 let current=null,active=false,connected=false,records=null,failed=false;

 function render(){
   if(!active||currentAdminRole!=='super')return;
   list.replaceChildren();
   title.textContent=failed?'Chưa đọc được trạng thái tài khoản':!connected?'Đang kết nối lại…':!records?'Đang đồng bộ…':'Đang online';
   if(!connected||!records||failed)return;
const users=new Set(Object.keys(records).filter(uid=>adminAccountsData[uid]&&Object.values(records[uid]||{}).includes('u:'+uid)));
   title.textContent='Đang online · '+users.size+' tài khoản';
   for(const k of users){
      const pill=document.createElement('span');
pill.textContent=adminAccountsData[k].name+(account.uid===k?' (Bạn)':'');
      list.append(pill);
   }
 }
 function read(s){records=s.val()||{};render()}
 function error(){failed=true;render()}
 async function connection(s){
    connected=s.val()===true;
    current=null;render();
    if(!connected||!active)return;
    try{
const entry=database.ref('admin_presence/'+account.uid).push();
       current=entry;
       await entry.onDisconnect().remove();
if(current===entry&&active)await entry.set('u:'+account.uid);
    }catch{error()}
 }
 function start(){
    if(active||!document.body.classList.contains('vh-signed-in'))return;
if(!account||firebase.auth().currentUser?.uid!==account.uid)return;
    active=true;failed=false;records=null;
    if(currentAdminRole==='super'){
      box.hidden=false;
      database.ref('admin_presence').on('value',read,error);
    }
    database.ref('.info/connected').on('value',connection,error);
 }
 function stop(){
    if(!active)return;
    active=false;box.hidden=true;
    database.ref('.info/connected').off('value',connection);
    if(currentAdminRole==='super')database.ref('admin_presence').off('value',read);
    if(current)current.remove().catch(()=>{});
    current=null;
 }
 window.addEventListener('pagehide',stop);
 window.addEventListener('pageshow',e=>{if(e.persisted)start()});
 return {start,stop,render};
})();

function showAdminWorkspace(role) {if(!account||account.role!==role)return;
            currentAdminRole = role;
            v19id('own-start').hidden=role!=='super';
            document.getElementById('admin-lock-screen').classList.add('hidden');
            document.getElementById('admin-content').classList.remove('hidden');
            document.getElementById('welcome-msg').classList.remove('hidden');
            document.body.classList.add('vh-signed-in');
            applyRolePermissions();
            switchTab('overview');
loadAllData();liveAdmin.start();
        }

        document.addEventListener('DOMContentLoaded', () => {
            setupAdminNavigation();
if(!window.VH_TRANSITION)initialDevice='';
startPin();beginAuth();
// PIN V35 dùng trên mọi máy. Chỉ gửi một lần khi đủ 6 số.
const pinInput=v19id('login-pass');
function quickEnter(){
 if(loginMode==='pin' && /^[0-9]{6}$/.test(pinInput.value) && !v19id('login-submit').disabled)
   pinInput.form.requestSubmit();
}
pinInput.addEventListener('input',quickEnter);

            document.getElementById('setting-imagekit-auth-url').value = getImageKitAuthUrl();

            setupTopCVCropperEvents();
        });

        /* --- TRẠNG THÁI ĐÓNG / MỞ 3 FORM ĐĂNG KÝ --- */
        function updateSingleFormStatusUI(formKey, isOpen) {
            const toggleEl = document.getElementById(`toggle-form-${formKey}`);
            const statusEl = document.getElementById(`form-status-${formKey}`);
            if (toggleEl) toggleEl.checked = isOpen;
            if (statusEl) {
                if (isOpen) {
                    statusEl.innerHTML = `<span class="text-emerald-700"><i class="fa-solid fa-door-open mr-1"></i> Đang nhận</span>`;
                } else {
                    statusEl.innerHTML = `<span class="text-rose-600"><i class="fa-solid fa-door-closed mr-1"></i> Tạm ngưng</span>`;
                }
            }
        }

        function loadRegistrationFormsState() {
            const keys = ['causieu', 'cauan', 'quyy'];
            keys.forEach((key) => {
                database.ref(`settings/registration_forms/${key}`).on('value', (snapshot) => {
                    const val = snapshot.val();
                    const isOpen = val === null || val === undefined ? true : val === true;
                    updateSingleFormStatusUI(key, isOpen);
                });
            });
        }

        async function toggleRegistrationForm(formKey, isChecked) {
            if (!editable('settings')) {
                showToast("Bạn không có quyền chỉnh sửa cài đặt.",true);
                const snapshot = await database.ref(`settings/registration_forms/${formKey}`).once('value');
                const currentVal = snapshot.val() === null || snapshot.val() === undefined ? true : snapshot.val() === true;
                updateSingleFormStatusUI(formKey, currentVal);
                return;
            }

            const nameMap = {
                causieu: 'Cầu Siêu',
                cauan: 'Cầu An',
                quyy: 'Quy Y'
            };

            try {
                const gateKey='settings/registration_forms/'+formKey;
                await database.ref(gateKey).set(isChecked);
                updateSingleFormStatusUI(formKey, isChecked);
                if (isChecked) {
                    showToast(`Đã MỞ form đăng ký ${nameMap[formKey]} trên trang chủ!`);
                } else {
                    showToast(`Đã ĐÓNG form đăng ký ${nameMap[formKey]} trên trang chủ!`);
                }
            } catch (err) {
                showToast("Lỗi cập nhật trạng thái form: " + err.message, true);
                updateSingleFormStatusUI(formKey, !isChecked);
            }
        }

        /* --- TOPCV CROPPER LOGIC ON CANVAS --- */
        // Cùng một hệ tọa độ cho khung cắt, ảnh xem trước và danh sách.
        const MONK_CROP_SIZE = 160;
        const MONK_CROP_EDGE = (220 - MONK_CROP_SIZE) / 2;

        function monkPhotoStatus(message, error = false) {
            const status = document.getElementById('monk-photo-status');
            status.textContent = message;
            status.className = 'text-xs font-medium ' + (error ? 'text-rose-700' : 'text-slate-700');
        }

        function setMonkReading(reading) {
            monkReading = reading;
            document.querySelector('#monk-form [type="submit"]').disabled = reading || monkFileInvalid;
            document.getElementById('topcv-zoom-range').disabled = reading || !topcvImage;
            document.getElementById('monk-center-photo').disabled = reading || !topcvImage;
        }

        function getMonkPhotoSources(item) {
            return [...new Set([item.original_image, item.avatar])]
                .filter(url => typeof url === 'string' && url.trim())
                .filter(url => {
                    try {
                        return /^data:image\//i.test(url) || /^https?:$/.test(new URL(url, location.href).protocol);
                    } catch { return false; }
                });
        }

        function showMonkPhotoLink(url) {
            const link = document.getElementById('monk-photo-link');
            link.hidden = !url || /^data:/i.test(url);
            if (link.hidden) link.removeAttribute('href');
            else link.href = url;
        }

        // Trình duyệt chỉ vẽ ảnh đã lưu, không đọc điểm ảnh từ canvas khác nguồn.
        function loadMonkPhoto(url) {
            return new Promise((resolve, reject) => {
                const img = new Image();
                const timer = setTimeout(() => {
                    img.removeAttribute('src');
                    reject(new Error('Quá thời gian chờ ảnh.'));
                }, 20000);
                img.onload = () => {
                    clearTimeout(timer);
                    if (img.naturalWidth && img.naturalHeight) resolve(img);
                    else reject(new Error('Kích thước ảnh không hợp lệ.'));
                };
                img.onerror = () => { clearTimeout(timer); reject(new Error('Không mở được ảnh.')); };
                img.src = url;
            });
        }

        function monkCoverScale(img) {
            return MONK_CROP_SIZE / Math.min(img.naturalWidth, img.naturalHeight);
        }

        function monkBound(offset, dimension) {
            return Math.min(MONK_CROP_EDGE, Math.max(MONK_CROP_EDGE + MONK_CROP_SIZE - dimension, offset));
        }

        function getMonkCrop(img, item = {}) {
            const min = monkCoverScale(img);
            const saved = Number(item.crop_scale);
            const x = Number(item.crop_offsetX);
            const y = Number(item.crop_offsetY);
            // Ảnh cũ có thể được thu nhỏ SAU khi chọn vùng cắt. Căn lại nếu vùng cắt không còn vừa.
            const valid = Number.isFinite(saved) && saved >= min - 1e-8 && saved > 0 &&
                Number.isFinite(x) && Number.isFinite(y) &&
                x <= MONK_CROP_EDGE + 1 && y <= MONK_CROP_EDGE + 1 &&
                x + img.naturalWidth * saved >= MONK_CROP_EDGE + MONK_CROP_SIZE - 1 &&
                y + img.naturalHeight * saved >= MONK_CROP_EDGE + MONK_CROP_SIZE - 1;
            const scale = valid ? Math.max(min, saved) : min;
            const width = img.naturalWidth * scale;
            const height = img.naturalHeight * scale;
            return {
                scale, width, height,
                x: valid ? monkBound(x, width) : MONK_CROP_EDGE + (MONK_CROP_SIZE - width) / 2,
                y: valid ? monkBound(y, height) : MONK_CROP_EDGE + (MONK_CROP_SIZE - height) / 2
            };
        }

        function setMonkCrop(item) {
            if (!topcvImage) return;
            const crop = getMonkCrop(topcvImage, item);
            topcvScale = crop.scale;
            topcvOffsetX = crop.x;
            topcvOffsetY = crop.y;
            const zoom = Math.round(100 * crop.scale / monkCoverScale(topcvImage));
            const range = document.getElementById('topcv-zoom-range');
            range.max = Math.max(400, zoom);
            range.value = zoom;
            document.getElementById('zoom-value-label').textContent = zoom + '%';
            redrawMonkPhoto();
        }

        function redrawMonkPhoto() {
            topcvOffsetX = monkBound(topcvOffsetX, topcvImage.naturalWidth * topcvScale);
            topcvOffsetY = monkBound(topcvOffsetY, topcvImage.naturalHeight * topcvScale);
            drawTopCVCropper();
            exportTopCVCrop();
            monkCropChanged = true;
        }

        function setupTopCVCropperEvents() {
            const canvas = document.getElementById('topcv-crop-canvas');
            if (!canvas) return;
            let previousX, previousY;
            canvas.addEventListener('pointerdown', e => {
                if (!topcvImage || monkReading || monkSaving || !e.isPrimary || e.button !== 0) return;
                canvas.setPointerCapture(e.pointerId);
                isDraggingCrop = true;
                previousX = e.clientX;
                previousY = e.clientY;
            });
            canvas.addEventListener('pointermove', e => {
                if (!isDraggingCrop || !canvas.hasPointerCapture(e.pointerId) || !topcvImage || monkReading || monkSaving) return;
                const rect = canvas.getBoundingClientRect();
                topcvOffsetX += (e.clientX - previousX) * canvas.width / rect.width;
                topcvOffsetY += (e.clientY - previousY) * canvas.height / rect.height;
                previousX = e.clientX;
                previousY = e.clientY;
                redrawMonkPhoto();
            });
            canvas.addEventListener('lostpointercapture', () => { isDraggingCrop = false; });
        }

        async function initTopCVCropper(event) {
            const file = event.target.files[0];
            if (!file || monkSaving) return;
            event.target.value = ''; // Cho phép chọn lại cùng một tệp.
            const request = ++monkPhotoRequest;
            monkFileInvalid = false;
            setMonkReading(true);
            monkPhotoStatus('Đang chuẩn bị ảnh…');
            try {
                // Xem trước và tải lên đúng cùng một tệp WebP để không làm sai tỷ lệ cắt.
                const result = await compressAndConvertToWebP(file, 1000, 0.88);
                if (request !== monkPhotoRequest) return;
                const img = await loadMonkPhoto(result.dataUrl);
                if (request !== monkPhotoRequest) return;
                topcvImage = img;
                monkPhotoFile = new File([result.file], 'monk_original.webp', { type: result.file.type });
                document.getElementById('monk-original-image').value = '';
                showMonkPhotoLink('');
                setMonkCrop();
                monkPhotoStatus('Ảnh đã sẵn sàng. Bấm Lưu thông tin để tải ảnh lên ImageKit.');
            } catch (err) {
                if (request !== monkPhotoRequest) return;
                monkFileInvalid = true;
                monkPhotoStatus('Không đọc được ảnh mới. Hãy chọn lại tệp JPG, PNG hoặc WebP trước khi lưu.', true);
            } finally {
                if (request === monkPhotoRequest) setMonkReading(false);
            }
        }

        function onZoomChange(val) {
            if (!topcvImage || monkReading || monkSaving) return;
            const newScale = monkCoverScale(topcvImage) * Number(val) / 100;
            document.getElementById('zoom-value-label').textContent = val + '%';
            const center = MONK_CROP_EDGE + MONK_CROP_SIZE / 2;
            topcvOffsetX = center - (center - topcvOffsetX) * (newScale / topcvScale);
            topcvOffsetY = center - (center - topcvOffsetY) * (newScale / topcvScale);
            topcvScale = newScale;
            redrawMonkPhoto();
        }

        function drawTopCVCropper() {
            const canvas = document.getElementById('topcv-crop-canvas');
            if (!canvas || !topcvImage) return;
            const ctx = canvas.getContext('2d');
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            ctx.save();
            ctx.translate(topcvOffsetX, topcvOffsetY);
            ctx.scale(topcvScale, topcvScale);
            ctx.drawImage(topcvImage, 0, 0);
            ctx.restore();

            ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            const cw = MONK_CROP_SIZE;
            const ch = MONK_CROP_SIZE;
            const cx = (canvas.width - cw) / 2;
            const cy = (canvas.height - ch) / 2;

            ctx.clearRect(cx, cy, cw, ch);

            ctx.save();
            ctx.beginPath();
            ctx.rect(cx, cy, cw, ch);
            ctx.clip();
            ctx.translate(topcvOffsetX, topcvOffsetY);
            ctx.scale(topcvScale, topcvScale);
            ctx.drawImage(topcvImage, 0, 0);
            ctx.restore();

            ctx.strokeStyle = '#e11d48';
            ctx.lineWidth = 2;
            ctx.strokeRect(cx, cy, cw, ch);

            const handleSize = 6;
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#e11d48';
            ctx.lineWidth = 1.5;
            
            const corners = [
                [cx, cy], [cx + cw, cy],
                [cx, cy + ch], [cx + cw, cy + ch]
            ];
            corners.forEach(([x, y]) => {
                ctx.fillRect(x - handleSize/2, y - handleSize/2, handleSize, handleSize);
                ctx.strokeRect(x - handleSize/2, y - handleSize/2, handleSize, handleSize);
            });
        }

        function exportTopCVCrop() {
            const canvas = document.getElementById('topcv-crop-canvas');
            const previewCanvas = document.getElementById('topcv-preview-canvas');
            if (!canvas || !topcvImage || !previewCanvas) return;

            const pCtx = previewCanvas.getContext('2d');
            pCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);

            const cw = MONK_CROP_SIZE;
            const ch = MONK_CROP_SIZE;
            const cx = (canvas.width - cw) / 2;
            const cy = (canvas.height - ch) / 2;

            const sourceX = (cx - topcvOffsetX) / topcvScale;
            const sourceY = (cy - topcvOffsetY) / topcvScale;
            const sourceW = cw / topcvScale;
            const sourceH = ch / topcvScale;

            pCtx.drawImage(topcvImage, sourceX, sourceY, sourceW, sourceH, 0, 0, previewCanvas.width, previewCanvas.height);
        }

        async function loadMaintenanceState() {
            try {
                database.ref('settings/maintenance_mode').on('value', (snapshot) => {
                    const isMaintenance = snapshot.val() === true;
                    const status = document.getElementById('av-status');
                    status.textContent = isMaintenance ? 'Bảo trì' : 'Đang mở';
                    document.getElementById('vh-system-link').classList.toggle('av-maintaining',isMaintenance);
                    const toggleEl = document.getElementById('maintenance-toggle');
                    const labelEl = document.getElementById('maintenance-status-label');
                    if (toggleEl) toggleEl.checked = isMaintenance;
                    if (labelEl) {
                        if (isMaintenance) {
                            labelEl.innerHTML = `<span class="text-rose-600 font-bold"><i class="fa-solid fa-circle-exclamation mr-1"></i> Đang bảo trì</span>`;
                        } else {
                            labelEl.innerHTML = `<span class="text-emerald-600 font-bold"><i class="fa-solid fa-circle-check mr-1"></i> Website đang hoạt động</span>`;
                        }
                    }
                });
            } catch (err) {
                console.error("Lỗi tải trạng thái bảo trì:", err);
            }
        }

        async function toggleMaintenanceMode(isChecked) {
            if (!editable('settings')) {
                showToast("Bạn không có quyền chỉnh sửa cài đặt.",true);
                document.getElementById('maintenance-toggle').checked = !isChecked; 
                return;
            }
            try {
                await database.ref('settings/maintenance_mode').set(isChecked);
                if (isChecked) {
                    showToast("Đã BẬT bảo trì! Khách truy cập sẽ tự động chuyển đến bao-tri.html.");
                } else {
                    showToast("Đã TẮT bảo trì, hệ thống hoạt động bình thường!");
                }
            } catch (err) {
                showToast("Lỗi thay đổi trạng thái: " + err.message, true);
                document.getElementById('maintenance-toggle').checked = !isChecked;
            }
        }

        function showToast(msg, isError = false) {
            const container = document.getElementById('toast-container');
            const toast = document.createElement('div');
            toast.className = `px-4 py-3 rounded-2xl text-xs font-bold shadow-xl text-white flex items-center space-x-2.5 pointer-events-none transition max-w-full ${isError ? 'bg-rose-600' : 'bg-emerald-600'}`;
            toast.innerHTML = `<i class="fa-solid ${isError ? 'fa-circle-exclamation' : 'fa-circle-check'} text-base flex-shrink-0"></i><span class="break-words">${regEsc(msg)}</span>`;
            container.appendChild(toast);
            setTimeout(() => toast.remove(), 3500);
        }

        function showCenterAlert(message, title = "Thành Công") {
            const existing = document.getElementById('center-alert-modal');
            if (existing) existing.remove();

            const alertDiv = document.createElement('div');
            alertDiv.id = 'center-alert-modal';
            alertDiv.className = "fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-fade-in";
            alertDiv.innerHTML = `
                <div class="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl text-center space-y-5 border border-emerald-100 transform scale-100 transition-transform">
                    <div class="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto text-2xl sm:text-3xl shadow-inner">
                        <i class="fa-solid fa-circle-check"></i>
                    </div>
                    <div>
                        <h4 class="text-lg sm:text-xl font-bold font-serif text-slate-900">${regEsc(title)}</h4>
                        <p class="text-xs sm:text-sm text-slate-600 font-medium mt-2 leading-relaxed">${regEsc(message)}</p>
                    </div>
                    <div class="pt-2">
                        <button type="button" onclick="document.getElementById('center-alert-modal').remove()" class="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-2xl shadow-md shadow-emerald-600/20 transition uppercase tracking-wider cursor-pointer">
                            Đóng
                        </button>
                    </div>
                </div>
            `;
            document.body.appendChild(alertDiv);
        }

        let isFooterEditable = false;

        // Tải ảnh. Địa chỉ Worker được đọc từ thiết lập hiện có.
        function getImageKitAuthUrl() {
            let saved;
            try { saved = localStorage.getItem(IMAGEKIT_AUTH_STORAGE)?.trim(); }
            catch { return IMAGEKIT_DEFAULT_AUTH_URL; }
            // Giữ địa chỉ riêng đã thiết lập, bỏ qua giá trị mặc định cũ.
            return saved && saved !== '/api/imagekit-auth' ? saved : IMAGEKIT_DEFAULT_AUTH_URL;
        }

        function saveImageKitSetting() {
            if (currentAdminRole !== 'super') {
                showToast("Chỉ tài khoản Tối Cao (Super Admin) mới có quyền đổi cấu hình hệ thống!", true);
                return;
            }
            const input = document.getElementById('setting-imagekit-auth-url');
            const value = input.value.trim();
            try {
                const url = new URL(value, location.href);
                if (!/^(https:\/\/|\/(?!\/))/i.test(value) || url.protocol !== 'https:' ||
                    url.username || url.password || url.hash || url.search || value.includes('\\')) {
                    throw new Error();
                }
            } catch {
                showToast("Vui lòng nhập đường dẫn HTTPS của Worker, không kèm khóa hoặc mã truy cập.", true);
                return;
            }
            if (new URL(getImageKitAuthUrl(), location.href).href !== new URL(value, location.href).href) {
                clearImageKitSession();
            }
            if (value === IMAGEKIT_DEFAULT_AUTH_URL) {
                localStorage.removeItem(IMAGEKIT_AUTH_STORAGE);
            } else {
                localStorage.setItem(IMAGEKIT_AUTH_STORAGE, new URL(value, location.href).href);
            }
            input.value = getImageKitAuthUrl();
            showToast("Đã lưu cấu hình ImageKit trên trình duyệt này!");
        }

        class ImageKitAuthError extends Error {}

        // Chỉ lưu địa chỉ Worker và nhãn tab. Nhãn tab không cho phép ký ảnh nếu thiếu
        // cookie HttpOnly tương ứng. Mã tải ảnh không được ghi vào bộ nhớ lưu trữ.
        function imageKitViewFor(endpoint) {
            try {
                const saved = JSON.parse(sessionStorage.getItem(UPLOAD_VIEW) || 'null');
                if (saved?.endpoint === endpoint && /^[a-f0-9]{32}$/.test(saved.view)) return saved.view;
            } catch {}
            return '';
        }

        function clearImageKitView() {
            try { sessionStorage.removeItem(UPLOAD_VIEW); } catch {}
        }

        function forgetUploadCookie(endpoint, view) {
            if (!view) return;
            fetch(endpoint, {
                method: 'POST', redirect: 'error', cache: 'no-store', credentials: 'include', keepalive: true,
                headers: { 'X-Upload-View': view, 'X-Upload-Action': 'forget' }
            }).catch(() => {});
        }

        function clearImageKitSession() {
            ++imageKitEpoch;
            imageKitAccess = null;
            const dialog = document.getElementById('imagekit-access');
            if (dialog?.open) dialog.close('cancel');
            try {
                const endpoint = new URL(getImageKitAuthUrl(), location.href);
                if (endpoint.protocol === 'https:' && !endpoint.username && !endpoint.password &&
                    !endpoint.search && !endpoint.hash) {
                    forgetUploadCookie(endpoint.href, imageKitViewFor(endpoint.href));
                }
            } catch {}
            clearImageKitView();
        }

        function askImageKitAccess(endpoint, supported) {
            const dialog = document.getElementById('imagekit-access');
            if (dialog.open) throw new ImageKitAuthError("Hãy hoàn tất xác thực trước khi tải thêm ảnh.");
            const input = document.getElementById('imagekit-access-token');
            const remember = document.getElementById('imagekit-remember');
            document.getElementById('imagekit-session-option').hidden = !supported;
            remember.checked = false;
            document.getElementById('imagekit-auth-host').textContent = new URL(endpoint).host;
            dialog.returnValue = '';
            input.value = '';
            return new Promise(resolve => {
                dialog.onclose = () => {
                    const value = dialog.returnValue === 'confirm' ? input.value.trim() : '';
                    input.value = '';
                    resolve({ value, remember: supported && remember.checked });
                    remember.checked = false;
                };
                dialog.showModal();
            });
        }

        // Xếp lần lượt để các ảnh tải đồng thời không mở nhiều hộp thoại.
        // Mỗi ảnh vẫn phải có một chữ ký mới từ Worker.
        function getImageKitAuth() {
            const epoch = imageKitEpoch;
            const auth = imageKitQueue.then(() => authorizeImageKitFile(epoch));
            imageKitQueue = auth.then(() => {}, () => {});
            return auth;
        }

        async function authorizeImageKitFile(epoch) {
            const endpoint = new URL(getImageKitAuthUrl(), location.href);
            if (endpoint.protocol !== 'https:' || endpoint.username || endpoint.password || endpoint.search || endpoint.hash) {
                throw new ImageKitAuthError("Hãy cấu hình URL HTTPS của Worker trong Cài đặt hệ thống.");
            }
            function checkContext() {
                if (epoch !== imageKitEpoch || new URL(getImageKitAuthUrl(), location.href).href !== endpoint.href) {
                    throw new ImageKitAuthError("Phiên tải ảnh đã thay đổi. Hãy thử lại.");
                }
            }

            let supported = false;
            // Gửi yêu cầu dữ liệu. Kiểm tra phản hồi trước khi cập nhật màn hình.
            async function request(access = '', view = '', action = 'sign') {
                checkContext();
                const headers = {};
                if (access) headers.Authorization = 'Bearer ' + access;
                if (view) headers['X-Upload-View'] = view;
                if (action !== 'sign') headers['X-Upload-Action'] = action;
                let response;
                try {
                    response = await fetch(endpoint.href, {
                        method: 'POST', cache: 'no-store', redirect: 'error',
                        credentials: view ? 'include' : 'omit', headers
                    });
                } catch {
                    // Trình duyệt có thể chặn cookie khác trang. Thử giao thức cũ một lần.
                    checkContext();
                    if (view && action === 'sign') {
                        clearImageKitView();
                        return request(access);
                    }
                    throw new ImageKitAuthError("Không kết nối được với Worker. Kiểm tra URL và ALLOWED_ORIGIN.");
                }
                const data = await response.json().catch(() => null);
                checkContext();
                const issues={LOGIN_REQUIRED:'Phiên đăng nhập hết hạn. Hãy đăng nhập lại Admin.',NO_UPLOAD:'Tài khoản chưa có quyền tải ảnh.',STAFF_READ:'Không đọc được quyền quản trị trên Firebase.',AUTH_SERVICE:'Không kết nối được dịch vụ xác thực Firebase.'};
                if(!response.ok && Object.hasOwn(issues,data?.code))throw new ImageKitAuthError(issues[data.code]);
                if (response.status === 401 && data?.code === 'UPLOAD_TOKEN_REQUIRED') {
                    supported = data.tabSession === true;
                    return null;
                }
                if (response.status === 503 && data?.code === 'WORKER_NOT_CONFIGURED') {
                    throw new ImageKitAuthError("Hãy kiểm tra các biến cấu hình và khóa ImageKit trên Worker.");
                }
                if (action === 'verify') return response.ok && data?.verified === true;
                if (!response.ok || typeof data?.publicKey !== 'string' || !data.publicKey.startsWith('public_') ||
                    typeof data.token !== 'string' || !data.token || typeof data.signature !== 'string' ||
                    !data.signature || !Number.isInteger(data.expire)) {
                    const reason = ({
                        401: 'Worker yêu cầu xác thực. Kiểm tra quyền tải ảnh.',
                        403: 'Worker từ chối truy cập. Kiểm tra ALLOWED_ORIGIN và quyền tải ảnh.',
                        404: 'Không tìm thấy đường dẫn ký ảnh.',
                        405: 'Đường dẫn này không nhận yêu cầu POST.',
                        429: 'Quá nhiều yêu cầu. Vui lòng thử lại sau.'
                    })[response.status] || (!response.ok ? 'Worker báo lỗi.' :
                        !data ? 'Worker không trả về dữ liệu JSON.' : 'Dữ liệu ký ảnh thiếu hoặc sai định dạng.');
                    throw new ImageKitAuthError(reason + ' (HTTP ' + response.status + ') Kiểm tra Cài đặt hệ thống → Tải ảnh qua ImageKit.');
                }
                return data;
            }

            checkContext();
            // Chỉ gửi phiên Firebase tới Worker cố định của chùa.
            if(endpoint.href===new URL(IMAGEKIT_DEFAULT_AUTH_URL).href){
                const user=firebase.auth().currentUser;
                if(!user||user.uid!==account?.uid||leaving)throw new ImageKitAuthError('Hãy đăng nhập lại Admin.');
                const token=await user.getIdToken();
                if(firebase.auth().currentUser!==user||leaving)throw new ImageKitAuthError('Phiên đã thay đổi.');
                const auth=await request(token);
                if(auth)return auth;
                // Worker cũ vẫn dùng hộp nhập mã cho tới khi cập nhật.
            }
            const view = imageKitViewFor(endpoint.href);
            const access = !view && imageKitAccess?.endpoint === endpoint.href && imageKitAccess.until > Date.now()
                ? imageKitAccess.value : '';
            const current = await request(access, view);
            if (current) return current;
            imageKitAccess = null;
            clearImageKitView();
            const { value, remember } = await askImageKitAccess(endpoint.href, supported);
            checkContext();
            if (!value) throw new ImageKitAuthError("Đã hủy tải ảnh.");
            if (!/^[A-Za-z0-9_-]{24,128}$/.test(value) || /^(private|public)_/i.test(value)) {
                throw new ImageKitAuthError("Vui lòng sử dụng mã tải ảnh của Worker.");
            }
            const newView = remember
                ? Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('')
                : '';
            const auth = await request(value, newView);
            if (!auth) throw new ImageKitAuthError("Mã tải ảnh không đúng. Vui lòng thử lại.");
            if (newView) {
                let sessionReady = false;
                try {
                    if (await request('', newView, 'verify')) {
                        sessionStorage.setItem(UPLOAD_VIEW, JSON.stringify({ endpoint: endpoint.href, view: newView }));
                        sessionReady = imageKitViewFor(endpoint.href) === newView;
                    }
                } catch {
                    // Chặn cookie hoặc không cho ghi dữ liệu tab. Vẫn cho phép tải như bản trước.
                }
                checkContext();
                if (sessionReady) {
                    showToast('Đã ghi nhớ quyền tải ảnh trong tab này tối đa 4 giờ.');
                    return auth;
                }
                clearImageKitView();
                forgetUploadCookie(endpoint.href, newView);
                showToast('Trình duyệt không giữ được phiên. Sau khi tải lại trang, bạn cần nhập lại mã.', true);
            }
            // Khi không ghi nhớ, chỉ giữ trong bộ nhớ của trang như phiên bản trước.
            imageKitAccess = { endpoint: endpoint.href, value, until: remember ? Date.now() + 4 * 3600000 : Infinity };
            return auth;
        }

        function uploadToImageKit(file) {return idleVH58.track(uploadFileVH58(file))}
        async function uploadFileVH58(file) {
            // Mỗi tệp cần một chữ ký mới, kể cả khi tải nhiều ảnh cùng lúc.
            const { publicKey, token, expire, signature } = await getImageKitAuth();
            const form = new FormData();
            form.append('file', file);
            form.append('fileName', file.name);
            form.append('publicKey', publicKey);
            form.append('token', token);
            form.append('expire', String(expire));
            form.append('signature', signature);

            const response = await fetch('https://upload.imagekit.io/api/v1/files/upload', {
                method: 'POST', body: form, credentials: 'omit'
            });
            const result = await response.json().catch(() => null);
            if (!response.ok) {
                throw new Error(`ImageKit từ chối tải ảnh (HTTP ${response.status}).`);
            }
            if (typeof result?.url !== 'string' || !/^https:\/\/[^\s<>"']+$/i.test(result.url)) {
                throw new Error("ImageKit không trả về URL ảnh hợp lệ.");
            }
            return result.url;
        }

        async function uploadImageKitBatch(files, addImage, successMessage) {
            let uploaded = 0;
            let errorMessage = '';
            for (const file of files) {
                try {
                    const webpResult = await compressAndConvertToWebP(file, 1200, 0.82);
                    addImage(await uploadToImageKit(webpResult.file));
                    uploaded++;
                } catch (err) {
                    errorMessage = err.message;
                    if (err instanceof ImageKitAuthError) break;
                }
            }
            if (uploaded === files.length) showToast(successMessage);
            else showToast(`Đã tải ${uploaded}/${files.length} ảnh. ${errorMessage}`, true);
        }

        function handleDragOver(event) {
            event.preventDefault();
            event.stopPropagation();
            document.getElementById('imagekit-dropzone').classList.add('dropzone-active');
        }

        function handleDragLeave(event) {
            event.preventDefault();
            event.stopPropagation();
            document.getElementById('imagekit-dropzone').classList.remove('dropzone-active');
        }

        function handleDrop(event) {
            event.preventDefault();
            event.stopPropagation();
            document.getElementById('imagekit-dropzone').classList.remove('dropzone-active');
            const files = event.dataTransfer.files;
            if (files && files.length > 0) uploadImageToImageKit(files[0]);
        }

        function handleFileSelect(event) {
            const files = event.target.files;
            if (files && files.length > 0) uploadImageToImageKit(files[0]);
        }

        async function uploadImageToImageKit(file) {
            if (!file.type.startsWith('image/')) {
                showToast("Vui lòng chọn tệp hình ảnh hợp lệ!", true);
                return;
            }
            const loadingBox = document.getElementById('dropzone-loading');
            const statusText = document.getElementById('dropzone-status-text');

            loadingBox.classList.remove('hidden');
            statusText.textContent = `Đang nén ảnh "${file.name}" ...`;

            try {
                const webpResult = await compressAndConvertToWebP(file, 1200, 0.82);
                statusText.textContent = `Đã nén WebP (Tiết kiệm ${webpResult.savedPercent}%). Đang tải lên ImageKit...`;

                const imageUrl = await uploadToImageKit(webpResult.file);
                document.getElementById('news-error70').textContent='';
                document.getElementById('news-input-image').value = imageUrl;
                document.getElementById('news-preview-img').src = imageUrl;
                document.getElementById('news-preview-container').classList.remove('hidden');

                const origKb = Math.round(webpResult.originalSize / 1024);
                const newKb = Math.round(webpResult.compressedSize / 1024);
                showToast(`Nén WebP thành công! (${origKb}KB ➔ ${newKb}KB - Giảm ${webpResult.savedPercent}%)`);
            } catch (error) {
                document.getElementById('news-file-input').value = '';
                showToast("Lỗi tải ảnh: " + error.message, true);
            } finally {
                loadingBox.classList.add('hidden');
            }
        }

        function previewDirectUrl(url) {
            document.getElementById('news-error70').textContent='';
            if (url && url.startsWith('http')) {
                document.getElementById('news-preview-img').src = url;
                document.getElementById('news-preview-container').classList.remove('hidden');
            } else {
                document.getElementById('news-preview-container').classList.add('hidden');
            }
        }

        function clearNewsImage() {
            document.getElementById('news-input-image').value = '';
            document.getElementById('news-file-input').value = '';
            document.getElementById('news-preview-container').classList.add('hidden');
        }

        function generateSlug(str) {
            if (!str) return '';
            return str.toLowerCase()
                .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
                .replace(/[đĐ]/g, 'd')
                .replace(/([^0-9a-z-\s])/g, '')
                .replace(/(\s+)/g, '-')
                .replace(/-+/g, '-')
                .replace(/^-+|-+$/g, '');
        }

        function autoGenerateSlug() {
            const titleVal = document.getElementById('news-title').value;
            const slugInput = document.getElementById('news-slug');
            if (slugInput && !slugInput.dataset.manual) slugInput.value = generateSlug(titleVal);
        }

        function onCategoryChange(val) {
            const tagGroup = document.getElementById('news-tag-group');
            if (val === 'thong-bao') {
                tagGroup.style.display = 'block';
            } else {
                tagGroup.style.display = 'none';
            }
        }

        // V65 • Lựa chọn cho từng liên kết trong tin tức. Chỉ lưu thẻ a, không lưu mã nhúng.
const newsFB65=(()=>{
 // V65 • Phân loại bằng đường dẫn. Không đọc nội dung bên trong iframe Facebook.
 function fbKind65(url){
   const u=new URL(url),p=u.pathname.replace(/\/+$/,'');
   if(u.protocol!=='https:'||u.port||u.username||u.password||!/^(?:(?:www|web|m)\.)?facebook\.com$/i.test(u.hostname))return 'button';
   if(/^\/(?:share|groups|events|stories|photo|photo\.php|plugins|sharer|dialog|login)(?:\/|$)/i.test(p))return 'button';
   if(/^\/(?:[^/]+\/)?(?:reel|videos?|watch)\/[\w.-]+$/i.test(p)||
     (/^\/(?:watch|video\.php)$/i.test(p)&&u.searchParams.get('v')))return 'video';
   if(/^\/(?:[^/]+\/)?posts\/[\w.-]+$/i.test(p)||
     (/^\/(?:permalink|story)\.php$/i.test(p)&&u.searchParams.get('story_fbid')&&u.searchParams.get('id')))return 'post';
   return 'button'
 }
 function fbControls65(box,frame,auto){
   if(!frame)return;
   const toggle=document.createElement('button');
   toggle.type='button';
   toggle.style.cssText='display:inline-flex;align-items:center;justify-content:center;min-height:44px;margin:4px 0 4px 6px;padding:8px 12px;color:#315c78;background:#edf4f8;border:0;border-radius:10px;cursor:pointer;font-family:inherit;line-height:1.4;font-size:14px;font-weight:600;vertical-align:middle';
   toggle.textContent='Thu gọn';toggle.setAttribute('aria-expanded','true');
   box.append(toggle);
   let timer,watch;
   function stop(){
     clearTimeout(timer);watch?.disconnect();
     document.removeEventListener('securitypolicyviolation',blocked);
     frame.removeEventListener('load',stop);
     frame.removeEventListener('error',fail);
   }
   function fail(){stop();frame.remove();toggle.remove()}
   function blocked(e){
     if(['frame-src','child-src'].includes(e.effectiveDirective)&&e.disposition==='enforce'&&
       (e.blockedURI===frame.src||e.blockedURI==='https://www.facebook.com'))fail()
   }
   function start(){
     if(!frame.isConnected){stop();return}
     watch?.disconnect();
     // Chỉ tính thời gian khi khung sắp vào vùng nhìn thấy.
     frame.loading='eager';
     timer=setTimeout(fail,15000);
   }
   function monitor(){
     if(!auto)return;
     if(navigator.onLine===false){fail();return}
     frame.addEventListener('load',stop);
     frame.addEventListener('error',fail);
     document.addEventListener('securitypolicyviolation',blocked);
     if('IntersectionObserver' in window){
       watch=new IntersectionObserver(entries=>{
         if(!frame.isConnected)stop();
         else if(entries.some(e=>e.isIntersecting))start()
       },{rootMargin:'300px'});
       watch.observe(frame)
     }else queueMicrotask(start)
   }
   monitor();
   toggle.onclick=()=>{
     if(frame.parentNode){
       stop();frame.remove();toggle.textContent='Hiện lại';toggle.setAttribute('aria-expanded','false')
     }else{
       monitor();if(!toggle.parentNode)return;box.prepend(frame);toggle.textContent='Thu gọn';toggle.setAttribute('aria-expanded','true')
     }
   };
 }
 const host=/^(?:(?:www|web|m)\.)?facebook\.com$/i;
 function parse(raw){
   try{
     const u=new URL(raw.trim());
     if(u.protocol!=='https:'||!host.test(u.hostname)||u.port||u.username||u.password||u.pathname==='/'||/^\/(?:plugins|login|dialog|sharer(?:\.php)?|l\.php|logout|redirect)(?:\/|$)/i.test(u.pathname))return null;
     u.hostname='www.facebook.com';
     u.searchParams.delete('fbclid');
     const video=fbKind65(u.href)==='video'||/\/(?:videos?|reel|watch)(?:\/|$)/i.test(u.pathname);
     const share=/^\/share(?:\/|$)/i.test(u.pathname);
     return {href:u.href,video,share,kind:fbKind65(u.href)};
   }catch{return null}
 }
 function mode(a){
   if(!a||a.hasAttribute('data-img-preview')||!parse(a.getAttribute('href')))return '';
   const m=a.getAttribute('data-vh-fb');
   return m==='auto'||m==='button'||m==='embed'?m:(a.textContent.trim()===a.getAttribute('href').trim()?'embed':'');
 }
 function card(info,m){
   const box=document.createElement('span');
   box.style.cssText='display:block;width:100%;max-width:100%;margin:12px 0;text-align:left';
   if(m==='embed'||(m==='auto'&&info.kind!=='button')){
     const src=new URL('https://www.facebook.com/plugins/'+(info.video?'video':'post')+'.php');
     src.searchParams.set('href',info.href);
     src.searchParams.set('width',String(Math.max(250,Math.min(500,document.documentElement.clientWidth-68))));
     src.searchParams.set('show_text',info.video?'false':'true');
     const f=document.createElement('iframe');
     f.title=info.video?'Video Facebook':'Bài viết Facebook';
     f.style.cssText='width:100%;max-width:500px;display:block;border:0;border-radius:12px;margin:0 auto 12px;background:#f1f5f9;'+(info.video?'aspect-ratio:16/9;height:auto':'height:540px');
     f.allow='encrypted-media; picture-in-picture; fullscreen';
     f.setAttribute('sandbox','allow-scripts allow-same-origin allow-presentation allow-popups');
     f.referrerPolicy='strict-origin-when-cross-origin';f.src=src.href;box.append(f);
   }
   const a=document.createElement('a');
   a.href=info.href;a.target='_blank';a.rel='noopener noreferrer';
   a.textContent='Xem trên Facebook ↗︎';
   a.style.cssText='display:inline-flex;align-items:center;box-sizing:border-box;max-width:100%;min-height:44px;padding:10px 16px;border-radius:10px;color:#215592;background:#edf4fc;font:700 15px/1.4 var(--vh-ui-font,Arial,sans-serif);text-decoration:none';
   box.append(a);fbControls65(box,box.querySelector('iframe'),m==='auto');return box
 }
 function preview(fragment){
   for(const a of fragment.querySelectorAll('a[href]')){
     const m=mode(a);if(m)a.replaceWith(card(parse(a.href),m))
   }
 }
 const css=document.createElement('style');
 css.textContent=[
 '#wysiwyg-editor a[data-vh-fb]{cursor:pointer;display:block;width:fit-content;margin:6px 0;max-width:100%;overflow-wrap:anywhere;background:#edf4fc;color:#215592;border-radius:8px;padding:5px 10px;font-weight:700;text-decoration:none}',
 '#fb65{box-sizing:border-box;position:fixed;inset:0;margin:auto;width:min(540px,94vw);max-width:94vw;max-height:92vh;max-height:92dvh;overflow:auto;overscroll-behavior:contain;padding:0;background:white;color:#152946;border:0;border-radius:19px;box-shadow:0 15px 64px #10264642;font-size:15px;line-height:1.45}',
 '#fb65::backdrop{background:#0b193a91}',
 '#fb65 form{padding:clamp(15px,4vw,25px);margin:0;display:block}',
 '#fb65 h3{font-size:22px;font-weight:800;margin:0 0 18px;text-transform:none;color:#152946}',
 '#fb65 label{display:block;font-size:14px;font-weight:700;margin:0;text-transform:none;color:#253b59}',
 '#fb65 input[type=url]{width:100%;min-height:46px;box-sizing:border-box;border:1px solid #ced9eb;border-radius:10px;margin:6px 0 15px;padding:10px;font-size:16px;background:white;color:#152946}',
 '#fb65 .choice{display:flex;align-items:center;gap:10px;padding:10px;border:1px solid #dce4f0;border-radius:12px;margin:8px 0;cursor:pointer}',
 '#fb65 .choice:has(:checked){background:#eff6ff;border-color:#2563eb}',
 '#fb65 input[type=radio]{width:18px;height:18px;flex:none;accent-color:#245ddd;margin:0}',
 '#fb65 small,#fb65 p{display:block;font-size:13px;color:#51627b;font-weight:500;margin:3px 0 0}',
 '#fb65 [role=alert]{color:#a32939;font-size:14px;margin-top:8px}',
 '#fb65 .actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:15px}',
 '#fb65 button{min-height:44px;padding:8px 13px;font-size:14px;font-weight:750;border-radius:10px;border:0;background:#eef3f9;color:#294972;cursor:pointer;flex:1 1 auto}',
 '#fb65 button[type=submit]{color:white;background:#c51e60}',
 '#fb65 button:focus-visible,#fb65 input:focus-visible{outline:2px solid #255ce1;outline-offset:2px}',
 '#fb65 [data-view]{max-height:36vh;overflow:auto;border-radius:10px;margin-top:8px}',
 '#fb65 [data-view]:empty{display:none}',
 '@media(max-width:420px){#fb65 .actions{gap:6px}#fb65 .actions button{padding:8px 7px;font-size:13px}#fb65 .choice{padding:9px}#fb65 h3{margin-bottom:10px;font-size:20px}}'
 ].join('\n');
 document.head.append(css);
 function open(existing,commit){
   if(document.getElementById('fb65'))return;
   const d=document.createElement('dialog');d.id='fb65';d.setAttribute('aria-labelledby','fb65title');
   d.innerHTML='<form novalidate><h3 id="fb65title">Gắn liên kết Facebook</h3><label>Đường dẫn Facebook<input type="url" autofocus required placeholder="https://www.facebook.com/…" autocomplete="off"></label>'+
   '<label class="choice"><input name="display" type="radio" value="auto" checked><span>Tự động<small>Nhúng bài viết, kể cả bài có ảnh, và video. Link khác chỉ hiện nút.</small></span></label>'+
   '<label class="choice"><input name="display" type="radio" value="embed"><span>Nhúng trực tiếp<small>Hiện khung Facebook và nút mở bài gốc.</small></span></label>'+
   '<label class="choice"><input name="display" type="radio" value="button"><span>Chỉ hiện nút “Xem trên Facebook”<small>Mở bài gốc trong thẻ mới.</small></span></label>'+
   '<p data-hint role="status">Dán đường dẫn để kiểm tra cách hiển thị.</p><div role="alert"></div><div data-view></div>'+
   '<div class="actions"><button type="button" data-cancel>Hủy</button><button type="button" data-preview>Xem trước</button><button type="submit">Chèn vào bài</button></div></form>';
   const form=d.querySelector('form'),field=form.querySelector('input'),view=form.querySelector('[data-view]'),err=form.querySelector('[role=alert]');
   if(existing){field.value=existing.href;form.elements.display.value=mode(existing);form.querySelector('[type=submit]').textContent='Cập nhật'}
   function show(){
     view.replaceChildren();err.textContent='';
     const info=parse(field.value),m=form.elements.display.value;
     if(!info){err.textContent='Hãy dán đường dẫn HTTPS đến bài viết hoặc video trên Facebook.';return null}
     if(info.share&&m==='embed'){err.textContent='Link /share/ cần dùng chế độ chỉ hiện nút. Để nhúng, hãy mở bài gốc và sao chép địa chỉ trên thanh trình duyệt.';return null}
     return {info,m}
   }
   function describe(){
     const info=parse(field.value),m=form.elements.display.value;
     const hint=form.querySelector('[data-hint]');
     if(!info){hint.textContent='Dán đường dẫn để kiểm tra cách hiển thị.';return}
     if(m==='button'){hint.textContent='Chỉ hiển thị nút, không tải khung Facebook.';return}
     if(info.share||m==='auto'&&info.kind==='button'){
       hint.textContent=info.share?'Link chia sẻ chỉ hiện nút ở chế độ tự động. Muốn nhúng, hãy dán địa chỉ bài gốc.':'Chỉ hiện nút. Với bài có ảnh, hãy sao chép link của bài viết thay vì link riêng của ảnh.';return
     }
     hint.textContent=(info.video?'Nhúng video':'Nhúng bài viết')+'. Nếu Facebook báo lỗi trong khung, hãy chọn chỉ hiện nút.'
   }
   describe();
   form.oninput=()=>{view.replaceChildren();err.textContent='';describe()};
   form.querySelector('[data-preview]').onclick=()=>{
     const x=show();if(!x)return;
     view.append(card(x.info,x.m));view.scrollTop=0;d.scrollTop=d.scrollHeight;
   };
   form.querySelector('[data-cancel]').onclick=()=>d.close();
   form.onsubmit=e=>{
     e.preventDefault();const x=show();if(!x)return;
     const a=document.createElement('a');a.href=x.info.href;a.dataset.vhFb=x.m;
     a.title='Bấm để đổi liên kết hoặc cách hiển thị';
     a.textContent=(x.m==='button'||x.m==='auto'&&x.info.kind==='button')?'Xem trên Facebook':(x.info.video?'Video Facebook':'Bài viết Facebook');
     d.close();commit(a.outerHTML)
   };
   d.onclose=()=>{view.replaceChildren();d.remove()};
   document.body.append(d);d.showModal()
 }
 return {open,mode,preview};
})();

const NEWS_IMAGE_MAX=15;
function newsImageCount(source){
    if(typeof source==='string'){
        const t=document.createElement('template');t.innerHTML=source;source=t.content;
    }
    return source.querySelectorAll('a[data-img-preview],img:not(a[data-img-preview] img)').length;
}
const writer=(()=>{
 const by=id=>document.getElementById(id),ed=by('wysiwyg-editor'),tools=by('w-tools'),form=by('news-form'),page=form.querySelector('.w-page'),root=form.parentElement;
 const peek=document.createElement('div');
 peek.id='w-peek';peek.hidden=true;peek.setAttribute('role','tooltip');
 peek.innerHTML='<img alt=""><div></div>';
 document.body.append(peek);
 let active=null;
 function dismiss(){peek.hidden=true;active=null}
 function quickPreviewUrl(src){
   const url=new URL(src);
   // Chỉ thu nhỏ đường dẫn ImageKit trực tiếp, giữ nguyên link ký hoặc đã biến đổi.
   if(url.origin!=='https://ik.imagekit.io'||url.search||url.hash||url.pathname.includes('/tr:'))return src;
   return src+'?tr=w-360';
 }
 function showImage(a){
   if(!a||!a.closest('.vh-write,#wysiwyg-editor'))return;
   const src=safe(a.dataset.imgPreview);if(!src)return;
   if(active===a&&!peek.hidden)return;
   active=a;
   const img=peek.firstChild,caption=a.dataset.caption||a.title||'Ảnh trong bài';
   img.hidden=false;img.alt=caption;
   img.onerror=()=>{
     if(active!==a)return;
     if(img.src!==src){img.src=src;return}
     img.hidden=true;peek.lastChild.textContent='Không tải được ảnh xem trước';
   };
   peek.lastChild.textContent=caption;img.src=quickPreviewUrl(src);peek.hidden=false;
   const r=a.getBoundingClientRect(),w=peek.offsetWidth,h=peek.offsetHeight;
   peek.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+(r.width-w)/2))+'px';
   peek.style.top=Math.max(8,r.top>=h+12?r.top-h-8:Math.min(innerHeight-h-8,r.bottom+8))+'px';
 }
 const imgLink=e=>e.target.closest?.(':is(.vh-write,#wysiwyg-editor) a[data-img-preview]');
 document.addEventListener('pointerover',e=>{if(e.pointerType==='mouse')showImage(imgLink(e))});
 document.addEventListener('pointerout',e=>{if(e.pointerType==='mouse'&&imgLink(e)===active)dismiss()});
 document.addEventListener('click',e=>{
   const a=imgLink(e);if(!a)return;
   e.preventDefault();showImage(a)
 });
 document.addEventListener('focusin',e=>showImage(imgLink(e)));
 document.addEventListener('focusout',dismiss);
 document.addEventListener('pointerdown',e=>{if(active!==imgLink(e))dismiss()},true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'||e.target.closest?.('.vh-write,#wysiwyg-editor'))dismiss()});
 document.addEventListener('scroll',dismiss,true);
 window.addEventListener('resize',dismiss);

 const syncMap=new WeakMap();
 document.addEventListener('selectionchange',()=>{
   const node=getSelection()?.anchorNode;
   const host=(node?.nodeType===1?node:node?.parentElement)?.closest('.vh-write,#wysiwyg-editor');
   if(host)syncMap.get(host)?.()
 });
 function create(ed,tools,meter){
 let saved=null;
 const actions=[
 ['undo','Hoàn tác','rotate-left'],['redo','Làm lại','rotate-right'],null,
 ['bold','In đậm','bold'],['italic','In nghiêng','italic'],['underline','Gạch chân','underline'],['strikeThrough','Gạch ngang','strikethrough'],null,
 ['p','Đoạn văn','paragraph'],['h2','Tiêu đề lớn'],['h3','Tiêu đề nhỏ'],['blockquote','Trích dẫn','quote-left'],null,
 ['justifyLeft','Căn trái','align-left'],['justifyCenter','Căn giữa','align-center'],['justifyRight','Căn phải','align-right'],['justifyFull','Căn đều','align-justify'],null,
 ['insertUnorderedList','Danh sách dấu chấm','list-ul'],['insertOrderedList','Danh sách đánh số','list-ol'],
 ['link','Gắn liên kết','link'],['unlink','Bỏ liên kết','link-slash'],['removeFormat','Xóa định dạng chữ','eraser'],
 ['image','Chèn ảnh','image','Ảnh'],['facebook','Gắn bài Facebook','facebook','Facebook']];
 function safe(value){
   try{const u=new URL(value);return /^https?:$/.test(u.protocol)&&!u.username&&!u.password?u.href:''}catch{return ''}
 }
 function clean(html){
   const t=document.createElement('template');t.innerHTML=html;
   for(const el of t.content.querySelectorAll('*')){
     if(!/^(p|div|span|b|strong|i|em|s|del|strike|u|br|hr|ul|ol|li|h[1-6]|blockquote|a|img|figure|figcaption|pre|code|table|thead|tbody|tfoot|th|tr|td|caption|mark|sub|sup|small|font|center|iframe|abbr|cite|q|ins|dl|dt|dd)$/.test(el.localName)||el.namespaceURI!=='http://www.w3.org/1999/xhtml'){el.remove();continue}
     const st=el.style,style=['text-align','font-weight','font-style','text-decoration-line','color'].map(k=>[k,st.getPropertyValue(k)]);
     for(const a of [...el.attributes]){
       if(el.localName==='a'&&a.name==='data-vh-fb'&&['auto','button','embed'].includes(a.value))continue;
       if(['src','data-img-preview','href','data-href'].includes(a.name)){
         if(safe(a.value)||/^(?:\.\.?\/|\/[^/]|images\/|#)/.test(a.value))continue;
       }else if(['data-caption','alt','title','align','colspan','rowspan','start','color'].includes(a.name))continue;
       else if(a.name==='class'&&/^(fb-post|fb-video)$/.test(a.value))continue;
       el.removeAttribute(a.name);
     }
     for(const [key,val] of style)if(val)el.style.setProperty(key,val);
     if(el.localName==='iframe'){
       const src=safe(el.getAttribute('src'));if(!src||!/^https:\/\/(?:www\.)?(?:facebook\.com\/plugins\/|youtube(?:-nocookie)?\.com\/embed\/)/i.test(src)){el.remove();continue}
       el.setAttribute('sandbox','');el.loading='lazy';
     }
   }
   for(const a of t.content.querySelectorAll('a[data-img-preview]')){
      if(safe(a.dataset.imgPreview)){
        a.setAttribute('contenteditable','false');
        a.setAttribute('tabindex','0');
        a.textContent=a.dataset.caption?'Ảnh · '+a.dataset.caption:'Xem ảnh';
      }
   }
   return t.innerHTML
 }
 function capture(){
   const s=getSelection();
   if(s.rangeCount&&ed.contains(s.getRangeAt(0).commonAncestorContainer))saved=s.getRangeAt(0).cloneRange()
 }
 function restore(){
   ed.focus({preventScroll:true});
   if(!saved||!ed.contains(saved.commonAncestorContainer)){saved=document.createRange();saved.selectNodeContents(ed);saved.collapse(false)}
   const s=getSelection();s.removeAllRanges();s.addRange(saved.cloneRange())
 }
 function update(){
   const words=ed.textContent.trim().split(/\s+/).filter(Boolean).length;
   meter.textContent=words+' từ  ·  '+newsImageCount(ed)+(ed.id==='wysiwyg-editor'?' / '+NEWS_IMAGE_MAX:'')+' ảnh';
 }
 function sync(){
   if(!ed.contains(getSelection().anchorNode))return;
   capture();
   const tag=String(document.queryCommandValue('formatBlock')).toLowerCase();
   for(const b of tools.querySelectorAll('button')){
     const op=b.dataset.op;
     if(['p','h2','h3','blockquote'].includes(op))b.setAttribute('aria-pressed',String(tag===op));
     else if(/^(bold|italic|underline|strikeThrough|justify|insert.*List)/.test(op))b.setAttribute('aria-pressed',String(document.queryCommandState(op)));
   }
 }
 function insert(html){
   restore();document.execCommand('insertHTML',false,html);capture();update();sync()
 }
 function run(op){
   restore();capture();
   if(op==='image'){inlineNews=ed.id==='wysiwyg-editor';insertMedia=insert;by('w-caption').value='';by('w-caption').hidden=false;openInlineImageModal();return}
   if(op==='facebook'&&ed.id==='wysiwyg-editor'){
     const n=getSelection().anchorNode;
     const a=(n?.nodeType===1?n:n?.parentElement)?.closest('a[href]');
     if(a&&ed.contains(a)&&newsFB65.mode(a))editFB(a);
     else newsFB65.open(null,html=>insert('<p>'+html+'</p><p><br></p>'));
     return
   }
   if(op==='facebook'){insertMedia=insert;openFacebookEmbedModal();return}
   if(op==='link'){
     const value=prompt('Dán đường dẫn liên kết (https://…)');if(!value)return;
     const url=safe(value.trim());if(!url)return showToast('Đường dẫn không hợp lệ.',true);
     restore();
     if(getSelection().isCollapsed)return insert('<a href="'+regEsc(url)+'">'+regEsc(url)+'</a> ');
     document.execCommand('createLink',false,url);
   }else if(['p','h2','h3','blockquote'].includes(op)){
     const current=String(document.queryCommandValue('formatBlock')).toLowerCase();
     document.execCommand('formatBlock',false,current===op?'p':op);
   }else document.execCommand(op,false,null);
   capture();sync();update()
 }
 for(const action of actions){
   if(!action){tools.append(document.createElement('span'));continue}
   const [op,label,icon,text]=action,b=document.createElement('button');
   b.type='button';b.dataset.op=op;b.title=label;b.setAttribute('aria-label',label);
   b.innerHTML=icon?'<i aria-hidden="true" class="'+(op==='facebook'?'fa-brands':'fa-solid')+' fa-'+icon+'"></i>'+(text||''):op.toUpperCase();
   b.onmousedown=e=>e.preventDefault();b.onclick=()=>run(op);tools.append(b)
 }
 function editFB(a){
   newsFB65.open(a,html=>{
     if(!ed.contains(a))return;
     saved=document.createRange();saved.selectNode(a);insert(html)
   })
 }
 if(ed.id==='wysiwyg-editor')ed.addEventListener('click',e=>{
   const a=e.target.closest('a[href]');
   if(a&&newsFB65.mode(a)){e.preventDefault();editFB(a)}
 });
 syncMap.set(ed,sync);
 ed.addEventListener('input',update);ed.addEventListener('blur',capture);
 ed.addEventListener('paste',e=>{
   e.preventDefault();capture();
   const html=e.clipboardData.getData('text/html'),plain=e.clipboardData.getData('text/plain');
   if(html){
     const safeHtml=clean(html);
     const extra=newsImageCount(safeHtml);
     if(ed.id==='wysiwyg-editor' && extra && newsImageCount(ed)+extra>NEWS_IMAGE_MAX)
        return showToast('Tối đa 15 ảnh trong bài. Hãy giảm số ảnh trước khi dán.',true);
     insert(safeHtml);
   }else if(plain)document.execCommand('insertText',false,plain);
   else showToast('Dùng nút Ảnh để tải hình từ máy.',true)
 });
 ed.addEventListener('drop',e=>{e.preventDefault();showToast('Hãy chèn ảnh bằng nút Ảnh trên thanh công cụ.',true)});
 // V48 • Enter tách phần còn lại sang đoạn thường. Shift+Enter giữ dòng trong trích dẫn.
 function leaveQuote(e){
   if(ed.id!=='wysiwyg-editor'||e.isComposing||!e.cancelable)return false;
   const sel=getSelection();
   if(!sel.rangeCount)return false;
   const range=sel.getRangeAt(0), node=range.startContainer;
   let quote=(node.nodeType===1?node:node.parentElement)?.closest('blockquote');
   if(!quote||!ed.contains(quote))return false;
   while(quote.parentElement.closest('blockquote')&&ed.contains(quote.parentElement.closest('blockquote')))
       quote=quote.parentElement.closest('blockquote');
   if(!quote.contains(range.endContainer))return false;
   e.preventDefault();
   range.deleteContents();
   range.setEnd(quote,quote.childNodes.length);
   const tail=range.extractContents();
   const hasContent=el=>el.textContent.replace(/[\s\u200b]/g,'')||el.querySelector('img,figure,iframe,hr,table,[data-img-preview]');
   const para=document.createElement('p');
   // Bỏ vỏ đoạn lồng nhau do trình duyệt tạo, giữ định dạng chữ và các đoạn tiếp theo.
   let chunk=tail;
   while(chunk.firstChild?.matches?.('p,div,blockquote,h1,h2,h3,h4,h5,h6')){
       const block=chunk.firstChild;
       block.replaceWith(...block.childNodes);
   }
   while(chunk.firstChild&&!chunk.firstChild.matches?.('p,div,h1,h2,h3,h4,h5,h6,blockquote,ul,ol,figure,table,pre'))
       para.append(chunk.firstChild);
   if(!hasContent(para))para.replaceChildren(document.createElement('br'));
   quote.after(para,chunk);
   if(!hasContent(quote))quote.remove();
   sel.collapse(para,0);
   capture();sync();
   ed.dispatchEvent(new Event('input',{bubbles:true}));
   return true;
 }
 ed.addEventListener('beforeinput',e=>{
   if(e.inputType==='insertParagraph')leaveQuote(e);
 });
 ed.addEventListener('keydown',e=>{
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();run('link')}
   if(e.key!=='Enter'||e.shiftKey||e.isComposing||e.keyCode===229)return;
   if(leaveQuote(e))return;
   const s=getSelection();if(!s.isCollapsed||!s.rangeCount)return;
   const el=s.anchorNode?.parentElement?.closest('blockquote,h2,h3');if(!el||!ed.contains(el))return;
   const tail=s.getRangeAt(0).cloneRange();tail.setEnd(el,el.childNodes.length);
   if(tail.toString().trim())return;
   e.preventDefault();document.execCommand('insertParagraph');document.execCommand('formatBlock',false,'p');capture();
 });
 function previewBody(){
   const t=document.createElement('template');t.innerHTML=clean(ed.innerHTML);
   for(const a of t.content.querySelectorAll('a[data-img-preview]')){
      const src=safe(a.dataset.imgPreview);if(!src)continue;
      const photo=document.createElement('span'),img=document.createElement('img');
      img.loading='lazy';img.decoding='async';img.src=src;img.alt=a.dataset.caption||a.title||'Ảnh trong bài';photo.append(img);
      if(a.dataset.caption){const c=document.createElement('span');c.className='w-caption';c.textContent=a.dataset.caption;photo.append(c)}
      a.replaceWith(photo)
   }

   return t.innerHTML
 }

 function reset(raw){
   saved=null;
   ed.innerHTML=clean(raw);
   tools.querySelectorAll('[aria-pressed]').forEach(b=>b.setAttribute('aria-pressed','false'));
   ed.parentElement.scrollTop=0;
   update()
 }
 return {clean,safe,reset,insert,previewBody,update};
 }
 const {clean,safe,insert,previewBody,update,reset}=create(ed,tools,by('w-count'));
 function panel(settings){
   form.classList.toggle('settings',settings);
   root.querySelectorAll('.w-tabs button').forEach((b,i)=>b.setAttribute('aria-pressed',String(!!i===settings)));
   if(!settings)size()
 }
 function size(){const t=by('news-title');if(!t.clientWidth)return;t.style.height='auto';t.style.height=t.scrollHeight+'px'}
 window.addEventListener('resize',size);
 form.addEventListener('invalid',e=>{if(root.classList.contains('preview'))preview();panel(e.target!==by('news-title'))},true);
 function preview(){
   const show=root.classList.toggle('preview'),host=by('w-reader');
   host.hidden=!show;
   by('w-preview').innerHTML=show?'Quay lại':'<i class="fa-regular fa-eye"></i> Xem trước';
   if(!show){host.querySelector('article').replaceChildren();size();return}
   const url=safe(by('news-input-image').value.trim());
   const title=by('news-title').value.trim()||'Chưa có tiêu đề';
   host.querySelector('article').innerHTML='<small>'+regEsc(by('news-category').selectedOptions[0]?.text||'')+' · '+regEsc(by('news-date').value.split('-').reverse().join('/'))+'</small><h1>'+regEsc(title.normalize('NFC'))+'</h1>'+(url?'<img src="'+regEsc(url)+'" alt="">':'')+previewBody();
   newsFB65.preview(host.querySelector('article'));
   host.scrollTop=0
 }
 function start(){
   if(root.classList.contains('preview'))preview();
   by('news-error70').textContent='';reset(ed.innerHTML);panel(false);page.scrollTop=0;form.querySelector('aside').scrollTop=0;
   by('news-file-input').value='';by('news-slug').dataset.manual=by('news-key').value?'1':'';
   by('news-modal-title').textContent=by('news-key').value?'Sửa bài viết':'Viết bài mới';
   if(!by('news-key').value)by('w-count').textContent='0 từ';
   by('news-title').focus({preventScroll:true});tools.querySelectorAll('[aria-pressed]').forEach(b=>b.setAttribute('aria-pressed','false'));
   update();size()
 }
 return {create,insert,start,preview,panel,size,clean,safe,ed}
})();

 // Gắn thanh soạn thảo vào ô nội dung của từng mục.
 function attachComposer(ed,initial=''){
    const box=ed.closest('.vh-compose'),unit=writer.create(ed,box.querySelector('.vh-tools'),box.querySelector('.vh-meter'));
    unit.reset(initial);
    box.querySelector('.vh-review').onclick=()=>{
       const dialog=document.getElementById('vh-review-dialog'),body=dialog.querySelector('article'),stage=ed.closest('.history-stage-item');
       let title='',label='';
       if(stage){
          title=stage.querySelector('.stage-subtitle-input').value;label=stage.querySelector('.stage-badge-input').value

       }else if(ed.id==='monk-bio-editor'){
          title=['monk-halap','monk-name'].map(k=>document.getElementById(k).value.trim()).filter(Boolean).join(' ');
          label=document.getElementById('monk-role').value;
       }else{
          title=document.getElementById('about-arch-title').value;label=document.getElementById('about-arch-badge').value;
       }
       body.innerHTML='<small>'+regEsc(label)+'</small><h1>'+regEsc((title||box.querySelector('strong').textContent).normalize('NFC'))+'</h1>'+(unit.previewBody()||'<p>Chưa có nội dung.</p>');
       dialog.showModal();body.scrollTop=0
    };
    return unit
 }
 function bioPanel(info){
    document.getElementById('monk-form').classList.toggle('vh-info',info);
    document.querySelectorAll('.vh-profile-tabs button').forEach((b,i)=>b.setAttribute('aria-pressed',String(!!i===info)))
 }

 const bioComposer=attachComposer(document.getElementById('monk-bio-editor'));
 const archComposer=attachComposer(document.getElementById('about-arch-desc'));
 document.getElementById('monk-form').addEventListener('invalid',()=>bioPanel(true),true);
 document.getElementById('vh-review-dialog').addEventListener('close',e=>e.target.querySelector('article').replaceChildren());

let inlineImageRun = 0, inlineNews=false;
        function remainingSlots(){
            return inlineNews?Math.max(0,NEWS_IMAGE_MAX-newsImageCount(writer.ed)):Infinity;
        }
        function refreshQuota(){
            const quota=document.getElementById('inline-quota');
            quota.hidden=!inlineNews;
            if(!inlineNews)return;
            const url=document.getElementById('inline-image-url').value.trim();
            const left=Math.max(0,remainingSlots()-inlineBatch.length-(writer.safe(url)?1:0));
            quota.textContent='Tối đa 15 ảnh trong bài · Còn '+left+' chỗ. Ảnh đại diện tính riêng.';
        }
        function inlineImageNotice(message, error = false) {
            const box = document.getElementById('inline-image-notice');
            box.textContent = message;
            box.hidden = !message;
            box.style.color = error ? '#9f1239' : '#065f46';
            box.style.background = error ? '#fff1f2' : '#ecfdf5';
            if(message) box.scrollIntoView({block:'nearest'});
        }

        function inlineImageBusy(busy) {
            const btn=document.querySelector('#modal-inline-image button[onclick="confirmInsertInlineImage()"]');
            btn.disabled = busy;
            btn.textContent = busy ? 'Đang tải ảnh…' : 'CHÈN ẢNH';
            document.getElementById('inline-image-url').disabled = busy;
            document.getElementById('inline-file-input').disabled = busy;
        }

        function openInlineImageModal() {
            ++inlineImageRun;
            inlineImageBusy(false);
            inlineBatch=[];
            document.getElementById('inline-batch').inert=false;
            renderInlineBatch();
            inlineImageNotice('');
            const input = document.getElementById('inline-image-url');
            input.value = '';refreshQuota();
            input.oninput = () => {inlineImageNotice('');refreshQuota()};
            document.getElementById('inline-file-input').value = '';
            document.getElementById('modal-inline-image').classList.remove('hidden');
        }

        function closeInlineImageModal() {
            ++inlineImageRun;
            document.getElementById('w-caption').hidden=true;
            document.getElementById('modal-inline-image').classList.add('hidden');
        }

        let inlineBatch=[];
        function renderInlineBatch(){
            const list=document.getElementById('inline-batch');
            list.replaceChildren();
            document.getElementById('w-caption').hidden=inlineBatch.length>0;
            for(const [idx,row] of inlineBatch.entries()){
                const line=document.createElement('div');
                line.style.cssText='display:flex;gap:6px;align-items:center;min-width:0;margin:7px 0';
                const label=document.createElement('label');
                label.style.cssText='flex:1;min-width:0;overflow-wrap:anywhere';
                label.textContent=(idx+1)+'. '+row.name;
                const field=document.createElement('input');
                field.type='text';field.placeholder='Chú thích (tùy chọn)';field.value=row.caption;
                field.style.cssText='width:100%;padding:8px 10px;font-size:16px;margin:3px 0;border:1px solid #dae2ec;border-radius:9px;background:#f8fafc';
                field.oninput=()=>row.caption=field.value;
                label.append(field);
                const remove=document.createElement('button');
                remove.type='button';remove.textContent='×';remove.setAttribute('aria-label','Bỏ ảnh '+(idx+1));
                remove.style.cssText='color:#be123c;width:44px;height:44px;font-size:22px';
                remove.onclick=()=>{inlineBatch.splice(idx,1);renderInlineBatch();inlineImageNotice('')};
                line.append(label,remove);list.append(line);
            }
            list.hidden=!inlineBatch.length;refreshQuota();
            const btn=document.querySelector('#modal-inline-image .vh-save-row button:last-child');
            btn.textContent=inlineBatch.length?'Chèn '+inlineBatch.length+' ảnh':'Chèn ảnh';
        }
        async function processInlineImageFile(event){
            const files=Array.from(event.target.files);
            if(!files.length)return;
            const slots=remainingSlots()-inlineBatch.length-(writer.safe(document.getElementById('inline-image-url').value.trim())?1:0);
            if(files.length>slots){
                event.target.value='';
                return inlineImageNotice(slots>0?'Chỉ còn '+slots+' chỗ. Hãy chọn lại tối đa '+slots+' ảnh. Chưa tải nhóm vừa chọn.':'Đã đủ 15 ảnh. Hãy bỏ bớt ảnh trước khi thêm.',true);
            }
            const run=++inlineImageRun;
            const input=document.getElementById('inline-image-url');
            const list=document.getElementById('inline-batch');
            const caption=document.getElementById('w-caption');
            const errors=[],added=[];
            inlineImageBusy(true);
            list.inert=true;
            try{
                for(const [i,file] of files.entries()){
                    inlineImageNotice('Đang xử lý ảnh '+(i+1)+' / '+files.length+' · '+file.name);
                    try{
                        const result=await compressAndConvertToWebP(file,1200,0.82);
                        if(run!==inlineImageRun)return;
                        const src=await uploadToImageKit(result.file);
                        if(run!==inlineImageRun)return;
                        added.push({src,name:file.name,caption:''});
                    }catch(err){
                        if(run!==inlineImageRun)return;
                        errors.push(file.name+' — '+err.message);
                        if(err instanceof ImageKitAuthError)break;
                    }
                }
                if(added.length){
                    if(!inlineBatch.length && writer.safe(input.value.trim())){
                        inlineBatch.push({src:writer.safe(input.value.trim()),caption:caption.value,name:'Ảnh đã chọn'});
                        input.value='';caption.value='';
                    }
                    if(files.length===1&&!inlineBatch.length){
                        input.value=added[0].src;
                    }else{
                        if(!inlineBatch.length)added[0].caption=caption.value;
                        caption.value='';input.value='';inlineBatch.push(...added);
                    }
                }
                inlineImageNotice('Đã tải '+added.length+'/'+files.length+' ảnh. '+(errors.length?
                    errors.slice(0,2).join(' · ')+' Có thể chọn lại tệp bị lỗi hoặc dán URL.':'Bấm Chèn ảnh để thêm vào bài.'),!!errors.length);
            }finally{
                if(run===inlineImageRun){
                    list.inert=false;inlineImageBusy(false);event.target.value='';renderInlineBatch();
                }
            }
        }
        function confirmInsertInlineImage() {
            const input=document.getElementById('inline-image-url');
            if(input.disabled)return;
            const rows=[...inlineBatch],url=input.value.trim();
            if(url){
                const src=writer.safe(url);
                if(!src)return inlineImageNotice('Hãy nhập liên kết ảnh HTTP hoặc HTTPS hợp lệ.',true);
                rows.push({src,caption:rows.length?'':document.getElementById('w-caption').value});
            }
            if(!rows.length)return inlineImageNotice('Vui lòng chọn ảnh hoặc dán URL ảnh.',true);
            if(rows.length>remainingSlots())return inlineImageNotice('Tối đa 15 ảnh trong nội dung. Hãy bỏ bớt ảnh hoặc URL.',true);
            const html=rows.map(row=>{
                const src=regEsc(row.src),caption=regEsc(row.caption.trim());
                return '<a href="'+src+'" data-img-preview="'+src+'" data-caption="'+caption+'" contenteditable="false" tabindex="0">'+(caption?'Ảnh · '+caption:'Xem ảnh')+'</a>&nbsp;';
            }).join(' ');
            closeInlineImageModal();insertMedia(html);
        }

        function openFacebookEmbedModal() {
            document.getElementById('fb-post-url').value = '';
            document.getElementById('modal-facebook-embed').classList.remove('hidden');
        }

        function closeFacebookEmbedModal() {
            document.getElementById('modal-facebook-embed').classList.add('hidden');
        }

        function confirmInsertFacebookEmbed() {
            const fbUrl = document.getElementById('fb-post-url').value.trim();
            if (!fbUrl) {
                showToast("Vui lòng nhập đường dẫn Facebook!", true);
                return;
            }
            const src=writer.safe(fbUrl);
            if(!/^https:\/\/(?:(?:www|web|m)\.)?facebook\.com\/(?!plugins\/|login\/|dialog\/|sharer|l\.php).+/i.test(src))return showToast('Hãy dán liên kết bài viết công khai trên Facebook.',true);
            closeFacebookEmbedModal();
            insertMedia('<p><a href="'+regEsc(src)+'">'+regEsc(src)+'</a></p><p><br></p>');
        }

        // Ẩn chức năng theo vai trò. Quyền dữ liệu vẫn do Firebase Rules kiểm tra.
        function applyRolePermissions() {
            const unrestricted = currentAdminRole === 'super';
            const role = {
                super: ['Quản trị viên', 'ADMIN', 'bg-rose-100 text-rose-700'],
                editor: ['Biên tập viên', 'BIÊN TẬP', 'bg-blue-100 text-blue-700'],
                viewer: ['Theo dõi', 'THEO DÕI', 'bg-emerald-100 text-emerald-800']
            }[currentAdminRole] || ['Theo dõi', 'THEO DÕI', 'bg-slate-100 text-slate-700'];
            const name = account.name || role[0];
            document.getElementById('admin-display-name').textContent = name;
            document.getElementById('vh-drawer-name').textContent = name;
            document.getElementById('mobile-drawer-role-badge').textContent = role[0];
            const badge = document.getElementById('sidebar-role-badge');
            badge.textContent = 'QUYỀN: ' + role[1];
            badge.className = 'inline-block mt-1 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase shadow-sm ' + role[2];
            for(const key of SYSTEM_TABS) v19id('nav-'+key+'-wrapper').hidden=!allowed(key);
            for(const id of ['vh-system-line','vh-system-label'])v19id(id).hidden=!SYSTEM_TABS.some(t=>allowed(t));
            for(const el of document.querySelectorAll('[onclick^="switchTab"]')){
              const key=el.getAttribute('onclick').split("'")[1];
              el.classList.toggle('vh-denied',!allowed(key));
            }
            const quick=v19id('quick-action-buttons');
            Array.from(quick.children).forEach((el,i)=>el.classList.toggle('vh-denied',!editable(['qa','news','videos','gioithieu'][i])));
            quick.parentElement.classList.toggle('vh-denied',!quick.querySelector('button:not(.vh-denied)'));
            v19id('overview-recent-news-list').parentElement.classList.toggle('vh-denied',!allowed('news'));
            if(!unrestricted){
              v19id("setting-imagekit-auth-url").parentElement.parentElement.classList.add("vh-denied");
              if(currentAdminRole==="viewer"){
                for(const el of document.querySelectorAll("#tab-sec-settings input,#tab-sec-gioithieu input,#tab-sec-gioithieu textarea"))el.disabled=true;
                for(const el of document.querySelectorAll("#vh-page section:not(#tab-sec-overview) button[onclick]"))if(/^(openNewsModal|openVideoModal|openMonkModal|openMenuModal|toggleFooterEditMode|addHistoryStageItem|triggerArchBatchUpload|openTagManagerModal)/.test(el.getAttribute("onclick")))el.classList.add("vh-denied");
              }
              const panel=document.createElement('div');panel.className='flex flex-wrap gap-2';
              for(const t of sections.filter(t=>allowed(t))){
                const b=document.createElement('button'); b.className='rounded-xl bg-blue-50 text-blue-800 px-4 py-3 font-bold';
                b.textContent=TAB_LABELS[t];b.onclick=()=>switchTab(t);panel.append(b);
              }
              if(!panel.children.length)panel.textContent='Chưa được cấp danh mục. Vui lòng liên hệ Super Admin.';
              document.querySelector('.av-land').after(panel);
            }
        }

        const SYSTEM_TABS = ['menu', 'home', 'footer', 'permissions', 'settings'];
        const desktopNav = window.matchMedia('(min-width: 1024px)');
        let drawerTrigger = null;
        let drawerWatcher = null;

        // Chuyển mục quản trị và đồng bộ trạng thái menu điện thoại.
        function switchTab(tabName) {
            const section = document.getElementById('tab-sec-' + tabName);
            const selected = document.getElementById('tab-btn-' + tabName);
if(!section||!selected||!allowed(tabName))return;
            
            if(tabName==='overview')window.analytics68?.();
            if(tabName==='home')window.openHome49?.();

            document.querySelectorAll('section[id^="tab-sec-"]').forEach(el => el.classList.toggle('hidden', el !== section));
            document.querySelectorAll('#admin-sidebar .tab-btn').forEach(btn => {
                const active = btn === selected;
                btn.classList.toggle('active', active);
                if (active) btn.setAttribute('aria-current', 'page');
                else btn.removeAttribute('aria-current');
            });
            const quick = document.querySelectorAll('#mobile-quick-nav [data-nav-target]');
            let hasShortcut = false;
            quick.forEach(btn => {
                const active = btn.dataset.navTarget === tabName;
                btn.classList.toggle('is-current', active);
                if (active) {
                    hasShortcut = true;
                    btn.setAttribute('aria-current', 'page');
                } else btn.removeAttribute('aria-current');
            });
            document.getElementById('vh-more').classList.toggle('is-current', !hasShortcut);
            document.getElementById('mobile-active-tab-subtitle').textContent = TAB_LABELS[tabName];
            if (!desktopNav.matches) {
                const wasOpen = document.documentElement.classList.contains('vh-drawer-open');
                closeMobileDrawer(false);
                if (wasOpen) document.getElementById('vh-page').focus({ preventScroll: true });
                window.scrollTo(0, 0);
            }
            try { localStorage.setItem('vinhhung_admin_active_tab', tabName); } catch {}
            if (tabName === 'overview') {
                if(canRecords)updateOverviewPhatTuStats();
            } else if (tabName === 'phattuc') {
                reloadReg();
            }
        }

// Chỉ tải dữ liệu thuộc các danh mục tài khoản được phép xem.
async function loadAllData(){
 const loaders={news:[loadTags,loadNews],qa:[loadQA],videos:[loadVideos],monks:[loadMonks],menu:[loadMenu],permissions:[loadAdminAccounts],footer:[loadFooterConfigData],gioithieu:[loadAboutConfigData],settings:[loadMaintenanceState,loadRegistrationFormsState],phattuc:[reloadReg]};
 await Promise.all(Object.keys(loaders).filter(t=>allowed(t)).flatMap(t=>loaders[t].map(fn=>fn())));
}

        /* --- VIDEOS LOGIC --- */

        /* --- Q&A LOGIC --- */

        /* --- MONKS LOGIC --- */

        /* ==============================================================
           DANH SÁCH PHẬT TỬ LOGIC (CẦU SIÊU, CẦU AN, QUY Y)
           - ĐÃ ĐỒNG BỘ CHÍNH XÁC VỚI CẤU TRÚC DỮ LIỆU TỪ 3 FORM ĐĂNG KÝ
           ============================================================== */
        
// Helper trích xuất thông tin Tín Chủ (Hỗ trợ cả object lồng nhau `sender` từ form mới và trường phẳng cũ)

        // Helper trích xuất danh sách Hương linh (Cầu Siêu)

        // Helper trích xuất danh sách Thành viên (Cầu An)

        const regTypes={causieu:['Cầu siêu','dove','Hương linh','Cau_Sieu','7042C1'],cauan:['Cầu an','hands-praying','Thành viên','Cau_An','1962C6'],quyy:['Quy y','dharmachakra','Phát nguyện','Quy_Y','007967']};
const regId=id=>document.getElementById(id);
const regEsc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const foldReg=x=>String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d').replace(/\s+/g,' ').trim();
let regType='causieu',regPage=1,regCache={},regSeq=0,regPending=null,regBusy=false;

/* --- MENU LOGIC --- */

        let menuMoving = false;

        /* --- DRAG AND DROP FOR MONKS & MENU --- */

        /* --- ADMIN ACCOUNTS & PERMISSIONS --- */
let staffListening=false;

const sections=Object.keys(TAB_LABELS).filter(t=>!['overview','permissions','home'].includes(t));
const roles20={super:'Super Admin',editor:'Biên tập viên',viewer:'Chỉ xem'};

window.addEventListener('pagehide',clearPin);
const deviceKey='vh-pin-device-v21';

const own=v19id('own-dialog'), ownForm=v19id('own-form');
let pendingOwn=false;
own.oncancel=e=>{if(pendingOwn)e.preventDefault()};
own.onclose=clearOwn;
window.addEventListener('pagehide',()=>{own.close();clearOwn()});
v19id('own-close').onclick=()=>{if(!pendingOwn)own.close()};
v19id('own-start').onclick=()=>{
 if(account?.role!=='super'||pendingOwn)return;
 clearOwn();v19id('own-name').textContent=account.name;own.showModal();
};
ownForm.onsubmit=async e=>{
 e.preventDefault();if(pendingOwn||account?.role!=='super')return;
 const pin=v19id('own-pin').value,msg=v19id('own-alert');
 if(!/^\d{6}$/.test(pin)||pin!==v19id('own-repeat').value){msg.textContent='Nhập lại cùng một mã 6 số.';return}
 if(weakPin(pin)){msg.textContent='Mã quá dễ đoán.';return}
 pendingOwn=v19id('own-submit').disabled=true;
 try{
  await pinAPI('set',{uid:account.uid,pin});
  own.close();showToast('Đã lưu PIN dùng trên mọi thiết bị.');
 }catch(err){msg.textContent=err.vh35||'Chưa lưu được. Hãy đăng nhập lại.'}
 finally{pendingOwn=v19id('own-submit').disabled=false}
};
let loginMode='pin';
let editing='',saving=false,resetting=false;

        /* --- CONFIRM MODAL & MOBILE DRAWER CONTROLS --- */

        // Trạng thái điều hướng tách khỏi hiệu ứng để không kẹt khi chạm liên tục.
        function setDrawerState(open) {
            const sidebar = document.getElementById('admin-sidebar');
            document.documentElement.classList.toggle('vh-drawer-open', open);
            document.querySelectorAll('[aria-controls="admin-sidebar"]').forEach(btn => {
                btn.setAttribute('aria-expanded', String(open));
            });
            for (const id of ['vh-header', 'mobile-quick-nav', 'vh-page']) {
                document.getElementById(id).toggleAttribute('inert', open);
            }
            const concealed = !desktopNav.matches && !open;
            sidebar.toggleAttribute('inert', concealed);
            if (concealed) sidebar.setAttribute('aria-hidden', 'true');
            else sidebar.removeAttribute('aria-hidden');
            if (open) {
                sidebar.setAttribute('role', 'dialog');
                sidebar.setAttribute('aria-modal', 'true');
            } else {
                sidebar.removeAttribute('role');
                sidebar.removeAttribute('aria-modal');
            }
        }

        function openMobileDrawer(trigger) {
            if (desktopNav.matches || !document.body.classList.contains('vh-signed-in') ||
                document.documentElement.classList.contains('vh-drawer-open')) return;
            drawerTrigger = trigger || document.getElementById('header-mobile-menu-btn');
            setDrawerState(true);
            const list = document.querySelector('#admin-sidebar .sidebar-scroll');
            const active = list.querySelector('.tab-btn.active');
            if (active) {
                const row = active.getBoundingClientRect();
                const area = list.getBoundingClientRect();
                if (row.top < area.top || row.bottom > area.bottom) list.scrollTop += row.top - area.top - 18;
                if (active.id === 'tab-btn-overview') list.scrollTop = 0;
            }
            document.getElementById('vh-close-menu').focus({ preventScroll: true });
            // Nút Quay lại của Android trên trình duyệt hỗ trợ CloseWatcher.
            if (typeof window.CloseWatcher === 'function') {
                try {
                    drawerWatcher = new CloseWatcher();
                    drawerWatcher.addEventListener('close', () => closeMobileDrawer(), { once: true });
                } catch {}
            }
        }

        function closeMobileDrawer(restoreFocus = true) {
            const open = document.documentElement.classList.contains('vh-drawer-open');
            if (drawerWatcher) { drawerWatcher.destroy(); drawerWatcher = null; }
            const sidebar = document.getElementById('admin-sidebar');
            if (sidebar.contains(document.activeElement) && !desktopNav.matches) document.activeElement.blur();
            setDrawerState(false);
            if (open && restoreFocus && !desktopNav.matches) drawerTrigger?.focus({ preventScroll: true });
            drawerTrigger = null;
        }

        // Menu bên trái, thanh dưới và điều hướng bằng bàn phím.
        function setupAdminNavigation() {
            const sidebar = document.getElementById('admin-sidebar');
            const onLayoutChange = () => {
                closeMobileDrawer(false);
                document.querySelectorAll('#menu-table-body .draggable-row').forEach(row => { row.draggable = desktopNav.matches; });
            };
            onLayoutChange();
            if (desktopNav.addEventListener) desktopNav.addEventListener('change', onLayoutChange);
            else desktopNav.addListener(onLayoutChange);
            document.addEventListener('keydown', event => {
                if (!document.documentElement.classList.contains('vh-drawer-open')) return;
                if (event.key === 'Escape') {
                    event.preventDefault();
                    closeMobileDrawer();
                } else if (event.key === 'Tab') {
                    const items = [...sidebar.querySelectorAll('button:not(:disabled), a[href]')].filter(el => el.getClientRects().length);
                    const first = items[0], last = items[items.length - 1];
                    if (first && (event.shiftKey ? document.activeElement === first : document.activeElement === last)) {
                        event.preventDefault();
                        (event.shiftKey ? last : first).focus();
                    }
                }
            });
        }

// V58 • Mỗi tab Admin dùng phiên riêng. Cảnh báo trước khi hết hạn một phút.
const idleVH58=(()=>{
 'use strict';
 const LIMIT=30*60000, WARNING=60000, KEY='vh58-last';
 let uid='',last=0,timer,dialog,pending=0,expired=false,stored=0;
 function persist(force=false){
   if(!force&&last-stored<1000)return;
   try{sessionStorage.setItem(KEY,JSON.stringify({uid,last}));stored=last}catch{}
 }
 function stop(){
   clearTimeout(timer);uid='';
   try{sessionStorage.removeItem(KEY)}catch{}
   if(dialog?.open)dialog.close();
 }
 function begin(id){
   if(uid===id)return !expired;
   uid=id;last=Date.now();
   try{
     const rec=JSON.parse(sessionStorage.getItem(KEY));
     if(rec?.uid===id&&Number.isFinite(rec.last))last=Math.min(last,rec.last);
   }catch{}
   persist(true);check();return !expired;
 }
 function schedule(ms){clearTimeout(timer);timer=setTimeout(check,Math.max(1,ms))}
 function message(){
   if(!dialog){
     dialog=document.createElement('dialog');
     dialog.id='vh58-warning';
     dialog.setAttribute('aria-labelledby','vh58-title');
     dialog.setAttribute('aria-describedby','vh58-info');
     dialog.innerHTML='<h2 id="vh58-title"></h2><p id="vh58-info"></p><button type="button">Tiếp tục làm việc</button>';
     const style=document.createElement('style');
     style.textContent=`
       #vh58-warning[open]{display:block;position:fixed;inset:0;margin:auto;box-sizing:border-box;width:min(390px,92vw);height:fit-content;padding:24px;background:white;color:#142e48;border:0;border-radius:18px;box-shadow:0 16px 72px #0015253d;text-align:center;font:15px/1.6 system-ui}
       #vh58-warning::backdrop{background:#0a203abf}
       #vh58-warning h2{font:bold 21px/1.3 system-ui;margin:0}
       #vh58-warning p{margin:14px 0;color:#42546a}
       #vh58-warning button{background:#1556bc;color:white;padding:12px 18px;border-radius:10px;font-weight:bold;cursor:pointer}
       #vh58-warning button[hidden]{display:none!important}
       html.vh58-expired body>*:not(#vh58-warning){visibility:hidden!important}`;
     document.head.append(style);document.body.append(dialog);
     dialog.addEventListener('cancel',e=>e.preventDefault());
     dialog.querySelector('button').onclick=()=>{
       if(expired||Date.now()-last>=LIMIT)return check();
       dialog.close();last=Date.now();persist(true);check();
     };
   }
   const seconds=Math.max(0,Math.ceil((last+LIMIT-Date.now())/1000));
   dialog.querySelector('h2').textContent=expired?'Phiên làm việc đã khóa':'Bạn còn đang làm việc?';
   dialog.querySelector('p').textContent=expired?'Đang chờ lưu dữ liệu trước khi đăng xuất. Vui lòng giữ kết nối mạng và để tab này mở.':
      'Bạn sẽ được đăng xuất sau '+seconds+' giây. Hãy chọn tiếp tục để lưu những thay đổi còn dang dở.';
   dialog.querySelector('button').hidden=expired;
   if(!dialog.open)dialog.showModal();
 }
 function check(){
   if(!uid||leaving)return;
   const left=last+LIMIT-Date.now();
   if(left<=0||expired){
     expired=true;
     document.documentElement.classList.add('vh58-expired');
     if(pending){message();schedule(1000);return}
     logoutAdmin();return;
   }
   if(left<=WARNING){message();schedule(Math.min(1000,left))}
   else schedule(left-WARNING);
 }
 function activity(e){
   if(!uid||leaving||!e.isTrusted)return;
   const now=Date.now();
   if(expired||now-last>=LIMIT){
     if(e.cancelable)e.preventDefault();
     e.stopImmediatePropagation();check();return;
   }
   if(dialog?.open||document.hidden)return;
   if(e.type==='pointermove'&&now-last<1000)return;
   last=now;persist();schedule(LIMIT-WARNING);
 }
 for(const e of ['pointerdown','pointermove','keydown','wheel','touchstart','input','click','submit'])
   window.addEventListener(e,activity,true);
 document.addEventListener('visibilitychange',check);
 window.addEventListener('pageshow',check);
 window.addEventListener('focus',check);
 window.addEventListener('pagehide',()=>{if(uid)persist(true)});
 // Sau khi đã hết phiên và đăng xuất, tránh màn hình trống nếu trình duyệt chặn tải lại.
 window.addEventListener('beforeunload',e=>{if(expired&&leaving)e.stopImmediatePropagation()},true);
 // Theo dõi Promise ghi dữ liệu. Giữ nguyên kết quả, kể cả Reference trả về từ push().
 function track(result){
   if(!uid||leaving||!result||typeof result.then!=='function')return result;
   pending++;
   const done=()=>{pending--;if(expired)setTimeout(check,0)};
   Promise.resolve(result).then(done,done);
   return result;
 }
 const proto=Object.getPrototypeOf(database.ref());
 for(const key of ['set','update','remove','transaction','push','setWithPriority','setPriority']){
   const fn=proto[key];
   if(typeof fn!=='function')continue;
   proto[key]=function(...args){
     const result=fn.apply(this,args);
     if((key==='push'&&args[0]==null)||this.toString().includes('/admin_presence/'))return result;
     return track(result);
   };
 }
 return {begin,stop,track};
})();
