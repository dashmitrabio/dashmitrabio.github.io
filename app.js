(() => {
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf0 = new Intl.NumberFormat('id-ID',{maximumFractionDigits:0});
const nf1 = new Intl.NumberFormat('id-ID',{maximumFractionDigits:1});
const f0 = v => nf0.format(Math.round(v||0));
const f1 = v => nf1.format(v||0);
const pct = v => isFinite(v) ? nf0.format(Math.round(v*100))+'%' : '–';
const MONTHS=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
const MONTHS_L=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const D = s => { const [y,m,d]=s.split('-').map(Number); return Date.UTC(y,m-1,d); };
const iso = t => new Date(t).toISOString().slice(0,10);
const addDays = (s,n) => iso(D(s)+n*864e5);
const diffDays = (a,b) => Math.round((D(b)-D(a))/864e5);
const dLabel = s => { const [y,m,d]=s.split('-').map(Number); return d+' '+MONTHS[m-1]; };
const dLong = s => { const [y,m,d]=s.split('-').map(Number); return d+' '+MONTHS_L[m-1]+' '+y; };
const slug = s => String(s).replace(/[^A-Za-z0-9_\-.~:@+]/g,'-').replace(/-+/g,'-').slice(0,80);
const todayLocal = () => { const n=new Date(); return n.getFullYear()+'-'+String(n.getMonth()+1).padStart(2,'0')+'-'+String(n.getDate()).padStart(2,'0'); };
const hash = s => { let h=5381; for(let i=0;i<s.length;i++) h=((h<<5)+h+s.charCodeAt(i))|0; return (h>>>0).toString(36)+s.length; };
const YEAR_END='2026-12-31';
const nowIso=()=>new Date().toISOString();

/* ---------- mitigation library ---------- */
const CATS = {
  none:{label:'Tidak ada kendala'},
  akses:{label:'Akses jalan / rute', act:['Koordinasi dengan PLTU dan Pemda setempat untuk jadwal & percepatan perbaikan jalan','Tetapkan rute alternatif dan batas tonase sementara','Tumpuk stok di stockpile mitra sebelum penutupan, lalu kirim bertahap saat akses dibuka','Untuk PLTU di DAS Kapuas, kaji pengiriman via sungai sebagai jalur cadangan'],
    mitra:['Laporkan perkiraan lama penutupan jalan dan volume yang tertahan','Siapkan rute alternatif dan atur muatan sesuai batas tonase','Tumpuk stok siap kirim agar bisa dikirim begitu akses dibuka']},
  cuaca:{label:'Cuaca / banjir / sungai', act:['Bangun buffer stock min. 7 hari di stockpile PLTU sebelum puncak hujan','Gunakan terpal / gudang tertutup agar kadar air tidak naik','Majukan jadwal kirim pada hari cerah dan pantau prakiraan BMKG mingguan','Sepakati toleransi jadwal dengan PLTU untuk periode cuaca ekstrem'],
    mitra:['Tutup stok dengan terpal atau simpan di gudang agar kadar air tetap rendah','Kirim lebih banyak pada hari cerah untuk menutup hari hujan','Pantau prakiraan cuaca dan kabari PLN EPI bila pengiriman akan terhenti']},
  armada:{label:'Armada / driver', act:['Mitra menyiapkan armada cadangan atau sewa DT harian','Atur shift dan jadwal izin driver agar tidak bersamaan','Jalankan preventive maintenance terjadwal di luar jam kirim','Minta mitra lapor jumlah unit siap operasi tiap minggu'],
    mitra:['Siapkan armada cadangan atau sewa DT harian saat unit rusak','Atur jadwal izin driver agar tidak bersamaan','Lakukan servis berkala di luar jam kirim']},
  mesin:{label:'Mesin / chipper / listrik', act:['Siapkan suku cadang kritis (pisau chipper, belt, filter) di lokasi','Jadwalkan overhaul di luar periode target tinggi dan beri tahu PLN EPI H-7','Sewa chipper/genset cadangan selama perbaikan','Tambah shift produksi setelah perbaikan untuk mengejar kekurangan'],
    mitra:['Simpan suku cadang kritis di lokasi (pisau chipper, belt, filter)','Beri tahu PLN EPI minimal 7 hari sebelum overhaul','Tambah shift setelah perbaikan untuk mengejar kekurangan']},
  bahanbaku:{label:'Bahan baku / stok', act:['Petakan sumber bahan baku tambahan (sawmill, PKS, kebun) di radius ekonomis','Dorong kontrak pasokan bahan baku jangka menengah antara mitra dan pemasok','Pantau stok mitra mingguan dan tetapkan stok minimum','Alihkan sebagian kuota ke mitra lain yang punya stok lebih'],
    mitra:['Cari sumber bahan baku tambahan di sekitar lokasi','Ikat pemasok utama dengan kontrak pasokan','Laporkan stok siap kirim setiap minggu']},
  kualitas:{label:'Kualitas / kadar air', act:['Lakukan uji kadar air dan ukuran partikel di sumber sebelum muat','Keringkan / tiriskan material dan tutup terpal saat angkut','Sepakati spesifikasi dan prosedur penolakan dengan PLTU secara tertulis','Evaluasi pemasok bahan baku yang sering tidak sesuai spesifikasi'],
    mitra:['Uji kadar air dan ukuran sebelum muat','Keringkan material dan tutup terpal saat angkut','Pisahkan bahan baku dari pemasok yang sering tidak sesuai spesifikasi']},
  admin:{label:'Administrasi / izin / pembayaran', act:['Buat daftar dokumen wajib per pengiriman dan cek H-1','Percepat proses dokumen legalitas & surat jalan bersama instansi terkait','Pantau status tagihan mitra agar arus kas tidak menghambat pasokan','Tetapkan PIC administrasi di PLN EPI dan mitra'],
    mitra:['Cek kelengkapan dokumen pengiriman H-1','Ajukan tagihan tepat waktu dan konfirmasi statusnya ke PLN EPI','Tunjuk satu PIC administrasi']},
  pltu:{label:'Kendala di PLTU (bongkar/antrian)', act:['Koordinasi slot jadwal bongkar harian dengan PLTU','Tambah alat bongkar atau jam operasi penerimaan saat volume tinggi','Pastikan kapasitas stockpile dan kalibrasi timbangan','Catat waktu tunggu truk untuk dasar perbaikan SOP penerimaan'],
    mitra:['Catat jam tiba dan jam bongkar tiap truk sebagai bukti','Laporkan antrian lebih dari 3 jam di keterangan','Ikuti slot bongkar yang disepakati dengan PLTU']},
  libur:{label:'Hari libur / off', act:['Majukan pengiriman sebelum hari libur dan tumpuk stok di PLTU','Susun kalender operasi mitra bulanan termasuk hari libur','Gilir hari off antar mitra agar pasokan tidak berhenti bersamaan'],
    mitra:['Majukan pengiriman sebelum hari libur','Kirim kalender operasi bulanan ke PLN EPI']},
  lainnya:{label:'Lainnya', act:['Klarifikasi kendala dengan mitra dan tetapkan PIC penyelesaian','Catat dampak terhadap volume dan tenggat penyelesaian'],
    mitra:['Jelaskan kendala dan perkiraan dampaknya di keterangan laporan']},
  kinerja:{label:'Kinerja vs target', act:[], mitra:[]}
};
const CAT_ORDER=['akses','cuaca','armada','mesin','kualitas','bahanbaku','admin','pltu','libur','lainnya'];
function classify(t){
  const s=' '+String(t).toLowerCase()+' ';
  const R=[['akses',/jalan|akses|jembatan|longsor|rute/],['cuaca',/hujan|banjir|cuaca|asap|pasang|surut|sungai/],
    ['armada',/\bdt\b|dump|truk|truck|vehicle|driver|sopir|armada|kendaraan|tongkang|kapal|bbm|solar/],
    ['mesin',/mesin|chipper|overhaul|breakdown|rusak|power|listrik|genset|sparepart|spare part/],
    ['kualitas',/kadar air|kualitas|moisture|ukuran|kontamin/],['bahanbaku',/bahan baku|stok|kayu|limbah|sawmill|cangkang|serbuk/],
    ['admin',/izin|dokumen|administrasi|kontrak|tagihan|pembayaran|invoice/],['pltu',/pltu|bongkar|antri|bunker|timbang|tolak|stockpile/],
    ['libur',/libur|minggu|tgl merah|holiday|\boff\b|cuti|lebaran|natal/]];
  for(const [k,re] of R) if(re.test(s)) return k;
  return 'lainnya';
}

/* ---------- state ---------- */
const S={role:null,uid:null,email:'',profile:null,sb:null,geo:null,
  plantsRaw:[],partnersRaw:[],pById:new Map(),pByKey:new Map(),rows:[],catatan:[],
  base:null,entries:new Map(),followups:new Map(),coords:null,targets:null,ann:[],katalog:[],
  profiles:[],akses:[],req:[],
  my:{partners:[],rows:[],pct:null,umpan:[],req:null},preview:null,mp:null,
  M:null,view:null,plant:null,deferIssues:false,filtersReady:false};
try{ S.plant=localStorage.getItem('rmk.plant')||null; }catch(e){}
const isMgr=()=>S.role==='manager'&&!S.preview;
const errMsg0=e=>e?.code==='42501'||/row-level security/i.test(e?.message||'')?'Akun Anda tidak berwenang untuk tindakan ini.':(e?.message||'Terjadi kesalahan. Coba lagi.');
const errMsg=e=>/ON CONFLICT|schema cache|column .* does not exist/i.test(e?.message||'')?'Halaman ini masih versi lama. Muat ulang halaman (tekan F5 / tarik ke bawah di HP), lalu simpan lagi.':errMsg0(e);

/* ---------- manager model ---------- */
function prepBase(){
  const B={plants:[],partners:[],daily:[],notes:[],asOf:'2026-01-01'};
  S.pById=new Map(S.partnersRaw.map(p=>[p.id,p])); S.pByKey=new Map(S.partnersRaw.map(p=>[p.plant+'|'+p.name,p]));
  B.plants=S.plantsRaw.map(p=>({name:p.name,targetFGD:+(p.target_excel??p.target_waiver),rekap:(p.rekap||[]).map(Number),do:(p.do_bulanan||[]).map(Number)}));
  S.targets=Object.fromEntries(S.plantsRaw.map(p=>[p.name,+p.target_waiver]));
  S.coords=Object.fromEntries(S.plantsRaw.filter(p=>p.lat!=null&&p.lon!=null).map(p=>[p.name,[+p.lat,+p.lon]]));
  B.partners=S.partnersRaw.map(p=>({plant:p.plant,name:p.name,type:p.jenis||'',contracts:p.kontrak||[]}));
  S.entries=new Map();
  for(const r of S.rows){ const pa=S.pById.get(r.partner_id); if(!pa) continue;
    if(r.sumber==='excel'){ B.daily.push([pa.plant,pa.name,r.tanggal,+r.volume]); if(r.tanggal>B.asOf) B.asOf=r.tanggal; }
    else { const k=r.kontrak||''; const id=pa.id+'-'+r.tanggal+'-'+k; S.entries.set(id,{id,pid:pa.id,kontrak:k,plant:pa.plant,partner:pa.name,date:r.tanggal,volume:+r.volume,ritase:r.ritase,jenis:r.jenis,kendala:r.kendala,ket:r.ket,rencana:r.rencana,uid:r.user_id,pel:r.pelapor,at:r.updated_at}); } }
  B.notes=S.catatan.map(c=>({plant:c.plant,partner:c.partner_id?(S.pById.get(c.partner_id)?.name||''):'',date:c.tanggal,text:c.teks}));
  S.base=B;
}
function build(){
  const B=S.base;
  const daily=new Map();
  for(const [p,pa,d,v] of B.daily) daily.set(p+'|'+pa+'|'+d,{v,src:'excel',parts:new Map([['',v]])});
  for(const e of S.entries.values()){ const key=e.plant+'|'+e.partner+'|'+e.date; const o=daily.get(key);
    if(o&&o.src==='mitra'){ o.v+=+e.volume||0; o.parts.set(e.kontrak,(o.parts.get(e.kontrak)||0)+(+e.volume||0)); if(e.kendala&&e.kendala!=='none') o.e=e; }
    else daily.set(key,{v:+e.volume||0,src:'mitra',e,parts:new Map([[e.kontrak,+e.volume||0]])}); }
  let asOf=B.asOf; const today=todayLocal();
  for(const [k,o] of daily){ const d=k.slice(k.lastIndexOf('|')+1); if(o.v>0 && d>asOf && d<=today) asOf=d; }
  const plants=B.plants.map(p=>({...p,targetXls:p.targetFGD,partners:new Map(),byDate:new Map()}));
  const pm=new Map(plants.map(p=>[p.name,p]));
  for(const pa of B.partners){ const P=pm.get(pa.plant); if(P) P.partners.set(pa.name,{name:pa.name,type:pa.type,contracts:pa.contracts,byDate:new Map(),src:new Map()}); }
  for(const [k,o] of daily){
    const [pl,pa,d]=k.split('|'); const P=pm.get(pl); if(!P||d>asOf) continue;
    let X=P.partners.get(pa);
    if(!X){X={name:pa,type:o.e?.jenis||'',contracts:[],byDate:new Map(),src:new Map(),isNew:true};P.partners.set(pa,X);}
    X.byDate.set(d,(X.byDate.get(d)||0)+o.v); X.src.set(d,o.src);
    if(!X.byK) X.byK=new Map(); for(const [kk,vv] of o.parts){ const m=X.byK.get(kk)||new Map(); m.set(d,(m.get(d)||0)+vv); X.byK.set(kk,m); }
    P.byDate.set(d,(P.byDate.get(d)||0)+o.v);
  }
  const curM=+asOf.slice(5,7)-1, dayOfM=+asOf.slice(8,10), dim=new Date(Date.UTC(2026,curM+1,0)).getUTCDate();
  const rem=Math.max(1,diffDays(asOf,YEAR_END));
  const last=(n,off=0)=>{const a=[];for(let i=n-1+off;i>=off;i--)a.push(addDays(asOf,-i));return a;};
  const d30=last(30), d14=last(14), p14=last(14,14), d60=last(60), p30=last(30,30);
  for(const P of plants){
    const m=new Array(12).fill(0);
    for(let i=0;i<3;i++) m[i]=P.rekap[i]||0;
    for(const [d,v] of P.byDate){ const mi=+d.slice(5,7)-1; if(mi>=3) m[mi]+=v; }
    P.monthly=m; P.akum=m.reduce((a,b)=>a+b,0);
    const sum=ds=>ds.reduce((a,d)=>a+(P.byDate.get(d)||0),0);
    P.s30=sum(d30); P.r30=P.s30/30; P.s14=sum(d14); P.sp14=sum(p14);
    P.zero14=d14.filter(d=>!(P.byDate.get(d)>0)).length;
    P.target=(S.targets&&S.targets[P.name]>0)?S.targets[P.name]:P.targetXls;
    P.rem=rem; P.need=Math.max(0,P.target-P.akum)/rem;
    // Proyeksi 31 Des = realisasi s/d H-1 + sisa DO bulan berjalan + DO bulan-bulan berikutnya
    { const t0=todayLocal(), h1=addDays(t0,-1); const cm=+h1.slice(5,7)-1;
      let after=0, mtdH1=0; for(const [d,v] of P.byDate){ if(d>h1) after+=v; else if(+d.slice(5,7)-1===cm&&d.slice(0,4)==='2026') mtdH1+=v; }
      P.akumH1=P.akum-after; P.h1=h1; P.mtdH1=mtdH1;
      P.sisaDO=Math.max(0,(+(P.do?.[cm])||0)-mtdH1); let fut=0; for(let i=cm+1;i<12;i++) fut+=+(P.do?.[i])||0; P.doNext=fut;
      P.proj=P.akumH1+P.sisaDO+fut; }
    P.status = P.akum>=P.target ? 'aman' : P.proj>=P.target ? 'aman' : P.proj>=0.9*P.target ? 'waspada' : 'kritis';
    let ld=null; for(const [d,v] of P.byDate) if(v>0 && (!ld||d>ld)) ld=d; P.lastDate=ld;
    P.mtd=m[curM]; P.doM=P.do[curM]||0; P.doPro=P.doM*dayOfM/dim;
    P.daily60=d60.map(d=>({d,v:P.byDate.get(d)||0}));
    const pl=[];
    for(const X of P.partners.values()){
      const s=ds=>ds.reduce((a,d)=>a+(X.byDate.get(d)||0),0);
      X.s30=s(d30); X.sp30=s(p30); X.s14=s(d14); X.sp14=s(p14);
      let l=null,ytd=0; for(const [d,v] of X.byDate){ytd+=v; if(v>0&&(!l||d>l)) l=d;}
      X.ytd=ytd; X.lastDate=l; X.since=l?diffDays(l,asOf):Infinity;
      X.share=P.s30>0?X.s30/P.s30:0; X.trend=X.sp14>0?(X.s14-X.sp14)/X.sp14:null;
      X.spark=d30.map(d=>X.byDate.get(d)||0);
      X.status = X.since>30 ? 'nonaktif' : X.since>=7 ? 'pasif' : (X.trend!==null && X.trend<-0.3) ? 'melambat' : 'aktif';
      pl.push(X);
    }
    pl.sort((a,b)=>b.s30-a.s30||b.ytd-a.ytd);
    P.plist=pl;
  }
  const M={plants,pm,asOf,curM,dayOfM,dim,rem,daily,d30};
  S.M_asOfMonth=asOf.slice(0,7);
  for(const P of plants) P.alerts=alertsFor(P,M);
  M.issues=buildIssues(M);
  return M;
}
function sysId(P,rule,extra){ return 'sys-'+slug(P.name)+'-'+rule+(extra?'-'+slug(extra):'')+'-'+S.M_asOfMonth; }
function alertsFor(P,M){
  const A=[];
  if(P.akum>=P.target){
    A.push({sev:'good',rule:'done',title:'Target Waiver sudah tercapai',detail:`Akumulasi ${f0(P.akum)} MT ≥ target Waiver ${f0(P.target)} MT (${pct(P.akum/P.target)}).`,
      act:['Pertahankan laju pasokan dan jaga kapasitas stockpile PLTU','Gunakan kelebihan kapasitas mitra untuk uji coba jenis biomassa baru atau membantu PLTU lain']});
  } else if(P.status!=='aman'){
    A.push({sev:P.status==='kritis'?'critical':'warning',rule:'proj',title:`Proyeksi akhir tahun ${pct(P.proj/P.target)} dari target Waiver`,
      detail:`Realisasi s/d ${dLabel(P.h1)} ${f0(P.akumH1)} MT + sisa DO ${f0(P.sisaDO+P.doNext)} MT = proyeksi ${f0(P.proj)} MT. Perkiraan kurang ${f0(P.target-P.proj)} MT dari target Waiver pada 31 Des (laju 30 hari ${f1(P.r30)} MT/hari, kebutuhan ${f1(P.need)} MT/hari).`,
      act:[`Naikkan laju harian sebesar ${f1(P.need-P.r30)} MT/hari; bagi tambahan kuota ke mitra aktif sesuai kapasitas`,
        'Rapat percepatan dengan mitra minggu ini: konfirmasi kapasitas armada & stok tiap mitra',
        'Aktifkan kembali mitra pasif atau tunjuk mitra pengganti via SPK jangka pendek',
        'Koordinasi dengan PLTU soal kesiapan penerimaan (bongkar, stockpile) untuk volume lebih tinggi']});
  }
  if(P.doM>0 && M.dayOfM>=5 && P.mtd<0.8*P.doPro)
    A.push({sev:'warning',rule:'do',title:`Realisasi ${MONTHS_L[M.curM]} di bawah DO`,detail:`${f0(P.mtd)} MT terhadap DO prorata ${f0(P.doPro)} MT (${pct(P.mtd/P.doPro)}). DO penuh bulan ini ${f0(P.doM)} MT.`,
      act:['Minta tiap mitra menyampaikan rencana kirim harian sampai akhir bulan','Prioritaskan mitra dengan stok siap kirim']});
  if(P.lastDate && diffDays(P.lastDate,M.asOf)>=2)
    A.push({sev:'warning',rule:'stale',title:'Data pasokan belum diperbarui',detail:`Pasokan terakhir tercatat ${dLong(P.lastDate)}.`,act:['Ingatkan mitra mengisi laporan harian','Konfirmasi ke PLTU apakah memang tidak ada penerimaan']});
  if(P.zero14>=4 && P.akum<P.target)
    A.push({sev:'warning',rule:'zero',title:`${P.zero14} hari tanpa pasokan dalam 14 hari terakhir`,detail:'Pasokan tidak kontinu meningkatkan risiko kekurangan stok di PLTU.',act:['Susun jadwal kirim bergilir antar mitra agar tiap hari ada penerimaan','Tetapkan stok minimum di stockpile PLTU']});
  const top=P.plist[0];
  if(top && P.s30>0 && top.share>0.6)
    A.push({sev:'info',rule:'conc',partner:top.name,title:`Ketergantungan pada ${top.name}`,detail:`${pct(top.share)} pasokan 30 hari terakhir berasal dari satu mitra.`,act:['Siapkan mitra cadangan dan bagi kuota agar tidak bergantung pada satu pemasok','Pastikan kontrak mitra utama memuat komitmen volume minimum dan sanksi']});
  for(const X of P.plist){
    if(X.status==='pasif')
      A.push({sev:'warning',rule:'pasif',partner:X.name,title:`${X.name} tidak mengirim ${X.since} hari`,detail:`Pengiriman terakhir ${dLong(X.lastDate)}. Volume 30 hari sebelumnya ${f0(X.sp30)} MT.`,
        act:['Hubungi mitra untuk klarifikasi penyebab dan tanggal kirim berikutnya','Bila tanpa kepastian, terbitkan teguran sesuai kontrak dan alihkan kuota ke mitra lain']});
    else if(X.status==='melambat' && X.sp14>=50)
      A.push({sev:'info',rule:'slow',partner:X.name,title:`${X.name} melambat ${pct(-X.trend)}`,detail:`${f0(X.s14)} MT dalam 14 hari terakhir vs ${f0(X.sp14)} MT di 14 hari sebelumnya.`,act:['Cek kendala armada, mesin, atau bahan baku mitra','Minta rencana pemulihan volume mingguan']});
  }
  const ord={critical:0,warning:1,info:2,good:3}; A.sort((a,b)=>ord[a.sev]-ord[b.sev]);
  for(const a of A){ a.plant=P.name; a.id=sysId(P,a.rule,a.partner); }
  return A;
}
function buildIssues(M){
  const L=[];
  for(const [id,e] of S.entries){
    if(!e.kendala||e.kendala==='none') continue;
    L.push({id:'mitra-'+id,src:'Laporan mitra',plant:e.plant,partner:e.partner,date:e.date,end:e.date,cat:e.kendala,text:e.ket||CATS[e.kendala]?.label||'',by:e.uid,sev:'warning'});
  }
  const notes=[...S.base.notes].sort((a,b)=>(a.plant+a.partner+a.text+a.date).localeCompare(b.plant+b.partner+b.text+b.date));
  let g=null;
  for(const n of notes){
    if(g && g.plant===n.plant && g.partner===n.partner && g.text===n.text && diffDays(g.end,n.date)<=2){ g.end=n.date; g.days++; continue; }
    g={id:'xls-'+slug(n.plant)+'-'+slug(n.partner||'pltu')+'-'+n.date,src:'Catatan Excel',plant:n.plant,partner:n.partner,date:n.date,end:n.date,days:1,cat:classify(n.text),text:n.text,sev:'info'};
    L.push(g);
  }
  for(const P of M.plants) for(const a of P.alerts) if((a.sev==='critical'||a.sev==='warning')&&a.rule==='pasif') // peringatan kinerja vs target tidak dimasukkan sebagai kendala
    L.push({id:a.id,src:'Peringatan sistem',plant:P.name,partner:a.partner||'',date:M.asOf,end:M.asOf,cat:'armada',title:a.title,text:a.detail,act:a.act,sev:a.sev});
  return L;
}
const fuOf = I => S.followups.get(slug(I.id))||{};
const fuStatus = I => fuOf(I).status || 'open';

/* ---------- tooltip ---------- */
const tip=$('#tip');
function showTip(html,ev){ tip.innerHTML=html; tip.hidden=false; const w=tip.offsetWidth,h=tip.offsetHeight; let x=ev.clientX+14,y=ev.clientY+14; if(x+w>innerWidth-8)x=ev.clientX-w-14; if(y+h>innerHeight-8)y=ev.clientY-h-14; tip.style.left=Math.max(8,x)+'px'; tip.style.top=Math.max(8,y)+'px'; }
const hideTip=()=>{tip.hidden=true;};

/* ---------- charts ---------- */
function niceMax(v){ if(v<=0) return 10; const e=Math.pow(10,Math.floor(Math.log10(v))); const n=v/e; return (n<=1?1:n<=2?2:n<=2.5?2.5:n<=5?5:10)*e; }
function yAxis(w,h,m,max,ticks=4){
  let s='';
  for(let i=0;i<=ticks;i++){ const v=max*i/ticks, y=h-m.b-(h-m.t-m.b)*i/ticks;
    s+=`<line x1="${m.l}" x2="${w-m.r}" y1="${y}" y2="${y}" stroke="var(--line)" stroke-width="1"/>`;
    s+=`<text x="${m.l-6}" y="${y+4}" text-anchor="end" class="num">${max>=10000?nf1.format(v/1000)+'rb':f0(v)}</text>`; }
  return s;
}
function barChart(el,{labels,values,refs,height=240,tipFn,highlight}){
  const w=Math.max(280,el.clientWidth||600), h=height, m={l:46,r:8,t:10,b:24};
  const max=niceMax(Math.max(...values,...(refs||[]).filter(Boolean)));
  const n=labels.length, bw=(w-m.l-m.r)/n, Y=v=>h-m.b-(h-m.t-m.b)*v/max;
  let s=yAxis(w,h,m,max); const barW=Math.min(34,bw*0.62);
  labels.forEach((lb,i)=>{
    const cx=m.l+bw*i+bw/2, v=values[i];
    if(v>0){ const y=Y(v), x=cx-barW/2, r=Math.min(4,barW/2,(h-m.b-y));
      s+=`<path d="M${x},${h-m.b}V${y+r}Q${x},${y} ${x+r},${y}H${x+barW-r}Q${x+barW},${y} ${x+barW},${y+r}V${h-m.b}Z" fill="${highlight&&highlight(i)?'var(--bar-2)':'var(--bar)'}"/>`; }
    if(refs && refs[i]>0){ const y=Y(refs[i]); s+=`<line x1="${cx-barW/2-4}" x2="${cx+barW/2+4}" y1="${y}" y2="${y}" stroke="var(--ref)" stroke-width="2" stroke-linecap="round"/>`; }
    s+=`<text x="${cx}" y="${h-6}" text-anchor="middle">${esc(lb)}</text>`;
    s+=`<rect class="hit" data-i="${i}" x="${m.l+bw*i}" y="${m.t}" width="${bw}" height="${h-m.t-m.b}" fill="transparent"/>`;
  });
  s+=`<line x1="${m.l}" x2="${w-m.r}" y1="${h-m.b}" y2="${h-m.b}" stroke="var(--axis)"/>`;
  el.innerHTML=`<svg viewBox="0 0 ${w} ${h}" height="${h}" role="img">${s}</svg>`;
  el.querySelectorAll('.hit').forEach(r=>{ r.addEventListener('mousemove',ev=>showTip(tipFn(+r.dataset.i),ev)); r.addEventListener('mouseleave',hideTip); });
}
function dailyChart(el,{rows,need,height=240}){
  const w=Math.max(280,el.clientWidth||600), h=height, m={l:46,r:8,t:10,b:24};
  const vals=rows.map(r=>r.v);
  const avg=rows.map((r,i)=>{const s=rows.slice(Math.max(0,i-6),i+1);return s.reduce((a,b)=>a+b.v,0)/s.length;});
  const max=niceMax(Math.max(...vals,need||0,1));
  const n=rows.length, bw=(w-m.l-m.r)/n, Y=v=>h-m.b-(h-m.t-m.b)*v/max;
  let s=yAxis(w,h,m,max); const barW=Math.max(1,bw-2);
  rows.forEach((r,i)=>{ if(r.v>0){const y=Y(r.v); s+=`<rect x="${m.l+bw*i+1}" y="${y}" width="${barW}" height="${h-m.b-y}" rx="${Math.min(2,barW/2)}" fill="var(--bar)" opacity=".85"/>`;}
    if(i%10===0) s+=`<text x="${m.l+bw*i+bw/2}" y="${h-6}" text-anchor="middle">${dLabel(r.d)}</text>`; });
  s+=`<polyline fill="none" stroke="var(--crit)" stroke-width="2" stroke-linejoin="round" points="${avg.map((v,i)=>`${m.l+bw*i+bw/2},${Y(v)}`).join(' ')}"/>`;
  if(need>0){ const y=Y(need); s+=`<line x1="${m.l}" x2="${w-m.r}" y1="${y}" y2="${y}" stroke="var(--ref)" stroke-width="1.5" stroke-dasharray="5 4"/><text x="${w-m.r}" y="${y-5}" text-anchor="end" class="lbl" style="paint-order:stroke;stroke:var(--surface);stroke-width:4px">butuh ${f1(need)}/hari</text>`; }
  s+=`<line x1="${m.l}" x2="${w-m.r}" y1="${h-m.b}" y2="${h-m.b}" stroke="var(--axis)"/>`;
  rows.forEach((r,i)=>{ s+=`<rect class="hit" data-i="${i}" x="${m.l+bw*i}" y="${m.t}" width="${bw}" height="${h-m.t-m.b}" fill="transparent"/>`; });
  el.innerHTML=`<svg viewBox="0 0 ${w} ${h}" height="${h}" role="img">${s}</svg>`;
  el.querySelectorAll('.hit').forEach(r=>{ const i=+r.dataset.i; r.addEventListener('mousemove',ev=>showTip(`<b>${dLong(rows[i].d)}</b><br>${f1(rows[i].v)} MT<br>Rata-rata 7 hari: ${f1(avg[i])} MT`,ev)); r.addEventListener('mouseleave',hideTip); });
}
function cumChart(el,P,M,height=240){
  const w=Math.max(280,el.clientWidth||600), h=height, m={l:46,r:56,t:12,b:24};
  const pts=[{x:0,y:0,lab:'1 Jan'}]; let c=0;
  for(let i=0;i<=M.curM;i++){ c+=P.monthly[i]; const x=i<M.curM?i+1:i+M.dayOfM/M.dim; pts.push({x,y:c,lab:i<M.curM?'Akhir '+MONTHS_L[i]:dLong(M.asOf)}); }
  const max=niceMax(Math.max(P.target,P.proj,c));
  const X=x=>m.l+(w-m.l-m.r)*x/12, Y=v=>h-m.b-(h-m.t-m.b)*v/max;
  let s=yAxis(w,h,m,max);
  for(let i=0;i<12;i++) s+=`<text x="${X(i+.5)}" y="${h-6}" text-anchor="middle">${MONTHS[i]}</text>`;
  { const y=Y(P.target); s+=`<line x1="${m.l}" x2="${w-m.r}" y1="${y}" y2="${y}" stroke="var(--ref)" stroke-width="1.5"/><text x="${w-m.r+6}" y="${y+4}" class="lbl">Waiver</text><text x="${w-m.r+6}" y="${y+17}">${nf1.format(P.target/1000)}rb</text>`; }
  const last=pts[pts.length-1];
  s+=`<path d="M${pts.map(p=>X(p.x)+','+Y(p.y)).join('L')}L${X(last.x)},${h-m.b}L${X(0)},${h-m.b}Z" fill="var(--bar)" opacity=".12"/>`;
  s+=`<polyline fill="none" stroke="var(--bar)" stroke-width="2.5" stroke-linejoin="round" points="${pts.map(p=>X(p.x)+','+Y(p.y)).join(' ')}"/>`;
  s+=`<line x1="${X(last.x)}" y1="${Y(last.y)}" x2="${X(12)}" y2="${Y(P.proj)}" stroke="var(--proj)" stroke-width="2" stroke-dasharray="6 4"/>`;
  s+=`<circle cx="${X(12)}" cy="${Y(P.proj)}" r="4" fill="var(--surface)" stroke="var(--proj)" stroke-width="2"/>`;
  pts.slice(1).forEach((p,i)=>{ s+=`<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="${i===pts.length-2?5:3}" fill="var(--bar)" stroke="var(--surface)" stroke-width="2"/>`; });
  s+=`<line x1="${m.l}" x2="${w-m.r}" y1="${h-m.b}" y2="${h-m.b}" stroke="var(--axis)"/>`;
  const hits=[...pts.slice(1).map(p=>({...p,t:`<b>${p.lab}</b><br>Kumulatif ${f0(p.y)} MT<br>${pct(p.y/P.target)} dari Waiver`})),{x:12,y:P.proj,t:`<b>Proyeksi 31 Des</b><br>${f0(P.proj)} MT (${pct(P.proj/P.target)} Waiver)<br>Laju ${f1(P.r30)} MT/hari`}];
  hits.forEach((p,i)=>{ s+=`<circle class="hit" data-i="${i}" cx="${X(p.x)}" cy="${Y(p.y)}" r="12" fill="transparent"/>`; });
  el.innerHTML=`<svg viewBox="0 0 ${w} ${h}" height="${h}" role="img">${s}</svg>`;
  el.querySelectorAll('.hit').forEach(r=>{ r.addEventListener('mousemove',ev=>showTip(hits[+r.dataset.i].t,ev)); r.addEventListener('mouseleave',hideTip); });
}
function spark(vals){
  const w=84,h=22,max=Math.max(...vals,1); const pts=vals.map((v,i)=>`${(w*i/(vals.length-1)).toFixed(1)},${(h-2-(h-4)*v/max).toFixed(1)}`);
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="M0,${h}L${pts.join('L')}L${w},${h}Z" fill="var(--bar)" opacity=".15"/><polyline points="${pts.join(' ')}" fill="none" stroke="var(--bar)" stroke-width="1.5"/></svg>`;
}

/* ---------- map (manager) ---------- */
const COORDS={'Pulang Pisau':[-2.80,114.22],'Teluk Balikpapan':[-1.17,116.78],'Ketapang':[-1.79,110.03],'Sintang':[0.04,111.53],
  'Sanggau':[0.09,110.63],'Bengkayang':[0.70,108.89],'Asam Asam 1-4':[-3.92,115.10],'Asam Asam 5-6':[-3.95,115.16],'Berau':[2.20,117.45],'Malinau':[3.60,116.60]};
const LBL={'Sanggau':[-1,'end'],'Malinau':[-1,'end'],'Asam Asam 1-4':[-1,'end']};
const coordOf=n=>(S.coords&&S.coords[n])||COORDS[n];
function renderMap(){
  const el=$('#map'); if(!S.geo||!S.M) return;
  const G=S.geo, Pj=(la,lo)=>[(lo-G.B.w)*G.K,(G.B.n-la)*G.K];
  const t=(la,lo,txt,cls)=>{const [x,y]=Pj(la,lo);return `<text x="${x.toFixed(0)}" y="${y.toFixed(0)}" class="${cls}" text-anchor="middle">${txt}</text>`;};
  const ps=[...S.M.plants].sort((a,b)=>b.akum-a.akum); const mx=Math.max(...ps.map(p=>p.akum),1);
  const col={aman:'var(--good)',waspada:'var(--warn)',kritis:'var(--crit)'};
  let s=`<rect x="0" y="0" width="1000" height="${G.H}" fill="var(--sea)"/><path d="${G.other}" fill="var(--land-2)"/>
   <path d="${G.land}" fill="var(--land)" stroke="var(--coast)" stroke-width="1.2" stroke-linejoin="round"/>
   <path d="${G.border}" fill="none" stroke="var(--border)" stroke-width="1.4" stroke-dasharray="6 4"/>`;
  s+=t(-0.85,110.75,'Kalimantan Barat','prov')+t(-1.15,113.25,'Kalimantan Tengah','prov')+t(-2.55,115.75,'Kalsel','prov')+t(0.55,116.05,'Kalimantan Timur','prov')+t(2.75,115.55,'Kaltara','prov');
  s+=t(2.15,112.9,'SARAWAK','cty')+t(5.3,116.9,'SABAH','cty')+t(4.55,114.35,'BRUNEI','cty');
  s+=t(2.7,109.2,'Laut Natuna','seat')+t(-4.35,112.2,'Laut Jawa','seat')+t(-2.3,118.15,'Selat Makassar','seat')+t(3.75,118.55,'Laut Sulawesi','seat');
  for(const P of ps){
    const c=coordOf(P.name); if(!c) continue; const [x,y]=Pj(c[0],c[1]); const r=9+21*Math.sqrt(P.akum/mx);
    const st=P.status; const [dx,anc]=LBL[P.name]||[1,'start']; const lx=x+dx*(r+6);
    s+=`<g class="mk" tabindex="0" role="link" aria-label="${esc(P.name)}: ${pct(P.akum/P.target)} target Waiver" data-plant="${esc(P.name)}">
      <circle cx="${x}" cy="${y}" r="${r+7}" fill="${col[st]}" opacity=".18"/>
      <circle class="ring" cx="${x}" cy="${y}" r="${r}" fill="${col[st]}" stroke="var(--land)" stroke-width="2.5"/>
      <circle cx="${x}" cy="${y}" r="2.5" fill="var(--land)"/>
      <text x="${lx}" y="${y-2}" text-anchor="${anc}">${esc(P.name)}</text>
      <text class="sub num" x="${lx}" y="${y+15}" text-anchor="${anc}">${f0(P.akum)} MT · ${pct(P.akum/P.target)}</text></g>`;
  }
  el.innerHTML=`<svg viewBox="40 30 900 925" role="img" aria-label="Peta lokasi PLTU di Kalimantan">${s}</svg>`;
  el.querySelectorAll('.mk').forEach(g=>{
    const P=S.M.pm.get(g.dataset.plant); const act=P.plist.filter(x=>x.status==='aktif'||x.status==='melambat').length;
    const nAl=P.alerts.filter(a=>a.sev==='critical'||a.sev==='warning').length;
    const html=`<b>PLTU ${esc(P.name)}</b><br>Akumulasi ${f0(P.akum)} MT<br>${pct(P.akum/P.target)} dari target Waiver ${f0(P.target)} MT<br>Laju ${f1(P.r30)} / butuh ${f1(P.need)} MT/hari<br>Proyeksi 31 Des ${f0(P.proj)} MT<br>${act} mitra aktif · ${nAl} peringatan`;
    const go=()=>{hideTip();S.plant=P.name;savePlant();location.hash='pltu';};
    g.addEventListener('mousemove',ev=>showTip(html,ev)); g.addEventListener('mouseleave',hideTip);
    g.addEventListener('click',go); g.addEventListener('keydown',e=>{if(e.key==='Enter')go();});
  });
}
function openCoordForm(){
  const f=$('#coord-form'); if(!f.hidden){f.hidden=true;return;}
  f.innerHTML=`<div class="tbl-wrap"><table class="coord-tbl"><thead><tr><th>PLTU</th><th>Lintang</th><th>Bujur</th></tr></thead><tbody>${S.M.plants.map(p=>{const c=coordOf(p.name);return `<tr><td>${esc(p.name)}</td><td><input type="number" step="0.0001" id="lat-${slug(p.name)}" value="${c[0]}" aria-label="Lintang ${esc(p.name)}"></td><td><input type="number" step="0.0001" id="lon-${slug(p.name)}" value="${c[1]}" aria-label="Bujur ${esc(p.name)}"></td></tr>`;}).join('')}</tbody></table></div>
   <p class="hint">Lintang selatan pakai minus, mis. -2.80. Salin dari Google Maps (klik kanan titik PLTU).</p><div class="row"><button class="btn sm" type="button" id="coord-save">Simpan koordinat</button><span class="err" id="coord-err" hidden></span></div>`;
  f.hidden=false;
  $('#coord-save').onclick=async()=>{
    const out={}; for(const p of S.M.plants){ const la=parseFloat($('#lat-'+slug(p.name)).value), lo=parseFloat($('#lon-'+slug(p.name)).value);
      if(!(la>-5&&la<7.5&&lo>107.5&&lo<120.5)){ const e=$('#coord-err'); e.textContent=`Koordinat ${p.name} di luar Kalimantan.`; e.hidden=false; return; } out[p.name]=[la,lo]; }
    try{ for(const [n,[la,lo]] of Object.entries(out)){ const {error}=await S.sb.from('plants').update({lat:la,lon:lo}).eq('name',n); if(error) throw error; } f.hidden=true; toast('Koordinat tersimpan'); await reload(); } catch(e){ toast(errMsg(e)); }
  };
}
function openTargetForm(){
  const f=$('#tgt-form'); if(!f.hidden){f.hidden=true;return;}
  f.innerHTML=`<div class="tbl-wrap"><table class="coord-tbl"><thead><tr><th>PLTU</th><th class="r">Target Waiver (MT)</th><th class="r">Angka Excel</th></tr></thead><tbody>${S.M.plants.map(p=>`<tr><td>${esc(p.name)}</td><td class="r"><input type="number" min="0" step="1" style="width:120px" id="tgt-${slug(p.name)}" value="${Math.round(p.target)}" aria-label="Target Waiver ${esc(p.name)}"></td><td class="r num hint">${f0(p.targetXls)}</td></tr>`).join('')}</tbody></table></div>
   <div class="row" style="margin-top:8px"><button class="btn sm" type="button" id="tgt-save">Simpan target</button><button class="btn ghost sm" type="button" id="tgt-reset">Kembalikan ke angka Excel</button><span class="err" id="tgt-err" hidden></span></div>`;
  f.hidden=false;
  const save=async(obj)=>{ try{ for(const p of S.M.plants){ const v=obj[p.name]??p.targetXls; const {error}=await S.sb.from('plants').update({target_waiver:v}).eq('name',p.name); if(error) throw error; } f.hidden=true; toast('Target Waiver tersimpan'); await reload(); } catch(e){ toast(errMsg(e)); } };
  $('#tgt-save').onclick=()=>{ const o={}; for(const p of S.M.plants){ const v=parseFloat($('#tgt-'+slug(p.name)).value); if(!(v>0)){ const e=$('#tgt-err'); e.textContent=`Isi target ${p.name} dengan angka lebih dari 0.`; e.hidden=false; return; } o[p.name]=v; } save(o); };
  $('#tgt-reset').onclick=()=>save({});
}

/* ---------- manager views ---------- */
const STATUS_L={aman:'Aman',waspada:'Waspada',kritis:'Kritis'};
const PSTAT_L={aktif:'Aktif',melambat:'Melambat',pasif:'Pasif',nonaktif:'Tidak aktif'};
const PSTAT_C={aktif:'good',melambat:'warning',pasif:'critical',nonaktif:'info'};
const SEV_L={critical:'Kritis',warning:'Waspada',info:'Info',good:'Baik'};
const stLabel=P=>P.akum>=P.target?'Waiver tercapai':STATUS_L[P.status];
function alertHTML(a,withPlant){
  return `<div class="alert ${a.sev}"><div class="alert-h"><strong>${withPlant?esc(a.plant)+' · ':''}${esc(a.title)}</strong><span class="pill ${a.sev}">${SEV_L[a.sev]}</span></div><p>${esc(a.detail)}</p>${a.act&&a.act.length?`<ul>${a.act.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}</div>`;
}
function curPlant(){ const M=S.M; let P=M.pm.get(S.plant); if(!P){P=M.plants[0];S.plant=P.name;} return P; }
function savePlant(){ try{localStorage.setItem('rmk.plant',S.plant);}catch(e){} }
/* ---------- mitra belum input s/d H-1 ---------- */
/* ---------- aktivitas input terbaru (manager) ---------- */
function renderAktivitas(){
  const M=S.M; const psel=$('#ak-plant');
  if(!psel.options.length){ psel.innerHTML='<option value="">Semua PLTU</option>'+M.plants.map(p=>`<option>${esc(p.name)}</option>`).join('');
    psel.onchange=renderAktivitas; $('#ak-src').onchange=renderAktivitas; $('#ak-win').onchange=renderAktivitas; }
  const pl=psel.value, src=$('#ak-src').value, hrs=+$('#ak-win').value||24, since=Date.now()-hrs*3600e3;
  const g=new Map();
  for(const r of S.rows){ if(!r.updated_at) continue; const t=Date.parse(r.updated_at); if(!(t>=since)) continue;
    const pa=S.pById.get(r.partner_id); if(!pa||(pl&&pa.plant!==pl)||(src&&r.sumber!==src)) continue;
    const key=[r.sumber,r.partner_id,r.pelapor||'',Math.floor(t/60e3)].join('|');
    let o=g.get(key); if(!o){ o={t,src:r.sumber,pa,pel:r.pelapor||'',rows:[]}; g.set(key,o); }
    if(t>o.t) o.t=t; o.rows.push(r); }
  const list=[...g.values()].sort((a,b)=>b.t-a.t);
  const nLap=list.reduce((s,o)=>s+o.rows.length,0), vol=list.reduce((s,o)=>s+o.rows.reduce((x,r)=>x+(+r.volume||0),0),0);
  const mitra=new Set(list.map(o=>o.pa.name)), plants=new Set(list.map(o=>o.pa.plant)), onl=list.filter(o=>o.src==='online');
  const lbl={24:'24 jam terakhir',72:'3 hari terakhir',168:'7 hari terakhir'}[hrs];
  $('#ak-sub').textContent=`${lbl} · diperbarui otomatis saat ada input baru`;
  $('#ak-sum').innerHTML=`<div class="kp"><b>${nLap}</b><span>laporan harian masuk/berubah</span></div><div class="kp"><b>${f1(vol)}</b><span>MT pada laporan tersebut</span></div><div class="kp"><b>${mitra.size}</b><span>mitra di ${plants.size} PLTU</span></div><div class="kp"><b>${onl.length}</b><span>kali simpan oleh mitra (online)</span></div>`;
  const ago=t=>{ const m=Math.round((Date.now()-t)/60e3); return m<1?'baru saja':m<60?m+' menit lalu':m<1440?Math.floor(m/60)+' jam lalu':Math.floor(m/1440)+' hari lalu'; };
  const dd=s=>{ const [,m,d]=s.split('-').map(Number); return d+' '+MONTHS[m-1]; };
  $('#tbl-ak').innerHTML=list.length?`<thead><tr><th>Waktu</th><th>Mitra</th><th>PLTU</th><th>Sumber</th><th>Tanggal laporan · volume (MT)</th><th class="r">Jumlah</th></tr></thead><tbody>${list.slice(0,150).map(o=>{
      const rs=o.rows.slice().sort((a,b)=>a.tanggal.localeCompare(b.tanggal)||String(a.kontrak).localeCompare(String(b.kontrak)));
      const multiK=new Set(rs.map(r=>r.kontrak||'')).size>1||rs.some(r=>r.kontrak);
      const sum=rs.reduce((x,r)=>x+(+r.volume||0),0);
      return `<tr><td class="ak-t">${jam(o.t)}<small>${ago(o.t)}</small></td><td><a class="mlink" data-mitra="${esc(o.pa.name)}" href="#"><strong>${esc(o.pa.name)}</strong></a>${o.pa.nama_lengkap?`<br><span class="hint">${esc(o.pa.nama_lengkap)}</span>`:''}</td><td>${esc(o.pa.plant)}</td>
        <td><span class="src ${o.src}">${o.src==='online'?'Online':'Excel'}</span>${o.src==='online'&&o.pel?`<br><span class="hint">${esc(o.pel)}</span>`:''}</td>
        <td><div class="ak-d">${rs.map(r=>`<span class="${+r.volume>0?'':'z'}" title="${esc(r.kontrak?'Kontrak '+r.kontrak:'')}${r.kendala&&r.kendala!=='none'?' · kendala: '+esc(r.kendala):''}">${dd(r.tanggal)}: <b>${f1(+r.volume)}</b>${multiK&&r.kontrak?` <small class="mono">${esc(String(r.kontrak).split('/')[0])}</small>`:''}</span>`).join('')}</div></td>
        <td class="r num"><strong>${f1(sum)}</strong><br><span class="hint">${rs.length} hari</span></td></tr>`; }).join('')}</tbody>`
    :`<tbody><tr><td class="empty">Belum ada input baru dalam ${lbl}${pl?' di PLTU '+esc(pl):''}.</td></tr></tbody>`;
}
function renderNotSubmitted(){
  const M=S.M; const t=todayLocal(); const y=new Date(t+'T00:00:00'); y.setDate(y.getDate()-1);
  const h1=y.getFullYear()+'-'+String(y.getMonth()+1).padStart(2,'0')+'-'+String(y.getDate()).padStart(2,'0');
  const psel=$('#ns-plant');
  if(!psel.options.length){ psel.innerHTML='<option value="">Mitra di semua PLTU</option>'+M.plants.map(p=>`<option>${esc(p.name)}</option>`).join('');
    psel.onchange=renderNotSubmitted; $('#ns-scope').onchange=renderNotSubmitted; $('#ns-ok').onchange=renderNotSubmitted; }
  const last=new Map();   // partner_id -> {d, src, uid}
  for(const r of S.rows||[]){ if(r.tanggal>h1) continue; const o=last.get(r.partner_id); if(!o||r.tanggal>o.d) last.set(r.partner_id,{d:r.tanggal,src:r.sumber,uid:r.user_id}); }
  const days=(a,b)=>Math.round((new Date(b+'T00:00:00')-new Date(a+'T00:00:00'))/864e5);
  const scope=$('#ns-scope').value, fp=psel.value, showOk=$('#ns-ok').checked;
  const order=new Map(M.plants.map((p,i)=>[p.name,i]));
  // satu baris per perusahaan mitra (singkatan EPI), berisi semua PLTU yang dipasoknya
  let pairs=S.partnersRaw.map(p=>{ const l=last.get(p.id); return {p,last:l?.d||null,src:l?.src||'',gap:l?days(l.d,h1):null}; });
  if(scope!=='all') pairs=pairs.filter(x=>x.last&&x.gap<=+scope);
  const byCo=new Map(); for(const x of pairs){ const g=byCo.get(x.p.name)||[]; g.push(x); byCo.set(x.p.name,g); }
  let cos=[...byCo.entries()].map(([name,ps])=>{ ps.sort((a,b)=>order.get(a.p.plant)-order.get(b.p.plant));
    const lastAll=ps.reduce((m,x)=>x.last&&(!m||x.last>m)?x.last:m,null);
    const late=ps.filter(x=>x.gap!==0); const worst=late.reduce((m,x)=>x.gap==null?1e9:Math.max(m,x.gap),0);
    return {name,ps,lastAll,late,worst:late.length?worst:0,full:ps.find(x=>x.p.nama_lengkap)?.p.nama_lengkap||''}; });
  if(fp) cos=cos.filter(c=>c.ps.some(x=>x.p.plant===fp));
  const pending=cos.filter(c=>c.late.length), done=cos.filter(c=>!c.late.length);
  const pics=c=>{ const ids=new Set(c.ps.map(x=>x.p.id)); const seen=new Set(); return S.akses.filter(a=>ids.has(a.partner_id)).map(a=>S.profiles.find(p=>p.id===a.user_id)).filter(p=>p&&p.role==='mitra'&&!seen.has(p.id)&&seen.add(p.id)); };
  const waNum=hp=>{ let n=String(hp||'').replace(/\D/g,''); if(n.startsWith('0')) n='62'+n.slice(1); return n.length>=9?n:''; };
  const sev=g=>g==null||g>=1e9?'kritis':g>=7?'kritis':g>=3?'waspada':g>=1?'info':'aman';
  const lbl=g=>g==null||g>=1e9?'Belum pernah':g===0?'Lengkap':g+' hari';
  const DW=['Min','Sen','Sel','Rab','Kam','Jum','Sab']; const dd=d=>`${DW[new Date(d+'T00:00:00').getDay()]}, ${dLong(d)}`;
  const rows=[...pending.sort((a,b)=>b.worst-a.worst||b.late.length-a.late.length||normCo(a.name).localeCompare(normCo(b.name))),
    ...(showOk?done.sort((a,b)=>normCo(a.name).localeCompare(normCo(b.name))):[])];
  $('#ns-title').textContent=`Mitra belum input s/d ${dLong(h1)} (H-1)`;
  $('#ns-sub').textContent=`${fp?'Mitra yang memasok PLTU '+fp:'Semua mitra'} · ${scope==='all'?'termasuk yang tidak aktif':'aktif mengirim dalam '+scope+' hari terakhir'} · Excel terakhir disinkronkan ${M.asOf?dLong(M.asOf):'-'}`;
  const c7=pending.filter(c=>c.worst>=7).length, c3=pending.filter(c=>c.worst>=3&&c.worst<7).length, c1=pending.filter(c=>c.worst>=1&&c.worst<3).length;
  $('#ns-sum').innerHTML=`<div class="kp"><b>${pending.length}<small style="font-size:12px;font-weight:400"> / ${cos.length}</small></b><span>mitra belum input s/d H-1</span></div>
    <div class="kp"><b style="color:var(--crit-ink)">${c7}</b><span>tertinggal ≥ 7 hari</span></div><div class="kp"><b style="color:var(--warn-ink)">${c3}</b><span>3–6 hari</span></div><div class="kp"><b>${c1}</b><span>1–2 hari</span></div><div class="kp"><b style="color:var(--good-ink)">${done.length}</b><span>mitra lengkap s/d H-1</span></div>`;
  $('#tbl-ns').innerHTML=rows.length?`<thead><tr><th>Mitra</th><th>PLTU yang dipasok · input terakhir</th><th>Input terakhir (semua PLTU)</th><th class="r">Tertinggal</th><th>PIC akun</th><th></th></tr></thead><tbody>${rows.map(c=>{
      const pc=pics(c); const pic=pc.find(p=>waNum(p.hp))||pc[0]; const wa=pic&&waNum(pic.hp);
      const telat=c.late.map(x=>`- PLTU ${x.p.plant}: ${x.last?'terakhir '+dLong(x.last):'belum pernah input'}`).join('\n');
      const msg=`Yth. ${pic?.nama||c.name},\nMohon segera input realisasi pasokan ${c.name} di https://dashmitrabio.github.io untuk:\n${telat}\nTerima kasih.\n— PLN EPI Kalimantan`;
      return `<tr><td><a class="mlink" data-mitra="${esc(c.name)}" href="#"><strong>${esc(c.name)}</strong></a>${c.full?`<br><span class="hint">${esc(c.full)}</span>`:''}<br><span class="hint">${c.ps.length} PLTU${c.late.length?` · ${c.late.length} belum input`:''}</span></td>
        <td><div class="ns-pl">${c.ps.map(x=>`<span class="ns-chip ${sev(x.gap)}" title="${esc(x.last?'Input terakhir '+dd(x.last)+(x.src==='online'?' (laporan online)':' (Excel)'):'Belum pernah input')}"><b>${esc(x.p.plant)}</b> ${x.last?dLabel(x.last):'—'} · ${lbl(x.gap)}</span>`).join('')}</div></td>
        <td class="num">${c.lastAll?dd(c.lastAll):'—'}</td><td class="r"><span class="pill ${sev(c.worst)}">${lbl(c.worst)}</span></td>
        <td>${pc.length?pc.map(p=>`${esc(p.nama||p.username||'')}${p.hp?` <span class="mono hint">${esc(p.hp)}</span>`:''}`).join('<br>'):'<span class="hint">Belum punya akun</span>'}</td>
        <td>${wa&&c.late.length?`<a class="wa" href="https://wa.me/${wa}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">WhatsApp</a>`:''}</td></tr>`; }).join('')}</tbody>`
    :`<tbody><tr><td class="empty">Semua mitra pada cakupan ini sudah input sampai ${dLong(h1)}.</td></tr></tbody>`;
  // ---- tampilan kalender 7 hari ----
  const NSV=S.nsView||'kal';
  $('#ns-view').querySelectorAll('button').forEach(b=>{ b.setAttribute('aria-selected',String(b.dataset.v===NSV)); b.onclick=()=>{ S.nsView=b.dataset.v; renderNotSubmitted(); }; });
  $('#ns-kal-wrap').hidden=NSV!=='kal'; $('#ns-list-wrap').hidden=NSV!=='list';
  const d7=[]; for(let i=6;i>=0;i--) d7.push(addDays(h1,-i));
  const cell=new Map(); for(const r of S.rows||[]){ if(r.tanggal<d7[0]||r.tanggal>h1) continue; const k=r.partner_id+'|'+r.tanggal; const o=cell.get(k)||{v:0,n:0}; o.v+=+r.volume||0; o.n++; cell.set(k,o); }
  const plantsF=M.plants.filter(p=>!fp||p.name===fp);
  let kb='';
  for(const P of plantsF){ const xs=pairs.filter(x=>x.p.plant===P.name).sort((a,b)=>(b.gap??1e9)-(a.gap??1e9)||normCo(a.p.name).localeCompare(normCo(b.p.name)));
    const shown=showOk?xs:xs.filter(x=>x.gap!==0); if(!shown.length) continue;
    const late=xs.filter(x=>x.gap!==0).length;
    kb+=`<tr class="grp"><td colspan="${d7.length+2}">PLTU ${esc(P.name)} · ${late?`${late} dari ${xs.length} mitra belum update`:'semua mitra sudah update'}</td></tr>`;
    kb+=shown.map(x=>`<tr><td><a class="mlink" data-mitra="${esc(x.p.name)}" href="#">${esc(x.p.name)}</a></td>${d7.map(d=>{ const c=cell.get(x.p.id+'|'+d);
        const cl=c?(c.v>0?'ok':'nol'):'no'; const tx=c?(c.v>0?(c.v>=100?f0(c.v):f1(c.v)):'0'):'✕';
        return `<td class="c"><span class="cell ${cl}" title="${esc(x.p.name)} · ${esc(P.name)} · ${dLong(d)}: ${c?(c.v>0?f1(c.v)+' MT':'lapor 0 MT (ada kendala)'):'belum ada laporan'}">${tx}</span></td>`; }).join('')}
      <td class="r sum"><span class="pill ${sev(x.gap)}">${x.gap===0?'Lengkap':x.last?'terakhir '+dLabel(x.last):'belum pernah'}</span></td></tr>`).join(''); }
  const DW2=['Min','Sen','Sel','Rab','Kam','Jum','Sab'];
  $('#tbl-nskal').innerHTML=kb?`<thead><tr><th>Mitra</th>${d7.map(d=>`<th class="d">${+d.slice(8)} ${MONTHS[+d.slice(5,7)-1]}<small>${DW2[new Date(d+'T00:00:00').getDay()]}</small></th>`).join('')}<th class="r">Status</th></tr></thead><tbody>${kb}</tbody>`
    :`<tbody><tr><td class="empty">Semua mitra pada cakupan ini sudah input sampai ${dLong(h1)}.</td></tr></tbody>`;
  if(!$('#ns-kal-wrap').nextElementSibling?.classList.contains('ns-leg')) $('#ns-kal-wrap').insertAdjacentHTML('afterend','<div class="ns-leg" id="ns-leg"><span><i style="background:var(--good-bg);border:1px solid var(--good)"></i>Ada pasokan (angka = MT)</span><span><i style="background:var(--warn-bg);border:1px solid var(--warn)"></i>Lapor 0 MT (kendala)</span><span><i style="background:var(--crit-bg);border:1px solid var(--crit)"></i>✕ Belum ada laporan</span></div>');
  $('#ns-leg').hidden=NSV!=='kal';
  { const th=$('#tbl-nskal thead'); if(th) requestAnimationFrame(()=>$('#ns-kal-wrap').style.setProperty('--nskh',(th.offsetHeight||41)+'px')); }
  // ---- salin daftar untuk grup WA ----
  $('#ns-copy').onclick=async()=>{ const by=new Map(); for(const c of pending) for(const x of c.late){ const a=by.get(x.p.plant)||[]; a.push(`• ${x.p.name} — ${x.last?'terakhir '+dLong(x.last):'belum pernah input'}`); by.set(x.p.plant,a); }
    const txt=`*Mitra belum update realisasi harian s/d ${dLong(h1)}*\n`+M.plants.filter(p=>by.has(p.name)).map(p=>`\n*PLTU ${p.name}*\n`+by.get(p.name).join('\n')).join('\n')+`\n\nMohon segera input di https://dashmitrabio.github.io\nTerima kasih. — PLN EPI Kalimantan`;
    try{ await navigator.clipboard.writeText(txt); toast('Daftar disalin — tempel di grup WhatsApp'); }catch(e){ prompt('Salin teks berikut:',txt); } };
  // ---- strip peringatan di atas & badge navigasi ----
  const strip=$('#ns-strip'), badge=$('#ns-badge');
  if(!fp){ badge.hidden=!pending.length; badge.textContent=pending.length;
    strip.hidden=false; strip.classList.toggle('ok',!pending.length);
    const top=pending.slice(0,10);
    strip.innerHTML=pending.length?`<span class="ic">!</span><div class="tx"><b>${pending.length} mitra belum update realisasi s/d ${dLong(h1)}</b><span class="hint">${c7?`<b style="color:var(--crit-ink)">${c7} tertinggal ≥ 7 hari</b> · `:''}${c3?`${c3} tertinggal 3–6 hari · `:''}${c1} tertinggal 1–2 hari · ${done.length} mitra sudah lengkap</span></div>
      <div class="who">${top.map(c=>`<a href="#" class="${c.worst>=7?'k':c.worst>=3?'w':''}" data-go-ns="${esc(c.name)}" title="${esc(c.late.map(x=>x.p.plant+': '+(x.last?'terakhir '+dLabel(x.last):'belum pernah')).join(' · '))}">${esc(c.name)} · ${lbl(c.worst)}</a>`).join('')}${pending.length>top.length?`<a href="#" data-go-ns="">+${pending.length-top.length} lainnya</a>`:''}</div>
      <button type="button" class="btn sm" id="ns-go">Lihat kalender</button>`
      :`<span class="ic">✓</span><div class="tx"><b>Semua mitra aktif sudah update s/d ${dLong(h1)}</b></div>`;
    const go=()=>{ S.nsView='kal'; renderNotSubmitted(); $('#ns-panel').scrollIntoView({behavior:'smooth',block:'start'}); };
    $('#ns-go')&&($('#ns-go').onclick=go); strip.querySelectorAll('[data-go-ns]').forEach(a=>a.onclick=e=>{ e.preventDefault(); go(); }); }
}
function renderYearMonths(){
  const M=S.M, sel=$('#ym-plant'); const ps=M.plants;
  const opts=['__all',...ps.map(p=>p.name)];
  if(sel.dataset.n!==String(opts.length)){ let keep='__all'; try{ keep=localStorage.getItem('rmk.ym')||'__all'; }catch(e){}
    sel.innerHTML=`<option value="__all">Seluruh Kalimantan</option>`+ps.map(p=>`<option>${esc(p.name)}</option>`).join(''); sel.dataset.n=String(opts.length); sel.value=opts.includes(keep)?keep:'__all';
    sel.onchange=()=>{ try{localStorage.setItem('rmk.ym',sel.value);}catch(e){} renderYearMonths(); }; }
  const all=sel.value==='__all'; const P=all?null:ps.find(p=>p.name===sel.value);
  const sumArr=k=>Array.from({length:12},(_,i)=>ps.reduce((a,p)=>a+(+(p[k]?.[i])||0),0));
  const real=all?sumArr('monthly'):P.monthly, dO=all?sumArr('do'):Array.from({length:12},(_,i)=>+(P.do?.[i])||0);
  const target=all?ps.reduce((a,p)=>a+(+p.target||0),0):(+P.target||0);
  const cur=M.curM;
  $('#ym-title').textContent=`Rekap bulanan & akumulasi — ${all?'Seluruh Kalimantan':'PLTU '+P.name}`;
  $('#ym-sub').textContent=`Januari s/d ${MONTHS_L[cur]} 2026 · Target Waiver ${f0(target)} MT`;
  const pct=(a,b)=>b>0?Math.round(a/b*100)+'%':'—';
  const bar=(a,b,c)=>b>0?`<span class="mbar${c?' '+c:''}" aria-hidden="true"><i style="width:${Math.min(100,a/b*100).toFixed(1)}%"></i></span>`:'';
  let cum=0, cumDo=0, rows='';
  for(let i=0;i<12;i++){ const fut=i>cur; if(fut&&!dO[i]) continue;
    if(!fut){ cum+=real[i]; cumDo+=i===cur?dO[i]*M.dayOfM/M.dim:dO[i]; }
    rows+=`<tr class="${i===cur?'cur':''}${fut?' fut':''}"><td>${MONTHS_L[i]}${i===cur?' <span class="chip">berjalan</span>':fut?' <span class="hint">rencana</span>':''}</td>
      <td class="r num">${fut?'—':f1(real[i])}</td><td class="r num">${dO[i]?f1(dO[i]):'—'}</td>
      <td class="r num">${fut?'':pct(real[i],dO[i])}${fut?'':bar(real[i],dO[i],i===cur?'run':real[i]>=dO[i]?'ok':'bad')}</td>
      <td class="r num">${fut?'':f1(cum)}</td><td class="r num">${fut?'':pct(cum,target)}${fut?'':bar(cum,target)}</td></tr>`; }
  $('#tbl-ym').innerHTML=`<thead><tr><th>Bulan</th><th class="r">Realisasi (MT)</th><th class="r">DO (MT)</th><th class="r">% thd DO</th><th class="r">Akumulasi (MT)</th><th class="r">% Target Waiver</th></tr></thead><tbody>${rows}</tbody>
    <tfoot><tr><td>Total s/d ${MONTHS[cur]}</td><td class="r num">${f1(cum)}</td><td class="r num" title="DO ${MONTHS_L[cur]} dihitung prorata s/d tanggal ${M.dayOfM}">${f1(cumDo)}*</td><td class="r num">${pct(cum,cumDo)}</td><td class="r num">${f1(cum)}</td><td class="r num">${pct(cum,target)}</td></tr>
    <tr><td>Sisa ke target</td><td class="r num" colspan="5">${target>cum?f1(target-cum)+' MT':'Target tercapai'}</td></tr></tfoot>`;
}
function renderMonth(){
  const M=S.M, ps0=M.plants, sel=$('#month-pick');
  if(sel.dataset.cur!==String(M.curM)){ const keep=sel.value; sel.dataset.cur=String(M.curM);
    sel.innerHTML=Array.from({length:M.curM+1},(_,i)=>M.curM-i).map(i=>`<option value="${i}">${MONTHS_L[i]} 2026${i===M.curM?' (berjalan)':''}</option>`).join('');
    sel.value=keep!==''&&+keep<=M.curM?keep:String(M.curM); sel.onchange=renderMonth; }
  const mi=+sel.value, cur=mi===M.curM;
  const ps=cur?ps0:ps0.map(p=>({...p,mtd:+p.monthly[mi]||0,doM:+(p.do?.[mi])||0}));
  const dim=new Date(2026,mi+1,0).getDate();
  const sisaHari=cur?Math.max(0,M.dim-M.dayOfM):0, fr=cur?M.dayOfM/M.dim:1;
  $('#month-title').textContent=`Rekap ${MONTHS_L[mi]} 2026 per PLTU`;
  $('#month-sub').textContent=cur?`Data s/d ${M.dayOfM} ${MONTHS_L[mi]} · ${sisaHari} hari tersisa · panjang bar = DO bulan ini`:`Bulan selesai (1–${dim} ${MONTHS_L[mi]}) · panjang bar = DO bulan tersebut${mi<3?' · Jan–Mar dari sheet Rekap':''}`;
  const row=(name,real,dO,link)=>{
    const pctDo=dO>0?real/dO:null, base=Math.max(dO,real)||1;
    const wReal=Math.min(real,dO||real)/base*100, wOver=dO>0&&real>dO?(real-dO)/base*100:0;
    const st=dO<=0?'info':!cur?(pctDo>=1?'aman':pctDo>=0.9?'waspada':'kritis'):pctDo>=fr*0.95?'aman':pctDo>=fr*0.8?'waspada':'kritis';
    const stL=dO<=0?'DO belum ada':pctDo>=1?'DO tercapai':st==='aman'?'Sesuai jalur':st==='waspada'?'Sedikit tertinggal':'Tertinggal';
    const need=dO>real&&sisaHari>0?(dO-real)/sisaHari:0;
    const bar=`<div class="dobar" title="Realisasi ${f1(real)} MT dari DO ${f0(dO)} MT">${dO>0?`<i class="real" style="width:${wReal}%"></i>`:`<i class="real" style="width:${real>0?100:0}%"></i>`}${wOver?`<i class="over" style="left:${wReal}%;width:${wOver}%"></i>`:''}${dO>0?`<i class="exp" style="left:${Math.min(100,dO*fr/base*100)}%"></i>`:''}<div class="lbl"><span style="${(dO>0?wReal:(real>0?100:0))<14?'color:var(--ink);text-shadow:none':''}">${f0(real)}</span><span style="${(wReal+wOver)>86?'color:#fff;text-shadow:0 0 2px rgba(0,0,0,.35)':''}">${dO>0?pct(pctDo):''}</span></div></div>`;
    return `<tr ${link?`class="click" data-plant="${esc(name)}" tabindex="0"`:''}><td><strong>${esc(name)}</strong></td><td class="barcell">${bar}</td><td class="r num">${f0(real)}</td><td class="r num">${dO>0?f0(dO):'—'}</td><td class="r num">${dO>0?f0(Math.max(0,dO-real)):'—'}</td>${cur?`<td class="r num">${need?f1(need):'—'}</td>`:''}<td><span class="pill ${st}">${cur?stL:dO<=0?'DO belum ada':pctDo>=1?'DO tercapai':'Tidak tercapai'}</span></td></tr>`;
  };
  const tr=ps.reduce((a,p)=>a+p.mtd,0), td=ps.reduce((a,p)=>a+p.doM,0);
  $('#tbl-month').innerHTML=`<thead><tr><th>PLTU</th><th>Realisasi terhadap DO</th><th class="r">Realisasi (MT)</th><th class="r">DO (MT)</th><th class="r">Sisa DO (MT)</th>${cur?'<th class="r">Butuh/hari</th>':''}<th>Status</th></tr></thead>
    <tbody>${ps.map(p=>row(p.name,p.mtd,p.doM,true)).join('')}</tbody>
    <tfoot>${row('Total Kalimantan',tr,td,false)}</tfoot>`;
  $('#tbl-month').querySelectorAll('tr.click').forEach(r=>{ const go=()=>{S.plant=r.dataset.plant;savePlant();location.hash='pltu';}; r.onclick=go; r.onkeydown=e=>{if(e.key==='Enter')go();}; });
}
function renderRingkasan(){
  const M=S.M, ps=M.plants;
  renderMonth();
  renderYearMonths();
  renderAktivitas();
  try{ renderJenis(); }catch(e){ console.error(e); }
  renderNotSubmitted();
  const akum=ps.reduce((a,p)=>a+p.akum,0), tg=ps.reduce((a,p)=>a+p.target,0);
  const proj=ps.reduce((a,p)=>a+p.proj,0), r30=ps.reduce((a,p)=>a+p.r30,0), need=Math.max(0,tg-akum)/M.rem;
  const mtd=ps.reduce((a,p)=>a+p.mtd,0), doM=ps.reduce((a,p)=>a+p.doM,0), doPro=ps.reduce((a,p)=>a+p.doPro,0);
  const cnt={aman:0,waspada:0,kritis:0}; ps.forEach(p=>cnt[p.status]++);
  // ---- hero ----
  const hr=new Date().getHours(); const sapa=hr<11?'Selamat pagi':hr<15?'Selamat siang':hr<18?'Selamat sore':'Selamat malam';
  const nm=(S.profile?.username&&!/^(manager|admin)$/i.test(S.profile.username)?S.profile.username:(S.profile?.nama&&!/^(manager|admin)$/i.test(S.profile.nama)?S.profile.nama:'')).split(' ')[0];
  { const h=document.querySelector('header.top'); if(h&&getComputedStyle(h).position==='sticky') document.documentElement.style.setProperty('--nav-h',h.offsetHeight+'px'); }
  const doy=(D(M.asOf)-D('2026-01-01'))/864e5+1, yfr=Math.min(1,doy/365), pa=tg?akum/tg:0;
  const R=62, C=2*Math.PI*R;
  $('#rk-hero').innerHTML=`<div><p class="hi">${sapa}${nm?', '+esc(nm):''} · data s/d ${dLong(M.asOf)}</p>
      <div class="lbl">Akumulasi pasokan 2026</div>
      <div class="big num">${f0(akum)}<small>MT</small></div>
      <div class="sub">${pct(pa)} dari target Waiver <b>${f0(tg)} MT</b> · ${akum>=tg?'target terlampaui':`sisa <b>${f0(tg-akum)} MT</b> dalam ${M.rem} hari`}</div>
      <div class="bar" title="Realisasi ${pct(pa)} · seharusnya ${pct(yfr)} pada tanggal ini"><i style="width:${Math.min(100,pa*100)}%"></i><b style="left:${yfr*100}%"></b></div>
      <div class="bar-l"><span>Realisasi ${pct(pa)}</span><span class="e">Prorata waktu ${pct(yfr)}</span><span>${pa>=yfr?'▲ di atas':'▼ di bawah'} jalur ${pct(Math.abs(pa-yfr))}</span></div></div>
    <div class="rk-ring" aria-label="Capaian ${pct(pa)} dari target Waiver"><svg viewBox="0 0 150 150"><circle cx="75" cy="75" r="${R}" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="12"/><circle cx="75" cy="75" r="${R}" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-Math.min(1,pa))}"/></svg><div class="c"><div><b>${Math.round(pa*100)}%</b><span>target Waiver</span></div></div></div>`;
  // ---- kartu KPI ----
  const days=[]; for(let i=29;i>=0;i--) days.push(addDays(M.asOf,-i));
  const dsum=days.map(d=>ps.reduce((a,p)=>{ let t=0; for(const X of p.partners.values()) t+=X.byDate.get(d)||0; return a+t; },0));
  const smax=Math.max(1,...dsum,need);
  const spkPts=dsum.map((v,i)=>`${(i/29*100).toFixed(1)},${(38-v/smax*34).toFixed(1)}`).join(' ');
  const needY=(38-need/smax*34).toFixed(1);
  const ico=d=>`<span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg></span>`;
  const rr=need?r30/need:1, pp=tg?proj/tg:0, pm=doPro?mtd/doPro:0, np=ps.length||1;
  const cls=x=>x>=1?'up':x>=0.9?'mid':'dn';
  $('#kpis').innerHTML=`
   <div class="kpi kpi-click" id="kpi-laju" role="button" tabindex="0" title="Lihat rincian laju harian per PLTU & mitra"><div class="top">${ico('<path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/>')}<span class="delta ${cls(rr)}">${pct(rr)} kebutuhan</span></div>
     <span class="eyebrow">Laju 30 hari</span><span class="v num">${f0(r30)}<small>MT/hari</small></span>
     <svg class="spk" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><line x1="0" x2="100" y1="${needY}" y2="${needY}" stroke="var(--warn)" stroke-dasharray="2 2" stroke-width="1" vector-effect="non-scaling-stroke"/><polyline points="0,40 ${spkPts} 100,40" fill="color-mix(in srgb,var(--accent) 16%,transparent)" stroke="none"/><polyline points="${spkPts}" fill="none" stroke="var(--accent)" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>
     <span class="s">Butuh ${f0(need)} MT/hari agar Waiver tercapai (garis putus-putus)</span><span class="more-l">Rincian per PLTU &amp; mitra →</span></div>
   <div class="kpi kpi-click" id="kpi-proj" role="button" tabindex="0" title="Lihat rincian proyeksi per PLTU & mitra"><div class="top">${ico('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>')}<span class="delta ${cls(pp)}">${proj>=tg?'+':'−'}${f0(Math.abs(proj-tg))} MT</span></div>
     <span class="eyebrow">Proyeksi 31 Desember</span><span class="v num">${f0(proj)}<small>MT</small></span>
     <div class="meter"><i style="width:${Math.min(100,pp*100)}%"></i></div><span class="s">${pct(pp)} dari Waiver · realisasi s/d ${dLabel(ps[0]?.h1||M.asOf)} ${f0(ps.reduce((x,p)=>x+p.akumH1,0))} MT + sisa DO ${f0(ps.reduce((x,p)=>x+p.sisaDO+p.doNext,0))} MT</span><span class="more-l">Rincian per PLTU →</span></div>
   <div class="kpi kpi-click" id="kpi-bulan" role="button" tabindex="0" title="Lihat rincian realisasi bulan ini vs DO"><div class="top">${ico('<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/>')}<span class="delta ${doM?cls(pm):'mid'}">${doM?pct(pm)+' prorata':'DO belum ada'}</span></div>
     <span class="eyebrow">${MONTHS_L[M.curM]} s/d tgl ${M.dayOfM}</span><span class="v num">${f0(mtd)}<small>MT</small></span>
     <div class="meter mtr2" title="Realisasi ${doM?pct(mtd/doM):'-'} · seharusnya ${pct(M.dayOfM/M.dim)} s/d tgl ${M.dayOfM}"><i style="width:${doM?Math.min(100,mtd/doM*100):0}%"></i><b style="left:${M.dayOfM/M.dim*100}%"></b></div>
     ${doM?`<div class="mtr2-l"><span><i class="a"></i>Tercapai <b>${pct(mtd/doM)}</b></span><span><i class="e"></i>Seharusnya <b>${pct(M.dayOfM/M.dim)}</b></span></div>
     <span class="s">${mtd>=doPro?`▲ Lebih <b>${f0(mtd-doPro)} MT</b> dari target prorata ${f0(doPro)} MT`:`▼ Kurang <b>${f0(doPro-mtd)} MT</b> dari target prorata ${f0(doPro)} MT`} (${M.dayOfM}/${M.dim} hari) · DO penuh ${f0(doM)} MT</span>`:'<span class="s">Isi DO bulan ini di sheet Rekap</span>'}<span class="more-l">Rincian harian &amp; per PLTU →</span></div>
   <div class="kpi kpi-click" id="kpi-status" role="button" tabindex="0" title="Lihat rincian status tiap PLTU"><div class="top">${ico('<path d="M3 21h18"/><path d="M5 21V10l5 3V8l5 3V4h4v17"/>')}<span class="delta ${cnt.kritis?'dn':cnt.waspada?'mid':'up'}">${cnt.kritis?cnt.kritis+' kritis':cnt.waspada?cnt.waspada+' waspada':'semua aman'}</span></div>
     <span class="eyebrow">Status ${ps.length} PLTU</span><span class="v num">${cnt.aman}<small>aman</small></span>
     <div class="seg"><i style="width:${cnt.aman/np*100}%;background:var(--good)"></i><i style="width:${cnt.waspada/np*100}%;background:var(--warn)"></i><i style="width:${cnt.kritis/np*100}%;background:var(--crit)"></i></div>
     <div class="stt"><span class="pill aman">${cnt.aman} aman</span><span class="pill waspada">${cnt.waspada} waspada</span><span class="pill kritis">${cnt.kritis} kritis</span></div><span class="more-l">Lihat alasan tiap PLTU →</span></div>`;
  initLaju(); initKpiDlg();
  for(const [id,fn] of [['kpi-laju',openLaju],['kpi-proj',()=>openKpi('proj')],['kpi-bulan',()=>openKpi('bulan')],['kpi-status',()=>openKpi('status')]]){ const k=$('#'+id); if(k){ k.onclick=fn; k.onkeydown=e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); fn(); } }; } }
  if($('#dlg-laju').open) renderLaju();
  if($('#dlg-kpi').open) renderKpiDlg();
  document.querySelectorAll('.rk-nav a').forEach(a=>a.onclick=e=>{ e.preventDefault(); document.getElementById(a.dataset.go)?.scrollIntoView({behavior:'smooth',block:'start'}); document.querySelectorAll('.rk-nav a').forEach(x=>x.classList.toggle('on',x===a)); });
  renderMap();
  const tot=Array.from({length:12},(_,i)=>ps.reduce((a,p)=>a+p.monthly[i],0));
  const dos=Array.from({length:12},(_,i)=>ps.reduce((a,p)=>a+(p.do[i]||0),0));
  barChart($('#ch-month-all'),{labels:MONTHS,values:tot,refs:dos,highlight:i=>i===M.curM,
    tipFn:i=>`<b>${MONTHS_L[i]} 2026</b><br>Realisasi ${f0(tot[i])} MT<br>DO ${dos[i]?f0(dos[i])+' MT · '+pct(tot[i]/dos[i]):'belum ada'}${i===M.curM?'<br>Bulan berjalan s/d tgl '+M.dayOfM:''}`});
  const all=ps.flatMap(p=>p.alerts.filter(a=>a.sev==='critical'||a.sev==='warning'));
  const nReq=S.req.filter(r=>r.status==='menunggu').length;
  $('#alert-count').textContent=all.length+' peringatan aktif';
  $('#top-alerts').innerHTML=(nReq?`<div class="alert info"><div class="alert-h"><strong>${nReq} permintaan akses mitra menunggu persetujuan</strong><a class="btn sm" href="#akses">Tinjau</a></div></div>`:'')+
    (all.length ? all.slice(0,6).map(a=>alertHTML(a,true)).join('') : '<p class="empty">Tidak ada peringatan. Semua PLTU sesuai jalur.</p>');
  $('#tbl-plants').innerHTML=`<thead><tr><th>PLTU</th><th class="r">Akumulasi</th><th>Capaian target Waiver</th><th class="r">Laju 30 hr</th><th class="r">Butuh/hari</th><th class="r">Proyeksi 31 Des</th><th>Status</th><th class="r">Pasokan terakhir</th></tr></thead><tbody>${
    ps.map(p=>`<tr class="click" data-plant="${esc(p.name)}" tabindex="0"><td><strong>${esc(p.name)}</strong><br><span class="hint">${p.plist.filter(x=>x.status!=='nonaktif').length} mitra aktif</span></td>
      <td class="r num">${f0(p.akum)}</td>
      <td><div class="prog"><span class="num" style="font-size:12px">${pct(p.akum/p.target)} dari ${f0(p.target)} MT</span><div class="meter"><i style="width:${Math.min(100,p.akum/p.target*100)}%"></i></div></div></td>
      <td class="r num">${f1(p.r30)}</td><td class="r num">${p.need>0?f1(p.need):'—'}</td>
      <td class="r num">${f0(p.proj)}<br><span class="hint">${pct(p.proj/p.target)} Waiver</span></td>
      <td><span class="pill ${p.status}">${stLabel(p)}</span></td>
      <td class="r num">${p.lastDate?dLabel(p.lastDate):'—'}</td></tr>`).join('')}</tbody>`;
  $('#tbl-plants').querySelectorAll('tr.click').forEach(tr=>{ const go=()=>{S.plant=tr.dataset.plant; savePlant(); location.hash='pltu';}; tr.addEventListener('click',go); tr.addEventListener('keydown',e=>{if(e.key==='Enter')go();}); });
}
function renderDailyMatrix(P){
  const M=S.M, sel=$('#dm-month');
  if(!sel.options.length){ sel.innerHTML=Array.from({length:M.curM+1},(_,i)=>i).reverse().map(i=>`<option value="${i}">${MONTHS_L[i]} 2026</option>`).join(''); sel.value=String(M.curM); sel.onchange=()=>renderDailyMatrix(curPlant()); }
  const m=+sel.value, mm=String(m+1).padStart(2,'0'), days=new Date(2026,m+1,0).getDate();
  const dates=Array.from({length:days},(_,i)=>`2026-${mm}-${String(i+1).padStart(2,'0')}`);
  const mitraCols=[...P.partners.values()].filter(X=>dates.some(d=>X.byDate.get(d)>0)).sort((a,b)=>{ const s=X=>dates.reduce((t,d)=>t+(X.byDate.get(d)||0),0); return s(b)-s(a); });
  // satu kolom per kontrak bila mitra melapor dengan lebih dari satu nomor kontrak di bulan ini
  const cols=[]; for(const X of mitraCols){ const ks=[...(X.byK||new Map()).entries()].filter(([k,mp])=>dates.some(d=>mp.get(d)>0));
    if(ks.length>1) ks.sort((a,b)=>(a[0]===''?1:0)-(b[0]===''?1:0)||a[0].localeCompare(b[0])).forEach(([k,mp])=>cols.push({name:X.name,sub:k,full:k||'tanpa rincian kontrak',get:d=>mp.get(d)||0,on:d=>k!==''||X.src.get(d)==='mitra',X}));
    else cols.push({name:X.name,sub:ks[0]?.[0]||'',get:d=>X.byDate.get(d)||0,on:d=>X.src.get(d)==='mitra'||X.src.get(d)==='online',X}); }
  const kShort=k=>k===''?'lama':String(k).split('/')[0];
  const doM=+(P.do?.[m])||0;
  $('#dm-title').textContent=`Realisasi harian per mitra — PLTU ${P.name}`;
  $('#dm-sub').textContent=`${MONTHS_L[m]} 2026 · ${mitraCols.length} mitra mengirim · DO ${doM?f0(doM)+' MT':'—'}`;
  if(m<3){ $('#tbl-dm').innerHTML=`<tbody><tr><td class="empty">Januari–Maret hanya tersedia sebagai total bulanan dari sheet Rekap (${f1(P.monthly[m])} MT). Data harian tersedia mulai April.</td></tr></tbody>`; $('#dm-csv').disabled=true; return; }
  $('#dm-csv').disabled=false;
  if(!cols.length){ $('#tbl-dm').innerHTML=`<tbody><tr><td class="empty">Belum ada pengiriman tercatat di ${MONTHS_L[m]}.</td></tr></tbody>`; return; }
  cols.forEach((C,j)=>{ C.g0=j===0||cols[j-1].X!==C.X; });
  const today=M.asOf; let cum=0; const colTot=cols.map(()=>0);
  const body=dates.map((d,i)=>{ const dow=new Date(2026,m,i+1).getDay(); const fut=d>today; let tot=0;
    const cells=cols.map((C,j)=>{ const v=C.get(d); tot+=v; colTot[j]+=v; const on=v>0&&C.on(d); return `<td class="r num${on?' on':''}${C.g0?' g0':''}"${on?' title="Laporan online mitra"':''}>${v>0?f1(v):''}</td>`; }).join('');
    cum+=tot; const pctDo=doM?Math.round(cum/doM*100)+'%':'';
    return `<tr class="${dow===0?'wk':''}${fut?' fut':''}${d===today?' today':''}"><td>${i+1} <span class="hint">${DOW[dow]}</span></td><td class="r num tot">${tot>0?f1(tot):fut?'':'0'}</td><td class="r num">${fut?'':f1(cum)}</td><td class="r num hint sep">${fut?'':pctDo}</td>${cells}</tr>`; }).join('');
  const nDays=dates.filter(d=>d<=today).length||1;
  // header 2 baris: nama mitra (gabungan kolom kontrak) + nomor kontrak ringkas
  const grp=[]; cols.forEach(C=>{ const g=grp[grp.length-1]; if(g&&g.X===C.X) g.n++; else grp.push({X:C.X,name:C.name,n:1}); });
  const multi=cols.some(C=>C.sub!==undefined&&C.sub!=='')||cols.some(C=>C.full);
  const h1=grp.map(g=>`<th class="mt g0" colspan="${g.n}" title="${esc(g.name)}">${esc(g.name.replace(/^(PT|CV)\.?\s+/i,''))}</th>`).join('');
  const h2=cols.map(C=>`<th class="r ks${C.g0?' g0':''}" title="${esc(C.full||C.sub||'')}">${C.full||C.sub?esc(kShort(C.full?C.sub:C.sub)):''}</th>`).join('');
  $('#tbl-dm').innerHTML=`<thead><tr><th rowspan="${multi?2:1}">Tgl</th><th class="r tot" rowspan="${multi?2:1}">Total</th><th class="r" rowspan="${multi?2:1}">Akum.</th><th class="r sep" rowspan="${multi?2:1}">% DO</th>${h1}</tr>${multi?`<tr class="h2">${h2}</tr>`:''}</thead><tbody>${body}</tbody>
    <tfoot><tr><td>Total</td><td class="r num tot">${f1(cum)}</td><td class="r num">${f1(cum)}</td><td class="r num sep">${doM?Math.round(cum/doM*100)+'%':'—'}</td>${colTot.map((v,j)=>`<td class="r num${cols[j].g0?' g0':''}">${f1(v)}</td>`).join('')}</tr>
    <tr><td>Rata²/hari</td><td class="r num tot">${f1(cum/nDays)}</td><td colspan="2" class="hint sep" style="font-weight:400">${doM?`perlu ${f1(doM/days)}`:''}</td>${colTot.map((v,j)=>`<td class="r num${cols[j].g0?' g0':''}">${f1(v/nDays)}</td>`).join('')}</tr></tfoot>`;
  cellSelect($('#tbl-dm')); $('#tbl-dm')._cselReset?.();
  $('#dm-csv').onclick=()=>{ const q=v=>`"${String(v).replace(/"/g,'""')}"`; const n=v=>String(Math.round(v*1000)/1000).replace('.',','); const SEP=';';
    const lines=[[`Tanggal`,...cols.map(C=>C.name+(C.full?' ('+C.full+')':C.sub?' ('+C.sub+')':'')),'Total','Akumulasi'].map(q).join(SEP)]; let c=0;
    for(const d of dates){ let t=0; const vs=cols.map(C=>{ const v=C.get(d); t+=v; return v?n(v):''; }); c+=t; lines.push([d.split('-').reverse().join('/'),...vs,t?n(t):'',n(c)].map(q).join(SEP)); }
    lines.push([q('Total'),...colTot.map(v=>q(n(v))),q(n(c)),q('')].join(SEP));
    const blob=new Blob(['﻿'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=`Realisasi harian ${P.name} ${MONTHS_L[m]} 2026.csv`; document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500); };
}
function renderPltu(){
  const M=S.M, P=curPlant();
  $('#plant-pick').innerHTML=M.plants.map(p=>`<button type="button" aria-pressed="${p===P}" data-plant="${esc(p.name)}"><span class="dot" style="background:var(--${p.status==='aman'?'good':p.status==='waspada'?'warn':'crit'})"></span>${esc(p.name)}</button>`).join('');
  $('#plant-pick').querySelectorAll('button').forEach(b=>b.onclick=()=>{S.plant=b.dataset.plant;savePlant();renderPltu();});
  { const sel=$('#plant-pick [aria-pressed="true"]'), pk=$('#plant-pick'); if(sel&&pk.scrollWidth>pk.clientWidth) pk.scrollLeft=Math.max(0,sel.offsetLeft-pk.offsetLeft-12); }
  $('#pkpis').innerHTML=`
   <div class="kpi"><span class="eyebrow">Akumulasi 2026</span><span class="v num">${f0(P.akum)}<small>MT</small></span><span class="s">Target Waiver ${f0(P.target)} MT${P.target!==P.targetXls?' (diubah)':''}</span><div class="meter"><i style="width:${Math.min(100,P.akum/P.target*100)}%"></i></div></div>
   <div class="kpi"><span class="eyebrow">Capaian</span><span class="v num">${pct(P.akum/P.target)}<small>Waiver</small></span><span class="s">${P.akum>=P.target?`Lebih ${f0(P.akum-P.target)} MT dari target`:`Sisa ${f0(P.target-P.akum)} MT ke target Waiver`}</span></div>
   <div class="kpi"><span class="eyebrow">Laju vs kebutuhan</span><span class="v num">${f1(P.r30)}<small>/ ${f1(P.need)} MT/hari</small></span><span class="s">Laju 30 hari terhadap kebutuhan harian ke target Waiver</span></div>
   <div class="kpi"><span class="eyebrow">Proyeksi 31 Des</span><span class="v num">${f0(P.proj)}<small>MT</small></span><span class="s"><span class="pill ${P.status}">${stLabel(P)}</span> ${pct(P.proj/P.target)} Waiver</span></div>`;
  cumChart($('#ch-cum'),P,M);
  dailyChart($('#ch-daily'),{rows:P.daily60,need:P.need});
  barChart($('#ch-month-plant'),{labels:MONTHS,values:P.monthly,refs:P.do,height:220,highlight:i=>i===M.curM,
    tipFn:i=>`<b>${MONTHS_L[i]}</b><br>Realisasi ${f1(P.monthly[i])} MT<br>DO ${P.do[i]?f0(P.do[i])+' MT · '+pct(P.monthly[i]/P.do[i]):'—'}`});
  const regBy=new Map(); const act=new Set(S.profiles.filter(p=>p.role==='mitra').map(p=>p.id)); for(const a of S.akses){ const pa=S.pById.get(a.partner_id); if(pa&&pa.plant===P.name&&act.has(a.user_id)) regBy.set(pa.name,a.user_id); }
  const rows=P.plist.filter(x=>x.ytd>0||x.isNew);
  $('#tbl-partners').innerHTML=`<thead><tr><th>Mitra</th><th class="r">30 hari</th><th class="r">Porsi</th><th>Tren 30 hari</th><th class="r">Terakhir</th><th>Status</th></tr></thead><tbody>${
    rows.map(x=>`<tr><td><a class="mlink" data-mitra="${esc(x.name)}" href="#"><strong>${esc(x.name)}</strong></a>${x.type?` <span class="chip">${esc(x.type)}</span>`:''}${regBy.has(x.name)?' <span class="chip" title="Punya akun pelapor">akun</span>':''}<br><span class="mono" style="color:var(--muted)">${esc(x.contracts.join(', '))||'&nbsp;'}</span></td>
     <td class="r num">${f0(x.s30)} MT</td><td class="r num">${pct(x.share)}</td><td>${spark(x.spark)}</td>
     <td class="r num">${x.lastDate?dLabel(x.lastDate):'—'}</td><td><span class="pill ${PSTAT_C[x.status]}">${PSTAT_L[x.status]}</span></td></tr>`).join('')}</tbody>`;
  renderDailyMatrix(P);
  renderPerforma(P);
  const iss=M.issues.filter(i=>i.plant===P.name&&i.src!=='Peringatan sistem'&&diffDays(i.end,M.asOf)<=60);
  let h=P.alerts.map(a=>alertHTML(a,false)).join('');
  if(iss.length){ const byCat={}; iss.forEach(i=>{byCat[i.cat]=(byCat[i.cat]||0)+(i.days||1);});
    Object.keys(byCat).filter(c=>c!=='libur').sort((a,b)=>byCat[b]-byCat[a]).slice(0,2).forEach(c=>{ h+=alertHTML({sev:'info',title:`Kendala berulang: ${CATS[c].label}`,detail:`${byCat[c]} hari tercatat dalam 60 hari terakhir.`,act:CATS[c].act.slice(0,3)},false); }); }
  $('#plant-alerts').innerHTML=h||'<p class="empty">Tidak ada peringatan untuk PLTU ini.</p>';
}

/* ---------- performa pasokan per mitra: bulanan & per kontrak ---------- */
const PF={mode:'bulan',rinci:false};
function pfKontrakSeries(P,X){
  // Map kontrak -> Map(tanggal -> MT). '' = Excel/laporan lama tanpa nomor kontrak.
  const pa=S.pByKey.get(P.name+'|'+X.name), ks=kontrakOf(pa);
  const src=X.byK||new Map(), out=new Map();
  for(const k of ks) out.set(k,new Map());
  for(const [k,m] of src){ let kk=k; if(kk===''&&ks.length===1) kk=ks[0]; const t=out.get(kk)||new Map(); for(const [d,v] of m) t.set(d,(t.get(d)||0)+v); out.set(kk,t); }
  if(!src.size&&X.byDate.size){ const kk=ks.length===1?ks[0]:''; const t=out.get(kk)||new Map(); for(const [d,v] of X.byDate) t.set(d,(t.get(d)||0)+v); out.set(kk,t); }
  return {pa,ks,ser:out};
}
function renderPerforma(P){
  const M=S.M; if(!$('#pf-panel')) return;
  $('#pf-mode').querySelectorAll('button').forEach(b=>{ b.setAttribute('aria-selected',String(b.dataset.m===PF.mode)); b.onclick=()=>{ PF.mode=b.dataset.m; renderPerforma(curPlant()); }; });
  $('#pf-rinci').checked=PF.rinci; $('#pf-rinci').onchange=e=>{ PF.rinci=e.target.checked; renderPerforma(curPlant()); };
  $('#pf-rinci-wrap').hidden=PF.mode!=='bulan';
  const xs=P.plist.filter(x=>{ const pa=S.pByKey.get(P.name+'|'+x.name); return x.ytd>0||kontrakOf(pa).length||(pa&&rbOf(pa.id)?.some(v=>v>0)); });
  const q=v=>`"${String(v).replace(/"/g,'""')}"`, nn=v=>v==null||v===''?'':String(Math.round(v*1000)/1000).replace('.',',');
  let csv=[], fname='';
  if(PF.mode==='bulan'){
    const ms=[]; for(let i=0;i<=M.curM;i++) ms.push(i);
    const tot=new Array(12).fill(0);
    const mon=ser=>{ const a=new Array(12).fill(0); for(const [d,v] of ser) a[+d.slice(5,7)-1]+=v; return a; };
    const trend=a=>{ const i=M.curM-1, j=M.curM-2; if(j<0||!(a[j]>0)) return null; return (a[i]-a[j])/a[j]; };
    const full=ms.filter(i=>i<M.curM).length||1;
    const rowHTML=(name,sub,a,cls)=>{ const mx=Math.max(...ms.map(i=>a[i]),0)||1; const ytd=ms.reduce((s,i)=>s+a[i],0); const tr=trend(a);
      const avg=ms.filter(i=>i<M.curM).reduce((s,i)=>s+a[i],0)/full;
      return `<tr class="${cls||''}"><td>${cls?`<span class="pf-k mono">${esc(sub)}</span>`:`<a class="mlink" data-mitra="${esc(name)}" href="#"><strong>${esc(name)}</strong></a>`}</td>${ms.map(i=>{ const v=a[i]; const w=v>0?Math.round(12+v/mx*58):0;
        return `<td class="r num pf-c${i===M.curM?' cur':''}" style="${v>0?`--pf:${w}%`:''}" title="${esc(name+(sub?' · '+sub:''))} · ${MONTHS_L[i]}: ${f1(v)} MT${P.do?.[i]&&!cls?'':''}">${v>0?f0(v):'<span class="z">–</span>'}</td>`; }).join('')}
        <td class="r num tot">${f0(ytd)}</td><td class="r num">${f0(avg)}</td><td class="r num">${cls?'':pct(P.akum>0?ytd/ms.reduce((s,i)=>s+P.monthly[i],0):0)}</td><td class="r">${tr==null||cls?'<span class="hint">–</span>':`<span class="tr ${tr>=0.05?'up':tr<=-0.05?'dn':''}">${tr>=0.05?'▲':tr<=-0.05?'▼':'■'} ${Math.round(Math.abs(tr)*100)}%</span>`}</td></tr>`; };
    let body='';
    csv.push(['Mitra','Kontrak',...ms.map(i=>MONTHS_L[i]+' 2026'),'Total Apr–'+MONTHS[M.curM]].map(q).join(';'));
    for(const X of xs){ const a=mon(X.byDate); const q1=rbOf(S.pByKey.get(P.name+'|'+X.name)?.id); if(q1) for(let i=0;i<3;i++) a[i]+=q1[i]; ms.forEach(i=>tot[i]+=a[i]); body+=rowHTML(X.name,'',a);
      csv.push([X.name,'',...ms.map(i=>nn(a[i])),nn(ms.reduce((s,i)=>s+a[i],0))].map(q).join(';'));
      const {ser}=pfKontrakSeries(P,X);
      if(PF.rinci&&ser.size>1) for(const [k,sr] of ser){ const b=mon(sr); if(!ms.some(i=>b[i]>0)) continue; body+=rowHTML(X.name,k===''?'belum terinci (Excel/lama)':k,b,'sub');
        csv.push([X.name,k||'belum terinci',...ms.map(i=>nn(b[i])),nn(ms.reduce((s,i)=>s+b[i],0))].map(q).join(';')); } }
    const doA=ms.map(i=>+(P.do?.[i])||0);
    $('#tbl-pf').className='pf-bulan';
    $('#tbl-pf').innerHTML=`<thead><tr><th>Mitra</th>${ms.map(i=>`<th class="r${i===M.curM?' cur':''}">${MONTHS[i]}${i===M.curM?'*':''}</th>`).join('')}<th class="r">Total</th><th class="r" title="Rata-rata bulan penuh">Rata²/bln</th><th class="r" title="Porsi terhadap total PLTU Apr s/d sekarang">Porsi</th><th class="r" title="${MONTHS_L[Math.max(0,M.curM-1)]} dibanding ${MONTHS_L[Math.max(0,M.curM-2)]}">Tren</th></tr></thead>
      <tbody>${body||'<tr><td class="empty">Belum ada pasokan.</td></tr>'}</tbody>
      <tfoot><tr><td>Total PLTU</td>${ms.map(i=>`<td class="r num">${f0(tot[i])}</td>`).join('')}<td class="r num">${f0(ms.reduce((s,i)=>s+tot[i],0))}</td><td colspan="3"></td></tr>
      <tr class="do"><td>DO</td>${ms.map((i,j)=>`<td class="r num">${doA[j]?f0(doA[j]):'–'}</td>`).join('')}<td class="r num">${f0(doA.reduce((a,b)=>a+b,0))}</td><td colspan="3"></td></tr>
      <tr class="do"><td>% DO</td>${ms.map((i,j)=>{ const r=doA[j]?tot[i]/doA[j]:null; return `<td class="r num ${r==null?'':r>=1?'ok':i===M.curM?'':'bad'}">${r==null?'–':Math.round(r*100)+'%'}</td>`; }).join('')}<td colspan="4"></td></tr></tfoot>`;
    $('#pf-sub').textContent=`MT per bulan, Januari s/d ${MONTHS_L[M.curM]} 2026 · *bulan berjalan s/d ${dLabel(M.asOf)}`;
    $('#pf-note').innerHTML=`Warna sel makin pekat = makin besar dibanding bulan lain mitra yang sama. Tren = ${MONTHS_L[Math.max(0,M.curM-1)]} dibanding ${MONTHS_L[Math.max(0,M.curM-2)]}. Januari–Maret per mitra dari file Nominasi Rakor (total bulanan, tanpa rincian kontrak); April dan seterusnya dari data harian.`;
    fname=`Performa bulanan mitra ${P.name} 2026.csv`;
  } else {
    const canEdit=isMgr()&&!S.preview; const t=M.asOf; const rows=[];
    for(const X of xs){ const {pa,ks,ser}=pfKontrakSeries(P,X);
      const keys=[...new Set([...ks,...ser.keys()])].filter(k=>k!==''||[...(ser.get('')||new Map()).values()].some(v=>v>0));
      for(const k of keys){ const sr=ser.get(k)||new Map(); const info=pa?S.ki?.get(pa.id+'|'+k):null;
        const from=info?.mulai||'2026-01-01', to=info?.selesai||'2026-12-31';
        let real=0,days=0,l30=0,last=null,first=null; for(const [d,v] of sr){ if(d<from||d>to) continue; real+=v; if(v>0){ days++; if(!last||d>last) last=d; if(!first||d<first) first=d; } if(d>addDays(t,-30)) l30+=v; }
        rows.push({X,pa,k,info,real,days,l30,last,first,multi:ks.length>1,noK:!ks.length}); } }
    const st=r=>{ const vol=+r.info?.volume||0; if(!vol) return null; const p=r.real/vol; let need=null, sisaH=null;
      if(r.info?.selesai&&r.real<vol){ sisaH=Math.max(1,diffDays(t,r.info.selesai)); need=(vol-r.real)/sisaH; } return {vol,p,need,sisaH}; };
    $('#tbl-pf').className='pf-kontrak';
    $('#tbl-pf').innerHTML=`<thead><tr><th>Mitra · kontrak</th><th class="r">Volume kontrak</th><th>Periode</th><th>Realisasi terhadap volume kontrak</th><th class="r">Sisa</th><th class="r" title="Hari dengan pengiriman">Hari kirim</th><th class="r" title="Rata-rata per hari kirim">Rata²/hari</th><th class="r">30 hari</th><th class="r">Terakhir</th><th class="r" title="Kebutuhan per hari agar volume terpenuhi sebelum periode berakhir">Butuh/hari</th>${canEdit?'<th></th>':''}</tr></thead><tbody>${rows.map((r,i)=>{ const s_=st(r); const lam=r.k==='';
      const bar=s_?`<div class="pfbar" title="${pct(s_.p)} dari ${f0(s_.vol)} MT"><i style="width:${Math.min(100,s_.p*100)}%" class="${s_.p>=1?'ok':''}"></i><span>${f0(r.real)} MT · ${pct(s_.p)}</span></div>`:`<span class="num">${f0(r.real)} MT</span>`;
      const per=lam?'<span class="hint">–</span>':canEdit?`<input type="date" data-f="mulai" value="${esc(r.info?.mulai||'')}" aria-label="Mulai kontrak"> – <input type="date" data-f="selesai" value="${esc(r.info?.selesai||'')}" aria-label="Akhir kontrak">`:(r.info?.mulai||r.info?.selesai?`${r.info?.mulai?dLabel(r.info.mulai):'…'} – ${r.info?.selesai?dLabel(r.info.selesai):'…'}`:'<span class="hint">–</span>');
      const vol=lam?'<span class="hint">–</span>':canEdit?`<input data-f="volume" inputmode="decimal" placeholder="MT" value="${r.info?.volume!=null?esc(fmtIn(r.info.volume)):''}" aria-label="Volume kontrak (MT)">`:(r.info?.volume?f0(+r.info.volume):'<span class="hint">–</span>');
      return `<tr data-i="${i}" class="${lam?'lama':''}"><td><a class="mlink" data-mitra="${esc(r.X.name)}" href="#"><strong>${esc(r.X.name)}</strong></a><br><span class="mono hint">${lam?(r.noK?'nomor kontrak belum terdaftar':'belum terinci (Excel / laporan lama)'):esc(r.k)}</span></td><td class="r">${vol}</td><td class="pf-per">${per}</td><td>${bar}</td>
        <td class="r num">${s_?f0(Math.max(0,s_.vol-r.real)):'–'}</td><td class="r num">${r.days}</td><td class="r num">${r.days?f1(r.real/r.days):'–'}</td><td class="r num">${f0(r.l30)}</td><td class="r num">${r.last?dLabel(r.last):'–'}</td>
        <td class="r num">${s_?.need?`<b class="${r.l30/30<s_.need?'bad':''}">${f1(s_.need)}</b><br><span class="hint">${s_.sisaH} hari lagi</span>`:s_&&s_.p>=1?'<span class="tr up">terpenuhi</span>':'–'}</td>${canEdit?`<td>${lam?'':'<button type="button" class="btn sm" data-save hidden>Simpan</button>'}</td>`:''}</tr>`; }).join('')||'<tr><td class="empty">Belum ada kontrak / pasokan.</td></tr>'}</tbody>`;
    if(canEdit) $('#tbl-pf').querySelectorAll('tbody tr[data-i]').forEach(tr=>{ const r=rows[+tr.dataset.i]; const btn=tr.querySelector('[data-save]'); if(!btn) return;
      tr.querySelectorAll('input').forEach(inp=>inp.oninput=()=>{ btn.hidden=false; });
      btn.onclick=async()=>{ const g=f=>tr.querySelector(`[data-f=${f}]`).value.trim(); const v=parseNum(g('volume'));
        if(v!=null&&(isNaN(v)||v<0)){ toast('Volume kontrak harus angka'); return; }
        if(g('mulai')&&g('selesai')&&g('selesai')<g('mulai')){ toast('Tanggal akhir sebelum tanggal mulai'); return; }
        btn.disabled=true; const row={partner_id:r.pa.id,kontrak:r.k,volume:v,mulai:g('mulai')||null,selesai:g('selesai')||null,updated_at:new Date().toISOString()};
        const {error}=await S.sb.from('kontrak_info').upsert(row,{onConflict:'partner_id,kontrak'}); btn.disabled=false;
        if(error){ toast(errMsg(error)); return; } S.ki.set(r.pa.id+'|'+r.k,row); toast('Data kontrak disimpan'); renderPerforma(curPlant()); }; });
    csv.push(['Mitra','Kontrak','Volume kontrak (MT)','Mulai','Selesai','Realisasi (MT)','% volume','Sisa (MT)','Hari kirim','Rata2/hari kirim','30 hari terakhir','Terakhir kirim'].map(q).join(';'));
    for(const r of rows){ const s_=st(r); csv.push([r.X.name,r.k||'belum terinci',nn(r.info?.volume),r.info?.mulai||'',r.info?.selesai||'',nn(r.real),s_?Math.round(s_.p*100)+'%':'',s_?nn(Math.max(0,s_.vol-r.real)):'',r.days,r.days?nn(r.real/r.days):'',nn(r.l30),r.last||''].map(q).join(';')); }
    $('#pf-sub').textContent=`Realisasi per nomor kontrak dalam periode kontrak (bila diisi) · data s/d ${dLabel(M.asOf)}`;
    $('#pf-note').innerHTML=(canEdit?'Isi <b>volume kontrak</b> dan <b>periode</b> sekali saja per kontrak, lalu klik Simpan: persentase, sisa, dan kebutuhan per hari dihitung otomatis. ':'')+'Mitra dengan satu kontrak: data Excel ikut dihitung ke kontrak itu. Mitra dengan beberapa kontrak: data Excel/laporan lama tanpa nomor kontrak tampil terpisah sebagai "belum terinci". <b class="bad">Merah</b> pada Butuh/hari = laju 30 hari terakhir di bawah kebutuhan.';
    fname=`Performa per kontrak ${P.name} 2026.csv`;
  }
  $('#pf-csv').onclick=()=>{ const blob=new Blob(['﻿'+csv.join('\r\n')],{type:'text/csv;charset=utf-8'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=fname; document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500); };
  $('#pf-title').textContent='Performa pasokan per mitra — PLTU '+P.name;
}

/* ---------- cari mitra & profil mitra (manager) ---------- */
function mitraIndex(){
  const by=new Map();
  for(const p of S.partnersRaw||[]){ let c=by.get(p.name); if(!c){ c={name:p.name,full:'',alias:new Set(),jenis:new Set(),ps:[],kontrak:new Set(),users:new Map()}; by.set(p.name,c); }
    if(p.nama_lengkap&&!c.full) c.full=p.nama_lengkap; (p.alias||[]).forEach(a=>c.alias.add(a)); if(p.jenis) c.jenis.add(p.jenis);
    c.ps.push(p); [...(p.kontrak||[]),...(p.kontrak_tambahan||[])].forEach(k=>k&&c.kontrak.add(k)); }
  const prof=new Map((S.profiles||[]).map(x=>[x.id,x]));
  for(const a of S.akses||[]){ const p=S.pById.get(a.partner_id); const c=p&&by.get(p.name); const u=prof.get(a.user_id); if(c&&u&&u.role==='mitra') c.users.set(u.id,u); }
  for(const c of by.values()){ const pics=[]; for(const u of c.users.values()){ if(u.nama) pics.push({nama:u.nama,hp:u.hp,user:u.username||u.email,uid:u.id}); (S.pics||[]).filter(x=>x.user_id===u.id).forEach(x=>pics.push({nama:x.nama,hp:x.hp,jabatan:x.jabatan,user:u.username,uid:u.id})); }
    c.pics=pics;
    c.hay=[c.name,c.full,...c.alias,...c.kontrak,...c.ps.map(p=>p.plant),...pics.flatMap(x=>[x.nama,x.user,x.hp])].filter(Boolean).join(' · ').toLowerCase(); }
  return by;
}
const normQ=s=>String(s||'').toLowerCase().replace(/\b(pt|cv|ud|kso)\b\.?/g,' ').replace(/[^a-z0-9./]+/g,' ').trim();
function cariMitra(q){
  const idx=mitraIndex(); const t=normQ(q); const words=t.split(' ').filter(Boolean);
  const out=[];
  for(const c of idx.values()){ let score=0;
    if(!words.length) score=1;
    else { const h=normQ(c.hay); if(!words.every(w=>h.includes(w))) continue;
      const n=normQ(c.name), f=normQ(c.full);
      score=(n===t?100:n.startsWith(t)?60:n.includes(t)?40:0)+(f.startsWith(t)?30:f.includes(t)?20:0)+([...c.alias].some(a=>normQ(a).includes(t))?15:0)+5; }
    const ytd=c.ps.reduce((s,p)=>{ const X=S.M.pm.get(p.plant)?.partners.get(p.name); return s+(X?.ytd||0); },0);
    out.push({c,score,ytd}); }
  return out.sort((a,b)=>b.score-a.score||b.ytd-a.ytd).slice(0,40);
}
function openCari(){
  if(!isMgr()) return; const dlg=$('#dlg-cari'); const inp=$('#cari-q'); let sel=0, res=[];
  const draw=()=>{ res=cariMitra(inp.value); sel=Math.min(sel,Math.max(0,res.length-1));
    $('#cari-res').innerHTML=res.length?res.map((r,i)=>{ const c=r.c; const q=normQ(inp.value);
      const hitK=q?[...c.kontrak].filter(k=>normQ(k).includes(q)).slice(0,2):[]; const hitP=q?c.pics.filter(x=>normQ(x.nama+' '+x.user+' '+x.hp).includes(q)).slice(0,1):[];
      return `<li role="option" aria-selected="${i===sel}" data-i="${i}"><div class="cr-n"><strong>${esc(c.name)}</strong>${c.full?` <span class="hint">${esc(c.full)}</span>`:''}</div>
        <div class="cr-m">${c.ps.map(p=>`<span class="chip">${esc(p.plant)}</span>`).join('')}${hitK.map(k=>`<span class="chip mono">${esc(k.split('/')[0])}</span>`).join('')}${hitP.map(x=>`<span class="hint">PIC ${esc(x.nama)}</span>`).join('')}<span class="hint r">${f0(r.ytd)} MT 2026</span></div></li>`; }).join('')
      :`<li class="empty">Tidak ada mitra yang cocok dengan “${esc(inp.value)}”.</li>`;
    $('#cari-res').querySelectorAll('li[data-i]').forEach(li=>{ li.onclick=()=>{ dlg.close(); openProfil(res[+li.dataset.i].c.name); }; li.onmousemove=()=>{ if(sel!==+li.dataset.i){ sel=+li.dataset.i; mark(); } }; }); };
  const mark=()=>$('#cari-res').querySelectorAll('li[data-i]').forEach(li=>{ li.setAttribute('aria-selected',String(+li.dataset.i===sel)); if(+li.dataset.i===sel) li.scrollIntoView({block:'nearest'}); });
  inp.oninput=()=>{ sel=0; draw(); };
  inp.onkeydown=e=>{ if(e.key==='ArrowDown'){ e.preventDefault(); sel=Math.min(res.length-1,sel+1); mark(); } else if(e.key==='ArrowUp'){ e.preventDefault(); sel=Math.max(0,sel-1); mark(); } else if(e.key==='Enter'&&res[sel]){ e.preventDefault(); dlg.close(); openProfil(res[sel].c.name); } };
  inp.value=''; draw(); dlg.showModal(); inp.focus();
}
function openProfil(name){
  const idx=mitraIndex(); const c=idx.get(name); if(!c) return; const M=S.M; const dlg=$('#dlg-profil');
  const ids=new Set(c.ps.map(p=>p.id)); const rows=(S.rows||[]).filter(r=>ids.has(r.partner_id));
  const per=c.ps.map(p=>{ const P=M.pm.get(p.plant); const X=P?.partners.get(p.name); return {p,P,X}; }).sort((a,b)=>(b.X?.ytd||0)-(a.X?.ytd||0));
  const ytd=per.reduce((s,o)=>s+(o.X?.ytd||0)+(rbOf(o.p.id)||[0,0,0]).slice(0,3).reduce((a,b)=>a+b,0),0), s30=per.reduce((s,o)=>s+(o.X?.s30||0),0);
  const last=per.map(o=>o.X?.lastDate).filter(Boolean).sort().pop();
  const rank={aktif:0,melambat:1,pasif:2,nonaktif:3}; const best=per.map(o=>o.X?.status||'nonaktif').sort((a,b)=>rank[a]-rank[b])[0]||'nonaktif';
  const mon=new Array(12).fill(0); for(const o of per){ if(o.X) for(const [d,v] of o.X.byDate) mon[+d.slice(5,7)-1]+=v; const q1=rbOf(o.p.id); if(q1) for(let i=0;i<3;i++) mon[i]+=q1[i]; }
  const ms=[]; for(let i=0;i<=M.curM;i++) ms.push(i); const mx=Math.max(...ms.map(i=>mon[i]),1);
  // kontrak
  const kRows=[]; for(const o of per){ if(!o.X) { kontrakOf(o.p).forEach(k=>kRows.push({pl:o.p.plant,k,real:0,info:S.ki?.get(o.p.id+'|'+k)})); continue; }
    const {ser}=pfKontrakSeries(o.P,o.X); for(const [k,sr] of ser){ const info=S.ki?.get(o.p.id+'|'+k); const from=info?.mulai||'2026-01-01', to=info?.selesai||'2026-12-31'; let real=0; for(const [d,v] of sr) if(d>=from&&d<=to) real+=v; if(k===''&&real<=0) continue; kRows.push({pl:o.p.plant,k,real,info}); } }
  const kend=rows.filter(r=>r.kendala&&r.kendala!=='none'&&r.tanggal>=addDays(M.asOf,-60)).sort((a,b)=>b.tanggal.localeCompare(a.tanggal)).slice(0,8);
  const cat=(S.catatan||[]).filter(x=>ids.has(x.partner_id)).sort((a,b)=>String(b.tanggal).localeCompare(String(a.tanggal))).slice(0,5);
  const act=rows.filter(r=>r.sumber==='online'&&r.updated_at).sort((a,b)=>b.updated_at.localeCompare(a.updated_at)).slice(0,6);
  const wa=h=>{ let d=String(h||'').replace(/\D/g,''); if(d.startsWith('0')) d='62'+d.slice(1); return d.length>=9?`https://wa.me/${d}`:''; };
  const plantOf=id=>S.pById.get(id)?.plant||'';
  $('#pr-body').innerHTML=`
    <div class="pr-head"><div><h2>${esc(c.name)}</h2>${c.full?`<p class="pr-full">${esc(c.full)}</p>`:''}
      <p class="hint">${[...new Set([...c.jenis].flatMap(j=>String(j).split('/')))].map(j=>`<span class="chip">${esc(JENIS_L[j.trim()]||j)}</span>`).join(' ')} ${c.alias.size?'Nama lain: '+esc([...c.alias].join(', ')):''}</p></div>
      <span class="pill ${PSTAT_C[best]}">${PSTAT_L[best]}</span></div>
    <div class="pr-kpi"><div><b>${f0(ytd)}</b><span>MT 2026 (Jan–kini)</span></div><div><b>${f0(s30)}</b><span>MT 30 hari terakhir</span></div><div><b>${last?dLabel(last):'–'}</b><span>pengiriman terakhir</span></div><div><b>${c.ps.length}</b><span>PLTU dipasok</span></div></div>
    <h3>Per PLTU</h3>
    <div class="tbl-wrap"><table class="pr-t"><thead><tr><th>PLTU</th><th class="r">2026</th><th class="r">30 hari</th><th class="r">Porsi PLTU</th><th class="r">Terakhir</th><th>Status</th></tr></thead><tbody>${per.map(o=>`<tr class="click" data-plant="${esc(o.p.plant)}" title="Buka PLTU ${esc(o.p.plant)}"><td><strong>${esc(o.p.plant)}</strong>${o.p.name!==c.name?'':''}</td><td class="r num">${f0(o.X?.ytd||0)}</td><td class="r num">${f0(o.X?.s30||0)}</td><td class="r num">${o.X?pct(o.X.share):'–'}</td><td class="r num">${o.X?.lastDate?dLabel(o.X.lastDate):'–'}</td><td><span class="pill ${PSTAT_C[o.X?.status||'nonaktif']}">${PSTAT_L[o.X?.status||'nonaktif']}</span></td></tr>`).join('')}</tbody></table></div>
    <h3>Pasokan bulanan <span class="hint">(semua PLTU)</span></h3>
    <div class="pr-bars">${ms.map(i=>`<div class="pr-b${i===M.curM?' cur':''}" title="${MONTHS_L[i]}: ${f1(mon[i])} MT"><span class="v">${mon[i]>0?f0(mon[i]):''}</span><i style="height:${Math.round(mon[i]/mx*100)}%"></i><span class="l">${MONTHS[i]}</span></div>`).join('')}</div>
    <h3>Kontrak</h3>
    ${kRows.length?`<div class="tbl-wrap"><table class="pr-t"><thead><tr><th>Kontrak</th><th>PLTU</th><th class="r">Realisasi</th><th class="r">Volume</th><th>Capaian</th><th>Periode</th></tr></thead><tbody>${kRows.map(r=>{ const vol=+r.info?.volume||0; const pc=vol?r.real/vol:null;
      return `<tr><td class="mono">${r.k?esc(r.k):'<span class="hint">belum terinci</span>'}</td><td>${esc(r.pl)}</td><td class="r num">${f0(r.real)}</td><td class="r num">${vol?f0(vol):'–'}</td><td>${pc==null?'<span class="hint">–</span>':`<div class="pfbar sm"><i class="${pc>=1?'ok':''}" style="width:${Math.min(100,pc*100)}%"></i><span>${pct(pc)}</span></div>`}</td><td class="hint">${r.info?.mulai||r.info?.selesai?`${r.info.mulai?dLabel(r.info.mulai):'…'} – ${r.info.selesai?dLabel(r.info.selesai):'…'}`:'–'}</td></tr>`; }).join('')}</tbody></table></div>`:'<p class="empty">Belum ada nomor kontrak terdaftar.</p>'}
    <div class="pr-2"><div><h3>Akun & PIC</h3>${c.users.size?[...c.users.values()].map(u=>{ const ps=(S.akses||[]).filter(a=>a.user_id===u.id).map(a=>plantOf(a.partner_id)).filter(Boolean);
        const pics=[{nama:u.nama,hp:u.hp,jab:'PIC utama'},...(S.pics||[]).filter(x=>x.user_id===u.id).map(x=>({nama:x.nama,hp:x.hp,jab:x.jabatan}))].filter(x=>x.nama);
        return `<div class="pr-u"><div><strong>${esc(u.username||u.email||'—')}</strong> <span class="hint">· ${esc(ps.join(', '))} · daftar ${u.created_at?dLabel(String(u.created_at).slice(0,10)):'–'}</span></div>${pics.map(x=>`<div class="pr-pic"><span>${esc(x.nama)}${x.jab?` <span class="hint">(${esc(x.jab)})</span>`:''}</span>${x.hp?(wa(x.hp)?`<a class="btn ghost sm" href="${wa(x.hp)}" target="_blank" rel="noopener">WhatsApp ${esc(x.hp)}</a>`:`<span class="hint">${esc(x.hp)}</span>`):''}</div>`).join('')}
          <button type="button" class="btn ghost sm" data-prev="${esc(u.id)}">Lihat sebagai mitra</button></div>`; }).join(''):'<p class="empty">Belum ada akun pelapor. Data dari Excel.</p>'}</div>
      <div><h3>Kendala 60 hari</h3>${kend.length||cat.length?`<ul class="pr-l">${kend.map(r=>`<li><span class="hint">${dLabel(r.tanggal)} · ${esc(plantOf(r.partner_id))}</span><br>${esc(CATS[r.kendala]?.label||r.kendala)}${r.ket?` — ${esc(r.ket)}`:''}</li>`).join('')}${cat.map(x=>`<li><span class="hint">${x.tanggal?dLabel(String(x.tanggal).slice(0,10)):''} · catatan</span><br>${esc(x.teks)}</li>`).join('')}</ul>`:'<p class="empty">Tidak ada kendala tercatat.</p>'}
        <h3>Input online terakhir</h3>${act.length?`<ul class="pr-l">${act.map(r=>`<li><span class="hint">${jam(Date.parse(r.updated_at))} · ${esc(plantOf(r.partner_id))}</span><br>${dLabel(r.tanggal)}: <b>${f1(+r.volume)} MT</b>${r.kontrak?` <span class="mono hint">${esc(String(r.kontrak).split('/')[0])}</span>`:''}</li>`).join('')}</ul>`:'<p class="empty">Belum pernah input online.</p>'}</div></div>`;
  $('#pr-body').querySelectorAll('tr[data-plant]').forEach(tr=>tr.onclick=()=>{ dlg.close(); S.plant=tr.dataset.plant; savePlant(); if(location.hash==='#pltu') renderPltu(); else location.hash='pltu'; });
  $('#pr-body').querySelectorAll('[data-prev]').forEach(b=>b.onclick=()=>{ dlg.close(); S.preview=b.dataset.prev; S.mp=null; applyRole(); location.hash='beranda'; route(); });
  if(!dlg.open) dlg.showModal(); $('#pr-body').scrollTop=0;
}
function initCari(){ if(S.cariInit) return; S.cariInit=true;
  $('#cari-btn').onclick=openCari;
  $('#pr-close').onclick=()=>$('#dlg-profil').close(); $('#cari-close').onclick=()=>$('#dlg-cari').close();
  ['#dlg-cari','#dlg-profil'].forEach(id=>$(id).addEventListener('click',e=>{ if(e.target===e.currentTarget) e.currentTarget.close(); }));
  document.addEventListener('click',e=>{ const a=e.target.closest('[data-mitra]'); if(!a||!isMgr()) return; e.preventDefault(); e.stopPropagation(); openProfil(a.dataset.mitra); },true);
  document.addEventListener('keydown',e=>{ if(!isMgr()||S.preview) return; const tag=(e.target.tagName||'').toLowerCase(); const typing=tag==='input'||tag==='textarea'||tag==='select'||e.target.isContentEditable;
    if((e.key==='/'&&!typing)||((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k')){ e.preventDefault(); if(!$('#dlg-cari').open) openCari(); } });
}

/* ---- jenis biomassa (pendaftaran) ---- */
const JENIS_OPS=[['WC','Woodchip'],['CS','Cangkang Sawit'],['SD','Sawdust'],['PTK','Pellet Tandan Kosong']];
const JENIS_L=Object.fromEntries(JENIS_OPS);
const jenisLabel=j=>String(j||'').split('/').map(x=>JENIS_L[x.trim()]||x.trim()).filter(Boolean).join(', ');
function jnRender(box,sel){ const set=new Set(sel||[]); const lain=[...set].filter(x=>!JENIS_L[x]);
box.innerHTML=JENIS_OPS.map(([c,l])=>`<label class="jn"><input type="checkbox" value="${c}" ${set.has(c)?'checked':''}> ${l}</label>`).join('')+
    `<label class="jn"><input type="checkbox" value="__lain" ${lain.length?'checked':''}> Lainnya</label><input class="jn-lain" maxlength="60" placeholder="Tulis jenis lain, pisahkan dengan koma (mis. Sekam padi)" value="${esc(lain.join(', '))}" ${lain.length?'':'hidden'} aria-label="Jenis biomassa lainnya">`;
const cb=box.querySelector('input[value="__lain"]'), inp=box.querySelector('.jn-lain'); cb.onchange=()=>{ inp.hidden=!cb.checked; if(cb.checked) inp.focus(); }; }
function jnPack(box){ const out=[...box.querySelectorAll('input[type=checkbox]:checked')].map(x=>x.value).filter(v=>v!=='__lain');
const cb=box.querySelector('input[value="__lain"]'); if(cb?.checked) box.querySelector('.jn-lain').value.split(/[,;/]/).map(x=>x.replace(/\s+/g,' ').trim()).filter(x=>x.length>=2).forEach(x=>{ const hit=JENIS_OPS.find(([c,l])=>l.toLowerCase()===x.toLowerCase()||c.toLowerCase()===x.toLowerCase()); out.push(hit?hit[0]:x.slice(0,40)); });
return [...new Set(out)]; }
function jnLainKosong(box){ const cb=box.querySelector('input[value="__lain"]'); return cb?.checked&&!box.querySelector('.jn-lain').value.trim(); }

/* ---------- sebaran jenis biomassa ---------- */
const JN_COL={CS:'#c98a1b',WC:'#2e7d4f',SD:'#8a5a3b',PTK:'#7b5ea7','SD/WC':'#3c8d93'};
const JN_ORDER=['CS','WC','SD','PTK','SD/WC'];
function jenisOptions(cur){ const known=new Set([...JENIS_OPS.map(x=>x[0]),'SD/WC',...(S.partnersRaw||[]).map(p=>p.jenis).filter(Boolean)]);
  return `<option value="">— jenis —</option>`+[...known].map(j=>`<option value="${esc(j)}" ${j===cur?'selected':''}>${esc(jenisNama(j))}</option>`).join(''); }
function jenisNama(j){ if(!j) return 'Belum ditentukan'; if(String(j).includes('/')) return 'Campuran '+j; return JENIS_L[j]?`${JENIS_L[j]} (${j})`:j; }
const jnColor=j=>JN_COL[j]||(j?'#6b7c86':'#c3cbd0');
function renderJenis(){
  const M=S.M; if(!$('#jn-panel')) return;
  const ps=$('#jn-plant'), pm=$('#jn-month');
  if(!pm.options.length||pm.dataset.cur!==String(M.curM)){ const keep=pm.value; pm.dataset.cur=String(M.curM);
    pm.innerHTML=`<option value="all">Jan–${MONTHS[M.curM]} 2026</option><option value="q1">Jan–Mar 2026</option>`+Array.from({length:M.curM+1},(_,i)=>M.curM-i).map(i=>`<option value="${i}">${MONTHS_L[i]} 2026</option>`).join(''); if(keep) pm.value=keep; pm.onchange=renderJenis; }
  if(!ps.options.length){ ps.innerHTML='<option value="">Semua PLTU</option>'+M.plants.map(p=>`<option>${esc(p.name)}</option>`).join(''); ps.onchange=renderJenis; }
  const mSel=pm.value, pSel=ps.value;
  const agg=new Map(), byM=new Map(), byP=new Map(), mitra=new Map(), plants=new Map();
  const src=[...(S.rows||[]).map(r=>({pid:r.partner_id,mi:+r.tanggal.slice(5,7)-1,v:+r.volume||0,j:r.jenis})),...(S.rb||[]).map(r=>({pid:r.partner_id,mi:r.bulan-1,v:+r.volume||0,j:r.jenis}))];
  for(const r of src){ const v=r.v; if(v<=0) continue; const pa=S.pById.get(r.pid); if(!pa) continue;
    const mi=r.mi; if(mSel==='q1'?mi>2:(mSel!=='all'&&mi!==+mSel)) continue; if(pSel&&pa.plant!==pSel) continue;
    const j=r.j||pa.jenis||'';
    agg.set(j,(agg.get(j)||0)+v);
    const mm=byM.get(mi)||new Map(); mm.set(j,(mm.get(j)||0)+v); byM.set(mi,mm);
    const pp=byP.get(pa.plant)||new Map(); pp.set(j,(pp.get(j)||0)+v); byP.set(pa.plant,pp);
    (mitra.get(j)||mitra.set(j,new Set()).get(j)).add(pa.name); (plants.get(j)||plants.set(j,new Set()).get(j)).add(pa.plant); }
  const keys=[...agg.keys()].sort((a,b)=>{ const ia=JN_ORDER.indexOf(a), ib=JN_ORDER.indexOf(b); return (ia<0?99:ia)-(ib<0?99:ib)||(agg.get(b)-agg.get(a)); }).sort((a,b)=>(a===''?1:0)-(b===''?1:0));
  const tot=[...agg.values()].reduce((a,b)=>a+b,0)||1;
  const short=j=>j?(String(j).includes('/')?j:JENIS_L[j]||j):'Belum ditentukan';
  $('#jn-sub').textContent=`Volume realisasi menurut jenis biomassa · ${mSel==='all'?'Januari s/d '+MONTHS_L[M.curM]+' 2026':mSel==='q1'?'Januari–Maret 2026':MONTHS_L[+mSel]+' 2026'}${pSel?' · PLTU '+pSel:' · semua PLTU'}`;
  $('#jn-cards').innerHTML=keys.map(j=>`<div class="jn-card" style="--jc:${jnColor(j)}"><span class="jn-dot"></span><div><div class="jn-n">${esc(short(j))}${j&&!String(j).includes('/')?` <span class="hint">${esc(j)}</span>`:''}</div><b>${f0(agg.get(j))} <small>MT</small></b><span class="hint">${pct(agg.get(j)/tot)} · ${mitra.get(j).size} mitra · ${plants.get(j).size} PLTU</span></div></div>`).join('')||'<p class="empty">Belum ada realisasi.</p>';
  $('#jn-share').innerHTML=keys.map(j=>`<i style="width:${agg.get(j)/tot*100}%;background:${jnColor(j)}" title="${esc(short(j))}: ${f0(agg.get(j))} MT (${pct(agg.get(j)/tot)})"></i>`).join('');
  // bulanan bertumpuk
  const ms=[]; for(let i=0;i<=M.curM;i++) if(mSel==='all'||(mSel==='q1'&&i<3)||i===+mSel) ms.push(i);
  const mx=Math.max(1,...ms.map(i=>[...(byM.get(i)||new Map()).values()].reduce((a,b)=>a+b,0)));
  $('#jn-bars').innerHTML=(mSel==='all'||mSel==='q1')?ms.map(i=>{ const mm=byM.get(i)||new Map(); const t=[...mm.values()].reduce((a,b)=>a+b,0);
      return `<div class="jb${i===M.curM?' cur':''}" title="${MONTHS_L[i]}: ${f0(t)} MT${keys.filter(j=>mm.get(j)).map(j=>`\n${short(j)}: ${f0(mm.get(j))} MT (${pct(mm.get(j)/(t||1))})`).join('')}"><span class="v">${t?f0(t):''}</span><div class="stk" style="height:${t/mx*100}%">${keys.slice().reverse().map(j=>mm.get(j)?`<i style="flex:${mm.get(j)};background:${jnColor(j)}"></i>`:'').join('')}</div><span class="l">${MONTHS[i]}</span></div>`; }).join(''):'';
  $('#jn-bars').hidden=!(mSel==='all'||mSel==='q1');
  // tabel per PLTU
  const pl=M.plants.map(p=>p.name).filter(n=>byP.has(n));
  $('#tbl-jn').innerHTML=`<thead><tr><th>PLTU</th>${keys.map(j=>`<th class="r"><span class="jn-sw" style="background:${jnColor(j)}"></span>${esc(j||'?')}</th>`).join('')}<th class="r">Total</th><th>Komposisi</th></tr></thead><tbody>${pl.map(n=>{ const pp=byP.get(n); const t=[...pp.values()].reduce((a,b)=>a+b,0);
      return `<tr><td><strong>${esc(n)}</strong></td>${keys.map(j=>`<td class="r num">${pp.get(j)?f0(pp.get(j))+`<br><span class="hint">${pct(pp.get(j)/t)}</span>`:'<span class="hint">–</span>'}</td>`).join('')}<td class="r num"><b>${f0(t)}</b></td><td><div class="jn-share sm">${keys.map(j=>pp.get(j)?`<i style="width:${pp.get(j)/t*100}%;background:${jnColor(j)}"></i>`:'').join('')}</div></td></tr>`; }).join('')}</tbody>
    <tfoot><tr><td>Total</td>${keys.map(j=>`<td class="r num">${f0(agg.get(j))}<br><span class="hint">${pct(agg.get(j)/tot)}</span></td>`).join('')}<td class="r num">${f0(tot===1&&!agg.size?0:tot)}</td><td></td></tr></tfoot>`;
  const noJ=(S.partnersRaw||[]).filter(p=>!p.jenis).map(p=>p.name+' ('+p.plant+')');
  $('#jn-note').innerHTML=`Jenis diambil dari kolom mitra di Excel (CS / WC / SD) atau dari laporan online mitra. ${agg.has('SD/WC')?'"Campuran SD/WC" = mitra yang di Excel tercatat memasok keduanya tanpa rincian. ':''}Januari–Maret dari file Nominasi Rakor (total bulanan per mitra & jenis), April dan seterusnya dari data harian.${noJ.length?` Mitra tanpa jenis: ${esc(noJ.join(', '))} — atur di <b>Mitra & Akses → Data induk</b>.`:''}`;
}

/* ---------- rincian laju realisasi harian ---------- */
const LJ={n:30,plant:'',open:new Set()};
function openLaju(){ const dlg=$('#dlg-laju'); renderLaju(); if(!dlg.open) dlg.showModal(); }
function renderLaju(){
  const M=S.M, ps=M.plants, n=LJ.n;
  const days=[]; for(let i=n-1;i>=0;i--) days.push(addDays(M.asOf,-i));
  const last7=days.slice(-7), prev7=days.slice(-14,-7);
  const avg=(m,ds)=>ds.reduce((a,d)=>a+(m.get(d)||0),0)/ds.length;
  const sel=LJ.plant?ps.filter(p=>p.name===LJ.plant):ps;
  const tot=days.map(d=>sel.reduce((a,p)=>a+(p.byDate.get(d)||0),0));
  const need=sel.reduce((a,p)=>a+p.need,0);
  const ma=tot.map((_,i)=>{ const w=tot.slice(Math.max(0,i-6),i+1); return w.reduce((a,b)=>a+b,0)/w.length; });
  const r=tot.reduce((a,b)=>a+b,0)/n, r7=avg(new Map(days.map((d,i)=>[d,tot[i]])),last7), rp7=avg(new Map(days.map((d,i)=>[d,tot[i]])),prev7);
  const zero=tot.filter(v=>v<=0).length, best=Math.max(...tot), bi=tot.indexOf(best);
  // header
  $('#lj-plant').innerHTML='<option value="">Seluruh PLTU</option>'+ps.map(p=>`<option ${p.name===LJ.plant?'selected':''}>${esc(p.name)}</option>`).join('');
  $('#lj-plant').onchange=e=>{ LJ.plant=e.target.value; renderLaju(); };
  $('#lj-n').querySelectorAll('button').forEach(b=>{ b.setAttribute('aria-selected',String(+b.dataset.n===n)); b.onclick=()=>{ LJ.n=+b.dataset.n; renderLaju(); }; });
  const cls=x=>x>=1?'up':x>=0.9?'mid':'dn';
  $('#lj-kpi').innerHTML=`<div><span class="eyebrow">Rata-rata ${n} hari</span><b>${f0(r)}</b><small>MT/hari</small></div>
    <div><span class="eyebrow">7 hari terakhir</span><b>${f0(r7)}</b><small>MT/hari <span class="delta ${r7>=rp7?'up':'dn'}">${rp7?(r7>=rp7?'▲':'▼')+' '+pct(Math.abs(r7/rp7-1)):'–'}</span></small></div>
    <div><span class="eyebrow">Kebutuhan ke Waiver</span><b>${f0(need)}</b><small>MT/hari <span class="delta ${cls(need?r/need:1)}">${need?pct(r/need):'tercapai'}</span></small></div>
    <div><span class="eyebrow">Hari tertinggi</span><b>${f0(best)}</b><small>MT · ${best>0?dLabel(days[bi]):'–'}</small></div>
    <div><span class="eyebrow">Hari tanpa pasokan</span><b>${zero}</b><small>dari ${n} hari</small></div>`;
  // chart: bars + MA + need line (SVG)
  const W=900,H=230,pl=44,pr=8,pt=12,pb=26, iw=W-pl-pr, ih=H-pt-pb;
  const mx=Math.max(1,...tot,need)*1.08, bw=iw/n, y=v=>pt+ih-(v/mx)*ih;
  const ticks=[0,.25,.5,.75,1].map(f=>mx*f);
  const lab=i=>{ const d=days[i]; return +d.slice(8)+(i===0||d.slice(8)==='01'?' '+MONTHS[+d.slice(5,7)-1]:''); };
  const step=Math.ceil(n/15);
  $('#lj-chart').innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Realisasi harian ${n} hari">
    ${ticks.map(t=>`<line x1="${pl}" x2="${W-pr}" y1="${y(t)}" y2="${y(t)}" stroke="var(--line)"/><text x="${pl-6}" y="${y(t)+4}" text-anchor="end">${t>=1000?(t/1000).toFixed(1).replace('.',',')+'rb':Math.round(t)}</text>`).join('')}
    ${tot.map((v,i)=>`<rect class="lj-b" data-i="${i}" x="${pl+i*bw+bw*.12}" y="${y(v)}" width="${bw*.76}" height="${Math.max(0,pt+ih-y(v))}" rx="2" fill="${v<=0?'var(--crit)':need&&v<need?'color-mix(in srgb,var(--accent) 45%,var(--surface))':'var(--accent)'}"><title>${dLong(days[i])}: ${f1(v)} MT${need?` (${pct(v/need)} kebutuhan)`:''}</title></rect>`).join('')}
    ${need?`<line x1="${pl}" x2="${W-pr}" y1="${y(need)}" y2="${y(need)}" stroke="var(--warn)" stroke-width="2" stroke-dasharray="6 4"/><text x="${W-pr}" y="${y(need)-5}" text-anchor="end" class="lj-nl">butuh ${f0(need)}/hari</text>`:''}
    <polyline points="${ma.map((v,i)=>`${pl+i*bw+bw/2},${y(v)}`).join(' ')}" fill="none" stroke="var(--ink)" stroke-width="2" opacity=".75"/>
    ${days.map((d,i)=>i%step===0?`<text x="${pl+i*bw+bw/2}" y="${H-8}" text-anchor="middle">${lab(i)}</text>`:'').join('')}
  </svg>`;
  // table: per PLTU (+ mitra)
  const rowsP=ps.map(p=>{ const a=avg(p.byDate,days), a7=avg(p.byDate,last7), b7=avg(p.byDate,prev7); return {p,a,a7,b7,need:p.need}; }).sort((x,y)=>y.a-x.a);
  const spk=(m,w=110,h=26)=>{ const v=days.map(d=>m.get(d)||0), mm=Math.max(1,...v); return `<svg class="lj-spk" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${v.map((x,i)=>`<rect x="${i*w/v.length}" y="${h-x/mm*h}" width="${Math.max(1,w/v.length-1)}" height="${x/mm*h}" fill="${x>0?'var(--accent)':'transparent'}"/>`).join('')}</svg>`; };
  const tr=(a7,b7)=>b7>0?`<span class="delta ${a7>=b7?'up':'dn'}">${a7>=b7?'▲':'▼'} ${pct(Math.abs(a7/b7-1))}</span>`:(a7>0?'<span class="delta up">baru</span>':'<span class="hint">–</span>');
  let body='';
  for(const o of rowsP){ if(LJ.plant&&o.p.name!==LJ.plant) continue; const op=LJ.open.has(o.p.name)||!!LJ.plant;
    const ratio=o.need?o.a/o.need:null;
    body+=`<tr class="lj-p${op?' open':''}" data-p="${esc(o.p.name)}"><td><button type="button" class="lj-tg" aria-expanded="${op}">${op?'▾':'▸'}</button> <strong>${esc(o.p.name)}</strong></td>
      <td class="r num"><b>${f1(o.a)}</b></td><td class="r num">${f1(o.a7)}</td><td>${tr(o.a7,o.b7)}</td><td class="r num">${o.need?f1(o.need):'<span class="hint">tercapai</span>'}</td>
      <td>${ratio==null?'<span class="pill aman">Waiver tercapai</span>':`<div class="lj-bar"><i class="${cls(ratio)}" style="width:${Math.min(100,ratio*100)}%"></i><span>${pct(ratio)}</span></div>`}</td><td>${spk(o.p.byDate)}</td></tr>`;
    if(op){ const xs=[...o.p.partners.values()].map(X=>({X,a:avg(X.byDate,days),a7:avg(X.byDate,last7),b7:avg(X.byDate,prev7),last:X.lastDate})).filter(x=>x.a>0||x.a7>0).sort((a,b)=>b.a-a.a);
      body+=xs.map(x=>`<tr class="lj-m"><td><a class="mlink" data-mitra="${esc(x.X.name)}" href="#">${esc(x.X.name)}</a> <span class="hint">${o.a?pct(x.a/o.a):''}</span></td><td class="r num">${f1(x.a)}</td><td class="r num">${f1(x.a7)}</td><td>${tr(x.a7,x.b7)}</td><td class="r hint">${x.last?'kirim terakhir '+dLabel(x.last):''}</td><td></td><td>${spk(x.X.byDate)}</td></tr>`).join('')||`<tr class="lj-m"><td colspan="7" class="hint">Tidak ada pasokan dalam ${n} hari.</td></tr>`; } }
  $('#tbl-lj').innerHTML=`<thead><tr><th>PLTU / mitra</th><th class="r">Rata² ${n} hari</th><th class="r">Rata² 7 hari</th><th>Tren 7 hari</th><th class="r">Butuh/hari</th><th>Laju vs kebutuhan</th><th>Pola ${n} hari</th></tr></thead><tbody>${body}</tbody>`;
  $('#tbl-lj').querySelectorAll('tr.lj-p').forEach(trr=>trr.onclick=e=>{ if(e.target.closest('a')) return; const k=trr.dataset.p; LJ.open.has(k)?LJ.open.delete(k):LJ.open.add(k); renderLaju(); });
  $('#lj-sub').textContent=`${LJ.plant?'PLTU '+LJ.plant:'Seluruh PLTU'} · ${dLabel(days[0])} – ${dLabel(days[n-1])} · satuan MT/hari`;
}
function initLaju(){ if(S.ljInit) return; S.ljInit=true; $('#lj-close').onclick=()=>$('#dlg-laju').close(); $('#dlg-laju').addEventListener('click',e=>{ if(e.target===e.currentTarget) e.currentTarget.close(); }); }



/* ---------- pilih & salin sel seperti spreadsheet (tabel harian per mitra) ---------- */
function cellSelect(tbl){
  if(!tbl||tbl.dataset.csel) return; tbl.dataset.csel='1';
  const st={a:null,b:null,drag:false};
  let chip=document.getElementById('csel-chip');
  if(!chip){ chip=document.createElement('div'); chip.id='csel-chip'; chip.className='csel-chip'; chip.hidden=true; document.body.appendChild(chip); }
  const rows=()=>[...tbl.tBodies[0]?.rows||[]];
  const cellAt=(r,c)=>rows()[r]?.cells[c];
  const pos=td=>({r:td.parentElement.sectionRowIndex,c:td.cellIndex});
  const rect=()=>{ if(!st.a||!st.b) return null; return {r0:Math.min(st.a.r,st.b.r),r1:Math.max(st.a.r,st.b.r),c0:Math.min(st.a.c,st.b.c),c1:Math.max(st.a.c,st.b.c)}; };
  const clear=()=>{ tbl.querySelectorAll('td.csel').forEach(x=>x.classList.remove('csel','csel-t','csel-b','csel-l','csel-r')); tbl.classList.remove('csel-on'); chip.hidden=true; };
  const num=s=>{ s=String(s||'').trim(); if(!s||/%/.test(s)) return null; const v=parseFloat(s.replace(/\./g,'').replace(',','.')); return isFinite(v)?v:null; };
  const paint=()=>{ tbl.querySelectorAll('td.csel').forEach(x=>x.classList.remove('csel','csel-t','csel-b','csel-l','csel-r')); const R=rect(); if(!R){ chip.hidden=true; return; }
    let n=0,sum=0,cnt=0;
    for(let r=R.r0;r<=R.r1;r++) for(let c=R.c0;c<=R.c1;c++){ const td=cellAt(r,c); if(!td) continue; td.classList.add('csel'); if(r===R.r0) td.classList.add('csel-t'); if(r===R.r1) td.classList.add('csel-b'); if(c===R.c0) td.classList.add('csel-l'); if(c===R.c1) td.classList.add('csel-r'); n++; const v=num(td.textContent); if(v!=null){ sum+=v; cnt++; } }
    tbl.classList.add('csel-on');
    chip.innerHTML=`<span><b>${n}</b> sel${cnt?` · jumlah <b>${f1(sum)}</b> MT · rata² ${f1(sum/cnt)}`:''}</span><button type="button" class="btn sm" data-copy>Salin</button><button type="button" class="btn ghost sm" data-x aria-label="Batal pilih">✕</button>`;
    chip.hidden=false;
    chip.querySelector('[data-copy]').onclick=()=>copy(); chip.querySelector('[data-x]').onclick=()=>{ st.a=st.b=null; clear(); }; };
  const text=()=>{ const R=rect(); if(!R) return ''; const L=[]; for(let r=R.r0;r<=R.r1;r++){ const a=[]; for(let c=R.c0;c<=R.c1;c++){ const td=cellAt(r,c); a.push(td?td.textContent.replace(/\s+/g,' ').trim():''); } L.push(a.join('\t')); } return L.join('\r\n'); };
  const copy=async()=>{ const t=text(); if(!t) return; try{ await navigator.clipboard.writeText(t); }catch(e){ const ta=document.createElement('textarea'); ta.value=t; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); } toast?.('Disalin — tempel di Excel/WA dengan Ctrl+V'); };
  tbl.addEventListener('mousedown',e=>{ if(e.button!==0) return; const td=e.target.closest('tbody td'); if(!td||!tbl.contains(td)) return;
    e.preventDefault(); window.getSelection()?.removeAllRanges(); const p=pos(td);
    if(e.shiftKey&&st.a) st.b=p; else { st.a=p; st.b=p; } st.drag=true; paint(); });
  tbl.addEventListener('mouseover',e=>{ if(!st.drag) return; const td=e.target.closest('tbody td'); if(!td) return; st.b=pos(td); paint(); });
  document.addEventListener('mouseup',()=>{ st.drag=false; });
  // klik judul kolom mitra = pilih seluruh kolom sampai hari ini
  tbl.addEventListener('click',e=>{ const th=e.target.closest('thead th'); if(!th) return; const hr=th.parentElement, rs=[...tbl.tHead.rows];
    let c0,c1; if(hr===rs[0]){ let c=0; for(const x of hr.cells){ const w=x.colSpan||1; if(x===th){ c0=c; c1=c+w-1; break; } c+=w; } }
    else { const lead=[...rs[0].cells].filter(x=>x.rowSpan>1).length; c0=c1=lead+th.cellIndex; }
    if(c0==null) return; const R=rows(); let last=R.length-1; while(last>0&&R[last].classList.contains('fut')) last--;
    st.a={r:0,c:c0}; st.b={r:last,c:c1}; paint(); });
  document.addEventListener('keydown',e=>{ if(!st.a||chip.hidden) return; if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='c'){ const s=window.getSelection(); if(s&&String(s).trim()&&!tbl.contains(s.anchorNode)) return; e.preventDefault(); copy(); } else if(e.key==='Escape'){ st.a=st.b=null; clear(); } });
  document.addEventListener('mousedown',e=>{ if(!st.a||tbl.contains(e.target)||chip.contains(e.target)) return; st.a=st.b=null; clear(); });
  tbl._cselReset=()=>{ st.a=st.b=null; clear(); };
}

/* ---------- rincian kartu KPI: proyeksi, bulan berjalan, status ---------- */
const KX={kind:'',plant:'',open:new Set()};
function openKpi(kind){ KX.kind=kind; KX.open.clear(); KX.plant=''; renderKpiDlg(); const d=$('#dlg-kpi'); if(!d.open) d.showModal(); }
function kxGoPlant(name){ $('#dlg-kpi').close(); S.plant=name; savePlant(); if(location.hash==='#pltu') renderPltu(); else location.hash='pltu'; }
function renderKpiDlg(){
  const M=S.M, ps=M.plants, b=$('#kx-body'); if(!M) return;
  const cls=x=>x>=1?'up':x>=0.9?'mid':'dn';
  const bar=(r,mk)=>`<div class="lj-bar kx-bar"><i class="${cls(r)}" style="width:${Math.min(100,r*100)}%"></i>${mk!=null?`<b style="left:${Math.min(100,mk*100)}%"></b>`:''}<span>${pct(r)}</span></div>`;
  const tg=(p)=>`<button type="button" class="lj-tg" aria-expanded="${KX.open.has(p.name)}">${KX.open.has(p.name)?'▾':'▸'}</button>`;
  const go=n=>`<button type="button" class="btn ghost sm kx-go" data-go="${esc(n)}" title="Buka halaman PLTU ${esc(n)}">Buka PLTU →</button>`;
  let html='';
  if(KX.kind==='proj'){
    const h1=ps[0]?.h1||M.asOf, cm=+h1.slice(5,7)-1;
    const T=k=>ps.reduce((a,p)=>a+(+p[k]||0),0);
    const akH=T('akumH1'), sd=T('sisaDO'), dn=T('doNext'), pj=T('proj'), tgt=T('target'), mH=T('mtdH1');
    $('#kx-title').textContent='Proyeksi realisasi 31 Desember';
    $('#kx-sub').textContent=`Proyeksi = realisasi s/d ${dLong(h1)} + sisa DO ${MONTHS_L[cm]}${dn?' + DO bulan berikutnya':''} · satuan MT`;
    const rows=ps.map(p=>({p,r:p.target?p.proj/p.target:1})).sort((a,b)=>a.r-b.r);
    const mx=Math.max(1,...ps.map(p=>Math.max(p.proj,p.target)));
    html=`<div class="lj-kpi">
      <div><span class="eyebrow">Realisasi s/d ${dLabel(h1)}</span><b>${f0(akH)}</b><small>MT · ${pct(tgt?akH/tgt:0)} Waiver</small></div>
      <div><span class="eyebrow">Sisa DO ${MONTHS_L[cm]}</span><b>${f0(sd)}</b><small>MT · DO ${f0(T('doM'))} − terkirim ${f0(mH)}</small></div>
      <div><span class="eyebrow">DO bulan berikutnya</span><b>${f0(dn)}</b><small>MT</small></div>
      <div><span class="eyebrow">Proyeksi 31 Des</span><b>${f0(pj)}</b><small>MT · <span class="delta ${cls(tgt?pj/tgt:1)}">${pct(tgt?pj/tgt:0)} Waiver</span></small></div>
      <div><span class="eyebrow">Selisih ke Waiver</span><b>${pj>=tgt?'+':'−'}${f0(Math.abs(pj-tgt))}</b><small>MT · target ${f0(tgt)}</small></div></div>
    <h3 class="kx-h">Komposisi proyeksi per PLTU <span class="hint">— garis hitam = target Waiver</span></h3>
    <div class="kx-stk">${[...ps].sort((a,b)=>b.target-a.target).map(p=>`<div class="kx-sr" data-p="${esc(p.name)}" title="${esc(p.name)}: realisasi ${f0(p.akumH1)} + sisa DO ${f0(p.sisaDO+p.doNext)} = ${f0(p.proj)} MT · Waiver ${f0(p.target)} MT"><span class="n">${esc(p.name)}</span><div class="t"><i class="a" style="width:${p.akumH1/mx*100}%"></i><i class="s" style="width:${(p.sisaDO+p.doNext)/mx*100}%"></i><b style="left:${p.target/mx*100}%"></b></div><span class="v num">${pct(p.target?p.proj/p.target:1)}</span></div>`).join('')}</div>
    <div class="legend"><span><i class="sw"></i>Realisasi s/d ${dLabel(h1)}</span><span><i class="sw" style="background:color-mix(in srgb,var(--accent) 30%,var(--surface))"></i>Sisa DO</span><span><i class="sw line" style="background:var(--ink)"></i>Target Waiver</span></div>
    <h3 class="kx-h">Per PLTU <span class="hint">— klik baris untuk melihat kontribusi mitra</span></h3>
    <div class="tbl-wrap"><table class="lj-t kx-t"><thead><tr><th>PLTU</th><th class="r">Waiver</th><th class="r">Realisasi s/d ${dLabel(h1)}</th><th class="r">Sisa DO ${MONTHS[cm]}</th>${dn?'<th class="r">DO berikutnya</th>':''}<th class="r">Proyeksi</th><th>% Waiver</th><th class="r">Selisih</th><th>Status</th><th></th></tr></thead><tbody>${rows.map(({p,r})=>{ const op=KX.open.has(p.name);
      let s=`<tr class="lj-p${op?' open':''}" data-p="${esc(p.name)}"><td>${tg(p)} <strong>${esc(p.name)}</strong></td><td class="r num">${f0(p.target)}</td><td class="r num">${f0(p.akumH1)}</td><td class="r num">${f0(p.sisaDO)}${p.do?.[cm]?`<br><span class="hint">DO ${f0(p.do[cm])}</span>`:'<br><span class="hint">DO belum ada</span>'}</td>${dn?`<td class="r num">${f0(p.doNext)}</td>`:''}<td class="r num"><b>${f0(p.proj)}</b></td><td>${bar(r)}</td><td class="r num ${p.proj>=p.target?'up-t':'dn-t'}">${p.proj>=p.target?'+':'−'}${f0(Math.abs(p.proj-p.target))}</td><td><span class="pill ${p.status}">${p.status}</span></td><td>${go(p.name)}</td></tr>`;
      if(op){ const xs=[...p.partners.values()].filter(X=>X.ytd>0).sort((a,b)=>b.ytd-a.ytd); const tot=xs.reduce((a,X)=>a+X.ytd,0)||1;
        const mt=X=>{ let v=0; for(const [d,q] of X.byDate) if(d<=h1&&+d.slice(5,7)-1===cm&&d.slice(0,4)==='2026') v+=q; return v; };
        s+=xs.map(X=>`<tr class="lj-m"><td><a class="mlink" data-mitra="${esc(X.name)}" href="#">${esc(X.name)}</a></td><td></td><td class="r num">${f0(X.ytd)} <span class="hint">${pct(X.ytd/tot)}</span></td><td class="r num">${f0(mt(X))} <span class="hint">terkirim ${MONTHS[cm]}</span></td>${dn?'<td></td>':''}<td colspan="5" class="hint">${X.lastDate?'kirim terakhir '+dLabel(X.lastDate):''} · <span class="pill ${PSTAT_C[X.status]}">${PSTAT_L[X.status]}</span></td></tr>`).join('')
          +`<tr class="lj-m"><td colspan="${dn?10:9}" class="hint">Realisasi mitra dari laporan harian (Apr–sekarang); Jan–Mar per PLTU dari Rekap.</td></tr>`; }
      return s; }).join('')}</tbody></table></div>
    <p class="hint kx-note">Status: <b>aman</b> bila proyeksi ≥ Waiver (atau Waiver sudah tercapai), <b>waspada</b> bila proyeksi 90–99%, <b>kritis</b> bila &lt; 90%. Proyeksi tidak memakai laju rata-rata; artinya sisa DO diasumsikan terkirim penuh.</p>`;
  }
  else if(KX.kind==='bulan'){
    const sel=KX.plant?ps.filter(p=>p.name===KX.plant):ps;
    const T=k=>sel.reduce((a,p)=>a+(+p[k]||0),0);
    const mtd=T('mtd'), doM=T('doM'), doPro=T('doPro'), sisaH=M.dim-M.dayOfM, eF=M.dayOfM/M.dim;
    const needM=sisaH>0?Math.max(0,doM-mtd)/sisaH:0;
    const md=`2026-${String(M.curM+1).padStart(2,'0')}-`;
    const days=Array.from({length:M.dim},(_,i)=>md+String(i+1).padStart(2,'0'));
    const dv=days.map(d=>d>M.asOf?null:sel.reduce((a,p)=>a+(p.byDate.get(d)||0),0));
    const rateM=M.dayOfM?mtd/M.dayOfM:0;
    $('#kx-title').textContent=`Realisasi ${MONTHS_L[M.curM]} terhadap DO`;
    $('#kx-sub').textContent=`${KX.plant?'PLTU '+KX.plant:'Seluruh PLTU'} · s/d ${dLong(M.asOf)} (hari ke-${M.dayOfM} dari ${M.dim}) · satuan MT`;
    // grafik kumulatif
    const W=900,H=220,pl=50,pr=10,pt=12,pb=24, iw=W-pl-pr, ih=H-pt-pb;
    let c=0; const cum=dv.map(v=>v==null?null:(c+=v));
    const mx=Math.max(1,doM,c)*1.08, x=i=>pl+(i+0.5)*iw/M.dim, y=v=>pt+ih-v/mx*ih, bw=iw/M.dim;
    const dmx=Math.max(1,...dv.filter(v=>v!=null));
    const ticks=[0,.25,.5,.75,1].map(f=>mx*f);
    const chart=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Kumulatif realisasi vs DO">
      ${ticks.map(t=>`<line x1="${pl}" x2="${W-pr}" y1="${y(t)}" y2="${y(t)}" stroke="var(--line)"/><text x="${pl-6}" y="${y(t)+4}" text-anchor="end">${t>=1000?(t/1000).toFixed(1).replace('.',',')+'rb':Math.round(t)}</text>`).join('')}
      ${dv.map((v,i)=>v==null?'':`<rect x="${pl+i*bw+bw*.18}" y="${pt+ih-(v/dmx)*ih*.35}" width="${bw*.64}" height="${(v/dmx)*ih*.35}" fill="color-mix(in srgb,var(--accent) 22%,transparent)"><title>${dLong(days[i])}: ${f1(v)} MT</title></rect>`).join('')}
      ${doM?`<line x1="${x(0)-bw/2}" y1="${y(0)}" x2="${x(M.dim-1)+bw/2}" y2="${y(doM)}" stroke="var(--warn)" stroke-width="2" stroke-dasharray="6 4"/><text x="${W-pr}" y="${y(doM)-6}" text-anchor="end" class="lj-nl">DO ${f0(doM)}</text>`:''}
      ${sisaH>0&&doM?`<line x1="${x(M.dayOfM-1)}" y1="${y(c)}" x2="${x(M.dim-1)}" y2="${y(c+rateM*sisaH)}" stroke="var(--accent)" stroke-width="1.5" stroke-dasharray="2 3" opacity=".7"/>`:''}
      <polyline points="${cum.map((v,i)=>v==null?'':`${x(i)},${y(v)}`).join(' ')}" fill="none" stroke="var(--accent)" stroke-width="3"/>
      ${cum.map((v,i)=>v==null?'':`<circle cx="${x(i)}" cy="${y(v)}" r="3" fill="var(--accent)"><title>s/d ${dLabel(days[i])}: ${f0(v)} MT${doM?` · seharusnya ${f0(doM*(i+1)/M.dim)} MT`:''}</title></circle>`).join('')}
      ${days.map((d,i)=>(i%3===0||i===M.dim-1)?`<text x="${x(i)}" y="${H-7}" text-anchor="middle">${i+1}</text>`:'').join('')}
    </svg>`;
    const pv=rateM*M.dim;
    html=`<div class="lj-ctl"><select id="kx-plant" aria-label="Pilih PLTU"><option value="">Seluruh PLTU</option>${ps.map(p=>`<option ${p.name===KX.plant?'selected':''}>${esc(p.name)}</option>`).join('')}</select></div>
    <div class="lj-kpi">
      <div><span class="eyebrow">Realisasi s/d tgl ${M.dayOfM}</span><b>${f0(mtd)}</b><small>MT · ${f0(rateM)} MT/hari</small></div>
      <div><span class="eyebrow">Tercapai vs seharusnya</span><b>${doM?pct(mtd/doM):'–'}</b><small>dari DO · seharusnya ${pct(eF)}</small></div>
      <div><span class="eyebrow">Target prorata</span><b>${f0(doPro)}</b><small>MT · <span class="delta ${doPro?cls(mtd/doPro):'mid'}">${mtd>=doPro?'▲ +':'▼ −'}${f0(Math.abs(mtd-doPro))}</span></small></div>
      <div><span class="eyebrow">Sisa DO bulan ini</span><b>${f0(Math.max(0,doM-mtd))}</b><small>MT · butuh ${f0(needM)} MT/hari (${sisaH} hari)</small></div>
      <div><span class="eyebrow">Perkiraan akhir bulan</span><b>${f0(pv)}</b><small>MT pada laju sekarang · ${doM?pct(pv/doM)+' DO':''}</small></div></div>
    <div class="lj-chart">${chart}</div>
    <div class="legend"><span><i class="sw line" style="background:var(--accent)"></i>Kumulatif realisasi</span><span><i class="sw line" style="background:var(--warn)"></i>Jalur DO (prorata harian)</span><span><i class="sw" style="background:color-mix(in srgb,var(--accent) 22%,transparent)"></i>Pasokan harian</span><span><i class="sw line" style="background:var(--accent);opacity:.6"></i>Perkiraan pada laju sekarang</span></div>
    <h3 class="kx-h">Per PLTU <span class="hint">— garis kuning = seharusnya ${pct(eF)} · klik baris untuk melihat mitra</span></h3>
    <div class="tbl-wrap"><table class="lj-t kx-t"><thead><tr><th>PLTU</th><th class="r">DO ${MONTHS[M.curM]}</th><th class="r">Target prorata</th><th class="r">Realisasi</th><th>% dari DO</th><th class="r">vs prorata</th><th class="r">Sisa DO</th><th class="r">Butuh/hari</th><th></th></tr></thead><tbody>${[...sel].sort((a,b)=>(a.doPro?a.mtd/a.doPro:9)-(b.doPro?b.mtd/b.doPro:9)).map(p=>{ const op=KX.open.has(p.name)||!!KX.plant;
      let s=`<tr class="lj-p${op?' open':''}" data-p="${esc(p.name)}"><td>${KX.plant?'':tg(p)} <strong>${esc(p.name)}</strong></td><td class="r num">${p.doM?f0(p.doM):'<span class="hint">belum ada</span>'}</td><td class="r num">${p.doM?f0(p.doPro):'–'}</td><td class="r num"><b>${f0(p.mtd)}</b></td><td>${p.doM?bar(p.mtd/p.doM,eF):'<span class="hint">–</span>'}</td><td class="r num ${p.mtd>=p.doPro?'up-t':'dn-t'}">${p.doM?(p.mtd>=p.doPro?'+':'−')+f0(Math.abs(p.mtd-p.doPro)):'–'}</td><td class="r num">${p.doM?f0(Math.max(0,p.doM-p.mtd)):'–'}</td><td class="r num">${p.doM&&sisaH?f1(Math.max(0,p.doM-p.mtd)/sisaH):'–'}</td><td>${go(p.name)}</td></tr>`;
      if(op){ const xs=[...p.partners.values()].map(X=>{ let v=0,n=0; for(const [d,q] of X.byDate) if(d.startsWith(md)&&q>0){ v+=q; n++; } return {X,v,n}; }).filter(o=>o.v>0||o.X.status!=='nonaktif').sort((a,b)=>b.v-a.v);
        s+=xs.map(o=>`<tr class="lj-m"><td><a class="mlink" data-mitra="${esc(o.X.name)}" href="#">${esc(o.X.name)}</a></td><td></td><td></td><td class="r num">${f0(o.v)}</td><td class="hint">${p.mtd?pct(o.v/p.mtd)+' porsi PLTU':''}</td><td colspan="3" class="hint">${o.n} hari kirim${o.X.lastDate?' · terakhir '+dLabel(o.X.lastDate):''}</td><td><span class="pill ${PSTAT_C[o.X.status]}">${PSTAT_L[o.X.status]}</span></td></tr>`).join('')||`<tr class="lj-m"><td colspan="9" class="hint">Belum ada pasokan bulan ini.</td></tr>`; }
      return s; }).join('')}</tbody></table></div>
    <p class="hint kx-note">Target prorata = DO bulan × hari berjalan ÷ jumlah hari bulan. Butuh/hari = sisa DO ÷ hari tersisa di bulan ini.</p>`;
  }
  else if(KX.kind==='status'){
    $('#kx-title').textContent=`Status ${ps.length} PLTU`;
    $('#kx-sub').textContent=`Berdasarkan proyeksi 31 Desember terhadap target Waiver · data s/d ${dLong(M.asOf)}`;
    const grp=[['kritis','Kritis','proyeksi < 90% Waiver'],['waspada','Waspada','proyeksi 90–99% Waiver'],['aman','Aman','proyeksi ≥ Waiver']];
    const sevL={critical:'kritis',warning:'waspada',info:'info',good:'aman'};
    html=grp.map(([k,l,d])=>{ const L=ps.filter(p=>p.status===k).sort((a,b)=>a.proj/a.target-b.proj/b.target); if(!L.length) return `<h3 class="kx-h"><span class="pill ${k}">${l}</span> <span class="hint">0 PLTU · ${d}</span></h3>`;
      return `<h3 class="kx-h"><span class="pill ${k}">${l}</span> <span class="hint">${L.length} PLTU · ${d}</span></h3><div class="kx-cards">${L.map(p=>{ const al=p.alerts.filter(a=>a.sev!=='good'); const act=p.plist.filter(x=>x.status==='aktif'||x.status==='melambat').length, pas=p.plist.filter(x=>x.status==='pasif').length;
        return `<div class="kx-card ${k}"><div class="hd"><strong>${esc(p.name)}</strong>${go(p.name)}</div>
          <div class="kx-mini"><div><span>Realisasi</span><b>${pct(p.target?p.akum/p.target:1)}</b><small>${f0(p.akum)} / ${f0(p.target)} MT</small></div><div><span>Proyeksi</span><b>${pct(p.target?p.proj/p.target:1)}</b><small>${p.proj>=p.target?'+':'−'}${f0(Math.abs(p.proj-p.target))} MT</small></div><div><span>${MONTHS[M.curM]} vs prorata</span><b>${p.doPro?pct(p.mtd/p.doPro):'–'}</b><small>${f0(p.mtd)} MT</small></div><div><span>Laju 30 hr</span><b>${f0(p.r30)}</b><small>butuh ${f0(p.need)}/hari</small></div></div>
          ${bar(p.target?p.akum/p.target:1,p.target?Math.min(1,p.proj/p.target):null)}
          <p class="hint" style="margin:4px 0 6px">${act} mitra aktif${pas?` · <b style="color:var(--crit-ink)">${pas} pasif</b>`:''}${p.lastDate?` · kirim terakhir ${dLabel(p.lastDate)}`:''}</p>
          ${al.length?`<ul class="kx-al">${al.slice(0,6).map(a=>`<li class="${a.sev}"><span class="pill ${a.sev==='critical'?'kritis':a.sev==='warning'?'waspada':'info'}">${sevL[a.sev]}</span> <b>${esc(a.title)}</b><br><span class="hint">${esc(a.detail||'')}</span></li>`).join('')}${al.length>6?`<li class="hint">+${al.length-6} catatan lain di halaman PLTU</li>`:''}</ul>`:'<p class="hint" style="margin:0">Tidak ada peringatan.</p>'}</div>`; }).join('')}</div>`; }).join('')
      +`<p class="hint kx-note">Batang: realisasi terhadap Waiver; garis kuning = posisi proyeksi 31 Des.</p>`;
  }
  b.innerHTML=html;
  b.querySelectorAll('tr.lj-p').forEach(tr=>tr.onclick=e=>{ if(e.target.closest('a,.kx-go')||KX.plant) return; const k=tr.dataset.p; KX.open.has(k)?KX.open.delete(k):KX.open.add(k); renderKpiDlg(); });
  b.querySelectorAll('.kx-go').forEach(x=>x.onclick=e=>{ e.stopPropagation(); kxGoPlant(x.dataset.go); });
  b.querySelectorAll('.kx-sr').forEach(x=>x.onclick=()=>{ const k=x.dataset.p; KX.open.add(k); renderKpiDlg(); b.querySelector(`tr.lj-p[data-p="${CSS.escape(k)}"]`)?.scrollIntoView({block:'center',behavior:'smooth'}); });
  const sp=$('#kx-plant'); if(sp) sp.onchange=e=>{ KX.plant=e.target.value; renderKpiDlg(); };
}
function initKpiDlg(){ if(S.kxInit) return; S.kxInit=true; $('#kx-close').onclick=()=>$('#dlg-kpi').close(); $('#dlg-kpi').addEventListener('click',e=>{ if(e.target===e.currentTarget) e.currentTarget.close(); }); }

/* ---------- input tabel bulanan ---------- */
const DOW=['Min','Sen','Sel','Rab','Kam','Jum','Sab'];
const B={key:'',edits:new Map(),orig:new Map(),focus:null};
const bulkDirty=()=>B.edits.size>0;
/* Angka dari mitra: titik maupun koma dianggap tanda desimal.
   "45,5" = "45.5" = 45,5 · bila keduanya dipakai, tanda TERAKHIR = desimal ("1.234,5" = "1,234.5" = 1234,5)
   · tanda yang sama berulang = pemisah ribuan ("1.234.567"). */
const parseNum=v=>{ v=String(v??'').trim().replace(/\s/g,''); if(!v) return null; if(/[^\d.,-]/.test(v)) return NaN;
  const lc=v.lastIndexOf(','), ld=v.lastIndexOf('.');
  if(lc>=0&&ld>=0){ const dec=lc>ld?',':'.'; const th=dec===','?'.':','; v=v.split(th).join('').replace(dec,'.'); }
  else { const sep=lc>=0?',':ld>=0?'.':''; if(sep){ const n=v.split(sep).length-1; v=n>1?v.split(sep).join(''):v.replace(sep,'.'); } }
  if(!/^-?\d*\.?\d+$|^-?\d+\.?$/.test(v)) return NaN;
  const n=Number(v); return isFinite(n)?n:NaN; };
const fmtID=n=>n==null||isNaN(n)?'':new Intl.NumberFormat('id-ID',{maximumFractionDigits:3}).format(n);
const fmtIn=v=>v==null||v===''?'':String(Math.round(+v*1000)/1000).replace('.',',');
function bulkPartner(){ const pl=$('#f-plant').value, pa=partnerName(); if(!pa||$('#f-partner').value==='__new') return null;
  if(isMgr()) return S.pByKey.get(pl+'|'+pa)||null; return mitraCtx()?.partners.find(x=>x.plant===pl&&x.name===pa)||null; }
function bulkRows(pid,k=''){ const src=(isMgr()||S.preview)?S.rows:S.my.rows; const m=new Map(), x=new Map(), other=new Map(), legacy=new Map();
  for(const r of src||[]){ if(r.partner_id!==pid) continue; const rk=r.kontrak||'';
    if(rk===k) m.set(r.tanggal,r); else if(r.sumber==='excel') x.set(r.tanggal,r); else if(rk==='') legacy.set(r.tanggal,r); else { const a=other.get(r.tanggal)||[]; a.push(r); other.set(r.tanggal,a); } }
  m.excel=x; m.other=other; m.legacy=legacy; return m; }
function initBulk(){
  let mode='bulk'; try{ mode=localStorage.getItem('rmk.mode')||'bulk'; }catch(e){}
  const setMode=(m,force)=>{ if(m==='day'&&bulkDirty()){ toast('Simpan atau batalkan perubahan di tabel dulu'); return; } mode=m; try{localStorage.setItem('rmk.mode',m);}catch(e){}
    $('#mode-bulk').setAttribute('aria-selected',String(m==='bulk')); $('#mode-day').setAttribute('aria-selected',String(m==='day'));
    $('#bulk').hidden=m!=='bulk'; $('#entry-form').hidden=m!=='day'; $('#input-grid').classList.toggle('solo',m==='bulk'); if(m==='bulk') renderBulk(force); };
  $('#mode-bulk').onclick=()=>setMode('bulk',true); $('#mode-day').onclick=()=>setMode('day');
  const t=todayLocal(), cm=t.slice(0,4)==='2026'?+t.slice(5,7):12; const sel=$('#b-month');
  if(!sel.options.length){ sel.innerHTML=Array.from({length:cm},(_,i)=>i+1).reverse().map(m=>`<option value="${m}">${MONTHS_L[m-1]} 2026</option>`).join(''); sel.value=String(cm); }
  sel.dataset.prev=sel.value; sel.onchange=()=>{ if(bulkDirty()){ sel.value=sel.dataset.prev; toast('Simpan atau batalkan perubahan di tabel dulu'); return; } sel.dataset.prev=sel.value; renderBulk(true); };
  $('#b-cancel').onclick=()=>{ B.edits.clear(); renderBulk(true); };
  $('#b-save').onclick=saveBulk;
  if(!B.unload){ B.unload=true; addEventListener('beforeunload',e=>{ if(bulkDirty()){ e.preventDefault(); e.returnValue=''; } }); }
  setMode(mode);
}
function renderBulk(force){
  if($('#bulk').hidden) return;
  const tb=$('#tbl-bulk'); const p=bulkPartner(); const m=+$('#b-month').value; const ro=!!S.preview;
  const K=curK(); const key=(p?p.id:'new:'+$('#f-plant').value+'|'+partnerName())+'|'+m+'|'+K;
  if(!force&&key===B.key&&tb.contains(document.activeElement)) return;   // jangan ganggu yang sedang mengetik
  if(key!==B.key){ B.edits.clear(); B.key=key; const j=(p?.jenis||'').split('/')[0]; $('#b-jenis').value=['CS','WC','SD','PTK'].includes(j)?j:j?'Lain':$('#f-jenis').value; }
  const rows=p?bulkRows(p.id,K):new Map(); B.orig=rows; B.k=K; const showX=!!K; B.legacyMode=!K&&kontrakOf(p).length>0;
  $('#b-legacy').hidden=!B.legacyMode;
  const days=new Date(2026,m,0).getDate(), today=todayLocal();
  const kOpts=['none',...CAT_ORDER];
  let html='';
  for(let d=1;d<=days;d++){ const ds=`2026-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`; const o=rows.get(ds); const e=B.edits.get(ds); const v=e||{vol:o?fmtIn(o.volume):'',rit:o?.ritase??'',kend:o?.kendala||'none',ket:o?.ket||''};
    const dow=new Date(2026,m-1,d).getDay(); const fut=ds>today; const dis=fut||ro||B.legacyMode?'disabled':'';
    html+=`<tr data-d="${ds}" class="${dow===0?'wk':''}${fut?' fut':''}${e?' dirty':''}">
      <td class="c-day">${d}<small>${DOW[dow]}</small></td>
      <td class="c-vol"><input data-f="vol" inputmode="decimal" autocomplete="off" aria-label="MT tanggal ${d}" placeholder="MT" value="${esc(v.vol)}" ${dis}></td>${showX?`<td class="r num hint c-x" title="Angka di Excel PLN EPI (gabungan semua kontrak); diganti laporan online bila Anda mengisi">${[rows.excel.get(ds)?`<span title="Excel PLN EPI (gabungan)">${f1(+rows.excel.get(ds).volume)}</span>`:'',rows.legacy.get(ds)?`<span class="lama" title="Laporan lama tanpa nomor kontrak — akan diganti bila Anda mengisi tanggal ini">lama ${f1(+rows.legacy.get(ds).volume)}</span>`:'',...(rows.other.get(ds)||[]).map(r=>`<span title="Kontrak ${esc(r.kontrak)}">${esc(String(r.kontrak).split('/')[0])}: ${f1(+r.volume)}</span>`)].filter(Boolean).join('<br>')}</td>`:''}
      <td class="c-rit"><input data-f="rit" inputmode="numeric" autocomplete="off" aria-label="Ritase tanggal ${d}" value="${esc(v.rit)}" ${dis}></td>
      <td class="c-kend"><select data-f="kend" aria-label="Kendala tanggal ${d}" ${dis}>${kOpts.map(k=>`<option value="${k}" ${k===v.kend?'selected':''}>${esc(k==='none'?'—':CATS[k].label)}</option>`).join('')}</select></td>
      <td class="c-ket"><input data-f="ket" maxlength="500" autocomplete="off" aria-label="Keterangan tanggal ${d}" value="${esc(v.ket)}" ${dis}></td>
      <td class="c-src">${o?`<span class="src ${o.sumber==='excel'?'excel':'online'}" title="${o.sumber==='excel'?'Dari file Excel PLN EPI; bila diubah, angka Anda yang dipakai':'Laporan online'}">${o.sumber==='excel'?'Excel':'Online'}</span>`:''}</td><td class="c-more"><button type="button" class="more" aria-label="Ritase, kendala & keterangan tanggal ${d}" ${fut?'disabled':''}>${(v.rit!==''&&v.rit!=null)||v.kend!=='none'||v.ket?'•••':'＋'}</button></td></tr>`; }
  tb.innerHTML=`<thead><tr><th>Tgl</th><th class="r">MT${K?` <span class="hint">${esc(K)}</span>`:''}</th>${showX?'<th class="r" title="Excel gabungan / kontrak lain">Excel · lain</th>':''}<th class="r">Ritase</th><th>Kendala</th><th>Keterangan</th><th>Sumber</th><th class="c-more"></th></tr></thead><tbody>${html}</tbody><tfoot><tr><td>Total</td><td class="r num" id="b-tot"></td>${showX?'<td></td>':''}<td class="r num" id="b-rit"></td><td colspan="4" class="hint" id="b-days" style="font-weight:400"></td></tr></tfoot>`;
  $('#b-err').hidden=true;
  tb.querySelectorAll('tbody tr').forEach(tr=>{
    const mb=tr.querySelector('.more'); if(mb) mb.onclick=()=>tr.classList.toggle('open');
    tr.querySelectorAll('[data-f]').forEach(inp=>{
      inp.addEventListener(inp.tagName==='SELECT'?'change':'input',()=>bulkMark(tr));
      if(inp.dataset.f==='vol') inp.addEventListener('paste',ev=>{ const txt=(ev.clipboardData||window.clipboardData).getData('text'); if(!/[\n\t]/.test(txt.trim())) return; ev.preventDefault();
        const vals=txt.replace(/\r/g,'').replace(/\n+$/,'').split('\n').map(l=>l.split('\t')[0]); let r=tr, n=0;
        for(const val of vals){ while(r&&r.querySelector('[data-f=vol]').disabled) r=r.nextElementSibling; if(!r) break; r.querySelector('[data-f=vol]').value=val.trim(); bulkMark(r); n++; r=r.nextElementSibling; }
        toast(`${n} hari terisi dari tempelan`); });
      if(inp.dataset.f==='vol'||inp.dataset.f==='rit') inp.addEventListener('blur',()=>{ const n=parseNum(inp.value); if(n!=null&&!isNaN(n)){ const f=inp.dataset.f==='rit'?String(Math.round(n)):fmtIn(n); if(f!==inp.value){ inp.value=f; bulkMark(tr); } } else if(n!=null) inp.title='Bukan angka yang valid'; });
      if(inp.tagName==='INPUT') inp.addEventListener('keydown',ev=>{ if(ev.key!=='Enter'&&ev.key!=='ArrowDown'&&ev.key!=='ArrowUp') return; ev.preventDefault();
        let r=ev.key==='ArrowUp'?tr.previousElementSibling:tr.nextElementSibling; while(r&&r.querySelector(`[data-f=${inp.dataset.f}]`).disabled) r=ev.key==='ArrowUp'?r.previousElementSibling:r.nextElementSibling;
        if(r){ const x=r.querySelector(`[data-f=${inp.dataset.f}]`); x.focus(); x.select?.(); } });
    }); });
  bulkSummary();
}
function bulkVals(tr){ const g=f=>tr.querySelector(`[data-f=${f}]`).value; return {vol:g('vol').trim(),rit:g('rit').trim(),kend:g('kend'),ket:g('ket').trim()}; }
function bulkMark(tr){ const ds=tr.dataset.d, o=B.orig.get(ds), v=bulkVals(tr);
  const same=o? (parseNum(v.vol)===+o.volume && String(v.rit)===String(o.ritase??'') && v.kend===(o.kendala||'none') && v.ket===(o.ket||''))
             : (!v.vol&&!v.rit&&v.kend==='none'&&!v.ket);
  if(same) B.edits.delete(ds); else B.edits.set(ds,v);
  tr.classList.toggle('dirty',!same); tr.classList.remove('bad'); bulkSummary(); }
function bulkSummary(){
  let tot=0, rit=0, n=0; $('#tbl-bulk').querySelectorAll('tbody tr').forEach(tr=>{ const v=parseNum(tr.querySelector('[data-f=vol]').value); if(v!=null&&!isNaN(v)){ tot+=v; n++; } const r=parseNum(tr.querySelector('[data-f=rit]').value); if(r&&!isNaN(r)) rit+=r; });
  $('#b-tot').textContent=f1(tot); $('#b-rit').textContent=rit?String(Math.round(rit)):''; $('#b-days').textContent=`${n} hari terisi`;
  const k=B.edits.size; $('#b-status').textContent=S.preview?'Mode pratinjau: tabel hanya bisa dilihat':k?`${k} hari diubah, belum disimpan`:'Belum ada perubahan';
  $('#b-bar').classList.toggle('has',k>0); $('#b-save').disabled=!k||!!S.preview; $('#b-cancel').disabled=!k;
  $('#b-save').textContent=k?`Simpan ${k} perubahan`:'Simpan perubahan';
}
async function saveBulk(){
  if(S.preview||!bulkDirty()) return;
  const err=$('#b-err'); err.hidden=true; const bad=[]; const ups=[], dels=[];
  const jenis=$('#b-jenis').value;
  for(const [ds,v] of B.edits){ const o=B.orig.get(ds); const vol=parseNum(v.vol); const rit=parseNum(v.rit); const dd=dLabel(ds); let why='';
    if(vol==null){ if(!o) why='isi MT'; else if(o.sumber==='excel') why='angka dari Excel tidak bisa dikosongkan (isi 0 dan pilih kendala bila tidak ada pengiriman)'; else if(!isMgr()&&o.user_id&&o.user_id!==S.uid) why='laporan ini diinput akun lain'; else { dels.push(ds); continue; } }
    else if(isNaN(vol)||vol<0) why='MT harus angka 0 atau lebih';
    else if(vol>10000) why='MT di atas 10.000, periksa lagi';
    else if(v.rit&&(isNaN(rit)||rit<0)) why='ritase harus angka';
    else if(vol===0&&v.kend==='none') why='MT 0: pilih kendalanya';
    else if(v.kend!=='none'&&!v.ket) why='jelaskan kendala di kolom keterangan';
    if(why){ bad.push([ds,dd+': '+why]); continue; }
    ups.push({tanggal:ds,kontrak:B.k||'',volume:Math.round(vol*1000)/1000,ritase:v.rit?Math.round(rit):null,jenis:o?.jenis||jenis,kendala:v.kend,ket:v.ket||null,rencana:o?.rencana??null,sumber:'online',user_id:S.uid,updated_at:nowIso()}); }
  $('#tbl-bulk').querySelectorAll('tbody tr').forEach(tr=>tr.classList.toggle('bad',bad.some(b=>b[0]===tr.dataset.d)));
  if(bad.length){ err.innerHTML='Perbaiki dulu baris yang ditandai merah:<br>'+bad.map(b=>esc(b[1])).join('<br>'); err.hidden=false; const f=$('#tbl-bulk').querySelector(`tr[data-d="${bad[0][0]}"] input`); f?.focus(); return; }
  // Peringatan input ganda: tanggal yang punya laporan lama tanpa nomor kontrak, atau angka sama persis dengan kontrak lain
  const warn=[];
  for(const u of ups){ const lg=B.orig.legacy?.get(u.tanggal); if(lg) warn.push(`${dLabel(u.tanggal)}: laporan lama tanpa nomor kontrak ${f1(+lg.volume)} MT akan diganti ${f1(u.volume)} MT`);
    const same=(B.orig.other?.get(u.tanggal)||[]).find(r=>Math.abs(+r.volume-u.volume)<0.005&&u.volume>0); if(same) warn.push(`${dLabel(u.tanggal)}: ${f1(u.volume)} MT sama persis dengan kontrak ${String(same.kontrak).split('/')[0]} — pastikan bukan input ganda`); }
  const sig=warn.join('|');
  if(warn.length&&B.warnSig!==sig){ B.warnSig=sig; err.innerHTML='<strong>Periksa dulu sebelum menyimpan:</strong><br>'+warn.map(esc).join('<br>')+'<br>Bila sudah benar, klik <strong>Simpan</strong> sekali lagi.'; err.hidden=false; err.classList.add('warn'); return; }
  B.warnSig=''; err.classList.remove('warn');
  const btn=$('#b-save'); btn.disabled=true; btn.textContent='Menyimpan…';
  try{
    let p=bulkPartner();
    if(!p&&isMgr()&&$('#f-partner').value==='__new'){ const pa=partnerName(); if(!pa) throw new Error('Isi nama mitra baru.');
      const {data,error}=await S.sb.from('partners').insert({plant:$('#f-plant').value,name:pa,jenis}).select().single(); if(error) throw error; p=data; }
    if(!p) throw new Error('Mitra tidak ditemukan.');
    if(ups.length){ const {error}=await S.sb.from('realisasi').upsert(ups.map(r=>({...r,partner_id:p.id})),{onConflict:'partner_id,tanggal,kontrak'}); if(error) throw error; }
    if(dels.length){ const {error}=await S.sb.from('realisasi').delete().eq('partner_id',p.id).eq('sumber','online').eq('kontrak',B.k||'').in('tanggal',dels); if(error) throw error; }
    B.edits.clear(); B.key='';
    toast(`${ups.length} laporan tersimpan${dels.length?`, ${dels.length} dihapus`:''}`);
    await reload(); if($('#f-partner').value==='__new'){ fillPartners(p.name); } renderBulk(true);
  }catch(e){ err.textContent=errMsg(e); err.hidden=false; bulkSummary(); }
}

function bacaAngka(i){ const o=i.parentElement.querySelector('.read'); const el=o||Object.assign(document.createElement('span'),{className:'hint read'}); if(!o) i.after(el);
  const n=parseNum(i.value); el.textContent=n==null?'':isNaN(n)?'Bukan angka yang valid':`Terbaca: ${fmtID(n)} MT`; el.classList.toggle('bad',n!=null&&isNaN(n)); }
/* ---------- input form (both roles) ---------- */
function formScope(){
  if(isMgr()){
    return {plants:S.M.plants.map(p=>p.name), partnersOf:pl=>{const P=S.M.pm.get(pl); return P?P.plist.filter(x=>x.status!=='nonaktif'||x.ytd>0).map(x=>x.name):[];}, allowNew:true,
      typeOf:(pl,pa)=>S.pByKey.get(pl+'|'+pa)?.jenis||''};
  }
  const c=mitraCtx(); if(!c) return {plants:[],partnersOf:()=>[],allowNew:false,typeOf:()=>''};
  return {plants:c.plants, partnersOf:pl=>c.partners.filter(p=>p.plant===pl).map(p=>p.name), allowNew:false, typeOf:(pl,pa)=>c.partners.find(p=>p.plant===pl&&p.name===pa)?.jenis||''};
}
function initForm(){
  const sc=formScope();
  $('#f-plant').innerHTML=sc.plants.map(p=>`<option>${esc(p)}</option>`).join('');
  $('#f-plant').disabled=sc.plants.length<=1;
  $('#f-kendala').innerHTML=['none',...CAT_ORDER].map(k=>`<option value="${k}">${esc(CATS[k].label)}</option>`).join('');
  let saved={}; try{saved=JSON.parse(localStorage.getItem('rmk.form')||'{}');}catch(e){}
  const mp=!isMgr()&&S.mp?String(S.mp).split('|'):null;
  $('#f-plant').value=mp&&sc.plants.includes(mp[0])?mp[0]:sc.plants.includes(saved.plant)?saved.plant:(isMgr()&&S.M?curPlant().name:sc.plants[0]||'');
  fillPartners(mp&&mp[0]===$('#f-plant').value?mp[1]:saved.partner);
  const t=todayLocal(); $('#f-date').value=t>YEAR_END?YEAR_END:t; $('#f-date').max=t<YEAR_END?t:YEAR_END;
  const guard=(el,fn)=>{ el.dataset.prev=el.value; el.onfocus=()=>{el.dataset.prev=el.value;}; el.onchange=()=>{ if(bulkDirty()){ el.value=el.dataset.prev; toast('Simpan atau batalkan perubahan di tabel dulu'); return; } el.dataset.prev=el.value; fn(); }; };
  guard($('#f-plant'),()=>{fillPartners();onFormKey();});
  guard($('#f-partner'),()=>{ $('#wrap-new').hidden=$('#f-partner').value!=='__new'; setJenis(); onFormKey(); });
  guard($('#f-kontrak'),()=>{ const p=curPartnerObj(); try{ localStorage.setItem('rmk.k.'+(p?.id||''),$('#f-kontrak').value); }catch(e){} onFormKey(); });
  $('#f-date').onchange=onFormKey;
  $('#entry-form').onsubmit=submitEntry;
  ['#f-vol','#f-rencana'].forEach(id=>{ const i=$(id); i.oninput=()=>bacaAngka(i); i.onblur=()=>{ const n=parseNum(i.value); if(n!=null&&!isNaN(n)) i.value=fmtIn(n); bacaAngka(i); }; });
  $('#in-title').textContent=isMgr()?'Input laporan harian (atas nama mitra)':'Laporan harian pasokan';
  $('#chk-panel').hidden=!isMgr();
  const g=$('#input-gate');
  if(S.preview){ g.textContent='Mode pratinjau: formulir ini tampil seperti di akun mitra, tetapi tidak bisa disimpan.'; g.hidden=false; } else g.hidden=true;
  $('#f-submit').disabled=!!S.preview;
  initBulk();
  onFormKey();
}
function fillPartners(sel){
  const sc=formScope(); const pl=$('#f-plant').value; const cur=sel||$('#f-partner').value; const list=sc.partnersOf(pl);
  $('#f-partner').innerHTML=list.map(n=>`<option>${esc(n)}</option>`).join('')+(sc.allowNew?'<option value="__new">+ Mitra baru…</option>':'');
  if(list.includes(cur)) $('#f-partner').value=cur;
  $('#f-partner').disabled=!sc.allowNew&&list.length<=1;
  $('#wrap-new').hidden=$('#f-partner').value!=='__new'; setJenis();
}
function setJenis(){ const t=(formScope().typeOf($('#f-plant').value,$('#f-partner').value)||'').split('/')[0]; if(t) $('#f-jenis').value=['CS','WC','SD','PTK'].includes(t)?t:'Lain'; }
function partnerName(){ return $('#f-partner').value==='__new' ? $('#f-partner-new').value.trim().replace(/\|/g,'/').replace(/\s+/g,' ') : $('#f-partner').value; }
function findEntry(pl,pa,d,k=curK()){
  if(isMgr()){ const p=S.pByKey.get(pl+'|'+pa); return p?S.entries.get(p.id+'-'+d+'-'+k)||null:null; }
  const c=mitraCtx(); const o=c?.series.get(pl+'|'+pa)?.get(d); return o&&o.src==='online'?o.byK.get(k)||null:null;
}
/* ---------- nomor kontrak per mitra ---------- */
const kontrakOf=p=>p?[...new Set([...(p.kontrak||[]),...(p.kontrak_tambahan||[])].map(x=>String(x).trim()).filter(Boolean))]:[];
function curPartnerObj(){ const pl=$('#f-plant').value, pa=partnerName(); if(!pa||$('#f-partner').value==='__new') return null;
  return isMgr()?S.pByKey.get(pl+'|'+pa)||null:mitraCtx()?.partners.find(x=>x.plant===pl&&x.name===pa)||null; }
const curK=()=>{ const w=$('#wrap-kontrak'); return w&&!w.hidden?$('#f-kontrak').value:''; };
function fillKontrak(){ const p=curPartnerObj(); const ks=kontrakOf(p); const sel=$('#f-kontrak'); const cur=sel.value;
  const lama=p&&ks.length&&((isMgr()||S.preview)?S.rows:S.my.rows||[]).some(r=>r.partner_id===p.id&&r.sumber==='online'&&!(r.kontrak||''));
  sel.innerHTML=ks.map(k=>`<option value="${esc(k)}">${esc(k)}</option>`).join('')+(lama?'<option value="">Laporan lama (tanpa nomor kontrak)</option>':'');
  if(ks.includes(cur)||(lama&&cur===''&&sel.dataset.pid===String(p?.id))) sel.value=cur; else { let keep=''; try{ keep=localStorage.getItem('rmk.k.'+(p?.id||''))||''; }catch(e){} if(ks.includes(keep)) sel.value=keep; }
  $('#wrap-kontrak').hidden=!ks.length; sel.dataset.prev=sel.value; sel.dataset.pid=String(p?.id||'');
  const pend=(isMgr()?S.kb:S.my.kb||[]).filter(x=>x.partner_id===p?.id&&x.status==='menunggu');
  $('#kontrak-hint').textContent=ks.length>1?'Pilih kontrak yang dilaporkan; volume tiap kontrak dicatat terpisah.':pend.length?`Kontrak ${pend.map(x=>x.nomor).join(', ')} menunggu persetujuan.`:'';
}
function onFormKey(){
  const pl=$('#f-plant').value, pa=partnerName(), d=$('#f-date').value;
  try{localStorage.setItem('rmk.form',JSON.stringify({plant:pl,partner:$('#f-partner').value}));}catch(e){}
  fillKontrak();
  const ex=pa&&d?findEntry(pl,pa,d):null;
  if(ex){ $('#f-vol').value=fmtIn(ex.volume); $('#f-rit').value=ex.ritase??''; $('#f-kendala').value=ex.kendala||'none'; $('#f-ket').value=ex.ket||''; $('#f-rencana').value=fmtIn(ex.rencana); if(ex.jenis)$('#f-jenis').value=ex.jenis;
    $('#f-exist').textContent='Sudah ada laporan untuk tanggal ini. Simpan untuk memperbarui.'; $('#f-submit').textContent='Perbarui laporan'; }
  else { ['#f-vol','#f-rit','#f-ket','#f-rencana'].forEach(s=>$(s).value=''); $('#f-kendala').value='none';
    let k=null; if(isMgr()) k=S.M.daily.get(pl+'|'+pa+'|'+d); else { const o=mitraCtx()?.series.get(pl+'|'+pa)?.get(d); if(o) k={v:o.v,src:o.src}; }
    $('#f-exist').textContent=k&&k.src==='excel'?`Tercatat PLN EPI (Excel${curK()?', gabungan semua kontrak':''}): ${f1(k.v)} MT. Laporan Anda akan menggantikannya.`:k&&k.src!=='excel'&&k.v>0?`Kontrak lain sudah dilaporkan hari ini: ${f1(k.v)} MT.`:''; $('#f-submit').textContent='Simpan laporan'; }
  renderInputSide();
  renderBulk();
}
async function submitEntry(ev){
  ev.preventDefault(); const err=$('#f-err'); err.hidden=true;
  if(S.preview) return;
  const pl=$('#f-plant').value, pa=partnerName(), d=$('#f-date').value, vol=parseNum($('#f-vol').value);
  const kend=$('#f-kendala').value, ket=$('#f-ket').value.trim();
  const fail=m=>{err.textContent=m;err.hidden=false;};
  if(!pa) return fail('Isi nama mitra.');
  if(!d) return fail('Pilih tanggal pengiriman.');
  if(d>todayLocal()) return fail('Tanggal tidak boleh melewati hari ini.');
  if(!isFinite(vol)||vol<0) return fail('Isi realisasi dalam MT (angka 0 atau lebih). Isi 0 bila tidak ada pengiriman.');
  if(vol>10000) return fail('Volume di atas 10.000 MT per hari. Periksa kembali angkanya.');
  if(kend!=='none' && !ket) return fail('Jelaskan kendalanya di kolom keterangan.');
  if(vol===0 && kend==='none') return fail('Volume 0: pilih kendala yang menyebabkan tidak ada pengiriman.');
  const num=v=>{ const n=parseNum(v); return n==null||isNaN(n)?null:n; };
  if($('#f-rit').value.trim()&&isNaN(parseNum($('#f-rit').value))) return fail('Ritase harus angka.');
  if($('#f-rencana').value.trim()&&isNaN(parseNum($('#f-rencana').value))) return fail('Rencana kirim harus angka.');
  { const po=curPartnerObj(); const K=curK();
    if(po&&!K&&kontrakOf(po).length) return fail('Pilih nomor kontrak dulu. Laporan lama tanpa nomor kontrak hanya bisa dilihat; isi ulang per kontrak dan laporan lama otomatis diganti.');
    if(po&&K){ const R=bulkRows(po.id,K); const w=[]; const lg=R.legacy.get(d); if(lg) w.push(`Laporan lama tanpa nomor kontrak ${f1(+lg.volume)} MT di tanggal ini akan diganti.`);
      const same=(R.other.get(d)||[]).find(r=>Math.abs(+r.volume-vol)<0.005&&vol>0); if(same) w.push(`Angka ${f1(vol)} MT sama persis dengan kontrak ${String(same.kontrak).split('/')[0]} di tanggal ini — pastikan bukan input ganda.`);
      const sig=d+'|'+K+'|'+vol+'|'+w.join('|');
      if(w.length&&S.fWarn!==sig){ S.fWarn=sig; return fail(w.join(' ')+' Klik Simpan sekali lagi bila sudah benar.'); } S.fWarn=''; } }
  const btn=$('#f-submit'); btn.disabled=true;
  try{
    let p;
    if(isMgr()){ p=S.pByKey.get(pl+'|'+pa);
      if(!p){ const {data,error}=await S.sb.from('partners').insert({plant:pl,name:pa,jenis:$('#f-jenis').value}).select().single(); if(error) throw error; p=data; } }
    else p=mitraCtx()?.partners.find(x=>x.plant===pl&&x.name===pa);
    if(!p) throw new Error('Mitra tidak ditemukan.');
    const row={partner_id:p.id,tanggal:d,volume:Math.round(vol*1000)/1000,ritase:num($('#f-rit').value),jenis:$('#f-jenis').value,kendala:kend,ket:ket||null,rencana:num($('#f-rencana').value),sumber:'online',user_id:S.uid,updated_at:nowIso()};
    row.kontrak=curK();
    const {error}=await S.sb.from('realisasi').upsert(row,{onConflict:'partner_id,tanggal,kontrak'}); if(error) throw error;
    toast('Laporan tersimpan'); await reload();
    if($('#f-partner').value==='__new') fillPartners(pa);
    onFormKey();
  }catch(e){ fail(errMsg(e)); }
  finally{ btn.disabled=!!S.preview; }
}
function renderInputSide(){
  const pl=$('#f-plant').value, d=$('#f-date').value, pa=partnerName();
  if(isMgr() && S.M){
    const P=S.M.pm.get(pl); if(P){
      $('#chk-title').textContent='Status laporan '+pl; $('#chk-sub').textContent=d?dLong(d):'';
      const act=P.plist.filter(x=>x.since<=30||x.isNew);
      $('#checklist').innerHTML=act.length?act.map(x=>{ const k=S.M.daily.get(pl+'|'+x.name+'|'+d); const pid=S.pByKey.get(pl+'|'+x.name)?.id; const e=[...S.entries.values()].find(z=>z.pid===pid&&z.date===d&&z.kendala&&z.kendala!=='none');
        return `<div><span>${esc(x.name)}</span>${k?`<span class="yes num">${f1(k.v)} MT · ${k.src==='mitra'?'online':'Excel'}${e&&e.kendala&&e.kendala!=='none'?' · '+esc(CATS[e.kendala]?.label):''}</span>`:'<span class="no">Belum lapor</span>'}</div>`; }).join(''):'<p class="empty">Belum ada mitra aktif.</p>';
    }
  }
  let hist=[];
  if(isMgr()) hist=[...S.entries.values()].filter(e=>e.plant===pl&&e.partner===pa);
  else { const c=mitraCtx(); const s=c?.series.get(pl+'|'+pa); if(s) for(const o of s.values()) if(o.src==='online') hist.push(...o.byK.values()); }
  hist.sort((a,b)=>b.date.localeCompare(a.date)||(a.kontrak||'').localeCompare(b.kontrak||'')); hist=hist.slice(0,15);
  $('#hist-sub').textContent=pa?(pa+(formScope().plants.length>1?' · PLTU '+pl:'')):'';
  $('#tbl-history').innerHTML=hist.length?`<thead><tr><th>Tanggal</th><th class="r">MT</th><th>Kendala</th>${isMgr()?'<th>Oleh</th>':''}<th></th></tr></thead><tbody>${hist.map(e=>`<tr><td class="num">${dLabel(e.date)}${e.kontrak?`<br><span class="mono hint">${esc(e.kontrak)}</span>`:''}</td><td class="r num">${f1(e.volume)}</td><td>${e.kendala&&e.kendala!=='none'?`<span class="chip">${esc(CATS[e.kendala]?.label)}</span>`:'—'}</td>${isMgr()?`<td><span data-uid="${esc(e.uid||'')}" data-pel="${esc(e.pel||'')}" class="hint">—</span></td>`:''}<td class="r" style="white-space:nowrap">${S.preview?'':`<button class="btn ghost sm" data-edit="${esc(e.date)}" data-k="${esc(e.kontrak||'')}" type="button">Ubah</button> ${isMgr()||e.uid===S.uid?`<button class="btn danger sm" data-del="${esc(e.date)}" data-pid="${esc(e.pid)}" data-k="${esc(e.kontrak||'')}" type="button">Hapus</button>`:''}`}</td></tr>`).join('')}</tbody>`:'<tbody><tr><td class="empty">Belum ada laporan online untuk mitra ini.</td></tr></tbody>';
  $('#tbl-history').querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{ if(b.dataset.k&&!$('#wrap-kontrak').hidden) $('#f-kontrak').value=b.dataset.k; $('#f-date').value=b.dataset.edit;onFormKey();$('#f-vol').focus();});
  $('#tbl-history').querySelectorAll('[data-del]').forEach(b=>b.onclick=async()=>{
    if(b.dataset.armed!=='1'){b.dataset.armed='1';b.textContent='Yakin hapus?';setTimeout(()=>{if(b.isConnected){b.dataset.armed='';b.textContent='Hapus';}},4000);return;}
    const {error}=await S.sb.from('realisasi').delete().eq('partner_id',+b.dataset.pid).eq('tanggal',b.dataset.del).eq('kontrak',b.dataset.k||'');
    if(error) toast(errMsg(error)); else { toast('Laporan dihapus'); await reload(); onFormKey(); } });
  resolveNames($('#tbl-history'));
}
function nameOf(uid,pel){ if(!uid) return pel?pel+' (akun dihapus)':'—'; if(uid===S.uid) return 'Anda'; const p=S.profiles.find(x=>x.id===uid); return p?(p.username||p.nama||'Pengguna'):'Pengguna'; }
function resolveNames(root){ root.querySelectorAll('span[data-uid]').forEach(e=>{ e.textContent=nameOf(e.dataset.uid,e.dataset.pel); }); }

/* ---------- manager: kendala ---------- */
function initKendalaFilters(){
  $('#flt-plant').innerHTML='<option value="">Semua PLTU</option>'+S.M.plants.map(p=>`<option>${esc(p.name)}</option>`).join('');
  $('#flt-cat').innerHTML='<option value="">Semua kategori</option>'+[...CAT_ORDER].map(k=>`<option value="${k}">${esc(CATS[k].label)}</option>`).join('');
  ['#flt-plant','#flt-status','#flt-cat'].forEach(s=>$(s).onchange=renderKendala);
  const L=$('#issue-list');
  L.addEventListener('focusout',()=>setTimeout(()=>{ if(!L.contains(document.activeElement) && S.deferIssues){S.deferIssues=false;renderKendala();} },0));
}
const ST_L={open:'Belum ditangani',proses:'Dalam penanganan',selesai:'Selesai'};
function renderKendala(){
  const L=$('#issue-list');
  if(L.contains(document.activeElement) && ['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)){ S.deferIssues=true; return; }
  const M=S.M, fp=$('#flt-plant').value, fs=$('#flt-status').value, fc=$('#flt-cat').value;
  const open=[...L.querySelectorAll('details[open]')].map(d=>d.dataset.id);
  let list=M.issues.filter(i=>(!fp||i.plant===fp)&&(!fc||i.cat===fc));
  const so={open:0,proses:1,selesai:2}, sv={critical:0,warning:1,info:2};
  list.sort((a,b)=>b.end.localeCompare(a.end)||sv[a.sev]-sv[b.sev]);
  $('#issue-count').textContent=`${list.length} catatan kendala · sebagai informasi, tidak wajib ditindaklanjuti`;
  L.innerHTML=list.length?list.map(i=>{
    const fid=slug(i.id), fu=S.followups.get(fid)||{}, st=fu.status||'open';
    const acts=i.act&&i.act.length?i.act:(CATS[i.cat]?.act||[]);
    const when=i.end!==i.date?`${dLabel(i.date)} – ${dLabel(i.end)}`:dLabel(i.date);
    const ada=fu.tindak||fu.pesan;
    return `<article class="issue"><div class="issue-h">${ada?'<span class="pill info">Ada catatan EPI</span>':''}<strong>${esc(i.plant)}${i.partner?' · '+esc(i.partner):''}</strong><span class="chip">${esc(CATS[i.cat]?.label||i.cat)}</span><span class="when">${esc(i.src)} · ${when}</span></div>
      ${i.title?`<p><strong>${esc(i.title)}</strong></p>`:''}<p style="color:var(--ink-2)">${esc(i.text)}${i.days>1?` <span class="hint">(${i.days} hari)</span>`:''}</p>
      ${fu.pesan?`<div class="fu-view"><strong>Pesan ke mitra:</strong> ${esc(fu.pesan)}</div>`:''}
      <details data-id="${esc(i.id)}" ${open.includes(i.id)?'open':''}><summary>Rekomendasi mitigasi &amp; catatan EPI (opsional)</summary>
        ${acts.length?`<ul>${acts.map(a=>`<li>${esc(a)}</li>`).join('')}</ul>`:''}
        <div class="fu" data-fid="${esc(fid)}" style="margin-top:10px">
            <input data-k="pic" placeholder="PIC & tenggat, mis. Febri · 15 Nov" maxlength="80" value="${esc(fu.pic||'')}">
            <textarea data-k="tindak" style="grid-column:1/-1" maxlength="600" placeholder="Tindak lanjut internal (hanya tim PLN EPI)">${esc(fu.tindak||'')}</textarea>
            ${i.partner?`<textarea data-k="pesan" style="grid-column:1/-1" maxlength="400" placeholder="Pesan untuk ${esc(i.partner)} (tampil di halaman mitra)">${esc(fu.pesan||'')}</textarea>`:''}
            <div class="row" style="grid-column:1/-1"><button class="btn sm" type="button" data-save>Simpan</button></div></div>
      </details></article>`;
  }).join(''):'<p class="empty">Tidak ada kendala untuk filter ini.</p>';
  L.querySelectorAll('.fu').forEach(f=>{
    const fu=S.followups.get(f.dataset.fid)||{};
    f.querySelector('[data-save]').onclick=async()=>{
      const g=k=>f.querySelector(`[data-k=${k}]`)?.value.trim()||'';
      const I=list.find(x=>slug(x.id)===f.dataset.fid); if(!I) return;
      const row={issue_id:f.dataset.fid,status:(S.followups.get(f.dataset.fid)||{}).status||'open',pic:g('pic')||null,tindak:g('tindak')||null,pesan:g('pesan')||null,judul:I.title||null,teks:I.text||null,kategori:I.cat,plant:I.plant,
        partner_id:I.partner?(S.pByKey.get(I.plant+'|'+I.partner)?.id||null):null,tanggal:I.date||null,tanggal_akhir:I.end||null,updated_by:S.uid,updated_at:nowIso()};
      const {error}=await S.sb.from('tindak_lanjut').upsert(row,{onConflict:'issue_id'});
      if(error){ toast(errMsg(error)); return; }
      S.followups.set(row.issue_id,row); toast('Tindak lanjut tersimpan'); S.deferIssues=false; document.activeElement?.blur(); renderKendala(); };
  });
  const cnt={}; M.issues.filter(i=>!fp||i.plant===fp).forEach(i=>{cnt[i.cat]=(cnt[i.cat]||0)+(i.days||1);});
  const ks=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a]); const mx=Math.max(1,...Object.values(cnt));
  $('#catbars').innerHTML=ks.length?ks.map(k=>`<button type="button" class="cb-row" data-cat="${esc(k)}" title="Klik untuk rincian kendala ${esc(CATS[k]?.label||k)}"><span>${esc(CATS[k]?.label||k)}</span><i style="width:${cnt[k]/mx*100}%"></i><span class="num r">${cnt[k]} ›</span></button>`).join('')+'<p class="hint" style="margin:6px 0 0">Satuan: hari kejadian · klik kategori untuk rincian</p>':'<p class="empty">Belum ada data.</p>';
  $('#catbars').querySelectorAll('[data-cat]').forEach(b=>b.onclick=()=>openKendalaCat(b.dataset.cat,fp));
}
/* ---------- rincian satu kategori kendala ---------- */
function openKendalaCat(cat,fp){
  const M=S.M, dlg=$('#dlg-kd'); const lab=CATS[cat]?.label||cat;
  const all=M.issues.filter(i=>i.cat===cat&&(!fp||i.plant===fp));
  const hari=i=>i.days||1, sum=a=>a.reduce((x,i)=>x+hari(i),0);
  const tot=sum(all); const st={open:0,proses:0,selesai:0}; all.forEach(i=>st[fuStatus(i)]++);
  const grp=(key)=>{ const m=new Map(); for(const i of all){ const k=key(i); if(k==null) continue; m.set(k,(m.get(k)||0)+hari(i)); } return [...m.entries()].sort((a,b)=>b[1]-a[1]); };
  const byP=grp(i=>i.plant), byM=grp(i=>i.partner?i.partner+' · '+i.plant:null), bySrc=grp(i=>i.src||'—');
  const mon=new Array(12).fill(0); for(const i of all){ const d0=D(i.date), d1=D(i.end||i.date); for(let t=d0;t<=d1;t+=864e5){ const mi=new Date(t).getUTCMonth(); if(new Date(t).getUTCFullYear()===2026) mon[mi]++; } }
  const ms=[]; for(let i=0;i<=M.curM;i++) ms.push(i); const mmx=Math.max(1,...ms.map(i=>mon[i]));
  const bars=(rows,max)=>rows.length?rows.map(([k,v])=>`<div class="kd-b"><span title="${esc(k)}">${esc(k)}</span><i style="width:${v/(max||1)*100}%"></i><b class="num">${v}</b><small>${pct(v/(tot||1))}</small></div>`).join(''):'<p class="empty">—</p>';
  const latest=all.slice().sort((a,b)=>(b.end||b.date).localeCompare(a.end||a.date)).slice(0,40);
  const acts=CATS[cat]?.act||[];
  $('#kd-title').textContent='Kendala: '+lab;
  $('#kd-sub').textContent=`${fp?'PLTU '+fp:'Semua PLTU'} · ${all.length} catatan kendala · ${tot} hari kejadian`;
  $('#kd-body').innerHTML=`
    <div class="lj-kpi kd-kpi"><div><span class="eyebrow">Hari kejadian</span><b>${tot}</b><small>${all.length} catatan</small></div>
      <div><span class="eyebrow">PLTU terdampak</span><b>${byP.length}</b><small>${byP[0]?'terbanyak '+esc(byP[0][0]):''}</small></div>
      <div><span class="eyebrow">Mitra terdampak</span><b>${byM.length}</b><small>${byM[0]?'terbanyak '+esc(byM[0][0].split(' · ')[0]):''}</small></div>
      <div><span class="eyebrow">Rata-rata durasi</span><b>${all.length?f1(tot/all.length):'–'}</b><small>hari per catatan</small></div></div>
    <h3>Tren per bulan <span class="hint">(hari kejadian)</span></h3>
    <div class="pr-bars kd-mon">${ms.map(i=>`<div class="pr-b${i===M.curM?' cur':''}" title="${MONTHS_L[i]}: ${mon[i]} hari"><span class="v">${mon[i]||''}</span><i style="height:${mon[i]/mmx*100}%;background:var(--crit)"></i><span class="l">${MONTHS[i]}</span></div>`).join('')}</div>
    <div class="kd-2"><div><h3>Per PLTU</h3>${bars(byP,byP[0]?.[1])}</div><div><h3>Per mitra</h3>${bars(byM.slice(0,12),byM[0]?.[1])}${byM.length>12?`<p class="hint">+${byM.length-12} mitra lainnya</p>`:''}${!byM.length?'<p class="hint">Kendala tingkat PLTU (tidak terkait mitra tertentu).</p>':''}</div></div>
    <div class="kd-2"><div><h3>Sumber catatan</h3>${bars(bySrc,bySrc[0]?.[1])}</div><div><h3>Rekomendasi mitigasi umum</h3>${acts.length?`<ul class="kd-act">${acts.map(a=>`<li>${esc(a)}</li>`).join('')}</ul>`:'<p class="hint">—</p>'}</div></div>
    <h3>Catatan terbaru</h3>
    <div class="tbl-wrap"><table class="kd-t"><thead><tr><th>Tanggal</th><th>PLTU · mitra</th><th>Keterangan</th></tr></thead><tbody>${latest.map(i=>{ const s2=fuStatus(i); const w=i.end&&i.end!==i.date?`${dLabel(i.date)} – ${dLabel(i.end)}`:dLabel(i.date);
      return `<tr><td class="num" style="white-space:nowrap">${w}${hari(i)>1?`<br><span class="hint">${hari(i)} hari</span>`:''}</td><td><strong>${esc(i.plant)}</strong>${i.partner?`<br><a class="mlink" data-mitra="${esc(i.partner)}" href="#">${esc(i.partner)}</a>`:''}</td><td>${i.title?`<b>${esc(i.title)}</b><br>`:''}<span style="color:var(--ink-2)">${esc(i.text||'')}</span><br><span class="hint">${esc(i.src||'')}</span></td></tr>`; }).join('')}</tbody></table></div>
    ${all.length>latest.length?`<p class="hint">Menampilkan ${latest.length} dari ${all.length} catatan.</p>`:''}`;
  $('#kd-filter').onclick=()=>{ dlg.close(); $('#flt-cat').value=cat; $('#flt-cat').dispatchEvent(new Event('change')); renderKendala(); $('#issue-list').scrollIntoView({behavior:'smooth',block:'start'}); };
  $('#kd-close').onclick=()=>dlg.close();
  if(!dlg.dataset.bd){ dlg.dataset.bd='1'; dlg.addEventListener('click',e=>{ if(e.target===dlg) dlg.close(); }); }
  if(!dlg.open) dlg.showModal(); $('#kd-body').scrollTop=0;
}
function badges(){
  if(S.role!=='manager'||!S.M) return;
  const nOpen=0;
  const nReq=S.req.filter(r=>r.status==='menunggu').length;
  const set=(v,n)=>{const b=document.querySelector(`nav a[data-v="${v}"] .badge`); if(b){b.hidden=!n;b.textContent=n;}};
  set('kendala',nOpen); set('akses',nReq);
}

/* ---------- manager: akses ---------- */
function comp14(uid){
  const t=todayLocal(); const days=new Set([...S.entries.values()].filter(e=>e.uid===uid).map(e=>e.date));
  let n=0; for(let i=1;i<=14;i++) if(days.has(addDays(t,-i))) n++;
  let last=null; for(const d of days) if(!last||d>last) last=d; return {n,last};
}
const profOf=uid=>S.profiles.find(p=>p.id===uid)||{};
const pr0=profOf;
async function ensurePartner(plant,name){
  let p=S.pByKey.get(plant+'|'+name); if(p) return p;
  const {data,error}=await S.sb.from('partners').insert({plant,name}).select().single(); if(error) throw error; return data;
}
/* ---------- manager: sinkron Excel Online ---------- */
const jam=t=>{ const d=new Date(t); return d.toLocaleDateString('id-ID',{day:'numeric',month:'short'})+' '+d.toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'}); };
function syncLabel(){ const l=S.sync?.log?.find(x=>x.status==='berhasil'); return l?' · Excel '+jam(l.waktu):''; }
function renderSync(){
  const y=S.sync||{ready:false,log:[]};
  $('#sync-setup').hidden=y.ready; $('#sync-form').hidden=!y.ready;
  const inp=$('#s-url'); if(document.activeElement!==inp) inp.value=y.url||'';
  const ok=y.log.find(x=>x.status==='berhasil');
  $('#sync-sub').textContent=!y.url?'Belum ada link':ok?'Terakhir berhasil '+jam(ok.waktu):'Belum pernah berhasil';
  $('#tbl-sync').innerHTML=y.log.length?`<thead><tr><th>Waktu</th><th>Status</th><th>Keterangan</th></tr></thead><tbody>${y.log.map(l=>`<tr><td class="num" style="white-space:nowrap">${jam(l.waktu)}</td><td><span class="pill ${l.status==='berhasil'?'good':l.status==='gagal'?'critical':'info'}">${esc(l.status)}</span></td><td style="font-size:12px;color:var(--ink-2)">${esc(l.pesan||'')}</td></tr>`).join('')}</tbody>`:'<tbody><tr><td class="empty">Belum ada riwayat sinkron.</td></tr></tbody>';
  $('#sync-form').onsubmit=async ev=>{ ev.preventDefault(); const e=$('#s-err'); e.hidden=true; const v=inp.value.trim();
    if(v&&!/^https:\/\/([a-z0-9-]+\.)*(sharepoint\.com|1drv\.ms|onedrive\.live\.com|live\.com)\//i.test(v)){ e.textContent='Gunakan link berbagi OneDrive atau SharePoint (diawali https://).'; e.hidden=false; return; }
    const {error}=await S.sb.from('pengaturan').upsert({kunci:'excel_url',nilai:v,updated_at:nowIso()}); if(error){ e.textContent=errMsg(error); e.hidden=false; return; }
    toast('Link tersimpan'); await reload(); };
  $('#s-run').onclick=async()=>{ const b=$('#s-run'); b.disabled=true; b.textContent='Menyinkronkan…';
    try{ const {data,error}=await S.sb.functions.invoke('sinkron-excel',{body:{}}); if(error) throw error; toast(data?.ok?'Sinkron selesai':'Sinkron gagal, lihat riwayat'); }
    catch(e){ toast('Fungsi sinkron belum terpasang atau tidak bisa dihubungi'); }
    finally{ b.disabled=false; b.textContent='Sinkron sekarang'; await reload(); } };
}
function renderAkses(){
  renderSync();
  renderInduk();
  renderKontrakBaru(); try{ renderKontrakRevisi(); }catch(e){ console.error(e); }
  const M=S.M;
  const reqs=S.req.filter(r=>r.status!=='disetujui').sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at)));
  $('#req-count').textContent=reqs.filter(r=>r.status==='menunggu').length+' menunggu';
  $('#tbl-req').innerHTML=reqs.length?`<thead><tr><th>Akun</th><th>PIC / kontak</th><th>Diminta</th><th>Setujui sebagai</th><th></th></tr></thead><tbody>${reqs.map(r=>{
      const uid=r.user_id, pr=profOf(uid);
      const acct=`<td><strong>${esc(pr.username||'—')}</strong><br><span class="hint">${r.created_at?dLong(String(r.created_at).slice(0,10)):''}</span></td><td>${esc(r.pic||'-')}<br><span class="mono">${esc(r.hp||'')}</span></td>`;
      if(r.staf) return `<tr class="acc-row" data-uid="${esc(uid)}">${acct}<td><strong>Akses staf / admin</strong><br><span class="hint">Melihat & mengelola semua data</span>${r.status==='ditolak'?'<br><span class="pill kritis">Ditolak</span>':''}</td><td><span class="hint">Hanya untuk staf PLN EPI</span></td><td style="white-space:nowrap"><button class="btn sm" data-ok type="button">Jadikan staf</button> <button class="btn danger sm" data-no type="button">${r.status==='ditolak'?'Hapus':'Tolak'}</button>${pr.role==='pending'?' <button class="btn danger sm" data-delacc type="button">Hapus akun</button>':''}</td></tr>`;
      const cands=reqCands(r,uid);
      const have=[...new Set(S.akses.filter(a=>a.user_id===uid).map(a=>S.pById.get(a.partner_id)?.plant).filter(Boolean))];
      return `<tr class="acc-row" data-uid="${esc(uid)}">${acct}
        <td><strong>${esc(r.partner_name||'-')}</strong>${r.baru?' <span class="chip">baru</span>':''}${pr.role==='mitra'?' <span class="chip">PLTU tambahan</span>':''}${r.kontrak?`<br><span class="hint">Kontrak: <span class="mono">${esc(r.kontrak)}</span></span>`:''}${r.jenis?.length?`<br><span class="hint">Jenis: ${esc(r.jenis.map(j=>JENIS_L[j]||j).join(', '))}</span>`:''}<br><span class="hint">Minta ${cands.filter(c=>c.asked).length} PLTU: ${esc(cands.filter(c=>c.asked).map(c=>c.plant).join(', ')||'-')}${have.length?' · sudah memasok '+esc(have.join(', ')):''}</span>${r.status==='ditolak'?`<br><span class="pill kritis">Ditolak</span>`:''}</td>
        <td><div class="appr">${cands.map((c,i)=>{ const P=M.pm.get(c.plant); const ns=P?P.plist.map(x=>x.name):[];
            return `<div class="appr-row" data-i="${i}"><label><input type="checkbox" data-k="on" ${c.asked?'checked':''} style="width:auto"> <strong>${esc(c.plant)}</strong></label><select data-k="pa" aria-label="Nama mitra di PLTU ${esc(c.plant)}">${ns.map(n=>`<option ${n===c.match?'selected':''}>${esc(n)}</option>`).join('')}<option value="__new" ${c.match?'':'selected'}>+ Baru: ${esc(r.partner_name||'')}</option></select>${c.via?`<span class="via ${c.via}" title="${esc(c.hit?'Nomor kontrak '+c.hit:VIA[c.via])}">${esc(VIA[c.via])}</span>`:'<span class="via none">tidak ditemukan</span>'}${r.kontrak_pltu?.[c.plant]?`<span class="appr-k">Kontrak diisi mitra: <span class="mono">${esc(r.kontrak_pltu[c.plant].join(', '))}</span></span>`:''}</div>`;}).join('')}</div>
          <span class="hint">Centang PLTU yang disetujui; nama di kanan adalah kolom mitra di Excel PLTU tersebut.</span></td>
        <td style="white-space:nowrap"><button class="btn sm" data-ok type="button">Setujui</button> <button class="btn danger sm" data-no type="button">${r.status==='ditolak'?'Hapus':'Tolak'}</button>${pr.role==='pending'?' <button class="btn danger sm" data-delacc type="button">Hapus akun</button>':''}</td></tr>`;}).join('')}</tbody>`
    :'<tbody><tr><td class="empty">Belum ada permintaan. Mitra yang mendaftar akun di situs ini akan muncul di sini.</td></tr></tbody>';
  const orphans=S.profiles.filter(p=>p.role==='pending'&&!S.req.some(r=>r.user_id===p.id));
  $('#orphan-wrap').hidden=!orphans.length;
  $('#tbl-orphan').innerHTML=orphans.length?`<thead><tr><th>Nama pengguna</th><th>PIC / kontak</th><th>Dibuat</th><th></th></tr></thead><tbody>${orphans.map(p=>`<tr data-uid="${esc(p.id)}"><td><strong>${esc(p.username||'—')}</strong></td><td>${esc(p.nama&&p.nama!==p.username?p.nama:'-')}<br><span class="mono">${esc(p.hp||'')}</span></td><td class="hint">${p.created_at?dLong(String(p.created_at).slice(0,10)):''}</td><td style="white-space:nowrap"><button class="btn ghost sm" data-rp type="button">Reset password</button> <button class="btn danger sm" data-delacc type="button">Hapus akun</button></td></tr>`).join('')}</tbody>`:'';
  $('#tbl-orphan').querySelectorAll('tr[data-uid]').forEach(tr=>{ const uid=tr.dataset.uid; tr.querySelector('[data-rp]').onclick=ev=>resetPassword(uid,ev.currentTarget); tr.querySelector('[data-delacc]').onclick=ev=>hapusAkun(uid,ev.currentTarget); });
  $('#tbl-req').querySelectorAll('tr.acc-row').forEach(tr=>{
    const uid=tr.dataset.uid; const r=S.req.find(x=>x.user_id===uid);
    const run=async(fn,msg)=>{ try{ await fn(); toast(msg); await reload(); }catch(e){ toast(errMsg(e)); } };
    const da=tr.querySelector('[data-delacc]'); if(da) da.onclick=()=>hapusAkun(uid,da);
    const no=tr.querySelector('[data-no]');
    no.onclick=()=>{ if(r.status==='ditolak') return run(async()=>{ const {error}=await S.sb.from('permintaan').delete().eq('user_id',uid); if(error) throw error; },'Permintaan dihapus');
      if(no.dataset.armed!=='1'){ no.dataset.armed='1'; no.textContent='Yakin tolak?'; return; }
      run(async()=>{ const {error}=await S.sb.from('permintaan').update({status:'ditolak',alasan:'Tidak sesuai data mitra PLN EPI. Hubungi PIC PLN EPI Kalimantan.'}).eq('user_id',uid); if(error) throw error; },'Permintaan ditolak'); };
    if(r.staf){ tr.querySelector('[data-ok]').onclick=()=>run(async()=>{
        let {error}=await S.sb.from('profiles').update({role:'manager',nama:r.pic,hp:r.hp}).eq('id',uid); if(error) throw error;
        ({error}=await S.sb.from('permintaan').update({status:'disetujui'}).eq('user_id',uid)); if(error) throw error; },'Ditambahkan sebagai staf admin'); return; }
    const cands=reqCands(r,uid);
    tr.querySelector('[data-ok]').onclick=()=>{ const pick=[...tr.querySelectorAll('.appr-row')].filter(d=>d.querySelector('[data-k=on]').checked).map(d=>{ const c=cands[+d.dataset.i], v=d.querySelector('[data-k=pa]').value; return {plant:c.plant,name:v==='__new'?String(r.partner_name||'').trim():v}; }).filter(x=>x.name);
      if(!pick.length){ toast('Centang minimal satu PLTU'); return; }
      run(async()=>{ const ps=[]; for(const x of pick) ps.push(await ensurePartner(x.plant,x.name));
      if(r.jenis?.length){ const jj=r.jenis.join('/'); for(const p of ps){ if(!p.jenis){ const {error:ej}=await S.sb.from('partners').update({jenis:jj}).eq('id',p.id); if(ej) console.warn(ej); } } }
      let {error}=await S.sb.from('akses').upsert(ps.map(x=>({user_id:uid,partner_id:x.id}))); if(error) throw error;
      ({error}=await S.sb.from('profiles').update({role:'mitra',nama:r.pic||pr0(uid).nama,hp:r.hp||pr0(uid).hp}).eq('id',uid)); if(error) throw error;
      ({error}=await S.sb.from('permintaan').update({status:'disetujui'}).eq('user_id',uid)); if(error) throw error;
      try{ await pelajariNama(r,pick); }catch(e){ console.warn(e); } },`Akses disetujui untuk ${pick.length} PLTU`); };
  });
  const regs=S.profiles.filter(p=>p.role==='mitra'||p.role==='dicabut').map(p=>({...p,pids:S.akses.filter(a=>a.user_id===p.id).map(a=>a.partner_id)}));
  regs.sort((a,b)=>{const pa=S.pById.get(a.pids[0]),pb=S.pById.get(b.pids[0]); return ((pa?.plant||'')+(pa?.name||'')).localeCompare((pb?.plant||'')+(pb?.name||''));});
  $('#tbl-reg').innerHTML=regs.length?`<thead><tr><th>Akun</th><th>Mitra · PLTU</th><th class="r">Lapor 14 hari</th><th class="r">Lapor terakhir</th><th>Status</th><th></th></tr></thead><tbody>${regs.map(r=>{const c=comp14(r.id); const ps=r.pids.map(id=>S.pById.get(id)).filter(Boolean);
      return `<tr data-uid="${esc(r.id)}"><td><strong>${esc(r.username||'—')}</strong><br><span class="hint">PIC ${esc(r.nama||'-')}${r.hp?' · '+esc(r.hp):''}</span>${(S.pics||[]).filter(x=>x.user_id===r.id).map(x=>`<br><span class="hint">PIC ${esc(x.nama)}${x.hp?' · '+esc(x.hp):''}${x.jabatan?' · '+esc(x.jabatan):''}</span>`).join('')}</td><td>${ps.length?ps.map(p=>`<div><strong>${esc(p.plant)}</strong> <span class="hint">· ${esc(p.name)}</span></div>`).join(''):'—'}</td>
       <td class="r num">${c.n}/14</td><td class="r num">${c.last?dLabel(c.last):'—'}</td><td><span class="pill ${r.role==='dicabut'?'nonaktif':c.n>=10?'good':c.n>=5?'warning':'critical'}">${r.role==='dicabut'?'Dicabut':c.n>=10?'Rutin':c.n>=5?'Kurang rutin':'Jarang lapor'}</span></td>
       <td style="white-space:nowrap"><button class="btn ghost sm" data-mng type="button" aria-expanded="${S.openMng?.has(r.id)?'true':'false'}">Kelola PLTU</button> <button class="btn ghost sm" data-prev type="button">Pratinjau</button> <button class="btn ghost sm" data-rp type="button">Reset password</button> <button class="btn ${r.role==='dicabut'?'ghost':'danger'} sm" data-tog type="button">${r.role==='dicabut'?'Aktifkan':'Cabut akses'}</button> <button class="btn danger sm" data-delacc type="button">Hapus akun</button></td></tr>
       <tr class="mng-row" data-mng-for="${esc(r.id)}" ${S.openMng?.has(r.id)?'':'hidden'}><td colspan="6">${mngHtml(r,ps)}</td></tr>`;}).join('')}</tbody>`
    :'<tbody><tr><td class="empty">Belum ada mitra terdaftar.</td></tr></tbody>';
  $('#tbl-reg').querySelectorAll('tr.mng-row').forEach(tr=>bindMng(tr,tr.dataset.mngFor));
  $('#tbl-reg').querySelectorAll('tr[data-uid]').forEach(tr=>{
    const uid=tr.dataset.uid, r=regs.find(x=>x.id===uid);
    tr.querySelector('[data-mng]').onclick=ev=>{ S.openMng=S.openMng||new Set(); const open=!S.openMng.has(uid); if(open) S.openMng.add(uid); else S.openMng.delete(uid);
      ev.currentTarget.setAttribute('aria-expanded',String(open)); $('#tbl-reg').querySelector(`tr[data-mng-for="${CSS.escape(uid)}"]`).hidden=!open; };
    tr.querySelector('[data-rp]').onclick=ev=>resetPassword(uid,ev.currentTarget);
    tr.querySelector('[data-delacc]').onclick=ev=>hapusAkun(uid,ev.currentTarget);
    tr.querySelector('[data-prev]').onclick=()=>{ if(!r.pids.length){ toast('Akun ini belum punya mitra'); return; } S.preview=uid; S.mp=null; applyRole(); location.hash='beranda'; route(); };
    tr.querySelector('[data-tog]').onclick=async(ev)=>{ const b=ev.currentTarget;
      if(r.role!=='dicabut' && b.dataset.armed!=='1'){ b.dataset.armed='1'; b.textContent='Yakin cabut?'; return; }
      const {error}=await S.sb.from('profiles').update({role:r.role==='dicabut'?'mitra':'dicabut'}).eq('id',uid);
      if(error) toast(errMsg(error)); else { toast(r.role==='dicabut'?'Akses diaktifkan':'Akses dicabut'); await reload(); } };
  });
  const staff=S.profiles.filter(p=>p.role==='manager');
  $('#tbl-staff').innerHTML=staff.length?`<thead><tr><th>Akun</th><th></th></tr></thead><tbody>${staff.map(u=>`<tr><td>${esc(u.username||u.nama)}${u.id===S.uid?' <span class="chip">Anda</span>':''}<br><span class="hint">${esc(u.nama||'')}</span></td><td class="r">${u.id===S.uid?'':`<button class="btn danger sm" data-rm="${esc(u.id)}" type="button">Hapus dari staf</button> <button class="btn danger sm" data-delacc="${esc(u.id)}" type="button">Hapus akun</button>`}</td></tr>`).join('')}</tbody>`:'<tbody><tr><td class="empty">—</td></tr></tbody>';
  $('#tbl-staff').querySelectorAll('[data-rm]').forEach(b=>b.onclick=async()=>{ const {error}=await S.sb.from('profiles').update({role:'dicabut'}).eq('id',b.dataset.rm); if(error) toast(errMsg(error)); else { toast('Dihapus dari staf'); await reload(); } });
  $('#tbl-staff').querySelectorAll('[data-delacc]').forEach(b=>b.onclick=()=>hapusAkun(b.dataset.delacc,b));
  $('#a-plant').innerHTML=`<option value="">Semua mitra</option>`+M.plants.map(p=>`<option>${esc(p.name)}</option>`).join('');
  $('#ann-list').innerHTML=S.ann.length?S.ann.map(a=>`<div class="ann"><strong>${esc(a.judul)}</strong><p>${esc(a.isi)}</p><span class="meta">${a.plant?'PLTU '+esc(a.plant):'Semua mitra'} · ${dLong(String(a.created_at).slice(0,10))} <button class="btn danger sm" data-ann="${esc(a.id)}" type="button">Hapus</button></span></div>`).join(''):'<p class="empty">Belum ada pengumuman.</p>';
  $('#ann-list').querySelectorAll('[data-ann]').forEach(b=>b.onclick=async()=>{ const {error}=await S.sb.from('pengumuman').delete().eq('id',+b.dataset.ann); if(error) toast(errMsg(error)); else await reload(); });
}
function mngHtml(r,ps){
  const M=S.M, linked=new Set(ps.map(p=>p.id));
  const sug=S.partnersRaw.filter(p=>!linked.has(p.id)&&ps.some(x=>x.plant!==p.plant&&sameCo(x.name,p.name)));
  const pl0=M.plants.find(p=>!ps.some(x=>x.plant===p.name))?.name||M.plants[0].name;
  return `<div class="mng">
    <div><span class="eyebrow">PLTU yang bisa diisi akun ini</span><div class="chips">${ps.length?ps.map(p=>`<span class="chip lg">${esc(p.plant)} · ${esc(p.name)} <button type="button" class="x" data-unlink="${p.id}" aria-label="Lepas ${esc(p.plant)}">×</button></span>`).join(''):'<span class="hint">Belum ada</span>'}</div></div>
    ${sug.length?`<div><span class="eyebrow">Nama serupa di PLTU lain</span><div class="chips">${sug.map(p=>`<button type="button" class="btn ghost sm" data-link="${p.id}">+ ${esc(p.plant)} · ${esc(p.name)}</button>`).join('')}</div></div>`:''}
    <div class="row mng-add"><select data-k="plant" aria-label="PLTU">${M.plants.map(p=>`<option ${p.name===pl0?'selected':''}>${esc(p.name)}</option>`).join('')}</select><select data-k="partner" aria-label="Nama mitra di PLTU itu"></select><input data-k="new" placeholder="Nama mitra baru" maxlength="60" hidden><button type="button" class="btn sm" data-add>Tambah PLTU</button></div>
  </div>`;
}
function bindMng(tr,uid){
  const M=S.M; const ps=tr.querySelector('[data-k=plant]'), pa=tr.querySelector('[data-k=partner]'), nw=tr.querySelector('[data-k=new]');
  const mine=S.akses.filter(a=>a.user_id===uid).map(a=>S.pById.get(a.partner_id)).filter(Boolean);
  const fill=()=>{ const P=M.pm.get(ps.value); const ns=(P?P.plist.map(x=>x.name):[]).filter(n=>!mine.some(m=>m.plant===ps.value&&m.name===n));
    pa.innerHTML=ns.map(n=>`<option>${esc(n)}</option>`).join('')+'<option value="__new">+ Mitra baru…</option>';
    const m=ns.find(n=>mine.some(x=>sameCo(x.name,n))); pa.value=m||'__new'; nw.hidden=pa.value!=='__new'; if(!nw.value) nw.value=mine[0]?.name||profOf(uid).username||''; };
  ps.onchange=fill; pa.onchange=()=>{nw.hidden=pa.value!=='__new';}; fill();
  const run=async(fn,msg)=>{ try{ await fn(); toast(msg); await reload(); }catch(e){ toast(errMsg(e)); } };
  const link=pid=>S.sb.from('akses').upsert({user_id:uid,partner_id:pid}).then(({error})=>{ if(error) throw error; });
  tr.querySelector('[data-add]').onclick=()=>{ const name=(pa.value==='__new'?nw.value:pa.value).trim().replace(/\|/g,'/'); if(!name){ toast('Isi nama mitra'); return; }
    run(async()=>{ const p=await ensurePartner(ps.value,name); await link(p.id); },'PLTU '+ps.value+' ditambahkan'); };
  tr.querySelectorAll('[data-link]').forEach(b=>b.onclick=()=>run(()=>link(+b.dataset.link),'PLTU ditambahkan'));
  tr.querySelectorAll('[data-unlink]').forEach(b=>b.onclick=()=>{
    if(b.dataset.armed!=='1'){ b.dataset.armed='1'; b.textContent='Lepas?'; setTimeout(()=>{ if(b.isConnected){ b.dataset.armed=''; b.textContent='×'; } },4000); return; }
    run(async()=>{ const {error}=await S.sb.from('akses').delete().eq('user_id',uid).eq('partner_id',+b.dataset.unlink); if(error) throw error; },'Akses PLTU dilepas'); });
}
async function submitAnn(ev){
  ev.preventDefault(); const j=$('#a-judul').value.trim(), i=$('#a-isi').value.trim(), e=$('#a-err'); e.hidden=true;
  if(!j||!i){ e.textContent='Isi judul dan isi pengumuman.'; e.hidden=false; return; }
  const {error}=await S.sb.from('pengumuman').insert({judul:j,isi:i,plant:$('#a-plant').value||null,created_by:S.uid});
  if(error){ e.textContent=errMsg(error); e.hidden=false; return; }
  $('#a-judul').value=''; $('#a-isi').value=''; toast('Pengumuman terbit'); await reload();
}

/* ---------- mitra views ---------- */
const pkey=p=>p.plant+'|'+p.name;
function mitraCtx(){
  const mk=(partners,rows,pct,umpan,ann)=>{
    if(!partners.length) return null;
    const plants=[...new Set(partners.map(p=>p.plant))].sort((a,b)=>(S.plantOrder?.[a]??99)-(S.plantOrder?.[b]??99));
    partners=[...partners].sort((a,b)=>plants.indexOf(a.plant)-plants.indexOf(b.plant)||a.name.localeCompare(b.name));
    const series=new Map(partners.map(p=>[pkey(p),new Map()]));
    for(const r of rows){ const p=partners.find(x=>x.id===r.partner_id); if(!p) continue;
      const m=series.get(pkey(p)); const k=r.kontrak||''; const e={pid:p.id,kontrak:k,date:r.tanggal,volume:+r.volume,ritase:r.ritase,jenis:r.jenis,kendala:r.kendala,ket:r.ket,rencana:r.rencana,uid:r.user_id};
      const o=m.get(r.tanggal);
      if(o&&o.src==='online'&&r.sumber==='online'){ o.v+=+r.volume; o.byK.set(k,e); if(r.kendala&&r.kendala!=='none') o.kendala=r.kendala; }
      else if(!o||r.sumber==='online') m.set(r.tanggal,{v:+r.volume,src:r.sumber,kendala:r.kendala,e,byK:new Map([[k,e]])}); }
    return {plants,plant:plants[0],partners,series,pct:pct||{},umpan,ann:ann.filter(a=>!a.plant||plants.includes(a.plant))};
  };
  if(S.preview){
    const pids=S.akses.filter(a=>a.user_id===S.preview).map(a=>a.partner_id);
    const partners=pids.map(id=>S.pById.get(id)).filter(Boolean); if(!partners.length) return null;
    const pct={}; for(const pa of partners){ const P=S.M?.pm.get(pa.plant); if(P&&P.target) pct[pa.plant]=Math.round(P.akum/P.target*100); }
    const umpan=[...S.followups.values()].filter(t=>pids.includes(t.partner_id)).map(t=>({...t,partner:S.pById.get(t.partner_id)?.name,plant:S.pById.get(t.partner_id)?.plant}));
    return mk(partners,S.rows.filter(r=>pids.includes(r.partner_id)),pct,umpan,S.ann);
  }
  if(S.role!=='mitra') return null;
  return mk(S.my.partners,S.my.rows,S.my.pct,S.my.umpan,S.ann);
}
function renderBeranda(){
  const ctx=mitraCtx(); if(!ctx) return;
  const keys=ctx.partners.map(pkey), multi=ctx.plants.length>1;
  if(!keys.includes(S.mp)) S.mp=keys[0];
  const P0=ctx.partners.find(p=>pkey(p)===S.mp), name=P0.name, plant=P0.plant, ser=ctx.series.get(S.mp)||new Map();
  const t=todayLocal(); let asOf='2026-01-01'; for(const d of ser.keys()) if(d>asOf&&d<=t) asOf=d; if(asOf==='2026-01-01') asOf=t;
  const sum=(from,to)=>{let s=0;for(const [d,o] of ser) if(d>=from&&d<=to) s+=o.v; return s;};
  const ym=asOf.slice(0,7), mo=+ym.slice(5)-1;
  const mtd=sum(ym+'-01',asOf), last30=sum(addDays(asOf,-29),asOf), prev30=sum(addDays(asOf,-59),addDays(asOf,-30));
  let last=null; for(const [d,o] of ser) if(o.v>0&&(!last||d>last)) last=d;
  $('#m-eyebrow').textContent='PLTU '+plant+(multi?` · Anda memasok ${ctx.plants.length} PLTU`:'');
  $('#m-title').textContent=name;
  $('#m-sub').textContent=`Data s/d ${dLong(asOf)}`+((P0?.kontrak||[]).length?' · Kontrak '+P0.kontrak.join(', '):'');
  const lbl=p=>multi?(new Set(ctx.partners.map(x=>x.name)).size>1?p.name+' · '+p.plant:p.plant):p.name;
  $('#m-partner-pick').innerHTML=keys.length>1?ctx.partners.map(p=>`<button type="button" aria-pressed="${pkey(p)===S.mp}" data-n="${esc(pkey(p))}">${esc(lbl(p))}</button>`).join(''):'';
  $('#m-partner-pick').querySelectorAll('button').forEach(b=>b.onclick=()=>{S.mp=b.dataset.n;renderBeranda();});
  let n14=0; const cells=[];
  for(let i=13;i>=0;i--){ const d=addDays(t,-i-1); const o=ser.get(d); const cls=o?(o.v>0?'ok':'kd'):''; if(o) n14++; cells.push(`<span class="${cls}" title="${dLong(d)}${o?': '+f1(o.v)+' MT':': belum ada laporan'}">${+d.slice(8)}</span>`); }
  $('#m-days').innerHTML=cells.join(''); $('#m-comp-sub').textContent=`${n14} dari 14 hari`;
  const pct_=ctx.pct[plant]??null;
  $('#m-kpis').innerHTML=`
    <div class="kpi"><span class="eyebrow">${MONTHS_L[mo]} s/d tgl ${+asOf.slice(8)}</span><span class="v num">${f1(mtd)}<small>MT</small></span><span class="s">Diterima PLTU ${esc(plant)}</span></div>
    <div class="kpi"><span class="eyebrow">30 hari terakhir</span><span class="v num">${f0(last30)}<small>MT</small></span><span class="s">${prev30>0?`${last30>=prev30?'Naik':'Turun'} ${pct(Math.abs(last30-prev30)/prev30)} dari 30 hari sebelumnya`:'Belum ada pembanding'}</span></div>
    <div class="kpi"><span class="eyebrow">Pengiriman terakhir</span><span class="v num">${last?dLabel(last):'—'}</span><span class="s">${last?(diffDays(last,t)<=1?'Terkirim kemarin/hari ini':`${diffDays(last,t)} hari lalu`):'Belum ada data'}</span></div>
    <div class="kpi"><span class="eyebrow">Progres PLTU ${esc(plant)}</span><span class="v num">${pct_!=null?Math.round(pct_)+'%':'—'}<small>target</small></span>${pct_!=null?`<div class="meter"><i style="width:${Math.min(100,pct_)}%"></i></div><span class="s">Capaian bersama semua mitra PLTU ini</span>`:''}</div>`;
  const rows=[]; for(let i=59;i>=0;i--){ const d=addDays(asOf,-i); rows.push({d,v:ser.get(d)?.v||0}); }
  dailyChart($('#m-daily'),{rows});
  const mon=new Array(12).fill(0); for(const [d,o] of ser) mon[+d.slice(5,7)-1]+=o.v;
  barChart($('#m-month'),{labels:MONTHS,values:mon,height:200,highlight:i=>i===mo,tipFn:i=>`<b>${MONTHS_L[i]}</b><br>${f1(mon[i])} MT`});
  $('#m-ann').innerHTML=ctx.ann.length?ctx.ann.slice(0,5).map(a=>`<div class="ann"><strong>${esc(a.judul)}</strong><p>${esc(a.isi)}</p><span class="meta">${dLong(String(a.created_at).slice(0,10))}</span></div>`).join(''):'<p class="empty" style="padding:0">Belum ada pengumuman.</p>';
  $('#m-cta').hidden=!!S.preview;
  renderMultiPlant(ctx);
  renderPic();
  renderKontrakSaya(ctx);
  renderIngat(ctx);
}
/* pengingat laporan yang belum diisi (7 hari terakhir s/d kemarin) */
function renderIngat(ctx){
  const box=$('#m-ingat'); if(!box) return;
  const src=(isMgr()||S.preview)?S.rows:S.my.rows; const t=todayLocal(); const days=[]; for(let i=7;i>=1;i--) days.push(addDays(t,-i));
  const items=[];
  for(const p of ctx.partners){
    const mine=(src||[]).filter(r=>r.partner_id===p.id); if(!mine.length) continue;
    const first=mine.reduce((m,r)=>r.tanggal<m?r.tanggal:m,'9999');
    const has=new Set(mine.map(r=>r.tanggal+'|'+(r.kontrak||''))), xl=new Set(mine.filter(r=>r.sumber==='excel').map(r=>r.tanggal)), any=new Set(mine.map(r=>r.tanggal));
    const ks=kontrakOf(p);
    const targets=ks.length?ks:[''];
    for(const k of targets){
      const miss=days.filter(d=>d>=first&&(k?!(has.has(d+'|'+k)||xl.has(d)):!any.has(d)));
      if(miss.length) items.push({p,k,miss}); } }
  if(!items.length||S.preview&&!isMgr()&&false){ box.hidden=true; return; }
  box.hidden=false;
  const rng=a=>{ const out=[]; let s=a[0],e=a[0]; for(let i=1;i<=a.length;i++){ if(i<a.length&&a[i]===addDays(e,1)){ e=a[i]; continue; } out.push(s===e?dLabel(s):`${+s.slice(8)}–${dLabel(e)}`); s=e=a[i]; } return out.join(', '); };
  const multiP=new Set(ctx.partners.map(p=>p.plant)).size>1||new Set(ctx.partners.map(p=>p.name)).size>1;
  box.innerHTML=`<div class="ingat-h"><strong>Laporan yang belum diisi</strong><span class="hint">7 hari terakhir s/d kemarin. Bila tidak ada pengiriman, isi 0 MT dan pilih kendalanya.</span></div>`+
    items.map((it,i)=>`<div class="ingat-r"><div><b>${esc(multiP?it.p.name+' · PLTU '+it.p.plant:'PLTU '+it.p.plant)}</b>${it.k?` <span class="mono hint">${esc(String(it.k).split('/')[0])}</span>`:''}<br><span>${it.miss.length} hari: ${esc(rng(it.miss))}</span></div>${S.preview?'':`<button type="button" class="btn sm" data-i="${i}">Isi sekarang</button>`}</div>`).join('');
  box.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{ const it=items[+b.dataset.i]; S.mp=pkey(it.p);
    try{ localStorage.setItem('rmk.k.'+it.p.id,it.k); localStorage.setItem('rmk.mode','bulk'); }catch(e){}
    const mon=+it.miss[0].slice(5,7); location.hash='lapor';
    setTimeout(()=>{ const ks=$('#f-kontrak'); if(ks&&[...ks.options].some(o=>o.value===it.k)){ ks.value=it.k; ks.dataset.prev=it.k; }
      $('#mode-bulk')?.click(); const ms=$('#b-month'); if(ms&&[...ms.options].some(o=>+o.value===mon)){ ms.value=String(mon); ms.dataset.prev=ms.value; }
      renderBulk(true); const tr=document.querySelector(`#tbl-bulk tr[data-d="${it.miss[0]}"]`); if(tr){ tr.scrollIntoView({block:'center'}); tr.classList.add('open'); tr.querySelector('[data-f=vol]')?.focus({preventScroll:true}); } },350); });
}
const normCo=s=>String(s||'').toLowerCase().replace(/\b(pt|cv|ud|kud|koperasi|tbk)\b/g,'').replace(/[^a-z0-9]/g,'');
const sameCo=(a,b)=>{ a=normCo(a); b=normCo(b); if(a.length<2||b.length<2) return false; return a===b||(Math.min(a.length,b.length)>=5&&(a.includes(b)||b.includes(a))); };
const plantRank=p=>S.plantOrder?.[p]??99;
const bestMatch=(names,co)=>names.find(n=>n===co)||names.find(n=>normCo(n)===normCo(co))||names.find(n=>sameCo(n,co))||'';
/* katalog: satu nama perusahaan bisa tercatat di beberapa PLTU */
function coLabel(n){ const k=S.katalog.find(x=>x.partner===n&&x.nama_lengkap); return k?`${n} — ${k.nama_lengkap}`:n; }
function coList(){ const seen=new Map(); for(const k of S.katalog){ const key=normCo(k.partner)||k.partner; if(!seen.has(key)) seen.set(key,k.partner); } return [...seen.values()].sort((a,b)=>normCo(a).localeCompare(normCo(b))); }
const katPlants=()=>[...new Set(S.katalog.map(k=>k.plant))].sort((a,b)=>plantRank(a)-plantRank(b));
const coPlants=co=>new Set(S.katalog.filter(k=>bestMatch([k.partner],co)||namaHit(co,{name:k.partner,nama_lengkap:k.nama_lengkap,alias:k.alias||[]})==='nama').map(k=>k.plant));
function pickHtml(plants,checked,reg,disabled){ return plants.map(p=>`<label class="pick"><input type="checkbox" value="${esc(p)}" ${checked.has(p)?'checked':''} ${disabled?.has(p)?'disabled':''}> ${esc(p)}${disabled?.has(p)?' <small>sudah terhubung</small>':reg.has(p)?' <small>tercatat</small>':''}</label>`).join(''); }
const picked=el=>[...el.querySelectorAll('input:checked:not(:disabled)')].map(i=>i.value);
/* kandidat PLTU untuk persetujuan manager */
/* ---------- pencocokan mitra: nomor kontrak, nama lengkap, singkatan ---------- */
const kontrakKeys=txt=>String(txt||'').split(/[,;\n]+/).map(t=>{ const m=t.match(/(\d{3,6})\s*[.\-\/ ]?\s*(PJ|SPK)?/i); return m?{raw:t.trim(),d:m[1],k:m[1]+(m[2]||'').toUpperCase()}:null; }).filter(Boolean);
const pKontrak=p=>[...(p.kontrak||[]),...(p.kontrak_tambahan||[])].map(k=>kontrakKeys(k)[0]).filter(Boolean);
const kontrakHit=(typed,p)=>{ const pk=pKontrak(p); for(const t of typed) for(const q of pk) if(t.k===q.k||(t.k===t.d&&t.d===q.d)) return q.raw; return ''; };
/* nomor kontrak per PLTU di formulir pendaftaran */
/* satu kotak isian = satu nomor kontrak; tombol "+ Tambah kontrak" untuk kontrak berikutnya di PLTU yang sama */
const kpRead=box=>{ const o={}; box.querySelectorAll('input[data-pl]').forEach(i=>{ const v=i.value.trim(); if(v) (o[i.dataset.pl]=o[i.dataset.pl]||[]).push(v); }); return o; };
function kpRender(box,plants,init){
  const cur=box.querySelector('input[data-pl]')?kpRead(box):{...(init||{})};
  const one=(pl,v,j,first)=>`<div class="kp-in"><input data-pl="${esc(pl)}" maxlength="80" autocomplete="off" placeholder="${first?'contoh: 0680.PJ':'kontrak berikutnya'}" aria-label="Nomor kontrak ${j+1} PLTU ${esc(pl)}" value="${esc(v)}">${first?'':`<button type="button" class="kp-x" aria-label="Hapus kontrak ${j+1} PLTU ${esc(pl)}" title="Hapus">×</button>`}</div>`;
  box.innerHTML=plants.length?plants.map(pl=>{ const vals=(cur[pl]&&cur[pl].length?cur[pl]:['']).slice(0,10);
      return `<div class="kp-row" data-plant="${esc(pl)}"><span class="kp-l">PLTU ${esc(pl)}</span><div class="kp-ins">${vals.map((v,j)=>one(pl,v,j,j===0)).join('')}<button type="button" class="kp-add">+ Tambah kontrak di PLTU ${esc(pl)}</button></div></div>`; }).join('')
    :'<p class="hint" style="margin:0">Centang PLTU di atas, lalu isi nomor kontraknya di sini.</p>';
  box.querySelectorAll('.kp-row').forEach(row=>{ const pl=row.dataset.plant, ins=row.querySelector('.kp-ins');
    row.querySelector('.kp-add').onclick=()=>{ const n=ins.querySelectorAll('input').length; if(n>=10) return; const t=document.createElement('div'); t.innerHTML=one(pl,'',n,false); const el=t.firstElementChild; ins.insertBefore(el,row.querySelector('.kp-add')); el.querySelector('.kp-x').onclick=()=>el.remove(); el.querySelector('input').focus(); };
    row.querySelectorAll('.kp-x').forEach(x=>x.onclick=()=>x.parentElement.remove()); });
}
const kpMissing=(box,plants)=>{ const kp=kpRead(box); return plants.find(pl=>!(kp[pl]||[]).some(x=>kontrakKeys(x).length)); };
const kpPack=(box,plants)=>{ const kp=kpRead(box); const o={}; plants.forEach(pl=>{ if(kp[pl]) o[pl]=kp[pl].slice(0,10); }); return {kontrak_pltu:o,kontrak:Object.entries(o).map(([pl,a])=>`${pl}: ${a.join(', ')}`).join('; ').slice(0,300)||null}; };
const kpFail=(box,pl)=>{ const i=[...box.querySelectorAll('input[data-pl]')].find(x=>x.dataset.pl===pl); i?.focus(); return `Isi nomor kontrak untuk PLTU ${pl} (contoh: 0680.PJ).`; };
const kpBad=box=>[...box.querySelectorAll('input[data-pl]')].find(i=>i.value.trim()&&!kontrakKeys(i.value).length);
const STOP=new Set(['pt','cv','ud','kud','kso','tbk','persero','koperasi','dan','&']);
const akronim=n=>String(n||'').toLowerCase().replace(/[().,]/g,' ').split(/\s+/).filter(w=>w&&!STOP.has(w)).map(w=>w[0]).join('');
function namaHit(typed,p){ if(!typed) return ''; const t=normCo(typed); if(!t) return '';
  const names=[p.name,p.nama_lengkap,...(p.alias||[])].filter(Boolean);
  if(names.some(n=>normCo(n)===t)) return 'nama';
  const ak=akronim(typed), pn=normCo(p.name);
  if(ak.length>=2&&ak===pn) return 'singkatan';
  if(p.nama_lengkap&&akronim(p.nama_lengkap)===t&&t.length>=2) return 'singkatan';
  // singkatan sebagian: "Bakti Energi Sejahtera" (BES) ↔ "PT BEST YPK"
  const tok=String(p.name||'').toLowerCase().replace(/[().,]/g,' ').split(/\s+/).filter(w=>w&&!STOP.has(w));
  if(ak.length>=3&&tok.some(w=>w.length>=ak.length&&w.startsWith(ak))) return 'singkatan';
  if(names.some(n=>sameCo(n,typed))) return 'mirip';
  return ''; }
const VIA={kontrak:'cocok nomor kontrak',nama:'cocok nama',singkatan:'cocok singkatan',mirip:'nama mirip'};
const VIA_RANK={kontrak:4,nama:3,singkatan:2,mirip:1};
function reqCands(r,uid){
  const asked=new Set((r.plants&&r.plants.length?r.plants:[r.plant]).filter(Boolean));
  const linked=new Set(S.akses.filter(a=>a.user_id===uid).map(a=>a.partner_id));
  const kp=r.kontrak_pltu&&typeof r.kontrak_pltu==='object'?r.kontrak_pltu:null;
  const typedK=kontrakKeys(kp?Object.values(kp).flat().join(','):r.kontrak);
  const best=new Map();   // plant -> {match, via, hit}
  for(const p of S.partnersRaw){ if(linked.has(p.id)) continue;
    const own=kp&&kp[p.plant]?kontrakKeys(kp[p.plant].join(',')):[];
    const hit=(own.length&&kontrakHit(own,p))||(typedK.length&&kontrakHit(typedK,p))||''; const via=hit?'kontrak':namaHit(r.partner_name,p); if(!via) continue;
    const o=best.get(p.plant); if(!o||VIA_RANK[via]>VIA_RANK[o.via]) best.set(p.plant,{match:p.name,via,hit}); }
  const plants=new Set([...asked,...best.keys()]);
  const out=[];
  for(const pl of plants){ if(!S.M.pm.get(pl)) continue; const b=best.get(pl);
    if(!b&&[...linked].some(id=>S.pById.get(id)?.plant===pl)) continue;
    out.push({plant:pl,match:b?.match||'',via:b?.via||'',hit:b?.hit||'',asked:asked.has(pl)||b?.via==='kontrak'}); }
  return out.sort((a,b)=>plantRank(a.plant)-plantRank(b.plant));
}
/* ---------- data induk mitra (manager) ---------- */
function renderInduk(){
  const tb=$('#tbl-induk'); if(tb.contains(document.activeElement)) return;
  const by=new Map(); for(const p of S.partnersRaw){ const g=by.get(p.name)||[]; g.push(p); by.set(p.name,g); }
  const q=normCo($('#induk-q').value);
  const names=[...by.keys()].sort((a,b)=>normCo(a).localeCompare(normCo(b))).filter(n=>{ if(!q) return true; const g=by.get(n)[0]; return [n,g.nama_lengkap,...(g.alias||[])].some(x=>normCo(x).includes(q)); });
  const ak=n=>{ const g=by.get(n); return g.find(x=>x.nama_lengkap)?.nama_lengkap||''; };
  tb.innerHTML=`<thead><tr><th>Singkatan EPI</th><th>PLTU · nomor kontrak</th><th>Nama lengkap perusahaan</th><th>Nama lain (pisah koma)</th><th></th></tr></thead><tbody>${names.map(n=>{ const g=by.get(n).sort((a,b)=>plantRank(a.plant)-plantRank(b.plant)); const al=[...new Set(g.flatMap(x=>x.alias||[]))];
    return `<tr data-n="${esc(n)}"><td><strong>${esc(n)}</strong></td><td class="hint">${g.map(x=>`<div class="ind-pl">${esc(x.plant)}${[...(x.kontrak||[]),...(x.kontrak_tambahan||[])].length?' · <span class="mono">'+esc([...(x.kontrak||[]),...(x.kontrak_tambahan||[])].join(', '))+'</span>':''} <select data-jn="${x.id}" aria-label="Jenis biomassa ${esc(n)} di ${esc(x.plant)}">${jenisOptions(x.jenis)}</select></div>`).join('')}</td>
      <td><input data-f="nl" maxlength="120" value="${esc(ak(n))}" placeholder="belum diisi" aria-label="Nama lengkap ${esc(n)}"></td>
      <td><input data-f="al" maxlength="300" placeholder="—" value="${esc(al.join(', '))}" aria-label="Nama lain ${esc(n)}"></td>
      <td style="white-space:nowrap"><button class="btn sm" data-save type="button" disabled>Simpan</button> <button class="btn ghost sm" data-merge type="button">Ubah / gabung singkatan</button></td></tr>`; }).join('')}</tbody><datalist id="dl-singkatan">${[...by.keys()].sort().map(n=>`<option value="${esc(n)}">`).join('')}</datalist>`;
  $('#induk-q').oninput=()=>renderInduk();
  tb.querySelectorAll('tr[data-n]').forEach(tr=>{ const b=tr.querySelector('[data-save]'); const sig=()=>[tr.querySelector('[data-f=nl]').value,tr.querySelector('[data-f=al]').value,...[...tr.querySelectorAll('[data-jn]')].map(x=>x.value)].join('|'); const o0=sig();
    tr.querySelectorAll('input,select[data-jn]').forEach(i=>i.oninput=i.onchange=()=>{ const ch=sig()!==o0; b.disabled=!ch; tr.classList.toggle('dirty',ch); });
    tr.querySelector('[data-merge]').onclick=()=>gabungUI(tr,by);
    b.onclick=async()=>{ b.disabled=true; const n=tr.dataset.n; const nl=tr.querySelector('[data-f=nl]').value.trim()||null; const al=[...new Set(tr.querySelector('[data-f=al]').value.split(',').map(x=>x.trim()).filter(Boolean))].slice(0,10);
      const bentrok=al.filter(a=>[...by.keys()].some(k=>k!==n&&normCo(k)===normCo(a)));
      if(bentrok.length){ toast(`"${bentrok[0]}" adalah singkatan mitra lain. Pakai tombol "Ubah / gabung singkatan" untuk menyatukannya.`); b.disabled=false; return; }
      const {error}=await S.sb.from('partners').update({nama_lengkap:nl,alias:al}).eq('name',n);
      if(error){ toast(errMsg(error)); b.disabled=false; return; }
      for(const sel of tr.querySelectorAll('[data-jn]')){ const pid=+sel.dataset.jn, v=sel.value||null; const cur=S.pById.get(pid)?.jenis||null; if(v===cur) continue;
        const {error:ej}=await S.sb.from('partners').update({jenis:v}).eq('id',pid); if(ej){ toast(errMsg(ej)); b.disabled=false; return; } }
      toast('Data '+n+' disimpan'); tr.classList.remove('dirty'); document.activeElement?.blur?.(); await reload(); }; });
}
function gabungUI(tr,by){
  const n=tr.dataset.n; const cell=tr.lastElementChild; if(cell.querySelector('.gb')) return;
  const g=by.get(n)||[]; const w=document.createElement('div'); w.className='gb';
  w.innerHTML=`<label class="hint" for="gb-${g[0]?.id}">Singkatan baru atau singkatan mitra yang sama</label>
    <input id="gb-${g[0]?.id}" list="dl-singkatan" maxlength="60" placeholder="contoh: PT MTS" autocomplete="off">
    <div class="hint gb-info" aria-live="polite"></div>
    <div class="row"><button class="btn sm" type="button" data-go disabled>Terapkan</button><button class="btn ghost sm" type="button" data-x>Batal</button></div>`;
  cell.appendChild(w); const inp=w.querySelector('input'), info=w.querySelector('.gb-info'), go=w.querySelector('[data-go]'); inp.focus();
  const desc=()=>{ const ke=inp.value.trim().replace(/\s+/g,' '); go.dataset.armed=''; go.textContent='Terapkan';
    if(!ke||ke===n){ info.textContent=''; go.disabled=true; return; } go.disabled=false;
    const tgt=by.get(ke);
    if(tgt){ const sama=g.filter(x=>tgt.some(t=>t.plant===x.plant)).map(x=>x.plant); const pindah=g.filter(x=>!tgt.some(t=>t.plant===x.plant)).map(x=>x.plant);
      info.innerHTML=`<strong>Gabungkan ${esc(n)} ke ${esc(ke)}.</strong> ${sama.length?`Data di ${esc(sama.join(', '))} disatukan (tanggal yang sama dijumlahkan). `:''}${pindah.length?`${esc(pindah.join(', '))} pindah ke nama ${esc(ke)}. `:''}Akses mitra & kendala ikut pindah.`; }
    else info.innerHTML=`<strong>Ganti singkatan ${esc(n)} menjadi ${esc(ke)}</strong> di ${g.length} PLTU.`;
    info.innerHTML+=` Nama "${esc(n)}" disimpan sebagai nama lain, jadi kolom Excel bernama "${esc(n)}" tetap masuk ke ${esc(ke)}.`; };
  inp.oninput=desc;
  w.querySelector('[data-x]').onclick=()=>w.remove();
  go.onclick=async()=>{ const ke=inp.value.trim().replace(/\s+/g,' ');
    if(go.dataset.armed!=='1'){ go.dataset.armed='1'; go.textContent='Yakin? Klik lagi'; return; }
    go.disabled=true; go.textContent='Memproses…';
    const {data,error}=await S.sb.rpc('gabung_mitra',{p_dari:n,p_ke:ke});
    if(error){ toast(errMsg(error)); go.disabled=false; go.dataset.armed=''; go.textContent='Terapkan'; return; }
    toast(data?.digabung?`${n} digabung ke ${ke} (${data.laporan_dipindah} laporan dipindah)`:`Singkatan ${n} diganti menjadi ${ke}`);
    w.remove(); await reload(); };
}
/* nama lengkap & nama lain belajar dari persetujuan */
async function pelajariNama(r,picks){
  const typed=String(r.partner_name||'').trim();
  const done=new Set();
  if(typed) for(const x of picks){ const p=S.pByKey.get(x.plant+'|'+x.name); if(!p||done.has(p.name)) continue; done.add(p.name);
    if(normCo(typed)===normCo(p.name)) continue;
    const upd={}; const known=[p.nama_lengkap,...(p.alias||[])].filter(Boolean).map(normCo);
    if(known.includes(normCo(typed))) continue;
    if(!p.nama_lengkap&&normCo(typed).length>normCo(p.name).length+2) upd.nama_lengkap=typed.slice(0,120);
    else upd.alias=[...(p.alias||[]),typed].slice(-10);
    await S.sb.from('partners').update(upd).eq('name',p.name); }
  // nomor kontrak yang belum dikenal: simpan ke mitra bila hanya satu PLTU disetujui
  if(r.kontrak_pltu&&typeof r.kontrak_pltu==='object'){
    for(const x of picks){ const p=S.pByKey.get(x.plant+'|'+x.name); const typed=r.kontrak_pltu[x.plant]; if(!p||!typed) continue;
      const baru=typed.filter(t=>{ const k=kontrakKeys(t); return k.length&&!kontrakHit(k,p); });
      if(baru.length) await S.sb.from('partners').update({kontrak_tambahan:[...new Set([...(p.kontrak_tambahan||[]),...baru])].slice(-10)}).eq('id',p.id); }
    return; }
  const baruK=kontrakKeys(r.kontrak).filter(t=>!S.partnersRaw.some(p=>kontrakHit([t],p)));
  const ex=picks.map(x=>S.pByKey.get(x.plant+'|'+x.name)).filter(Boolean);
  if(baruK.length&&ex.length===1){ const p=ex[0]; await S.sb.from('partners').update({kontrak_tambahan:[...new Set([...(p.kontrak_tambahan||[]),...baruK.map(t=>t.raw)])].slice(-10)}).eq('id',p.id); }
}
const fullName=p=>p?.nama_lengkap?`${p.name} — ${p.nama_lengkap}`:(p?.name||'');

/* ---------- kontrak baru (mitra eksisting) ---------- */
function renderKontrakSaya(ctx){
  const box=$('#m-kontrak'); if(!ctx){ box.hidden=true; return; } box.hidden=false; const ro=!!S.preview;
  const kb=(S.preview?(S.kb||[]):(S.my.kb||[]));
  $('#m-kt-list').innerHTML=ctx.partners.map(p=>{ const ks=kontrakOf(p); const req=kb.filter(x=>x.partner_id===p.id&&x.status!=='disetujui');
    return `<div class="kt-row"><div class="who"><strong>PLTU ${esc(p.plant)}</strong><br><span class="hint">${esc(p.name)}</span></div><div class="kt-chips">${ks.map(k=>`<span class="kt-chip">${esc(k)}</span>`).join('')||'<span class="hint">Belum ada nomor kontrak tercatat</span>'}${req.map(x=>`<span class="kt-chip ${x.status==='menunggu'?'wait':'no'}" title="${esc(x.status==='menunggu'?'Menunggu persetujuan':'Ditolak'+(x.alasan?': '+x.alasan:''))}">${esc(x.nomor)} · ${x.status==='menunggu'?'menunggu':'ditolak'}</span>`).join('')}</div></div>`; }).join('');
  $('#m-kt-form').hidden=ro; if(ro) return;
  const sel=$('#kt-partner'); const cur=sel.value; sel.innerHTML=ctx.partners.map(p=>`<option value="${p.id}">${esc(p.plant)} · ${esc(p.name)}</option>`).join(''); if(cur) sel.value=cur;
  $('#m-kt-form').onsubmit=async ev=>{ ev.preventDefault(); const e=$('#kt-err'); e.hidden=true;
    const pid=+sel.value, p=ctx.partners.find(x=>x.id===pid), nomor=$('#kt-nomor').value.trim().replace(/\s+/g,' '), cat=$('#kt-cat').value.trim();
    if(!kontrakKeys(nomor).length){ e.textContent='Isi nomor kontrak yang valid, misalnya 0911.PJ.'; e.hidden=false; $('#kt-nomor').focus(); return; }
    const k0=kontrakKeys(nomor)[0].k; if(kontrakOf(p).some(x=>kontrakKeys(x)[0]?.k===k0)){ e.textContent=`Nomor ${nomor} sudah terdaftar untuk PLTU ${p.plant}.`; e.hidden=false; return; }
    if(kb.some(x=>x.partner_id===pid&&x.status==='menunggu'&&kontrakKeys(x.nomor)[0]?.k===k0)){ e.textContent='Nomor ini sudah diajukan dan sedang menunggu persetujuan.'; e.hidden=false; return; }
    const {error}=await S.sb.from('kontrak_baru').upsert({user_id:S.uid,partner_id:pid,nomor,catatan:cat||null,status:'menunggu',alasan:null},{onConflict:'partner_id,nomor'});
    if(error){ e.textContent=errMsg(error); e.hidden=false; return; }
    $('#kt-nomor').value=''; $('#kt-cat').value=''; toast('Kontrak baru diajukan ke PLN EPI'); await reload(); };
  renderKontrakFix(ctx);
}
/* ---------- mitra: perbaiki nomor kontrak / pindahkan laporan ---------- */
function renderKontrakFix(ctx){
  const f=$('#m-kf-form'); if(!f) return; f.hidden=!!S.preview; if(S.preview) return;
  const KF=S.kf||(S.kf={mode:'ganti'});
  const rowsAll=S.my.rows||[];
  const psel=$('#kf-partner'); const cur=psel.value; psel.innerHTML=ctx.partners.map(p=>`<option value="${p.id}">${esc(p.plant)} · ${esc(p.name)}</option>`).join(''); if(cur&&[...psel.options].some(o=>o.value===cur)) psel.value=cur;
  const draw=()=>{
    const p=ctx.partners.find(x=>x.id===+psel.value); if(!p) return;
    const xl=new Set(p.kontrak||[]), tam=(p.kontrak_tambahan||[]).filter(k=>!xl.has(k)), ks=kontrakOf(p);
    const rows=rowsAll.filter(r=>r.partner_id===p.id&&r.sumber==='online');
    const cnt=k=>rows.filter(r=>(r.kontrak||'')===k).length;
    $('#kf-mode').querySelectorAll('button').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.m===KF.mode)));
    f.querySelectorAll('[data-g]').forEach(x=>x.hidden=KF.mode!=='ganti'); f.querySelectorAll('[data-p]').forEach(x=>x.hidden=KF.mode!=='pindah');
    $('#kf-desc').textContent=KF.mode==='ganti'?'Pakai ini bila nomor kontrak yang Anda daftarkan salah ketik. Nomor akan diganti dan semua laporan di nomor lama otomatis ikut pindah ke nomor yang benar.':'Pakai ini bila nomor kontraknya sudah benar, tetapi sebagian laporan harian terlanjur disimpan di kontrak lain (atau di laporan lama tanpa nomor). Pilih rentang tanggalnya, laporan akan dipindahkan.';
    const prev=$('#kf-prev'); let ok=false;
    if(KF.mode==='ganti'){
      const ls=$('#kf-lama'); const lv=ls.value;
      ls.innerHTML=tam.length?tam.map(k=>`<option value="${esc(k)}">${esc(k)} (${cnt(k)} laporan)</option>`).join(''):'<option value="">— tidak ada nomor yang bisa diganti —</option>';
      if(lv&&tam.includes(lv)) ls.value=lv;
      const lama=ls.value, baru=$('#kf-baru').value.trim().replace(/\s+/g,' ');
      const kb=baru&&ks.find(k=>k!==lama&&kontrakKeys(k)[0]?.k===kontrakKeys(baru)[0]?.k);
      prev.innerHTML=!tam.length?`<div class="box warn">Nomor kontrak PLTU ${esc(p.plant)} (${esc([...xl].join(', ')||'—')}) berasal dari data PLN EPI sehingga tidak bisa diganti dari sini. Bila laporan Anda masuk ke nomor yang salah, pilih <b>"Laporan masuk ke kontrak yang salah"</b>. Bila nomor di data EPI yang keliru, hubungi admin PLN EPI.</div>`
        :baru?`<div class="box">Nomor <b class="mono">${esc(lama)}</b> akan diganti menjadi <b class="mono">${esc(kb||baru)}</b>${kb?' (nomor ini sudah terdaftar, keduanya digabung)':''}. <b>${cnt(lama)} laporan</b> ikut dipindahkan.</div>`:'';
      ok=!!(tam.length&&lama&&baru&&/\d/.test(baru)&&!/[,;]/.test(baru)&&baru!==lama);
    } else {
      const hasLama=rows.some(r=>!r.kontrak); const opts=[...ks.map(k=>[k,k]),...(hasLama?[['','(laporan lama tanpa nomor)']]:[])];
      const ds=$('#kf-dari'), ke=$('#kf-ke'); const dv=ds.value, kv=ke.value;
      ds.innerHTML=opts.map(([v,l])=>`<option value="${esc(v)}">${esc(l)} · ${cnt(v)} laporan</option>`).join(''); if([...ds.options].some(o=>o.value===dv)) ds.value=dv;
      ke.innerHTML=ks.filter(k=>k!==ds.value).map(k=>`<option value="${esc(k)}">${esc(k)}</option>`).join('')||'<option value="">— butuh minimal 2 nomor kontrak —</option>'; if([...ke.options].some(o=>o.value===kv)) ke.value=kv;
      if(!$('#kf-mulai').value){ const t=todayLocal(); $('#kf-mulai').value=t.slice(0,8)+'01'; $('#kf-sampai').value=t; }
      const m=$('#kf-mulai').value, sp=$('#kf-sampai').value;
      const sel=rows.filter(r=>(r.kontrak||'')===ds.value&&r.tanggal>=m&&r.tanggal<=sp);
      const clash=sel.filter(r=>rows.some(x=>x.tanggal===r.tanggal&&(x.kontrak||'')===ke.value));
      prev.innerHTML=!ke.value?`<div class="box warn">PLTU ini baru punya satu nomor kontrak. Ajukan kontrak lain dulu lewat form di atas.</div>`
        :`<div class="box${clash.length||!sel.length?' warn':''}"><b>${sel.length} laporan</b> (${f1(sel.reduce((a,r)=>a+(+r.volume||0),0))} MT) dari <b class="mono">${esc(ds.value||'(tanpa nomor)')}</b> akan dipindah ke <b class="mono">${esc(ke.value)}</b>.${clash.length?`<br>⚠ ${clash.length} tanggal sudah punya laporan di kontrak tujuan (${clash.slice(0,6).map(r=>dLabel(r.tanggal)).join(', ')}${clash.length>6?', …':''}). Rapikan dulu tanggal tersebut di menu Lapor, atau persempit rentang tanggal.`:''}${!sel.length?'<br>Tidak ada laporan pada rentang ini.':''}</div>`;
      ok=!!(ke.value&&sel.length&&!clash.length&&m&&sp&&sp>=m);
    }
    $('#kf-go').disabled=!ok;
  };
  $('#kf-mode').querySelectorAll('button').forEach(b=>b.onclick=()=>{ KF.mode=b.dataset.m; $('#kf-err').hidden=true; draw(); });
  [psel,$('#kf-lama'),$('#kf-dari'),$('#kf-ke'),$('#kf-mulai'),$('#kf-sampai')].forEach(x=>x.onchange=draw); $('#kf-baru').oninput=draw;
  f.onsubmit=async ev=>{ ev.preventDefault(); const e=$('#kf-err'); e.hidden=true; const btn=$('#kf-go');
    if(btn.dataset.armed!=='1'){ btn.dataset.armed='1'; btn.textContent='Klik sekali lagi untuk konfirmasi'; setTimeout(()=>{ btn.dataset.armed=''; btn.textContent='Simpan perbaikan'; },6000); return; }
    btn.dataset.armed=''; btn.textContent='Simpan perbaikan'; btn.disabled=true;
    const pid=+psel.value; let res;
    if(KF.mode==='ganti') res=await S.sb.rpc('ganti_nomor_kontrak',{p_partner:pid,p_lama:$('#kf-lama').value,p_baru:$('#kf-baru').value.trim()});
    else res=await S.sb.rpc('pindah_laporan_kontrak',{p_partner:pid,p_dari:$('#kf-dari').value,p_ke:$('#kf-ke').value,p_mulai:$('#kf-mulai').value,p_sampai:$('#kf-sampai').value});
    if(res.error){ e.textContent=errMsg(res.error); e.hidden=false; btn.disabled=false; return; }
    const n=res.data?.dipindah??0;
    try{ const k=KF.mode==='ganti'?$('#kf-baru').value.trim():$('#kf-ke').value; localStorage.setItem('rmk.k.'+pid,k); }catch(_){}
    $('#kf-baru').value=''; toast(KF.mode==='ganti'?`Nomor kontrak diperbaiki · ${n} laporan ikut dipindah`:`${n} laporan dipindahkan ke kontrak ${$('#kf-ke').value}`); await reload(); };
  draw();
}
function renderKontrakRevisi(){
  const box=$('#kr-wrap'); if(!box) return; const list=(S.kr||[]).slice(0,30); box.hidden=!list.length; if(!list.length) return;
  $('#tbl-kr').innerHTML=`<thead><tr><th>Waktu</th><th>PLTU · Mitra</th><th>Perubahan</th><th class="r">Laporan</th><th>Oleh</th></tr></thead><tbody>${list.map(x=>{ const p=S.pById.get(x.partner_id); const pr=(S.profiles||[]).find(z=>z.id===x.user_id);
    return `<tr><td class="hint">${jam(Date.parse(x.created_at))}</td><td><strong>${esc(p?.name||'-')}</strong><br><span class="hint">PLTU ${esc(p?.plant||'-')}</span></td>
      <td>${x.jenis==='ganti'?`Ganti nomor <span class="mono">${esc(x.lama)}</span> → <span class="mono">${esc(x.baru)}</span>`:`Pindah laporan <span class="mono">${esc(x.lama||'(tanpa nomor)')}</span> → <span class="mono">${esc(x.baru)}</span><br><span class="hint">${dLabel(x.mulai)} – ${dLabel(x.sampai)}</span>`}</td>
      <td class="r num">${x.baris}</td><td class="hint">${esc(pr?.username||pr?.nama||'-')}</td></tr>`; }).join('')}</tbody>`;
}
function renderKontrakBaru(){
  const list=(S.kb||[]).filter(x=>x.status==='menunggu'); $('#kb-wrap').hidden=!list.length; if(!list.length) return;
  $('#tbl-kb').innerHTML=`<thead><tr><th>PLTU · Mitra</th><th>Nomor baru</th><th>Kontrak terdaftar</th><th>Diajukan</th><th></th></tr></thead><tbody>${list.map(x=>{ const p=S.pById.get(x.partner_id); const pr=S.profiles.find(z=>z.id===x.user_id);
    return `<tr data-id="${x.id}"><td><strong>${esc(p?.name||'-')}</strong><br><span class="hint">PLTU ${esc(p?.plant||'-')}</span></td><td><span class="mono">${esc(x.nomor)}</span>${x.catatan?`<br><span class="hint">${esc(x.catatan)}</span>`:''}</td>
      <td class="hint mono">${esc(kontrakOf(p).join(', ')||'—')}</td><td class="hint">${esc(pr?.username||pr?.nama||'-')}<br>${dLong(String(x.created_at).slice(0,10))}</td>
      <td style="white-space:nowrap"><button class="btn sm" data-ok type="button">Setujui</button> <button class="btn danger sm" data-no type="button">Tolak</button></td></tr>`; }).join('')}</tbody>`;
  $('#tbl-kb').querySelectorAll('tr[data-id]').forEach(tr=>{ const id=+tr.dataset.id;
    tr.querySelector('[data-ok]').onclick=async ev=>{ ev.currentTarget.disabled=true; const {error}=await S.sb.rpc('setujui_kontrak',{p_id:id}); if(error){ toast(errMsg(error)); ev.currentTarget.disabled=false; return; } toast('Kontrak disetujui'); await reload(); };
    const no=tr.querySelector('[data-no]'); no.onclick=async()=>{ if(no.dataset.armed!=='1'){ no.dataset.armed='1'; no.textContent='Yakin tolak?'; return; }
      const {error}=await S.sb.from('kontrak_baru').update({status:'ditolak'}).eq('id',id); if(error){ toast(errMsg(error)); return; } toast('Permintaan ditolak'); await reload(); }; });
}
/* ---------- mitra: PIC ---------- */
function renderPic(){
  const box=$('#m-pic'); const ro=!!S.preview; box.hidden=false;
  const prof=ro?(S.profiles||[]).find(p=>p.id===S.preview)||{}:S.profile||{};
  const extra=ro?(S.pics||[]).filter(x=>x.user_id===S.preview):(S.my.pics||[]);
  const card=(k,nama,hp,jab,utama)=>`<div class="pic" data-k="${k}"><div class="who"><strong>${esc(nama||'—')}${utama?' <span class="chip">PIC utama</span>':''}</strong><span class="hint">${esc(hp||'No. HP belum diisi')}${jab?' · '+esc(jab):''}</span></div>${ro?'':`<div class="act"><button class="btn ghost sm" data-ed type="button">Ubah</button>${utama?'':`<button class="btn ghost sm" data-main type="button">Jadikan utama</button><button class="btn danger sm" data-del type="button">Hapus</button>`}</div>`}</div>`;
  $('#m-pic-list').innerHTML=card('u',prof.nama,prof.hp,'',true)+extra.map(x=>card(x.id,x.nama,x.hp,x.jabatan,false)).join('');
  $('#m-pic-add').hidden=ro; if(ro) return;
  const run=async(fn,msg)=>{ try{ await fn(); toast(msg); await reload(); }catch(e){ toast(errMsg(e)); } };
  const chk=e=>{ if(e) throw e; };
  $('#m-pic-list').querySelectorAll('.pic').forEach(el=>{ const k=el.dataset.k, x=k==='u'?null:extra.find(p=>String(p.id)===k);
    el.querySelector('[data-ed]').onclick=()=>{ const v=x||{nama:prof.nama,hp:prof.hp,jabatan:''};
      el.innerHTML=`<form novalidate><div class="field"><label>Nama PIC</label><input data-f="nama" maxlength="60" value="${esc(v.nama||'')}"></div><div class="field"><label>No. HP / WhatsApp</label><input data-f="hp" maxlength="20" inputmode="tel" value="${esc(v.hp||'')}"></div>${x?`<div class="field"><label>Jabatan / tugas</label><input data-f="jab" maxlength="40" value="${esc(v.jabatan||'')}"></div>`:''}<div class="row"><button class="btn sm" type="submit">Simpan</button><button class="btn ghost sm" type="button" data-cancel>Batal</button></div></form>`;
      const f=el.querySelector('form'); f.querySelector('input').focus();
      el.querySelector('[data-cancel]').onclick=renderPic;
      f.onsubmit=ev=>{ ev.preventDefault(); const g=n=>f.querySelector(`[data-f=${n}]`)?.value.trim()||'';
        if(g('nama').length<2){ toast('Isi nama PIC'); return; }
        run(async()=>{ if(!x){ const {error}=await S.sb.rpc('ubah_pic_utama',{p_nama:g('nama'),p_hp:g('hp')}); chk(error); }
          else { const {error}=await S.sb.from('pic_tambahan').update({nama:g('nama'),hp:g('hp')||null,jabatan:g('jab')||null}).eq('id',x.id); chk(error); } },'PIC disimpan'); }; };
    const del=el.querySelector('[data-del]'); if(del) del.onclick=()=>{ if(del.dataset.armed!=='1'){ del.dataset.armed='1'; del.textContent='Yakin hapus?'; return; }
      run(async()=>{ const {error}=await S.sb.from('pic_tambahan').delete().eq('id',x.id); chk(error); },'PIC dihapus'); };
    const mn=el.querySelector('[data-main]'); if(mn) mn.onclick=()=>{ const old={nama:prof.nama,hp:prof.hp}; run(async()=>{
      let {error}=await S.sb.rpc('ubah_pic_utama',{p_nama:x.nama,p_hp:x.hp||''}); chk(error);
      if(old.nama){ ({error}=await S.sb.from('pic_tambahan').update({nama:old.nama,hp:old.hp||null,jabatan:null}).eq('id',x.id)); }
      else ({error}=await S.sb.from('pic_tambahan').delete().eq('id',x.id)); chk(error); },x.nama+' menjadi PIC utama'); };
  });
  $('#m-pic-add').onsubmit=async ev=>{ ev.preventDefault(); const e=$('#pa-err'); e.hidden=true;
    const nama=$('#pa-nama').value.trim(), hp=$('#pa-hp').value.trim(), jab=$('#pa-jab').value.trim();
    if(nama.length<2||!hp){ e.textContent='Isi nama dan nomor HP PIC.'; e.hidden=false; return; }
    if(extra.length>=10){ e.textContent='Maksimal 10 PIC tambahan.'; e.hidden=false; return; }
    const {error}=await S.sb.from('pic_tambahan').insert({user_id:S.uid,nama,hp,jabatan:jab||null});
    if(error){ e.textContent=errMsg(error); e.hidden=false; return; }
    $('#pa-nama').value=''; $('#pa-hp').value=''; $('#pa-jab').value=''; toast('PIC ditambahkan'); await reload(); };
}
function renderMultiPlant(ctx){
  const box=$('#m-multi');
  if(ctx.partners.length>1){
    const t=todayLocal(), ym=t.slice(0,7);
    const rows=ctx.partners.map(p=>{ const ser=ctx.series.get(pkey(p))||new Map(); let mtd=0,l30=0,last=null;
      for(const [d,o] of ser){ if(d.startsWith(ym)) mtd+=o.v; if(d>addDays(t,-30)&&d<=t) l30+=o.v; if(o.v>0&&(!last||d>last)) last=d; }
      const pc=ctx.pct[p.plant];
      return `<tr class="click" data-k="${esc(pkey(p))}" tabindex="0"><td><strong>${esc(p.plant)}</strong><br><span class="hint">${esc(p.name)}</span></td><td class="r num">${f1(mtd)}</td><td class="r num">${f0(l30)}</td><td class="r num">${last?dLabel(last):'—'}</td><td>${pc!=null?`<div class="meter" style="min-width:80px"><i style="width:${Math.min(100,pc)}%"></i></div><span class="hint">${Math.round(pc)}% target PLTU</span>`:'—'}</td><td class="r">${S.preview?'':`<a class="btn ghost sm" href="#lapor" data-lapor="${esc(pkey(p))}">Lapor</a>`}</td></tr>`; });
    $('#tbl-multi').innerHTML=`<thead><tr><th>PLTU · nama mitra</th><th class="r">Bulan ini (MT)</th><th class="r">30 hari (MT)</th><th class="r">Kirim terakhir</th><th>Progres PLTU</th><th></th></tr></thead><tbody>${rows.join('')}</tbody>`;
    $('#m-multi-sub').textContent=`${ctx.plants.length} PLTU · ${ctx.partners.length} kontrak pasokan`;
    $('#tbl-multi').querySelectorAll('tr.click').forEach(tr=>{ const go=()=>{S.mp=tr.dataset.k;renderBeranda();scrollTo({top:0,behavior:'smooth'});}; tr.onclick=e=>{ if(e.target.closest('[data-lapor]')) return; go(); }; tr.onkeydown=e=>{if(e.key==='Enter')go();}; });
    $('#tbl-multi').querySelectorAll('[data-lapor]').forEach(a=>a.onclick=()=>{S.mp=a.dataset.lapor;});
    box.hidden=false;
  } else box.hidden=true;
  const wrap=$('#m-add'); if(S.preview){ wrap.hidden=true; return; } wrap.hidden=false;
  const r=S.my.req, st=$('#m-add-status');
  const linked=new Set(ctx.partners.map(pkey));
  const pend=r&&!r.staf&&r.status==='menunggu'&&(r.plants&&r.plants.length?r.plants:[r.plant]).some(p=>!ctx.plants.includes(p));
  st.innerHTML=pend?`<div class="notice">Permintaan tambahan <strong>PLTU ${esc((r.plants&&r.plants.length?r.plants:[r.plant]).filter(p=>!ctx.plants.includes(p)).join(', '))}</strong> sedang menunggu persetujuan admin PLN EPI.</div>`
    :r&&r.status==='ditolak'?`<div class="notice warn">Permintaan PLTU ${esc(r.plant||'')} tidak disetujui. ${esc(r.alasan||'')}</div>`:'';
  const abox=$('#m-add-plants'); const co=ctx.partners[0]?.name||S.profile?.username||'';
  const mineP=new Set(ctx.plants); const reg=coPlants(co);
  const key=S.katalog.length+'|'+ctx.plants.join(',');
  if(abox.dataset.init!==key){ abox.dataset.init=key; abox.innerHTML=pickHtml(katPlants(),new Set(pend?(r.plants||[r.plant]).filter(p=>!mineP.has(p)):[]),reg,mineP); kpRender($('#m-kp'),picked(abox),pend?r.kontrak_pltu:null); }
  abox.onchange=()=>kpRender($('#m-kp'),picked(abox));
  $('#m-add-form').onsubmit=async ev=>{ ev.preventDefault(); const e=$('#m-add-err'); e.hidden=true;
    const plants=picked(abox); if(!plants.length){ e.textContent='Centang minimal satu PLTU tambahan.'; e.hidden=false; return; }
    const miss=kpMissing($('#m-kp'),plants); if(miss){ e.textContent=kpFail($('#m-kp'),miss); e.hidden=false; return; }
    const bad=kpBad($('#m-kp')); if(bad){ e.textContent=`"${bad.value.trim()}" bukan nomor kontrak yang dikenali (contoh: 0680.PJ).`; e.hidden=false; bad.focus(); return; }
    const partner=co.trim().replace(/\|/g,'/'); const baru=!plants.every(p=>reg.has(p));
    const {error}=await S.sb.from('permintaan').upsert({user_id:S.uid,plant:plants[0],plants,partner_name:partner,...kpPack($('#m-kp'),plants),baru,staf:false,pic:r?.pic||S.profile?.nama||null,hp:r?.hp||S.profile?.hp||null,status:'menunggu',alasan:null},{onConflict:'user_id'});
    if(error){ e.textContent=errMsg(error); e.hidden=false; return; }
    toast('Permintaan PLTU tambahan terkirim'); await reload(); };
}
function renderIsu(){
  const ctx=mitraCtx(); if(!ctx) return;
  const U=ctx.umpan.map(u=>({id:u.issue_id,title:u.judul||'',text:u.teks||'',cat:u.kategori,date:u.tanggal||'',end:u.tanggal_akhir||u.tanggal||'',status:u.status||'open',pesan:u.pesan||'',partner:u.partner,plant:u.plant,src:String(u.issue_id).startsWith('mitra-')?'Laporan Anda':'Pemantauan PLN EPI'}));
  for(const p of ctx.partners) for(const [d,o] of ctx.series.get(pkey(p))||[]) if(o.src==='online'&&o.kendala&&o.kendala!=='none'){ const id=slug('mitra-'+p.id+'-'+d); if(!U.some(u=>u.id===id)) U.push({id,title:'',text:o.e.ket||'',cat:o.kendala,date:d,end:d,status:'open',pesan:'',partner:p.name,plant:p.plant,src:'Laporan Anda'}); }
  U.sort((a,b)=>String(b.end).localeCompare(String(a.end)));
  $('#m-isu-count').textContent=`${U.length} catatan`;
  $('#m-isu').innerHTML=U.length?U.map(u=>`<article class="issue"><div class="issue-h"><span class="chip">${esc(CATS[u.cat]?.label||'')}</span>${ctx.partners.length>1?`<strong>${esc((u.partner||'')+(ctx.plants.length>1&&u.plant?' · '+u.plant:''))}</strong>`:''}<span class="when">${esc(u.src)}${u.date?' · '+(u.end&&u.end!==u.date?dLabel(u.date)+' – '+dLabel(u.end):dLabel(u.date)):''}</span></div>
     ${u.title?`<p><strong>${esc(u.title)}</strong></p>`:''}${u.text?`<p style="color:var(--ink-2)">${esc(u.text)}</p>`:''}
     ${u.pesan?`<div class="fu-view"><strong>Tanggapan PLN EPI:</strong> ${esc(u.pesan)}</div>`:''}
     ${(CATS[u.cat]?.mitra||[]).length?`<details><summary>Saran langkah untuk Anda</summary><ul>${CATS[u.cat].mitra.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></details>`:''}</article>`).join('')
    :'<p class="empty">Belum ada kendala. Laporkan kendala lewat formulir Lapor Harian agar PLN EPI bisa membantu.</p>';
  $('#m-guide').innerHTML=CAT_ORDER.filter(k=>k!=='lainnya').map(k=>`<div class="alert info"><div class="alert-h"><strong>${esc(CATS[k].label)}</strong></div><ul>${CATS[k].mitra.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`).join('');
}
function renderDaftar(){
  const r=S.my.req, st=$('#daftar-status'), form=$('#reg-form');
  if(S.role==='dicabut'){ $('#daftar-title').textContent='Akses dicabut'; st.innerHTML='<div class="notice warn">Akses untuk akun ini telah dicabut oleh PLN EPI. Hubungi PIC PLN EPI Kalimantan bila perlu dibuka kembali.</div>'; form.hidden=true; return; }
  if(r&&r.status==='ditolak'){ $('#daftar-title').textContent='Permintaan ditolak'; st.innerHTML=`<div class="notice warn">${esc(r.alasan||'Permintaan tidak disetujui.')} Anda dapat memperbaiki data dan mengirim ulang.</div>`; }
  else if(r&&r.status==='menunggu'){ $('#daftar-title').textContent='Menunggu persetujuan'; st.innerHTML=`<div class="notice">Permintaan untuk <strong>${esc(r.staf?'akses staf PLN EPI':r.partner_name)}</strong>${r.staf?'':` (PLTU ${esc((r.plants&&r.plants.length?r.plants:[r.plant]).join(', '))})`} sudah terkirim ${r.created_at?dLong(String(r.created_at).slice(0,10)):''}. Halaman akan terbuka otomatis setelah disetujui admin PLN EPI.</div>`; $('#r-submit').textContent='Perbarui permintaan'; }
  else if(r&&r.status==='disetujui'){ $('#daftar-title').textContent='Menyiapkan akses'; st.innerHTML='<div class="notice">Permintaan Anda sudah disetujui. Muat ulang halaman bila tampilan belum berubah.</div>'; }
  else { $('#daftar-title').textContent='Daftarkan akun mitra'; st.innerHTML=''; $('#r-submit').textContent='Kirim permintaan akses'; }
  form.hidden=false;
  const pa=$('#r-partner'), box=$('#r-plants'), stf=$('#r-staf');
  if(pa.dataset.init===String(S.katalog.length)) return;
  pa.dataset.init=String(S.katalog.length);
  pa.innerHTML='<option value="">— pilih perusahaan —</option>'+coList().map(n=>`<option value="${esc(n)}">${esc(coLabel(n))}</option>`).join('')+'<option value="__new">Perusahaan lain (belum ada di daftar)…</option>';
  const coName=()=>pa.value==='__new'?$('#r-new').value.trim():pa.value;
  const draw=keep=>{ const reg=pa.value&&pa.value!=='__new'?coPlants(pa.value):new Set(); box.innerHTML=pickHtml(katPlants(),keep||reg,reg); };
  pa.onchange=()=>{ $('#r-new-wrap').hidden=stf.checked||pa.value!=='__new'; draw(); };
  const mirip=()=>{ const el=$('#r-mirip'), t=$('#r-new').value.trim(); if(pa.value!=='__new'||normCo(t).length<3){ el.hidden=true; return; }
    const hits=coList().filter(n=>S.katalog.some(k=>k.partner===n&&namaHit(t,{name:k.partner,nama_lengkap:k.nama_lengkap,alias:k.alias||[]})));
    if(!hits.length){ el.hidden=true; return; }
    el.innerHTML='Apakah perusahaan Anda sudah terdaftar dengan singkatan berikut? '+hits.slice(0,4).map(n=>`<button type="button" class="btn sm" data-co="${esc(n)}">Ya, ${esc(coLabel(n))}</button>`).join(' ')+'<br><span class="hint">Pilih bila benar, agar laporan Anda tidak tercatat sebagai mitra baru (dobel).</span>';
    el.hidden=false; el.querySelectorAll('[data-co]').forEach(b=>b.onclick=()=>{ pa.value=b.dataset.co; pa.dispatchEvent(new Event('change')); el.hidden=true; }); };
  $('#r-new').oninput=mirip; pa.addEventListener('change',mirip);
  const tog=()=>{ $('#r-partner-wrap').hidden=stf.checked; $('#r-plants-wrap').hidden=stf.checked; $('#r-kontrak-wrap').hidden=stf.checked; $('#r-jenis-wrap').hidden=stf.checked; $('#r-new-wrap').hidden=stf.checked||pa.value!=='__new'; }; stf.onchange=tog;
  draw();
  if(r&&r.staf){ stf.checked=true; }
  else if(r){ const v=bestMatch(coList(),r.partner_name||''); if(v) pa.value=v; else { pa.value='__new'; $('#r-new').value=r.partner_name||''; } draw(new Set((r.plants&&r.plants.length?r.plants:[r.plant]).filter(Boolean))); }
  tog();
  if(r){ $('#r-pic').value=r.pic||''; $('#r-hp').value=r.hp||''; }
  jnRender($('#r-jenis'),r?.jenis||(()=>{ const p=S.pByKey?.get?.((r?.plant||'')+'|'+(r?.partner_name||'')); return p?.jenis?String(p.jenis).split('/'):[]; })());
  kpRender($('#r-kp'),picked(box),r?.kontrak_pltu||null); box.onchange=()=>kpRender($('#r-kp'),picked(box));
  pa.addEventListener('change',()=>kpRender($('#r-kp'),picked(box)));
  form.onsubmit=async ev=>{ ev.preventDefault(); const e=$('#r-err'); e.hidden=true;
    const staf=stf.checked; const baru=!staf&&pa.value==='__new'; const partner=staf?null:coName().replace(/\|/g,'/').replace(/\s+/g,' '); const plants=staf?[]:picked(box); const pic=$('#r-pic').value.trim(), hp=$('#r-hp').value.trim();
    const miss=staf?null:kpMissing($('#r-kp'),plants); const pk=staf?{kontrak:null,kontrak_pltu:null}:kpPack($('#r-kp'),plants);
    const jenis=staf?null:jnPack($('#r-jenis'));
    if(!staf&&(jnLainKosong($('#r-jenis'))||!jenis.length)){ e.textContent=jnLainKosong($('#r-jenis'))?'Tulis jenis biomassa lainnya, atau hapus centang "Lainnya".':'Pilih minimal satu jenis biomassa yang Anda pasok.'; e.hidden=false; return; }
    if((!staf&&(!partner||!plants.length))||!pic||!hp){ e.textContent=staf?'Isi nama dan nomor HP Anda.':!partner?'Pilih nama perusahaan Anda.':!plants.length?'Centang minimal satu PLTU yang Anda pasok.':'Lengkapi nama PIC dan nomor HP.'; e.hidden=false; return; }
    if(miss){ e.textContent=kpFail($('#r-kp'),miss); e.hidden=false; return; }
    const bad=staf?null:kpBad($('#r-kp')); if(bad){ e.textContent=`"${bad.value.trim()}" bukan nomor kontrak yang dikenali (contoh: 0680.PJ).`; e.hidden=false; bad.focus(); return; }
    const {error}=await S.sb.from('permintaan').upsert({user_id:S.uid,plant:staf?null:plants[0],plants,partner_name:partner,...pk,jenis,baru,staf,pic,hp,status:'menunggu',alasan:null},{onConflict:'user_id'});
    if(error){ e.textContent=errMsg(error); e.hidden=false; return; }
    toast('Permintaan terkirim'); await reload(); };
}

/* ---------- roles, routing ---------- */
const MGR_TABS=[['ringkasan','Ringkasan'],['pltu','Per PLTU'],['input','Input Harian'],['kendala','Kendala & Mitigasi'],['akses','Mitra & Akses']];
const MIT_TABS=[['beranda','Beranda'],['lapor','Lapor Harian'],['isu','Kendala & Tanggapan']];
const SEC={ringkasan:'v-ringkasan',pltu:'v-pltu',input:'v-input',kendala:'v-kendala',akses:'v-akses',beranda:'v-beranda',lapor:'v-input',isu:'v-isu',daftar:'v-daftar',guest:'v-guest',loading:'v-loading',login:'v-login'};
function tabsFor(){
  if(isMgr()) return MGR_TABS;
  if(mitraCtx()) return MIT_TABS;
  return [];
}
const TAB_ICON={ringkasan:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>',pltu:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M5 21V10l5 3V8l5 3V4h4v17"/></svg>',input:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',lapor:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',kendala:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>',isu:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',akses:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9"/><path d="M16 3.1a4 4 0 0 1 0 7.8"/></svg>',beranda:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9v12h14V9"/></svg>'};
const TAB_SHORT={ringkasan:'Ringkasan',pltu:'PLTU',input:'Input',kendala:'Kendala',akses:'Mitra',beranda:'Beranda',lapor:'Lapor',isu:'Tanggapan'};
let lastTabsKey='';
function initMe(){ const b=$('#me-btn'); if(!b||b.dataset.on) return; b.dataset.on='1';
  b.onclick=e=>{ e.stopPropagation(); const o=document.querySelector('header.top').classList.toggle('me-open'); b.setAttribute('aria-expanded',String(o)); };
  document.addEventListener('click',e=>{ const h=document.querySelector('header.top'); if(h.classList.contains('me-open')&&!e.target.closest('.asof')){ h.classList.remove('me-open'); b.setAttribute('aria-expanded','false'); } }); }
function applyRole(){
  initCari(); $('#cari-btn').hidden=!(isMgr()&&!S.preview);
  initMe(); $('#me-btn').hidden=!S.uid; $('#me-btn').textContent=((S.profile?.username||S.email||'?').trim()[0]||'?').toUpperCase();
  const tabs=tabsFor(); const key=tabs.map(t=>t[0]).join()+'|'+S.preview;
  if(key!==lastTabsKey){ lastTabsKey=key;
    $('#tabs').innerHTML=tabs.map(([v,l])=>`<a href="#${v}" data-v="${v}"><span class="ti" aria-hidden="true">${TAB_ICON[v]||''}</span><span class="tl">${esc(l)}</span><span class="ts" aria-hidden="true">${esc(TAB_SHORT[v]||l)}</span>${v==='kendala'||v==='akses'?'<span class="badge" hidden></span>':''}</a>`).join(''); }
  const chip=$('#role-chip');
  if(isMgr()){ chip.textContent='Admin · akses penuh'; chip.hidden=false; }
  else { const c=mitraCtx(); if(c){ chip.textContent='Mitra · '+[...new Set(c.partners.map(p=>p.name))].join(', ')+(c.plants.length>1?` · ${c.plants.length} PLTU`:''); chip.hidden=false; } else chip.hidden=true; }
  $('#user-box').hidden=!S.uid; $('#user-email').textContent=S.profile?.username||S.email||'';
  const pb=$('#preview-bar'); pb.hidden=!S.preview;
  if(S.preview){ const r=profOf(S.preview); $('#preview-text').textContent=`Pratinjau: halaman ini persis seperti yang dilihat ${r.username||r.nama||'mitra'}.`; }
  $('#foot').textContent = isMgr()
    ? 'Sumber: file “2026 REALISASI MITRA KALIMANTAN” (Rekap Jan–Mar, harian per mitra Apr–3 Nov 2026) ditambah laporan harian mitra. Target Waiver dapat diubah admin. Data hanya terbuka untuk akun yang login sesuai perannya.'
    : 'Data pengiriman Anda bersumber dari pencatatan PLN EPI dan laporan harian Anda. Hubungi PIC PLN EPI Kalimantan bila ada selisih.';
}
function route(){
  const tabs=tabsFor().map(t=>t[0]); let v=location.hash.slice(1);
  if(!S.role||(S.role==='manager'&&!S.M)) v='loading'; else if(S.role==='login') v='login'; else if(S.role==='guest') v='guest'; else if(!tabs.length) v='daftar'; else if(!tabs.includes(v)) v=tabs[0];
  S.view=v;
  Object.values(SEC).forEach(id=>{ const el=$('#'+id); if(el) el.hidden=true; }); $('#'+SEC[v]).hidden=false;
  document.querySelectorAll('nav a').forEach(a=>{ if(a.dataset.v===v) a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current'); });
  if(v==='input'||v==='lapor') initForm();
  renderView();
}
function renderView(){ hideTip(); const v=S.view;
  try{
    if(isMgr()&&S.M){ if(v==='ringkasan') renderRingkasan(); else if(v==='pltu') renderPltu(); else if(v==='input') renderInputSide(); else if(v==='kendala') renderKendala(); else if(v==='akses') renderAkses(); badges(); }
    else if(v==='beranda') renderBeranda(); else if(v==='isu') renderIsu(); else if(v==='lapor') renderInputSide(); else if(v==='daftar') renderDaftar();
  }catch(e){ console.error(e); }
}
function refresh(){
  if(S.role==='manager'){ prepBase(); S.M=build(); $('#asof-text').textContent='Data s/d '+dLong(S.M.asOf)+syncLabel(); if(!S.filtersReady){ S.filtersReady=true; initKendalaFilters(); } }
  const before=S.view; applyRole();
  const tabs=tabsFor().map(t=>t[0]);
  if(before==='loading'||before==='daftar'||(tabs.length&&!tabs.includes(before))) route(); else renderView();
}
let rt; addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(renderView,150);});
addEventListener('hashchange',route);
function toast(m){ const t=$('#toast'); t.textContent=m; t.hidden=false; clearTimeout(toast.t); toast.t=setTimeout(()=>t.hidden=true,2600); }

/* ---------- csv ---------- */
function exportCSV(){
  const rows=[['Tanggal','PLTU','Mitra','Realisasi (MT)','Sumber','Kendala','Keterangan']];
  const keys=[...S.M.daily.keys()].sort((a,b)=>a.split('|')[2].localeCompare(b.split('|')[2])||a.localeCompare(b));
  for(const k of keys){ const [pl,pa,d]=k.split('|'); const o=S.M.daily.get(k); rows.push([d,pl,pa,String(o.v).replace('.',','),o.src==='mitra'?'Input online':'Excel',o.e?CATS[o.e.kendala]?.label||'':'',o.e?.ket||'']); }
  const csv='﻿'+rows.map(r=>r.map(c=>/[;"\n]/.test(c)?'"'+String(c).replace(/"/g,'""')+'"':c).join(';')).join('\n');
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'})); a.download=`realisasi-mitra-kalimantan-${S.M.asOf}.csv`; document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);
}

/* ---------- data loading ---------- */
async function fetchAll(table,select,orders){
  let out=[],from=0;
  for(;;){ let q=S.sb.from(table).select(select); for(const o of orders) q=q.order(o,{ascending:true}); const {data,error}=await q.range(from,from+999); if(error) throw error; out=out.concat(data); if(data.length<1000) break; from+=1000; }
  return out;
}
const must=async p=>{ const {data,error}=await p; if(error) throw error; return data; };
async function loadKi(){ const [r,b,kr]=await Promise.all([S.sb.from('kontrak_info').select('*'),S.sb.from('realisasi_bulanan').select('*'),S.sb.from('kontrak_revisi').select('*').order('created_at',{ascending:false}).limit(50)]); S.kr=kr.error?[]:(kr.data||[]); S.ki=new Map((r.error?[]:r.data||[]).map(x=>[x.partner_id+'|'+x.kontrak,x]));
  S.rb=b.error?[]:(b.data||[]); S.rbBy=new Map(); for(const x of S.rb){ const a=S.rbBy.get(x.partner_id)||new Array(12).fill(0); a[x.bulan-1]+=+x.volume||0; S.rbBy.set(x.partner_id,a); } }
const rbOf=pid=>S.rbBy?.get(pid)||null;
async function loadManager(){
  const [plants,partners,rows,cat,tl,profiles,akses,req,ann,pics,kb]=await Promise.all([
    must(S.sb.from('plants').select('*').order('urut')), fetchAll('partners','*',['id']), fetchAll('realisasi','*',['tanggal','partner_id','kontrak']),
    fetchAll('catatan','*',['id']), fetchAll('tindak_lanjut','*',['issue_id']), fetchAll('profiles','*',['created_at','id']),
    fetchAll('akses','*',['user_id','partner_id']), fetchAll('permintaan','*',['created_at','user_id']),
    must(S.sb.from('pengumuman').select('*').order('created_at',{ascending:false}).limit(50)),
    (async()=>{ const r=await S.sb.from('pic_tambahan').select('*').order('created_at'); return r.data||[]; })(),
    (async()=>{ const r=await S.sb.from('kontrak_baru').select('*').order('created_at'); return r.data||[]; })()]);
  Object.assign(S,{plantsRaw:plants,partnersRaw:partners,rows,catatan:cat,profiles,akses,req,ann,pics,kb});
  await loadKi();
  S.plantOrder=Object.fromEntries(plants.map((p,i)=>[p.name,i]));
  S.followups=new Map(tl.map(t=>[t.issue_id,t]));
  S.pById=new Map(partners.map(p=>[p.id,p])); S.pByKey=new Map(partners.map(p=>[p.plant+'|'+p.name,p]));
  const [st,lg]=await Promise.all([S.sb.from('pengaturan').select('*').eq('kunci','excel_url').maybeSingle(), S.sb.from('sinkron_log').select('*').order('waktu',{ascending:false}).limit(8)]);
  S.sync={ready:!st.error&&!lg.error, url:st.data?.nilai||'', log:lg.data||[]};
}
async function loadMitra(){
  const [partners,rows,prog,umpan,ann,req,kat,pics,kb]=await Promise.all([
    fetchAll('partners','*',['id']), fetchAll('realisasi','*',['tanggal','partner_id','kontrak']), must(S.sb.rpc('progres_pltu')), must(S.sb.rpc('umpan_saya')),
    must(S.sb.from('pengumuman').select('*').order('created_at',{ascending:false}).limit(20)),
    must(S.sb.from('permintaan').select('*').eq('user_id',S.uid).maybeSingle()), (async()=>{ const a=await S.sb.rpc('katalog_lengkap'); if(!a.error&&a.data) return a.data; return must(S.sb.rpc('katalog')); })(),
    (async()=>{ const r=await S.sb.from('pic_tambahan').select('*').order('created_at'); return r.data||[]; })(),
    (async()=>{ const r=await S.sb.from('kontrak_baru').select('*').order('created_at'); return r.data||[]; })()]);
  S.my.pics=pics; S.my.kb=kb; await loadKi();
  S.my.partners=S.role==='mitra'?partners:[]; S.my.rows=rows; S.my.umpan=umpan; S.my.req=req; S.katalog=kat; S.ann=ann;
  S.my.pct=Object.fromEntries((prog||[]).filter(x=>x.pct!=null).map(x=>[x.plant,+x.pct]));
  S.plantOrder=Object.fromEntries([...new Set(kat.map(k=>k.plant))].map((p,i)=>[p,i]));
}
/* Versi situs: halaman yang masih terbuka dengan kode lama dimuat ulang otomatis */
const MY_VER=(document.querySelector('script[src*="app.js"]')?.src.match(/[?&]v=(\d+)/)||[])[1]||'';
let verWarned=false;
async function cekVersi(){ if(!MY_VER) return;
  try{ const h=await fetch(location.pathname+'?cek='+Date.now(),{cache:'no-store'}).then(r=>r.text()); const v=(h.match(/app\.js\?v=(\d+)/)||[])[1];
    if(!v||v===MY_VER) return;
    if(!bulkDirty()&&!document.querySelector('#entry-form input:focus')){ location.reload(); return; }
    if(!verWarned){ verWarned=true; toast('Versi baru dashboard tersedia. Simpan pekerjaan Anda lalu muat ulang halaman.'); } }catch(e){} }
let loading=null, lastLoad=0;
async function reload(){
  if(loading) return loading;
  loading=(async()=>{
    try{
      const prof=await must(S.sb.from('profiles').select('*').eq('id',S.uid).maybeSingle());
      S.profile=prof; const role=prof?.role||'pending';
      if(role==='manager'){ S.role='manager'; await loadManager(); }
      else { if(S.role==='manager'){ S.preview=null; } S.role=role==='mitra'?'mitra':role==='dicabut'?'dicabut':'pending'; await loadMitra(); }
      lastLoad=Date.now(); refresh(); cekVersi();
    }catch(e){ console.error(e); toast('Gagal memuat data: '+errMsg(e)); }
    finally{ loading=null; }
  })();
  return loading;
}
let rtT=null;
function subscribeRealtime(){
  const kick=()=>{ clearTimeout(rtT); rtT=setTimeout(reload,1500); };
  S.sb.channel('rmk').on('postgres_changes',{event:'*',schema:'public',table:'realisasi'},kick).on('postgres_changes',{event:'*',schema:'public',table:'permintaan'},kick).subscribe();
  addEventListener('focus',()=>{ if(Date.now()-lastLoad>60000) reload(); });
  setInterval(()=>{ if(document.visibilityState==='visible') reload(); },180000);
}

/* ---------- login ---------- */
const AKUN_DOMAIN='akun.realisasi-biomassa-kalimantan.netlify.app';
const toLoginEmail=u=>{ u=String(u||'').trim(); if(u.includes('@')) return u.toLowerCase();
  const s=u.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'.').replace(/^\.+|\.+$/g,'').slice(0,40); return s?s+'@'+AKUN_DOMAIN:''; };
function initLogin(){
  const busy=(b,on,txt)=>{ b.disabled=on; if(txt) b.textContent=txt; };
  const setTab=t=>{ $('#auth-in').setAttribute('aria-selected',String(t==='in')); $('#auth-up').setAttribute('aria-selected',String(t==='up'));
    $('#login-form').hidden=t!=='in'; $('#signup-form').hidden=t!=='up'; if(t==='up') loadPltu(); try{ history.replaceState(null,'',t==='up'?'#daftar':'#'); }catch(e){} };
  $('#auth-in').onclick=()=>setTab('in'); $('#auth-up').onclick=()=>setTab('up');
  $('#go-signup').onclick=ev=>{ ev.preventDefault(); const n=$('#l-email').value.trim(); if(n&&!$('#s-co').value){ $('#s-co').value=n; $('#s-user').value=n; } setTab('up'); $('#s-co').focus(); };
  document.querySelectorAll('[data-eye]').forEach(b=>b.onclick=()=>{ const i=$('#'+b.dataset.eye); const show=i.type==='password'; i.type=show?'text':'password'; b.textContent=show?'Sembunyikan':'Lihat'; if(b.dataset.eye==='s-pass') $('#s-pass2').type=i.type; });
  setTab(location.hash==='#daftar'?'up':'in');

  /* ---- masuk ---- */
  const le=$('#login-err');
  $('#login-form').onsubmit=async ev=>{ ev.preventDefault(); le.hidden=true; const btn=$('#l-go'); if(btn.disabled) return;
    const nama=$('#l-email').value.trim().replace(/\s+/g,' '), pw=$('#l-pass').value;
    const fail=h=>{ le.innerHTML=h; le.hidden=false; busy(btn,false,'Masuk'); const a=le.querySelector('a'); if(a) a.onclick=e=>{ e.preventDefault(); $('#go-signup').click(); }; };
    if(!nama||!pw) return fail('Isi nama pengguna dan password.');
    busy(btn,true,'Memeriksa…');
    const {error}=await S.sb.auth.signInWithPassword({email:toLoginEmail(nama),password:pw});
    if(!error){ location.hash=''; location.reload(); return; }
    if(/invalid/i.test(error.message)){ const {data:free}=await S.sb.rpc('nama_tersedia',{nama});
      return fail(free===true?`Nama pengguna <strong>${esc(nama)}</strong> belum terdaftar. Periksa ejaannya, atau <a href="#">daftar akun baru</a>.`:'Password salah. Coba lagi, atau minta admin PLN EPI Kalimantan mereset password Anda.'); }
    fail(/rate|many/i.test(error.message)?'Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.':esc(error.message)); };

  /* ---- daftar ---- */
  const se=$('#signup-err'); let userEdited=false;
  $('#s-user').oninput=()=>{ userEdited=true; };
  $('#s-co').oninput=()=>{ if(!userEdited){ const v=$('#s-co').value.replace(/\s+/g,' ').trim(); $('#s-user').value=v.length>40?v.slice(0,40).trim():v; } };
  jnRender($('#s-jenis'),[]);
  const tog=()=>{ document.querySelectorAll('#signup-form [data-mitra]').forEach(x=>x.hidden=$('#s-staf').checked); }; $('#s-staf').onchange=tog; tog();
  $('#signup-form').onsubmit=async ev=>{ ev.preventDefault(); se.hidden=true; const btn=$('#s-go'); if(btn.disabled) return;
    const fail=(m,f)=>{ se.textContent=m; se.hidden=false; busy(btn,false,'Daftar & kirim permintaan akses'); if(f) $(f).focus(); };
    const staf=$('#s-staf').checked, co=$('#s-co').value.trim().replace(/\s+/g,' ').replace(/\|/g,'/'), plants=staf?[]:picked($('#s-plants'));
    const pic=$('#s-pic').value.trim(), hp=$('#s-hp').value.trim(), user=$('#s-user').value.trim().replace(/\s+/g,' '), pw=$('#s-pass').value, pw2=$('#s-pass2').value;
    if(!staf&&co.length<2) return fail('Isi nama perusahaan.','#s-co');
    if(!staf&&!plants.length) return fail('Centang minimal satu PLTU yang Anda pasok.');
    const miss=staf?null:kpMissing($('#s-kp'),plants); if(miss) return fail(kpFail($('#s-kp'),miss));
    const bad=staf?null:kpBad($('#s-kp')); if(bad){ bad.focus(); return fail(`"${bad.value.trim()}" bukan nomor kontrak yang dikenali (contoh: 0680.PJ).`); }
    const pk=staf?{kontrak:null,kontrak_pltu:null}:kpPack($('#s-kp'),plants);
    const jenis=staf?null:jnPack($('#s-jenis'));
    if(!staf&&jnLainKosong($('#s-jenis'))) return fail('Tulis jenis biomassa lainnya, atau hapus centang "Lainnya".','#s-jenis .jn-lain');
    if(!staf&&!jenis.length) return fail('Pilih minimal satu jenis biomassa yang Anda pasok.');
    if(pic.length<2) return fail('Isi nama PIC.','#s-pic');
    if(!/\d{6,}/.test(hp.replace(/\D/g,''))) return fail('Isi nomor HP yang bisa dihubungi.','#s-hp');
    if(user.length<3) return fail('Nama pengguna minimal 3 karakter.','#s-user');
    if(!/[a-z0-9]/i.test(user)||user.includes('@')) return fail('Nama pengguna hanya boleh huruf, angka, spasi, titik, atau tanda hubung.','#s-user');
    if(pw.length<8) return fail('Password minimal 8 karakter.','#s-pass');
    if(pw!==pw2) return fail('Ulangi password belum sama.','#s-pass2');
    busy(btn,true,'Mendaftarkan…');
    const {data:free}=await S.sb.rpc('nama_tersedia',{nama:user});
    if(free===false){ const alt=plants[0]?`${user} ${plants[0]}`:`${user} 2`; userEdited=true; $('#s-user').value=alt;
      $('#s-user-hint').textContent=`"${user}" sudah dipakai, kami sarankan "${alt}". Boleh diubah.`;
      return fail(`Nama pengguna "${user}" sudah dipakai. Sudah pernah daftar? Gunakan tab Masuk. Kalau belum, pakai nama pengguna yang kami sarankan lalu klik Daftar lagi.`,'#s-user'); }
    const {data,error}=await S.sb.auth.signUp({email:toLoginEmail(user),password:pw,options:{data:{username:user,pic,hp}}});
    if(error) return fail(/registered|exists|duplicate/i.test(error.message)?'Nama pengguna sudah dipakai. Ganti nama pengguna lalu coba lagi.':/rate|many/i.test(error.message)?'Terlalu banyak pendaftaran dari jaringan ini. Tunggu beberapa menit lalu coba lagi.':'Pendaftaran gagal: '+error.message);
    if(!data.session) return fail('Akun dibuat tetapi belum aktif. Hubungi admin PLN EPI Kalimantan.');
    busy(btn,true,'Mengirim permintaan…');
    const {error:e2}=await S.sb.from('permintaan').upsert({user_id:data.session.user.id,plant:staf?null:plants[0],plants,partner_name:staf?null:co,...pk,jenis,baru:false,staf,pic,hp,status:'menunggu',alasan:null},{onConflict:'user_id'});
    if(e2) console.error(e2);   // akun sudah ada; halaman berikut tetap menampilkan formulir permintaan
    location.hash=''; location.reload(); };
}
let pltuLoaded=false;
async function loadPltu(){ if(pltuLoaded) return; const box=$('#s-plants');
  const {data,error}=await S.sb.rpc('daftar_pltu');
  if(error||!data){ box.innerHTML='<span class="err">Daftar PLTU gagal dimuat. Muat ulang halaman.</span>'; return; }
  pltuLoaded=true; box.innerHTML=pickHtml(data.map(x=>x.name),new Set(),new Set()); kpRender($('#s-kp'),[]); box.onchange=()=>kpRender($('#s-kp'),picked(box)); }

/* ---------- reset password oleh manager ---------- */
async function resetPassword(uid,btn){
  const box=btn.closest('td'); if(box.querySelector('.rp')) return;
  const w=document.createElement('div'); w.className='rp row'; w.style.marginTop='6px';
  w.innerHTML='<input type="text" placeholder="Password baru (min. 8)" maxlength="40" style="width:170px" aria-label="Password baru"><button class="btn sm" type="button">Simpan</button>';
  box.appendChild(w); const inp=w.querySelector('input'); inp.focus();
  w.querySelector('button').onclick=async()=>{ const p=inp.value; if(p.length<8){ toast('Password minimal 8 karakter'); return; }
    const {data,error}=await S.sb.functions.invoke('reset-password',{body:{user_id:uid,password:p}});
    if(error||!data?.ok){ toast(data?.pesan||'Gagal mereset password'); return; }
    toast('Password diganti. Sampaikan ke mitra secara langsung.'); w.remove(); };
}

async function hapusAkun(uid,btn){
  const pr=profOf(uid); const nm=pr.username||pr.nama||'akun ini';
  if(btn.dataset.armed!=='1'){ btn.dataset.armed='1'; const n=[...S.entries.values()].filter(e=>e.uid===uid).length;
    btn.textContent='Yakin hapus akun?'; btn.title=`Akun ${nm} tidak bisa login lagi. ${n} laporan yang sudah diinput tetap tersimpan.`;
    toast(`Klik sekali lagi untuk menghapus akun ${nm}. ${n} laporannya tetap tersimpan.`);
    setTimeout(()=>{ if(btn.isConnected&&btn.dataset.armed==='1'){ btn.dataset.armed=''; btn.textContent='Hapus akun'; } },6000); return; }
  btn.disabled=true; btn.textContent='Menghapus…';
  try{ const {data,error}=await S.sb.functions.invoke('hapus-akun',{body:{user_id:uid}});
    if(error||!data?.ok) throw new Error(data?.pesan||'Gagal menghapus akun');
    S.openMng?.delete(uid); toast(data.pesan); await reload(); }
  catch(e){ toast(errMsg(e)); btn.disabled=false; btn.dataset.armed=''; btn.textContent='Hapus akun'; }
}

/* ---------- boot ---------- */
async function boot(){
  route();
  const C=window.RMK_CONFIG||{};
  if(!window.supabase||!C.SUPABASE_URL||/ISI_/.test(C.SUPABASE_URL+C.SUPABASE_ANON_KEY)){ S.role='guest'; $('#guest-text').textContent='Situs belum dihubungkan ke database. Isi SUPABASE_URL dan SUPABASE_ANON_KEY di file config.js (lihat PANDUAN).'; route(); return; }
  S.sb=supabase.createClient(C.SUPABASE_URL,C.SUPABASE_ANON_KEY);
  fetch('kalimantan.json').then(r=>r.json()).then(g=>{ S.geo=g; if(S.view==='ringkasan') renderMap(); }).catch(()=>{});
  $('#coord-edit').onclick=openCoordForm; $('#tgt-edit').onclick=openTargetForm; $('#ann-form').onsubmit=submitAnn;
  $('#btn-csv').hidden=false; $('#btn-csv').onclick=exportCSV;
  $('#preview-exit').onclick=()=>{ S.preview=null; applyRole(); location.hash='akses'; route(); };
  $('#logout').onclick=async()=>{ await S.sb.auth.signOut(); location.replace(location.pathname); };
  let recovering=false;
  
  const {data:{session}}=await S.sb.auth.getSession();
  if(recovering) return;
  if(!session){ S.role='login'; initLogin(); route(); return; }
  S.uid=session.user.id; S.email=session.user.email||'';
  await reload(); subscribeRealtime();
}
boot();
})();
