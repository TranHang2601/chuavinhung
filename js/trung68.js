async function registrationKey68(type,person){
 const name=String(person.name||person.hoTen||'').normalize('NFC').trim().toLowerCase().replace(/\s+/g,' ');
 const phone=String(person.phone||person.sdt||'').replace(/\D/g,'').replace(/^(?:00)?84(?=\d{9}$)/,'0');
 if(!name||!phone)return '';
 const bytes=new TextEncoder().encode(JSON.stringify([type,name,phone]));
 const digest=await crypto.subtle.digest('SHA-256',bytes);
 return Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');
}
