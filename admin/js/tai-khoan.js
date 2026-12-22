/* Chùa Vĩnh Hưng • Quản trị tai-khoan • Các hàm dùng chung dữ liệu và quyền trong he-thong.js. */
function loadAdminAccounts(){
 if(currentAdminRole!=='super'||staffListening)return;
 staffListening=true;
 database.ref('vh19_staff').on('value',s=>{
  adminAccountsData=s.val()||{};liveAdmin.render();renderAdminAccountsTable()
 },()=>showToast('Không đọc được phân quyền.',true));
}

function allowed(t,a=account){
 if(t==='home')t='footer'; // Dùng đúng quyền của nhánh footer_config.
 return !!a && Object.hasOwn(TAB_LABELS,t) && (a.role==='super'||t==='overview'||
 (sections.includes(t)&&a.access?.[t]===true&&(t!=='phattuc'||a.records===true)));
}

function editable(t){return allowed(t)&&account.role!=='viewer'}

function clearPin(){
 for(const id of ['set-pin','repeat-pin'])v19id(id).value='';
 v19id('pin-alert').textContent='';
}

function weakPin(value){return /^(\d)\1{5}$|^(\d{2})\2{2}$|^(\d{3})\3$/.test(value)||'0123456789012345'.includes(value)||'9876543210987654'.includes(value);}

function validPin(){
 const value=v19id('set-pin').value;
 const weak=weakPin(value);
 const msg=!/^[0-9]{6}$/.test(value)?'Cần nhập đúng 6 chữ số.':weak?'Mã quá dễ đoán. Hãy chọn dãy số khác.':value!==v19id('repeat-pin').value?'Hai mã PIN chưa trùng nhau.':'';
 v19id('pin-alert').textContent=msg;
 return !msg
}

function device(){
 if(initialDevice)return initialDevice;
 try{return localStorage.getItem(deviceKey)||''}catch{return ''}
}

async function pinCredentials(seed,pin){
 if(!/^[a-f0-9]{64}(?:\.[A-Za-z0-9_-]{3,480})?$/.test(seed)||!/^\d{6}$/.test(pin))throw Error('invalid');
 const enc=new TextEncoder();
 const key=await crypto.subtle.importKey('raw',enc.encode(seed.slice(24)+':'+pin),'PBKDF2',false,['deriveBits']);
 const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt:enc.encode('vh21:'+seed.slice(0,24))},key,256);
 return [registeredMail(seed),'Vh!2'+btoa(String.fromCharCode(...new Uint8Array(bits)))];
}

function newDevice(){
 return Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
}

function registeredMail(seed){
 if(!seed.includes('.'))return 'vh21.'+seed.slice(0,24)+'@staff.invalid';
 return new TextDecoder().decode(Uint8Array.from(atob(seed.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)));
}

function clearOwn(){ownForm.reset();v19id('own-alert').textContent=''}

// Địa chỉ được cố định trong tệp cấu hình. Không lấy URL từ tham số, biểu mẫu hoặc localStorage.
async function pinAPI(action,data={}){
 const url=String(window.VH_PIN_WORKER||'').trim().replace(/\/+$/,'');
 const error=vh35=>Object.assign(new Error(vh35),{vh35});
 if(!/^https:\/\/[a-z0-9.-]+\.workers\.dev$/.test(url))throw error('Chưa cài địa chỉ Worker trong admin/pin-config.js. Có thể dùng email dự phòng.');
 const headers={'Content-Type':'application/json'};
 if(action!=='login')headers.Authorization='Bearer '+await firebase.auth().currentUser.getIdToken();
 const messages={LIMIT:'Tạm giới hạn đăng nhập. Thử lại sau hoặc dùng email dự phòng.',PIN:'PIN chưa đúng hoặc chưa được đặt. Hãy kiểm tra với Super Admin.',DUPLICATE:'Mã đã được dùng. Hãy chọn mã khác.',WEAK:'Mã quá dễ đoán.',DENIED:'Kiểm tra quyền Super Admin, phiên đăng nhập và tên miền.'};
 let r,d;
 try{
  r=await fetch(url+'/'+action,{method:'POST',headers,body:JSON.stringify(data),credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(18000)});
  d=await r.json();
 }catch{throw error('Không kết nối được Worker PIN. Kiểm tra mạng, địa chỉ và tên miền cho phép.')}
 if(!r.ok||!(action==='login'?d.token:d.ok))throw Object.assign(error(messages[d.code]||'Kiểm tra cấu hình Worker PIN và D1.'),{reason:d.code});
 return d;
}

function showLogin(mode){
 loginMode=mode;
 const mail=v19id('login-mail'),p=v19id('login-pass'),pin=mode!=='mail';
 mail.disabled=mode!=='mail';
 for(const id of ['mail-box','reset-pass'])v19id(id).hidden=mail.disabled;
 v19id('change-login').textContent=mail.disabled?'Đăng nhập dự phòng bằng email':'Quay lại nhập PIN';
 p.value='';p.placeholder=pin?'Nhập mã PIN 6 số':'Mật khẩu Firebase';
 document.querySelector('label[for="login-pass"]').textContent=pin?'Mã PIN':'Mật khẩu';
 p.inputMode=pin?'numeric':'text';p.maxLength=pin?6:4096;p.pattern=pin?'[0-9]{6}':'.+';
 p.autocomplete=pin?'off':'current-password';
 v19id('pin-intro').hidden=!pin;
 v19id('pin-intro').textContent=mode==='legacy'?'Chỉ dùng để chuyển đổi. Nhập PIN V34 rồi bấm Đăng nhập.':'Nhập đủ 6 số để tự đăng nhập trên mọi thiết bị.';
 v19id('legacy35').hidden=!window.VH_TRANSITION||!device()||!pin;
 v19id('legacy35').textContent=mode==='legacy'?'Quay lại PIN V35':'Dùng PIN V34 để chuyển đổi';
 authMsg('');
}

function changeLogin(){showLogin(loginMode==='mail'?'pin':'mail')}

function startPin(){
 showLogin(window.VH_TRANSITION&&initialDevice?'legacy':'pin');
 v19id('legacy35').onclick=()=>showLogin(loginMode==='legacy'?'pin':'legacy');
}

function renderAdminAccountsTable(){
 const body=v19id('admin-accounts-table-body');body.replaceChildren();
 for(const [uid,a] of Object.entries(adminAccountsData)){
  const tr=body.insertRow();
  const summary=a.role==='super'?'Tất cả danh mục':sections.filter(t=>allowed(t,a)).map(t=>TAB_LABELS[t]).join(' · ')||'Chưa cấp danh mục';
  for(const s of [a.name,roles20[a.role],summary]){
   const c=tr.insertCell();c.textContent=s;c.className='p-3';
  }
  const info=document.createElement('small');info.className='block text-slate-500';info.textContent=(a.kind==='code'?'PIN':'Firebase')+' · '+uid;tr.cells[0].append(info);
  const td=tr.insertCell();td.className='p-2 text-center';
  if(uid===account.uid){td.textContent='Bạn';continue}
  function action(label,fn){
   const b=document.createElement('button');b.className='p-2 font-bold whitespace-nowrap '+(label==='Thu hồi'?'text-rose-700':'text-blue-700');
   b.textContent=label;b.onclick=fn;td.append(b)
  }
  action('Sửa quyền',()=>openAddAdminModal(uid));
  action('Đặt lại PIN',()=>openAddAdminModal(uid,true));
  action('Thu hồi',()=>deleteAdminAccount(uid));
 }
}

function syncRole(){
 const role=v19id('admin-acc-role').value;
 v19id('rights-grid').style.display=role==='super'?'none':'grid';
 v19id('rights-hint').textContent=role==='super'?'Toàn quyền, bao gồm cấp tài khoản và dữ liệu cá nhân.':
 role==='editor'?'Có thể sửa và xóa trong mục đã chọn. Quyền Phật tử bao gồm xuất Excel và xóa từng phiếu.':'Chỉ xem những mục đã chọn. Quyền Phật tử bao gồm xuất Excel.';
}

function syncMode(){
 const issue=resetting||(!editing&&v19id('issue-mode').value==='pin');
 clearPin();v19id('pin-fields').hidden=!issue;
 for(const id of ['set-pin','repeat-pin']){
   v19id(id).disabled=!issue;v19id(id).required=issue;
 }
 const u=v19id('admin-acc-uid');u.hidden=u.disabled=issue||!!editing;u.required=!u.disabled;
 v19id('issue-save').textContent=issue?(resetting?'Lưu PIN mới':'Lưu và cấp PIN'):'Lưu phân quyền';
}

function openAddAdminModal(uid='',rotate=false){
 if(saving||currentAdminRole!=='super'||uid===account.uid)return;
 editing=uid;resetting=rotate;
 v19id('admin-account-form').parentElement.scrollTop=0;
 const a=adminAccountsData[uid];
 v19id('admin-acc-name').value=a?.name||'';
 v19id('admin-acc-role').value=a?.role||'viewer';
 v19id('issue-choice').hidden=!!uid;v19id('issue-mode').value='pin';v19id('admin-acc-uid').value='';
 const grid=v19id('rights-grid');grid.replaceChildren();
 for(const t of sections){
  const l=document.createElement('label'),b=document.createElement('input');b.type='checkbox';b.value=t;
  b.checked=!!a&&a.role!=='super'&&allowed(t,a);l.append(b,TAB_LABELS[t]);grid.append(l)
 }
 syncMode();syncRole();v19id('modal-admin-account').classList.remove('hidden');
 v19id('admin-acc-name').focus();
}

function closeAddAdminModal(){if(!saving){clearPin();v19id('modal-admin-account').classList.add('hidden')}}

// Tài khoản mới dùng UID ngẫu nhiên. Firebase Auth tạo người dùng khi đăng nhập lần đầu.
// Nếu D1 chưa phản hồi, hồ sơ vẫn hiện để Super Admin thử đặt lại PIN hoặc thu hồi.
async function issueCode(profile,old=''){
 const uid=old||'vh35_'+crypto.randomUUID();
 const ref=database.ref('vh19_staff/'+uid);
 if(!old)await ref.set({...profile,kind:'code'});
 try{await pinAPI('set',{uid,pin:v19id('set-pin').value})}
 catch(err){
  if(!old){
   if(['DUPLICATE','WEAK'].includes(err.reason))await ref.remove();
   else{v19id('modal-admin-account').classList.add('hidden');throw {vh35:'Đã tạo hồ sơ. Chưa xác nhận PIN. Chọn Đặt lại PIN trên dòng vừa tạo.'}}
  }
  throw err
 }
 if(old)try{await ref.update(profile)}catch{throw {vh35:'PIN đã đổi. Hãy kiểm tra lại quyền trong bảng.'}}
}

async function manage20(fn){
 if(saving||currentAdminRole!=='super')return;
 saving=true;v19id('issue-save').disabled=true;
 try{await fn();v19id('modal-admin-account').classList.add('hidden');showToast('Đã cập nhật quyền quản trị.')}
 catch(err){showToast(err.vh35||'Thao tác chưa hoàn tất. Kiểm tra quy tắc Firebase, Email/Password và kết nối. '+(err.code||''),true)}
 finally{clearPin();saving=false;v19id('issue-save').disabled=false}
}

function saveAdminAccount(e){
 e.preventDefault();
 const name=v19id('admin-acc-name').value.trim(),role=v19id('admin-acc-role').value;
 const uid=editing||(v19id('issue-mode').value==='uid'?v19id('admin-acc-uid').value.trim():'');
 const issue=resetting||(!editing&&v19id('issue-mode').value==='pin');
 if(issue&&!validPin())return;
 if(!editing&&!issue&&!uid)return showToast('Cần nhập UID Firebase.',true);
 if(!name||name.length>100||uid===account.uid||(uid&&!/^[A-Za-z0-9_-]{1,128}$/.test(uid))||(!editing&&uid&&adminAccountsData[uid])||(editing&&!adminAccountsData[uid]))return showToast('Kiểm tra tên và UID. Với tài khoản đã có, chọn Sửa quyền.',true);
 const access=Object.fromEntries(Array.from(v19id('rights-grid').querySelectorAll('input'),b=>[b.value,role==='super'||b.checked]));
 if(!Object.values(access).some(Boolean))return showToast('Hãy chọn ít nhất một danh mục.',true);
 const a={name,role,access,records:access.phattuc};
 if(editing&&adminAccountsData[uid]?.kind==='code')a.kind='code';
 if(!confirm((resetting?'Đặt PIN V35 cho tài khoản hiện tại.\n':'')+name+' • '+roles20[role]+'\n'+(role==='super'?'Toàn quyền quản trị, bao gồm phân quyền':sections.filter(t=>access[t]).map(t=>TAB_LABELS[t]).join(', '))+(a.records?'\nBao gồm thông tin cá nhân trên phiếu.':'')+'\nXác nhận lưu?'))return;
 return manage20(()=>issue?issueCode(a,editing):database.ref('vh19_staff/'+uid).set(a))
}

function deleteAdminAccount(uid){
 if(uid===account.uid||!confirm('Thu hồi quyền quản trị của '+adminAccountsData[uid].name+'?'))return;
 return manage20(async()=>{
  await pinAPI('remove',{uid});
  await database.ref().update({['vh19_staff/'+uid]:null,['admin_presence/'+uid]:null})
 })
}

async function testCloudConnection() {
            const statusEl = document.getElementById('connection-status');
            if (statusEl) statusEl.textContent = "Đang kiểm tra kết nối...";
            try {
                const result=await database.ref('.info/connected').once('value');
                if(result.val()!==true)throw new Error('Chưa kết nối với Firebase.');
                if (statusEl) {
                    statusEl.textContent = "Kết nối Firebase Realtime Database thành công!";
                    statusEl.className = "text-xs font-bold text-emerald-600";
                }
                showToast("Kết nối cơ sở dữ liệu hoạt động tốt!");
            } catch (err) {
                if (statusEl) {
                    statusEl.textContent = "Lỗi kết nối: " + err.message;
                    statusEl.className = "text-xs font-bold text-rose-600";
                }
            }
        }

function promptConfirm(msg) {
            return new Promise((resolve) => {
                confirmResolver = resolve;
                document.getElementById('confirm-msg').textContent = msg;
                document.getElementById('modal-confirm').classList.remove('hidden');
            });
        }

function closeConfirmModal(result) {
            document.getElementById('modal-confirm').classList.add('hidden');
            if (confirmResolver) {
                confirmResolver(result);
                confirmResolver = null;
            }
        }
