/* Chùa Vĩnh Hưng • Quản trị phat-tu • Các hàm dùng chung dữ liệu và quyền trong he-thong.js. */
function extractSenderInfo(reg) {
            const s = (reg && typeof reg.sender === 'object' && reg.sender !== null) ? reg.sender : reg;
            return {
                name: s.name || s.tinChu || s.hoTen || s.fullName || '',
                phapdanh: s.phapdanh || s.phapDanh || s.dharmaName || '',
                phone: s.phone || s.sdt || s.soDienThoai || '',
                address: s.address || s.diaChi || '',
                note: s.note || s.loiNguyen || s.ghiChu || reg.note || reg.loiNguyen || reg.ghiChu || ''
            };
        }

function extractDeceasedList(reg) {
            const raw = reg.deceased || reg.huongLinhList || reg.huongLinh || reg.danhSachHuongLinh || reg.list || [];
            if (Array.isArray(raw)) return raw;
            if (typeof raw === 'object' && raw !== null) return Object.values(raw);
            return [];
        }

function extractMembersList(reg) {
            const raw = reg.members || reg.thanhVienList || reg.thanhVien || reg.danhSachThanhVien || reg.list || [];
            if (Array.isArray(raw)) return raw;
            if (typeof raw === 'object' && raw !== null) return Object.values(raw);
            return [];
        }

// Đọc cả đường dẫn cũ và mới để không bỏ sót phiếu đã đăng ký.
async function fetchRegistrationRecords(type) {
            const pathMap = {
                causieu: ['registrations/cau_sieu', 'registrations_cau_sieu', 'cau_sieu'],
                cauan: ['registrations/cau_an', 'registrations_cau_an', 'cau_an'],
                quyy: ['registrations/quy_y', 'registrations_quy_y', 'quy_y']
            };
            const candidatePaths = pathMap[type] || [];
            const allRecords = [];
            const seenKeys = new Set();
            allRecords.errors=[]; allRecords.paths=[];

            for (const path of candidatePaths) {
                try {
                    const snap = await database.ref(path).once('value');
                    const val = snap.val();
                    if (val && typeof val === 'object') {
                        Object.keys(val).forEach(key => {
                            allRecords.paths.push(path+'/'+key);
                            const unique=JSON.stringify([key,val[key]]); if (!seenKeys.has(unique)) {
                                seenKeys.add(unique);
                                allRecords.push({
                                    ...val[key],
                                    _firebaseKey: key,
                                    _firebasePath: `${path}/${key}`
                                });
                            }
                        });
                    }
                } catch (e) {
                    allRecords.errors.push(path);
                }
            }

            // Sắp xếp mới nhất lên đầu
            allRecords.sort((a, b) => {
                const ta = a.createdAt || a.created_at || a.timestamp || 0;
                const tb = b.createdAt || b.created_at || b.timestamp || 0;
                return tb - ta;
            });
            return allRecords;
        }

function formatRegistrationDate(reg) {
            const ts = reg.createdAt || reg.created_at || reg.timestamp;
            if (ts) {
                const d = new Date(ts);
                if (!isNaN(d.getTime())) {
                    return d.toLocaleDateString('vi-VN') + ' ' + d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
                }
            }
            return reg.date || reg.ngayGui || 'Mới đăng ký';
        }

function switchSubTabPhatTu(k){
 if(!Object.hasOwn(regTypes,k)||regBusy)return;
 regType=k;regPage=1;regId('reg-search').value='';drawReg();
}

async function reloadReg(){
 if(!canRecords)return;
 const seq=++regSeq;
 regCache={};drawReg();
 const data=await Promise.all(Object.keys(regTypes).map(async k=>[k,await fetchRegistrationRecords(k)]));
 if(seq===regSeq){regCache=Object.fromEntries(data);drawReg();
 regId('sync68').hidden=currentAdminRole!=='super';}
}

function regData(r,k){
 const s=extractSenderInfo(r),v=k==='quyy',d=k==='causieu';
 const raw=r.nguGioi||r.phatNguyen||r.gioiLuat||r.precepts;
 const vow=(Array.isArray(raw)?raw.join(', '):raw)||([true,'true'].includes(r.camKet)||r.pledge===true?'Phát nguyện trọn vẹn Ngũ giới':'');
 const people=(v?[]:d?extractDeceasedList(r):extractMembersList(r)).filter(Boolean).map(m=>[
 m.name||m.hoTen||(typeof m==='string'?m:''),m.phapdanh||m.phapDanh||'',m.gender||m.gioiTinh||'',
 (d?m.death||m.ngayMat||m.namMat||m.deathYear||m.yearOfDeath||m.nam_mat||m.deathDate||m.tuoiTho:m.birth||m.namSinh||m.ngaySinh||m.birthYear||m.dob||m.nam_sinh||(m.tuoi?m.tuoi+' tuổi':''))||'',
 m.calendarType||m.loaiLich||m.calendar||m.lich||m.calendar_type||'',d?m.relation||m.quanHe||'':m.saoHan||'']);
 return {s,people,date:formatRegistrationDate(r),birth:r.ngaySinh||r.dob||r.birth||r.ngaySinhRaw||'',gender:r.gioiTinh||r.gender||'',vow};
}

function regFiltered(){
 const q=foldReg(regId('reg-search').value);
 return (regCache[regType]||[]).filter(r=>!q||foldReg(Object.values(regData(r,regType)).flatMap(x=>typeof x==='object'?Object.values(x):x).flat(Infinity).join(' ')).includes(q));
}

function drawReg(){
 const k=regType,info=regTypes[k],rows=regCache[k],v=k==='quyy',filtered=regFiltered(),n=filtered.length;
 const q=regId('reg-search').value.trim(),pages=Math.max(1,Math.ceil(n/10));
 regPage=Math.max(1,Math.min(regPage,pages));
 const first=10*(regPage-1);
 regId('reg-tabs').innerHTML=Object.entries(regTypes).map(([t,[title,icon,,,color]])=>
 `<button aria-pressed="${k===t}" style="--ink:#${color}" onclick="switchSubTabPhatTu('${t}')"><i class="fa-solid fa-${icon}"></i>${title}<span>${regCache[t]?.length??'…'}</span></button>`).join('');
 regId('reg-clear').title=q?'Bỏ tìm kiếm để xóa toàn bộ':'Xóa tất cả phiếu '+info[0];
 regId('reg-clear').hidden=currentAdminRole!=='super';
 regId('reg-clear').disabled=!!q||!rows?.length||regBusy;
 regId('reg-export').disabled=!n;
 regId('reg-export').title=q?'Xuất tất cả kết quả đang lọc':'Xuất danh sách '+info[0];
 regId('reg-refresh').disabled=!rows||regBusy;
 regId('reg-summary').textContent=!rows?'Đang tải danh sách…':info[0]+'  ·  '+(n?(first+1)+'–'+Math.min(first+10,n)+' / ':'')+n+' phiếu'+(q?' khớp tìm kiếm · Excel chỉ xuất kết quả lọc':'')+(rows.errors.length?' · Một số nguồn không đọc được. Chỉ hiển thị dữ liệu đã tải.':'');
 const list=regId('reg-list');list.style.setProperty('--ink','#'+info[4]);
 list.replaceChildren();
 if(!n&&rows)list.textContent=q?'Không tìm thấy phiếu phù hợp.':rows.errors.length?'Không có phiếu đọc được. Hãy thử làm mới.':'Chưa có đăng ký '+info[0]+'.';
 filtered.slice(first,first+10).forEach((r,i)=>{
 const {s,people,date,birth,gender,vow}=regData(r,k);
 const el=document.createElement('article');
 const details=people.map(([name,pd,g,when,cal,more],j)=>
 `<div class="reg-person"><b>${j+1}. ${regEsc(name||'Chưa rõ tên')}</b><span>${regEsc([pd&&'Pháp danh '+pd,g,when&&((k==='causieu'?'Mất ':'Sinh ')+when),cal,more&&(k==='cauan'?'Sao '+more:more)].filter(Boolean).join(' · '))}</span></div>`).join('');
 el.innerHTML=`<div class="reg-owner"><small>#${String(first+i+1).padStart(2,'0')} &nbsp; · &nbsp; ${regEsc(date)}</small>
 <strong>${regEsc(s.name||'Chưa có tên')}</strong>${s.phapdanh?'<b>Pháp danh '+regEsc(s.phapdanh)+'</b>':''}
 ${v?regEsc([birth,gender].filter(Boolean).join(' · ')):''}</div>
 <div class="reg-contact"><small>Liên hệ</small>${s.phone?'<a href="tel:'+String(s.phone).replace(/[^+0-9]/g,'')+'">'+regEsc(s.phone)+'</a>':'Chưa có số điện thoại'}<span>${regEsc(s.address)}</span></div>
 <div class="reg-detail"><small>${info[2]}${v?'':' ('+people.length+')'}</small>${v?regEsc(vow||'Chưa chọn giới'):details||'Chưa có thông tin'}${s.note?'<p><b>Ghi chú</b> · '+regEsc(s.note)+'</p>':''}</div>`;
 if(['super','editor'].includes(currentAdminRole)){
 const btn=document.createElement('button');btn.innerHTML='<i class="fa-regular fa-trash-can"></i> Xóa';btn.disabled=regBusy;
 btn.onclick=async()=>{
 if(!['super','editor'].includes(currentAdminRole)||regBusy||!await promptConfirm('Xóa phiếu '+info[0]+' của '+(s.name||'người đăng ký')+'? Thao tác này không thể hoàn tác.'))return;
 if(!['super','editor'].includes(currentAdminRole)||regBusy)return;
 await removeReg([r._firebasePath]);
 };el.append(btn)}
 list.append(el);
 });
 const nav=regId('reg-nav');nav.replaceChildren();
 if(pages>1)for(const [label,target] of [['‹ Trước',regPage-1],[regPage+' / '+pages,0],['Sau ›',regPage+1]]){
 const b=document.createElement(label.includes('/')?'span':'button');b.textContent=label;
 if(b.tagName==='BUTTON'){b.disabled=target<1||target>pages;b.onclick=()=>{regPage=target;drawReg();regId('reg-tabs').scrollIntoView({block:'center'})}}
 nav.append(b)}
}

function askClear(){
 const rows=regCache[regType];if(currentAdminRole!=='super'||regBusy||!rows?.length||regId('reg-search').value.trim())return;
 regPending={k:regType,rows};
 regId('reg-title').textContent='Xóa toàn bộ '+regTypes[regType][0]+'?';
 regId('reg-desc').textContent='Sẽ xóa '+rows.length+' phiếu trên tất cả các trang của danh sách này. '+(rows.errors.length?'Chỉ xóa các nguồn đã đọc được. ':'')+'Không thể hoàn tác. Hãy xuất Excel trước nếu cần giữ dữ liệu.';
 regId('reg-key').value='';regId('reg-yes').disabled=true;regId('reg-danger').showModal();regId('reg-key').focus();
}

async function commitClear(){
 if(!regPending||currentAdminRole!=='super'||regBusy||regId('reg-key').value.trim()!=='XÓA'||!regId('reg-danger').open)return;
 const {k,rows}=regPending;regPending=null;regId('reg-danger').close();
 if(k!==regType||rows!==regCache[k]||regId('reg-search').value.trim())return;
 regBusy=true;drawReg();
 const check=await fetchRegistrationRecords(k);
 if(currentAdminRole!=='super'||k!==regType||JSON.stringify(check.paths)!==JSON.stringify(rows.paths)||JSON.stringify(check)!==JSON.stringify(rows)||String(check.errors)!==String(rows.errors)){
 regBusy=false;showToast('Danh sách đã thay đổi. Hãy kiểm tra lại trước khi xóa.',true);return reloadReg()}
 await removeReg(rows.paths,check);
}

async function removeReg(paths,regPending68=null){
 regBusy=true;drawReg();
 try{
 const updates=Object.fromEntries(paths.map(path=>[path,null]));
 const k=regType,removed=new Set(paths);
 const latest=regPending68||await fetchRegistrationRecords(k);
 if(latest.errors.includes(paths[0].split('/').slice(0,-1).join('/'))||!paths.every(p=>latest.paths.includes(p)))throw Error();
 const keys=await keyed68(k,latest), remaining=new Map();
 for(const [r,h] of keys)if(h&&!removed.has(r._firebasePath))remaining.set(h,r._firebaseKey);
 for(const [r,h] of keys)if(h&&removed.has(r._firebasePath)){
   updates['vh68Index/'+k+'/'+h]=remaining.has(h)?{ok:true,id:remaining.get(h)}:null;
 }
 await database.ref().update(updates);
 showToast('Đã xóa phiếu đăng ký.');await updateOverviewPhatTuStats();
 }catch(err){showToast('Không thể xác nhận xóa. Vui lòng kiểm tra lại danh sách và quyền truy cập.',true)}
 finally{regBusy=false;await reloadReg()}
}

function regPersonFields(person){
 const [name,pd,gender,raw,calendar,relation]=person;
 const value=String(raw??'').trim(), cal=String(calendar??'').trim();
 const year=value.match(/(?:^|[^0-9])([12][0-9]{3})(?![0-9])/u)?.[1]||'Chưa rõ';
 const key=foldReg(cal).replace(/[ ._-]/g,'');
 const kind=['amlich','am','al','lunar'].includes(key)?'Âm lịch':
            ['duonglich','duong','dl','solar','gregorian'].includes(key)?'Dương lịch':cal||'Chưa rõ';
 return [name||'Chưa rõ tên',year,kind,pd,gender,value===year?'':value,relation];
}

// Xuất Excel. Điều chỉnh độ rộng, tiêu đề và gộp dòng trong hàm này.
function exportReg(){
 const rows=regFiltered(),k=regType,[title,,label,file]=regTypes[k],v=k==='quyy';
 if(!rows.length)return;
 if(!window.XLSX)return showToast('Chưa tải được thư viện Excel. Kiểm tra kết nối và tải lại trang.',true);
 try{
 const peace=k==='cauan',grouped=!v;
 const [ink,heading,columns,subtitle,rule,stripe]={
   causieu:['482B73','DDD1F7','EBE4FA','F7F4FE','C7BAEE','F1F6FC'],
   cauan:['19467C','CDE5FF','E2F0FF','F5FAFF','A6C8EC','F1F7FE'],
   quyy:['105B4A','C4EEDF','DDF6ED','F2FCF8','9ACFBE','F0FAF6']
 }[k];
 let personCount=0;
 const spans=[], bands=[], wb=XLSX.utils.book_new(),summary=[],now=new Date(),vn={timeZone:'Asia/Ho_Chi_Minh'};
 rows.forEach((r,i)=>{
 const {s,people,date,birth,gender,vow}=regData(r,k);
 const base=[i+1,date,s.name,s.phapdanh,String(s.phone),s.address];
 if(grouped){
   const start=summary.length+3;
   const persons=people.length?people:[['Chưa có thông tin','','','','','']];
   persons.forEach((person,j)=>{
     summary.push([...(j?Array(7).fill(''):[...base,people.length]),...regPersonFields(person),j?'':s.note]);
     bands.push(i);
   });
   if(people.length>1) for(const c of [0,1,2,3,4,5,6,14]){
      spans.push({s:{r:start,c},e:{r:start+people.length-1,c}});
   }
   personCount+=people.length;
 } else summary.push([...base,birth,gender,vow,s.note]);
 });
 function sheet(name,heads,widths,data){
 const merged=grouped;
 const matrix=[['CHÙA VĨNH HƯNG   /   '+title.toUpperCase()+'   •   '+name.toUpperCase()],['Xuất ngày '+now.toLocaleDateString('vi-VN',vn)+'   •   '+(merged?rows.length+' phiếu   •   '+personCount+' '+label.toLowerCase():data.length+' phiếu')+(regId('reg-search').value.trim()?'   •   Kết quả đã lọc':'')],heads,...data];
 const ws=XLSX.utils.aoa_to_sheet(matrix);
 ws['!cols']=widths.map(wch=>({wch}));
 ws['!merges']=[0,1].map(r=>({s:{r,c:0},e:{r,c:heads.length-1}}));
 if(merged)ws['!merges'].push(...spans);
 else ws['!autofilter']={ref:'A3:'+XLSX.utils.encode_col(heads.length-1)+(data.length+3)};
 ws['!rows']=matrix.map((row,r)=>{
 let lines=1;
 row.forEach((value,c)=>{
 const cell=ws[XLSX.utils.encode_cell({r,c})];if(!cell)return;
 if(r>2)lines=Math.max(lines,String(value).split('\n').reduce((a,t)=>a+Math.ceil((t.length+1)/(widths[c]*.8)),0));
 const dark=r===0||r===2;
 cell.s={font:{name:'Calibri',sz:r===0?15:11,bold:dark||merged&&r>2&&[7,8,9].includes(c)||r>2&&c===2&&name==='Phiếu đăng ký',color:{rgb:dark?ink:'203654'}},
 fill:{patternType:'solid',fgColor:{rgb:r===0?heading:r===1?subtitle:r===2?columns:(merged?bands[r-3]%2===0:r%2)?'FFFFFF':stripe}},
 alignment:{vertical:'center',horizontal:r===1?'left':r===0||r===2||!c||(merged?[6,8,9,11]:[6,7]).includes(c)?'center':'left',wrapText:true},
 border:r>=2?Object.fromEntries(['left','right','top','bottom'].map(side=>[side,{style:'thin',color:{rgb:r===2?rule:'95A6BD'}}])):{bottom:{style:'thin',color:{rgb:'DBE5F0'}}}};
 });
 return {hpt:r===0?36:r===1?25:r===2?34:Math.min(408,Math.max(30,lines*17+12))}
 });
 XLSX.utils.book_append_sheet(wb,ws,name);
 }
 if(grouped)sheet('Phiếu đăng ký',['STT','Ngày gửi','Tín chủ','Pháp danh tín chủ','Điện thoại','Địa chỉ','Số người',label,peace?'Năm sinh':'Năm mất','Loại lịch','Pháp danh '+label.toLowerCase(),'Giới tính',peace?'Ngày sinh / tuổi đã nhập':'Ngày mất / tuổi thọ đã nhập',peace?'Sao hạn':'Quan hệ','Ghi chú'],[7,20,23,18,16,23,9,26,12,16,21,11,22,16,30],summary);
 else sheet('Phiếu đăng ký',['STT','Ngày gửi','Họ và tên','Pháp danh','Điện thoại','Địa chỉ','Ngày sinh','Giới tính','Phát nguyện','Ghi chú'],[9,23,26,22,18,36,17,14,38,34],summary);
 XLSX.writeFile(wb,'Danh_Sach_'+file+'_'+now.toLocaleDateString('sv-SE',vn)+'.xlsx');
 }catch(e){showToast('Không thể tạo tệp Excel. Vui lòng thử lại.',true)}
}

function keyed68(k,rows){
 return Promise.all(rows.map(async r=>[r,await registrationKey68(k,extractSenderInfo(r))]));
}
async function sync68Index(){
 if(regBusy||currentAdminRole!=='super')return;
 regBusy=true;drawReg();regId('sync68').disabled=true;
 try{
  const changes={};
  for(const k of Object.keys(regTypes)){
   const rows=await fetchRegistrationRecords(k);
   if(rows.errors.length===3)throw Error();
   for(const [r,h] of await keyed68(k,rows))if(h)changes['vh68Index/'+k+'/'+h]={ok:true,id:r._firebaseKey};
  }
  if(Object.keys(changes).length)await database.ref().update(changes);
  showToast('Đã đồng bộ '+Object.keys(changes).length+' cặp tên và điện thoại từ các nguồn đọc được.');
 }catch{showToast('Chưa đồng bộ được. Kiểm tra HTTPS và quyền Firebase.',true)}
 finally{regBusy=false;regId('sync68').disabled=false;await reloadReg()}
}
