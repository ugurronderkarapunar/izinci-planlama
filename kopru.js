// Claude dışındaki sürüm: aynı sayfa, veriler Supabase'de, giriş e-posta ve şifreyle.
(()=>{
const el=i=>document.getElementById(i),yazi=t=>{el('durum').textContent=t},kart=h=>{el('m').innerHTML='<div class="card">'+h+'</div>'};
const indir={save:async({filename,data})=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'text/plain;charset=utf-8'}));a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}};
const at=r=>{if(r.error)throw{code:r.error.code||'unavailable',message:r.error.message};return r.data};
// Uygulamanın kullandığı küçük veritabanı arayüzü
function depo(sb){
  const T=()=>sb.from('kayit'),dinle=[];let yazma=0;
  async function oku(d){
    const once=yazma,L=[];
    for(let i=0;;i+=1000){const p=at(await T().select('yol,veri').eq('grup',d.grup).order('yol').range(i,i+999));L.push(...p);if(p.length<1000)break}
    if(once!==yazma)return oku(d); // okurken yazıldıysa eski veriyi gösterme
    let docs=L.map(x=>({id:x.yol.slice(d.grup.length+1),v:x.veri}));
    if(d.alan)docs.sort((a,b)=>String(b.v[d.alan]).localeCompare(String(a.v[d.alan])));
    if(d.n)docs=docs.slice(0,d.n);
    const imza=JSON.stringify(docs);if(imza===d.imza)return;d.imza=imza;
    d.f({docs:docs.map(x=>({id:x.id,data:()=>JSON.parse(JSON.stringify(x.v))}))});
  }
  const yenile=g=>dinle.filter(d=>!g||d.grup===g).forEach(d=>oku(d).catch(d.h));
  const yazildi=async(p,g)=>{yazma++;try{at(await p)}finally{yazma++}yenile(g)};
  setInterval(()=>{if(!document.hidden)yenile()},30000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)yenile()});
  return{
    doc:yol=>{const g=yol.split('/')[0];return{
      get:async()=>{const x=at(await T().select('veri').eq('yol',yol).maybeSingle());return{exists:!!x,data:()=>x&&x.veri}},
      set:v=>yazildi(T().upsert({yol,grup:g,veri:JSON.parse(JSON.stringify(v)),guncelleme:new Date().toISOString()}),g),
      delete:()=>yazildi(T().delete().eq('yol',yol),g)}},
    collection:grup=>{let alan,n;const o={orderBy:a=>(alan=a,o),limit:x=>(n=x,o),onSnapshot:(f,h)=>{const d={grup,alan,n,f,h:h||(()=>{})};dinle.push(d);oku(d).catch(d.h)}};return o}
  };
}
function ilkKurulum(db){
  return new Promise(tamam=>{
    kart('<h3>İlk kurulum</h3><p>Veritabanı boş. Eski siteden indirdiğin yedek dosyasını (<b>izinci_yedek_….json</b>) seç.</p><input type="file" id="ilk" accept=".json"><p id="ilkh" class="bad"></p>');
    el('ilk').onchange=async e=>{const h=t=>{el('ilkh').textContent=t};
      try{const j=JSON.parse(await e.target.files[0].text());
        if(!Array.isArray(j.sab)||!Array.isArray(j.izn)||!j.izin||!j.ata||!Array.isArray(j.tatil))throw new Error('Bu dosya uygun bir yedek değil. Eski siteden yeni bir yedek indir.');
        h('Yükleniyor, sayfayı kapatma…');
        for(const[id,r]of Object.entries(j.izin))await db.doc('izin/'+id).set(r);
        for(const[id,r]of Object.entries(j.takas||{}))await db.doc('takas/'+id).set(r);
        for(const[d,k]of Object.entries(j.ata))await db.doc('ata/'+d).set({k});
        await db.doc('kadro/ayar').set({tatil:j.tatil,saat:j.saat||{}});
        await db.doc('kadro/izn').set({list:j.izn});
        await db.doc('kadro/sab').set({list:j.sab}); // en son: yarım kalırsa kurulum yeniden açılır
        el('m').innerHTML='';tamam();
      }catch(x){h(x.message||String(x))}};
  });
}
let hazir;
function baglan(){
  return hazir=hazir||new Promise(tamam=>{
    const A=window.AYAR;
    if(!window.supabase||!A||/BURAYA/.test(A.url+A.anahtar)){yazi('Kurulum eksik');kart('ayar.js dosyasındaki bilgiler girilmemiş ya da internet yok.');return}
    const linkHatasi=/error_(code|description)=/.test(location.hash);
    const sb=window.supabase.createClient(A.url,A.anahtar);
    const giris=()=>{yazi('Giriş gerekli');kart('<h3>Giriş</h3><form id="gf" class="form"><label>E-posta<input id="ge" type="email" autocomplete="username" required></label><label>Şifre<input id="gs2" type="password" autocomplete="current-password" required></label><button class="p">Giriş yap</button></form><p><button type="button" id="gl">Şifresiz: e-postama giriş linki gönder</button></p><p id="gh" class="bad" role="status"></p>');
      if(linkHatasi)el('gh').textContent='Giriş linki geçersiz ya da süresi dolmuş. Yeni link iste.';
      el('gl').onclick=async()=>{const e=el('ge').value.trim(),h=t=>{el('gh').textContent=t};if(!e){h('Önce e-posta adresini yaz.');el('ge').focus();return}
        el('gl').disabled=true;h('Gönderiliyor…');
        const{error}=await sb.auth.signInWithOtp({email:e,options:{shouldCreateUser:false,emailRedirectTo:location.origin+location.pathname}});
        el('gl').disabled=false;h(!error?'Link gönderildi. E-postanı bu cihazda aç ve linke tıkla (spam klasörüne de bak).':error.status===429?'Çok sık link istendi. Bir süre sonra dene ya da şifreyle gir.':'Link gönderilemedi. Adresi kontrol et ya da şifreyle gir.')};
      el('gf').onsubmit=async e=>{e.preventDefault();const{error}=await sb.auth.signInWithPassword({email:el('ge').value.trim(),password:el('gs2').value});if(error)el('gh').textContent='Giriş yapılamadı. E-posta ya da şifre yanlış olabilir.';else devam()}};
    async function devam(){
      try{
        const db=depo(sb);
        if(at(await sb.rpc('yetkili'))!==true){yazi('Erişim yok');kart('<p>Bu hesabın yetkisi yok.</p><button id="cikis">Başka hesapla gir</button>');el('cikis').onclick=async()=>{await sb.auth.signOut();giris()};return}
        window.yedekci={kayit:async()=>at(await sb.from('denetim').select('zaman,kim,islem,yol,eski,yeni').order('zaman',{ascending:false}).limit(1000)),liste:async()=>at(await sb.from('yedek').select('id,zaman,tur').order('zaman',{ascending:false}).limit(60)),al:async()=>at(await sb.rpc('yedek_al',{p_tur:'elle'})),don:async id=>at(await sb.rpc('geri_don',{hedef:id}))};
        const x=await db.doc('kadro/sab').get();el('m').innerHTML='';if(!x.exists)await ilkKurulum(db);tamam(db);
      }catch(e){yazi('Erişim yok');kart('<p>Veritabanına ulaşılamadı. İnterneti ve Supabase projesinin duraklatılmadığını kontrol edip sayfayı yenile.</p>')}
    }
    sb.auth.getSession().then(({data})=>data.session?devam():giris());
  });
}
window.claude={use:x=>x==='db'?baglan():Promise.resolve(x==='downloads'?indir:null)};
})();
