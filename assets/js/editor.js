(function () {
  const C = window.RUANG_SEKRETARIS_CONFIG;
  const A = window.RUANG_SEKRETARIS_API;
  const state = { document: null, dirty: false, dirtyRevision: 0, saving: false, photoQueue: [], previewUrls: new Map(), currentAssetUrls: new Map(), lastSavedAt: null, flushTimer: null, localDraftTimer: null };
  const LOCAL_DRAFT_PREFIX = 'ruang_sekretaris_osim_draft_';
  const uid = () => 'sec-' + Math.random().toString(36).slice(2, 10);
  const escapeHtml = value => String(value == null ? '' : value).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const sampleProposal = () => ({
    document_id: '', title: 'Proposal Kegiatan Class Meeting', doc_type: 'proposal', template_id: 'proposal-osim-v1', category: 'Dokumen Kegiatan', activity_name: 'Class Meeting', academic_year: '2026/2027', status: 'draft',
    sections: [
      { id:uid(), key:'cover', title:'Halaman Sampul', kind:'cover', content:'PROPOSAL KEGIATAN CLASS MEETING\nSEMESTER GANJIL\nTAHUN AJARAN 2026/2027\n\nORGANISASI SISWA INTRA MADRASAH (OSIM)\nMADRASAH ALIYAH NEGERI 1 MESUJI', table:[], images:[] },
      { id:uid(), key:'opening', title:'Kop Surat dan Pembukaan', content:'Kementerian Agama Republik Indonesia\nOrganisasi Siswa Intra Madrasah\nMAN 1 Mesuji\nJalan Masjid Agung No. 05 Simpang Pematang\nMesuji 34698\nEmail: osim.man1mesuji@gmail.com\n\nNomor: [Nomor proposal]\n\nPEMBUKAAN\n\nSegala puji hanya milik Allah Subhanahu Wa Ta’ala, Tuhan semesta alam, yang telah melimpahkan rahmat dan hidayah-Nya kepada kita semua. Shalawat dan salam semoga senantiasa tercurah kepada junjungan kita, Nabi Muhammad Shallallahu ‘Alaihi Wasallam, serta keluarga, sahabat, dan para pengikutnya hingga akhir zaman.\n\nAtas izin dan karunia-Nya, kami dari Organisasi Siswa Intra Madrasah (OSIM) dapat menyusun proposal kegiatan Class Meeting dengan mengusung tema “Tiga Angkatan, Satu Ikatan”.', table:[], images:[] },
      { id:uid(), key:'introduction', title:'I. Pendahuluan', content:'Pasca Ujian Akhir Semester, terdapat periode transisi sebelum penerimaan rapor yang sering kali menjadi waktu luang tanpa kegiatan belajar mengajar yang terstruktur. OSIM memandang perlu mengelola waktu tersebut secara positif dan terarah melalui kegiatan yang menumbuhkan semangat, solidaritas, kreativitas, serta sportivitas siswa.\n\nKegiatan ini merupakan contoh program kerja OSIM bidang Akademik, Olahraga, dan Seni. Dasar, arahan, serta persetujuan kegiatan dapat disesuaikan dengan ketentuan madrasah yang berlaku.', table:[], images:[] },
      { id:uid(), key:'goals', title:'II. Tujuan dan Tema Kegiatan', content:'TUJUAN\n1. Memberikan penyegaran setelah pelaksanaan asesmen akhir semester.\n2. Mempererat solidaritas dan kebersamaan antarsiswa.\n3. Mengisi waktu jeda dengan kegiatan positif dan konstruktif.\n4. Mengembangkan bakat, minat, dan potensi non-akademik.\n5. Menanamkan sportivitas, disiplin, dan kejujuran.\n6. Menumbuhkan kebanggaan terhadap kelas dan madrasah.\n\nTEMA\n“Tiga Angkatan, Satu Ikatan” yang bermakna sebagai wadah mempererat persaudaraan dan menciptakan keharmonisan antarang­katan.', table:[], images:[] },
      { id:uid(), key:'implementation', title:'III. Pelaksanaan Kegiatan', content:'Waktu pelaksanaan: Rabu–Kamis, 9–10 Desember 2026\nPembukaan: Pukul 07.45 WIB\nRentang lomba: Pukul 08.00 WIB sampai selesai\nTempat: MAN 1 Mesuji', table:[['No','Jenis Lomba','Waktu','Tempat','Peserta'],['1','Voli','Rabu, 08.00 WIB','Lapangan Voli MAN 1 Mesuji','6 peserta'],['2','Duet Song','Rabu, 08.00 WIB','Lapangan Badminton MAN 1 Mesuji','2 peserta'],['3','PS3','Kamis, 08.00 WIB','Aula MAN 1 Mesuji','2 peserta'],['4','Masak Nasi Goreng','Kamis, 08.00 WIB','Latar masing-masing kelas','2 putra dan 3 putri']], images:[] },
      { id:uid(), key:'committee', title:'IV. Kepanitiaan', content:'Susunan kepanitiaan di bawah ini merupakan contoh. Lengkapi nama, jabatan, dan penanggung jawab sesuai keputusan panitia yang disahkan.', table:[['No','Nama / Susunan Panitia','Jabatan / Tanggung Jawab'],['1','[Nama]','Ketua Pelaksana'],['2','[Nama]','Wakil Ketua Pelaksana'],['3','[Nama dan anggota]','Koordinator cabang lomba'],['4','[Nama dan anggota]','Konsumsi'],['5','[Nama dan anggota]','Dokumentasi'],['6','[Nama dan anggota]','Perlengkapan']], images:[] },
      { id:uid(), key:'budget', title:'V. Rencana Anggaran Biaya (RAB)', content:'Rincian anggaran berikut merupakan contoh dari dokumen Class Meeting yang diunggah. Periksa kembali harga dan kebutuhan sebelum proposal diajukan.', table:[['No','Jenis','Jenis Anggaran','Anggaran (Rp)','Sub Total (Rp)'],['1','Lomba Voli','Juara 1','40.000',''],['','','Juara 2','30.000',''],['','','Juara 3','25.000','95.000'],['2','Lomba Duet Song','Juara 1','30.000',''],['','','Juara 2','25.000',''],['','','Juara 3','20.000','75.000'],['3','Lomba PS3','Juara 1','30.000',''],['','','Juara 2','25.000',''],['','','Juara 3','20.000',''],['','','Sewa laptop','50.000','125.000'],['4','Lomba Masak Nasi Goreng','Juara 1','40.000',''],['','','Juara 2','30.000',''],['','','Juara 3','25.000','95.000'],['5','Konsumsi','Juri Duet Song','24.000',''],['','','Aqua 2 dus','44.000','68.000'],['6','Pembukaan','Spanduk 3×2 m','150.000',''],['','','Smoke bomb','45.000','195.000'],['7','Bungkus Hadiah','1 lusin lem tembak','24.000','24.000'],['','','TOTAL','','677.000']], images:[] },
      { id:uid(), key:'closing', title:'Penutup', content:'Demikian Proposal Kegiatan Class Meeting MAN 1 Mesuji ini kami susun sebagai kerangka acuan dan panduan pelaksanaan kegiatan. Kami berharap seluruh rangkaian kegiatan dapat berjalan dengan tertib, lancar, dan mencapai tujuan yang telah ditetapkan.\n\nAtas perhatian dan dukungan yang diberikan, kami sampaikan terima kasih.\n\nWassalamu’alaikum warahmatullahi wabarakatuh.', table:[], images:[] },
      { id:uid(), key:'approval', title:'Lembar Pengesahan', content:'LEMBAR PENGESAHAN\n\nDisusun oleh:', table:[['Ketua Pelaksana','Wakil Ketua Pelaksana'],['\n\n\n[Nama Ketua]','\n\n\n[Nama Wakil Ketua]'],['Mengetahui:','Mengetahui:'],['Waka Kesiswaan\n\n\n[Nama dan NIP]','Pembina OSIM\n\n\n[Nama dan NIP]'],['Menyetujui:',''],['Kepala Madrasah\n\n\n[Nama dan NIP]','']], images:[] }
    ]
  });
  const sampleLPJ = () => ({ document_id:'', title:'Laporan Pertanggungjawaban Class Meeting', doc_type:'lpj', template_id:'lpj-osim-draft-v1', category:'Dokumen Kegiatan', activity_name:'Class Meeting', academic_year:'2026/2027', status:'draft', sections:[
    {id:uid(),key:'cover',title:'Halaman Sampul',kind:'cover',content:'LAPORAN PERTANGGUNGJAWABAN\nKEGIATAN CLASS MEETING\nTAHUN AJARAN 2026/2027\n\nORGANISASI SISWA INTRA MADRASAH (OSIM)\nMAN 1 MESUJI',table:[],images:[]},
    {id:uid(),key:'identity',title:'I. Identitas Kegiatan',content:'Nama kegiatan: Class Meeting\nTema: [Tema kegiatan]\nWaktu: [Tanggal pelaksanaan]\nTempat: [Tempat kegiatan]\nPenyelenggara: OSIM MAN 1 Mesuji',table:[],images:[]},
    {id:uid(),key:'introduction',title:'II. Pendahuluan',content:'Tuliskan latar belakang singkat dan maksud penyusunan laporan pertanggungjawaban kegiatan.',table:[],images:[]},
    {id:uid(),key:'execution',title:'III. Pelaksanaan Kegiatan',content:'Jelaskan realisasi waktu, tempat, peserta, dan rangkaian kegiatan yang benar-benar terlaksana.',table:[],images:[]},
    {id:uid(),key:'results',title:'IV. Hasil dan Evaluasi',content:'Tuliskan hasil kegiatan, kendala, evaluasi, dan rekomendasi untuk kegiatan berikutnya.',table:[],images:[]},
    {id:uid(),key:'finance',title:'V. Realisasi Anggaran',content:'Masukkan pemasukan, pengeluaran, bukti, dan saldo akhir sesuai pencatatan bendahara.',table:[['No','Uraian','Anggaran','Realisasi','Keterangan'],['1','[Uraian]','0','0','[Keterangan]']],images:[]},
    {id:uid(),key:'documentation',title:'VI. Dokumentasi Kegiatan',content:'Masukkan foto kegiatan. Foto sumber akan dikompresi dan disimpan sementara selama maksimal satu tahun. Setelah LPJ diekspor menjadi dokumen final, foto akan tertanam di dokumen tersebut.',table:[],images:[]},
    {id:uid(),key:'closing',title:'VII. Penutup',content:'Tuliskan kesimpulan dan ucapan terima kasih.',table:[],images:[]},
    {id:uid(),key:'approval',title:'Lembar Pengesahan',content:'Disusun oleh: [Ketua Pelaksana / Sekretaris]\nMengetahui: [Pembina OSIM]\nMenyetujui: [Kepala Madrasah]',table:[],images:[]}
  ]});
  function sampleGeneric(template) {
    const t = template || {}; const cfg = t.config || {}; const type = t.doc_type || cfg.doc_type || 'document';
    const source = Array.isArray(cfg.sections) ? cfg.sections : (Array.isArray(cfg.structure) ? cfg.structure : []);
    const sections = source.length ? source.map((item,index)=>{
      const raw = typeof item === 'string' ? {key:item,title:item} : (item||{});
      return {id:uid(),key:String(raw.key||('section-'+(index+1))),title:String(raw.title||raw.name||('Bagian '+(index+1))),kind:raw.kind||'',content:String(raw.content||raw.placeholder||'Tuliskan isi bagian ini.'),table:Array.isArray(raw.table)?raw.table:[],images:[],optional:!!raw.optional};
    }) : [
      {id:uid(),key:'cover',title:'Halaman Sampul',kind:'cover',content:String(t.name||'Dokumen OSIM')+'\nMAN 1 MESUJI\nTAHUN AJARAN 2026/2027',table:[],images:[]},
      {id:uid(),key:'content',title:'Isi Dokumen',content:'Tuliskan isi dokumen sesuai format yang digunakan.',table:[],images:[]},
      {id:uid(),key:'approval',title:'Pengesahan',content:'Tuliskan pihak yang menyusun, memeriksa, mengetahui, atau menyetujui dokumen sesuai ketentuan.',table:[],images:[]}
    ];
    return {document_id:'',title:String(t.name||'Dokumen OSIM')+' Class Meeting',doc_type:type,template_id:String(t.template_id||''),category_id:String(t.category_id||'activity'),activity_name:'Class Meeting',academic_year:'2026/2027',status:'draft',sections};
  }
  function markDirty() {
    state.dirty = true; state.dirtyRevision += 1;
    // Keep the editor responsive: local recovery is debounced, not serialized on every keystroke.
    clearTimeout(state.localDraftTimer);
    if (state.document && state.document.document_id) state.localDraftTimer=setTimeout(()=>{try{localStorage.setItem(LOCAL_DRAFT_PREFIX + state.document.document_id, JSON.stringify({saved_at:new Date().toISOString(),document:state.document}));}catch(_){}},1500);
    updateSync('Belum tersimpan', 'pending');
  }
  function updateSync(label, mode='ok') { const el=document.getElementById('global-sync'); if(el) el.innerHTML=`<i class="${mode==='error'?'sync-error':''}"></i> ${escapeHtml(label)}`; }
  function setDocument(doc) {
    clearTimeout(state.localDraftTimer);
    state.previewUrls.forEach(url=>URL.revokeObjectURL(url)); state.currentAssetUrls.forEach(url=>URL.revokeObjectURL(url));
    state.previewUrls.clear(); state.currentAssetUrls.clear();
    state.document = doc; state.dirty = false; state.dirtyRevision = 0; state.lastSavedAt = new Date(); state.photoQueue = [];
    if (doc && doc.document_id) {
      try { const cached=JSON.parse(localStorage.getItem(LOCAL_DRAFT_PREFIX+doc.document_id)||'null'); if(cached&&cached.document&&cached.saved_at&&new Date(cached.saved_at).getTime()>new Date(doc.updated_at||0).getTime()&&confirm('Ada pemulihan otomatis yang lebih baru untuk dokumen ini. Pulihkan perubahan lokal?')) { state.document=cached.document; state.dirty=true; state.dirtyRevision=1; } } catch (_) {}
    }
  }
  function current() { return state.document; }
  async function ensureDocumentId() {
    if (!state.document) throw new Error('Dokumen belum dibuat.');
    if (state.document.document_id) return state.document.document_id;
    const revision = state.dirtyRevision;
    const result = await A.saveDocument(window.RUANG_SEKRETARIS_AUTH.token(), state.document);
    state.document.document_id = result.document_id;
    state.document.updated_at = result.updated_at;
    if (state.dirtyRevision === revision) state.dirty = false;
    return result.document_id;
  }
  async function saveNow(silent=false) {
    if (!state.document) return false;
    // If a timer save is already running, wait for it instead of starting a
    // second write against the same document from an export/button action.
    while (state.saving) await new Promise(resolve => setTimeout(resolve, 80));
    if (!state.dirty && !state.photoQueue.length) return true;
    state.saving = true;
    try {
      // Save text and tables first. A failed photo upload must never prevent
      // ordinary document edits from reaching Drive.
      if (state.dirty) {
        const revision = state.dirtyRevision;
        const result = await A.saveDocument(window.RUANG_SEKRETARIS_AUTH.token(), state.document);
        state.document.document_id = result.document_id;
        state.document.updated_at = result.updated_at;
        if (state.dirtyRevision === revision) {
          state.dirty = false;
          try { localStorage.removeItem(LOCAL_DRAFT_PREFIX + state.document.document_id); } catch (_) {}
        }
      }
      // Photos are sent only after the LPJ record has a persistent ID.
      if (state.photoQueue.length) {
        await flushPhotoQueue();
        if (state.dirty) {
          const revision = state.dirtyRevision;
          const result = await A.saveDocument(window.RUANG_SEKRETARIS_AUTH.token(), state.document);
          state.document.document_id = result.document_id;
          state.document.updated_at = result.updated_at;
          if (state.dirtyRevision === revision) {
            state.dirty = false;
            try { localStorage.removeItem(LOCAL_DRAFT_PREFIX + state.document.document_id); } catch (_) {}
          }
        }
      }
      state.lastSavedAt = new Date(); updateSync(state.dirty?'Ada perubahan baru':'Tersimpan', state.dirty?'pending':'ok');
      const saveLabel=document.getElementById('save-label'); if(saveLabel) saveLabel.textContent='Tersimpan';
      if(!silent) window.RUANG_SEKRETARIS_APP.toast(state.dirty?'Ada perubahan baru yang menunggu penyimpanan.':'Dokumen berhasil disimpan.');
      return !state.dirty && !state.photoQueue.length;
    } catch(error) { updateSync('Gagal menyimpan','error'); if(!silent) window.RUANG_SEKRETARIS_APP.toast(error.message,'error'); return false; }
    finally { state.saving = false; }
  }
  async function flushPhotoQueue() {
    if (!state.photoQueue.length) return;
    await ensureDocumentId();
    const queue = state.photoQueue.slice();
    for (const item of queue) {
      if (item.status !== 'pending') continue;
      item.status='uploading';
      try {
        const base64 = await blobToBase64(item.blob);
        const result = await A.uploadActivityPhoto(window.RUANG_SEKRETARIS_AUTH.token(), { document_id:state.document.document_id, file_name:item.file_name, mime_type:'image/jpeg', base64, purpose:'lpj_activity_photo' });
        item.block.asset_id=result.asset_id; item.block.file_name=result.file_name; item.block.expires_at=result.expires_at; item.block.status='uploaded'; item.status='uploaded'; markDirty();
      } catch(error) { item.status='pending'; item.error=error.message; throw error; }
    }
    state.photoQueue = state.photoQueue.filter(item=>item.status!=='uploaded');
    render();
  }
  function blobToBase64(blob) { return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=()=>reject(new Error('Gagal membaca foto.'));reader.onload=()=>resolve(String(reader.result).split(',')[1]||'');reader.readAsDataURL(blob);}); }
  async function compressPhoto(file) {
    if (!file.type.startsWith('image/')) throw new Error('Pilih file gambar.');
    const url=URL.createObjectURL(file);
    try {
      const img=await new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(new Error('Foto tidak dapat dibuka.'));i.src=url;});
      const scale=Math.min(1,C.PHOTO_MAX_EDGE/img.naturalWidth,C.PHOTO_MAX_EDGE/img.naturalHeight);
      const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
      const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw new Error('Kompresi foto tidak didukung browser.');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
      let quality=C.PHOTO_JPEG_QUALITY;let blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality));
      while(blob&&blob.size>C.PHOTO_MAX_BYTES&&quality>.48){quality-=.07;blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality));}
      if(!blob||!blob.size||blob.size>C.PHOTO_MAX_BYTES)throw new Error('Foto masih terlalu besar setelah dikompresi. Gunakan foto dengan ukuran lebih kecil.');
      return blob;
    } finally { URL.revokeObjectURL(url); }
  }
  function addPhoto(file, sectionId) {
    const section=state.document.sections.find(s=>s.id===sectionId); if(!section) return;
    if(state.document.doc_type!=='lpj') { window.RUANG_SEKRETARIS_APP.toast('Foto kegiatan dengan retensi satu tahun hanya tersedia pada dokumentasi LPJ.','error'); return; }
    compressPhoto(file).then(blob=>{
      const url=URL.createObjectURL(blob);const block={id:uid(),asset_id:'',file_name:file.name.replace(/\.[^.]+$/,'')+'.jpg',preview_url:url,status:'queued',expires_at:''};
      section.images=section.images||[];section.images.push(block);state.photoQueue.push({blob,file_name:block.file_name,block,status:'pending'});state.previewUrls.set(block.id,url);markDirty();render();window.RUANG_SEKRETARIS_APP.toast('Foto dikompresi dan masuk antrean unggah.');
    }).catch(e=>window.RUANG_SEKRETARIS_APP.toast(e.message,'error'));
  }
  async function hydrateImages(doc) {
    const token=window.RUANG_SEKRETARIS_AUTH.token();
    for (const section of doc.sections||[]) for (const image of section.images||[]) {
      if (!image.asset_id || image.preview_url) continue;
      try { const data=await A.getAsset(token,image.asset_id); const url=URL.createObjectURL(base64ToBlob(data.base64,data.mime_type)); image.preview_url=url; state.currentAssetUrls.set(image.asset_id,url); }
      catch(_) { image.preview_url=''; image.status='expired'; }
    }
  }
  function base64ToBlob(base64,mime){const binary=atob(base64);const bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);return new Blob([bytes],{type:mime||'image/jpeg'});}
  function render() {
    const host=document.getElementById('main-content');if(!host||!state.document)return;
    const doc=state.document;const isLPJ=doc.doc_type==='lpj';
    const outline=doc.sections.map((s,i)=>`<button class="outline-item ${i===0?'active':''}" data-scroll-section="${escapeHtml(s.id)}">${escapeHtml(s.title)}</button>`).join('');
    const pages=doc.sections.map((s,i)=>{
      const isCover=s.kind==='cover'||s.key==='cover';
      const table=s.table&&s.table.length?`<div class="table-wrap"><table class="paper-table"><tbody>${s.table.map((row,ri)=>`<tr>${row.map((cell,ci)=>ri===0?`<th><textarea class="table-cell-input" data-table-cell="${escapeHtml(s.id)}|${ri}|${ci}">${escapeHtml(cell)}</textarea></th>`:`<td><textarea class="table-cell-input" data-table-cell="${escapeHtml(s.id)}|${ri}|${ci}">${escapeHtml(cell)}</textarea></td>`).join('')}</tr>`).join('')}</tbody></table></div>`:'';
      const images=(s.images||[]).map(im=>`<div class="image-block">${im.preview_url?`<img src="${im.preview_url}" alt="Foto kegiatan">`:`<div class="empty-icon">▧</div>`}<small>${escapeHtml(im.file_name||'Foto kegiatan')} · ${im.status==='expired'||im.source_deleted?'Sumber foto sudah dihapus':im.status==='uploaded'?'Tersimpan di Drive':im.status==='queued'||im.status==='uploading'?'Menunggu unggah':'Foto tertanam di dokumen'}</small>${im.archive_doc_id?`<a class="btn btn-small btn-blue" href="https://docs.google.com/document/d/${encodeURIComponent(im.archive_doc_id)}/edit" target="_blank" rel="noopener">Lihat foto di salinan arsip</a>`:''}</div>`).join('');
      return `<section class="paper ${isCover?'paper-cover':''}" id="paper-${escapeHtml(s.id)}" data-paper="${escapeHtml(s.id)}">${isCover?`<div class="paper-logo-area">${window.RUANG_SEKRETARIS_BRAND_LOGO_DATA?`<img class="cover-logo" src="${window.RUANG_SEKRETARIS_BRAND_LOGO_DATA}" alt="Logo OSIM">`:`<div class="cover-logo-placeholder">Logo OSIM</div>`}</div><h2>${escapeHtml((s.content||'').split('\n').slice(0,3).join('\n')).replace(/\n/g,'<br>')}</h2><div class="cover-org">ORGANISASI SISWA INTRA MADRASAH (OSIM)<br>MAN 1 MESUJI</div><div class="editor-edit-overlay"><div class="section-editor-title">Edit teks sampul</div><textarea class="section-editor-text" data-content="${escapeHtml(s.id)}">${escapeHtml(s.content)}</textarea></div>`:`<div class="paper-section"><input class="field-input section-title-input" aria-label="Judul bagian" data-section-title="${escapeHtml(s.id)}" value="${escapeHtml(s.title)}"><textarea class="section-editor-text" data-content="${escapeHtml(s.id)}">${escapeHtml(s.content||'')}</textarea>${table}${images}<div class="editor-actions">${isLPJ?`<button class="btn btn-small btn-soft" data-add-photo="${escapeHtml(s.id)}">＋ Foto kegiatan</button>`:''}<button class="btn btn-small" data-add-row="${escapeHtml(s.id)}">＋ Baris tabel</button><button class="btn btn-small btn-danger" data-remove-section="${escapeHtml(s.id)}">Hapus bagian</button></div><input type="file" accept="image/*" class="hidden" data-photo-input="${escapeHtml(s.id)}"></div><div class="paper-page-number">${String(i+1).padStart(2,'0')}</div>`}</section>`;
    }).join('');
    const docKind=doc.doc_type==='lpj'?'LPJ':doc.doc_type==='proposal'?'PROPOSAL':doc.doc_type==='sheet'?'SPREADSHEET':doc.doc_type==='slides'?'PRESENTASI':'DOKUMEN';
    const googleLabel=doc.doc_type==='sheet'?'Buat Google Sheets':doc.doc_type==='slides'?'Buat Google Slides':'Buat Google Docs';
    const nativeFormat=doc.doc_type==='sheet'?'XLSX':doc.doc_type==='slides'?'PPTX':'DOCX';
    host.innerHTML=`<div class="page-heading"><div><p class="eyebrow">EDITOR DOKUMEN · ${docKind}</p><input class="field-input document-title-input" data-doc-title value="${escapeHtml(doc.title)}" aria-label="Judul dokumen"><p>Contoh kegiatan: ${escapeHtml(doc.activity_name||'Class Meeting')} · ${escapeHtml(doc.academic_year||'2026/2027')}</p></div><div class="toolbar-row"><button class="btn" id="back-dashboard">← Dashboard</button><button class="btn btn-primary" id="save-document"><span id="save-label">Simpan sekarang</span></button></div></div><div class="editor-layout"><aside class="card editor-panel"><h3>STRUKTUR DOKUMEN</h3><div class="outline-list">${outline}</div><div class="editor-actions" style="margin-top:13px"><button class="btn btn-small btn-full" id="add-section">＋ Tambah bagian</button></div><div class="editor-meta">Autosave otomatis setiap 45 detik.<br>Foto kegiatan diunggah bertahap di latar belakang.</div></aside><div class="paper-stack">${pages}</div><aside class="card export-panel"><h3 style="font-size:10px;margin:2px 0 8px">EKSPOR DOKUMEN</h3><button class="btn btn-soft" id="export-google">▣ ${googleLabel}</button><button class="btn" id="export-docx">▤ Unduh ${nativeFormat}</button><button class="btn" id="export-pdf">▧ Unduh PDF</button><div class="editor-meta" style="margin-top:9px">Foto LPJ akan ditanam ke dokumen hasil ekspor. Sumber foto di Drive dihapus setelah masa simpan 365 hari.</div>${doc.archive_doc_id?`<a class="btn btn-soft" style="width:100%;margin-top:8px" href="https://docs.google.com/document/d/${encodeURIComponent(doc.archive_doc_id)}/edit" target="_blank" rel="noopener">Buka arsip foto yang sudah ditanam</a>`:''}</aside></div>`;
    bindEditorEvents();
  }
  function bindEditorEvents() {
    document.querySelector('[data-doc-title]')?.addEventListener('input',e=>{state.document.title=e.target.value;markDirty();});
    document.querySelectorAll('[data-content]').forEach(el=>el.addEventListener('input',()=>{const s=state.document.sections.find(x=>x.id===el.dataset.content);if(s){s.content=el.value;markDirty();}}));
    document.querySelectorAll('[data-section-title]').forEach(el=>el.addEventListener('input',()=>{const s=state.document.sections.find(x=>x.id===el.dataset.sectionTitle);if(s){s.title=el.value;markDirty();}}));
    document.querySelectorAll('[data-table-cell]').forEach(el=>el.addEventListener('input',()=>{const [sid,ri,ci]=el.dataset.tableCell.split('|');const s=state.document.sections.find(x=>x.id===sid);if(s&&s.table&&s.table[Number(ri)]){s.table[Number(ri)][Number(ci)]=el.value;markDirty();}}));
    document.querySelectorAll('[data-remove-section]').forEach(el=>el.addEventListener('click',()=>{if(!confirm('Hapus bagian ini dari dokumen?'))return;state.document.sections=state.document.sections.filter(x=>x.id!==el.dataset.removeSection);markDirty();render();}));
    document.querySelectorAll('[data-scroll-section]').forEach(el=>el.addEventListener('click',()=>{document.getElementById('paper-'+el.dataset.scrollSection)?.scrollIntoView({behavior:'smooth',block:'start'});document.querySelectorAll('.outline-item').forEach(x=>x.classList.remove('active'));el.classList.add('active');}));
    document.querySelectorAll('[data-add-photo]').forEach(el=>el.addEventListener('click',()=>document.querySelector(`[data-photo-input="${el.dataset.addPhoto}"]`)?.click()));
    document.querySelectorAll('[data-photo-input]').forEach(el=>el.addEventListener('change',()=>{const f=el.files&&el.files[0];if(f)addPhoto(f,el.dataset.photoInput);el.value='';}));
    document.querySelectorAll('[data-add-row]').forEach(el=>el.addEventListener('click',()=>{const s=state.document.sections.find(x=>x.id===el.dataset.addRow);if(!s)return;s.table=s.table||[['Kolom 1','Kolom 2'],['','']];s.table.push(new Array(s.table[0].length).fill(''));markDirty();render();}));
    document.getElementById('save-document')?.addEventListener('click',()=>saveNow(false));
    document.getElementById('back-dashboard')?.addEventListener('click',async()=>{if(state.dirty||state.photoQueue.length){const ok=await saveNow(true);if(!ok){window.RUANG_SEKRETARIS_APP.toast('Perubahan belum tersimpan. Periksa koneksi sebelum meninggalkan editor.','error');return;}}window.RUANG_SEKRETARIS_APP.navigate('dashboard');});
    document.getElementById('add-section')?.addEventListener('click',addSection);
    document.getElementById('export-google')?.addEventListener('click',()=>exportDocument('google'));
    document.getElementById('export-docx')?.addEventListener('click',()=>exportDocument(state.document.doc_type==='sheet'?'xlsx':state.document.doc_type==='slides'?'pptx':'docx'));
    document.getElementById('export-pdf')?.addEventListener('click',()=>exportDocument('pdf'));
  }
  function addSection(){const title=prompt('Nama bagian dokumen:');if(!title)return;state.document.sections.push({id:uid(),key:uid(),title,content:'Tuliskan isi bagian ini.',table:[],images:[]});markDirty();render();}
  function workspaceUrl(doc){const id=doc.workspace_file_id||doc.google_doc_id;if(!id)return '';const type=doc.doc_type==='sheet'?'spreadsheets':doc.doc_type==='slides'?'presentation':'document';return `https://docs.google.com/${type}/d/${encodeURIComponent(id)}/edit`;}
  function downloadExportPayload(payload){
    if(!payload||!payload.base64) {
      const fallback=payload&&(payload.download_url||payload.url);
      if(fallback){const link=document.createElement('a');link.href=fallback;link.target='_blank';link.rel='noopener';link.click();return;}
      throw new Error('Server tidak mengirim data file untuk diunduh.');
    }
    const binary=atob(payload.base64);const chunkSize=0x8000;const chunks=[];
    for(let offset=0;offset<binary.length;offset+=chunkSize){
      const slice=binary.slice(offset,offset+chunkSize);const bytes=new Uint8Array(slice.length);
      for(let i=0;i<slice.length;i++)bytes[i]=slice.charCodeAt(i);
      chunks.push(bytes);
    }
    const blob=new Blob(chunks,{type:payload.mime_type||'application/octet-stream'});
    const url=URL.createObjectURL(blob);const link=document.createElement('a');
    link.href=url;link.download=payload.file_name||('Dokumen-OSIM.'+(payload.format||'bin'));
    document.body.appendChild(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  function compatibleExportFormats(doc){
    const primary=doc.doc_type==='sheet'?'xlsx':doc.doc_type==='slides'?'pptx':'docx';
    return doc.doc_type==='sheet'||doc.doc_type==='slides'?['pdf',primary]:['pdf','docx'];
  }
  async function exportDocument(format){
    if(state.exporting){window.RUANG_SEKRETARIS_APP.toast('Ekspor dokumen ini sedang berjalan.','error');return;}
    state.exporting=true;
    try{
      const saved=await saveNow(true);
      if(!saved)throw new Error('Dokumen belum berhasil disimpan. Ekspor dihentikan agar isi terbaru tidak hilang.');
      const token=window.RUANG_SEKRETARIS_AUTH.token();const docId=await ensureDocumentId();
      if(format==='google'){
        const r=await A.exportGoogleDoc(token,docId);window.open(r.url,'_blank','noopener');
        window.RUANG_SEKRETARIS_APP.toast('Google Workspace berhasil dibuat.');return;
      }
      // The format selected by the user is always completed and downloaded first.
      const primary=await A.exportFile(token,docId,format,true);
      downloadExportPayload(primary);
      window.RUANG_SEKRETARIS_APP.toast(`Unduhan utama ${format.toUpperCase()} berhasil dimulai. Format lain sedang disiapkan di Drive.`);
      // Secondary compatible formats are persisted in Drive only; they do not
      // open extra tabs or start surprise downloads on the user's device.
      const secondary=compatibleExportFormats(state.document).filter(x=>x!==format);
      (async()=>{
        for(const nextFormat of secondary){
          try{await A.exportFile(token,docId,nextFormat,false);}
          catch(error){window.RUANG_SEKRETARIS_APP.toast(`Format ${nextFormat.toUpperCase()} belum berhasil disiapkan: ${error.message}`,'error');}
        }
        window.RUANG_SEKRETARIS_APP.toast('Antrean format tambahan selesai diproses.');
      })();
    }catch(e){window.RUANG_SEKRETARIS_APP.toast(e.message,'error');}
    finally{state.exporting=false;}
  }
  async function openDocument(token, id) { const data=await A.getDocument(token,id);setDocument(data.document);await hydrateImages(state.document);render(); }
  function startAutosave(){clearInterval(state.flushTimer);state.flushTimer=setInterval(()=>{if(state.document&&(state.dirty||state.photoQueue.length))saveNow(true);},C.AUTOSAVE_INTERVAL_MS);}
  window.addEventListener('beforeunload',e=>{if(state.document&&(state.dirty||state.photoQueue.length)){e.preventDefault();e.returnValue='';}});
  window.RUANG_SEKRETARIS_EDITOR={sampleProposal,sampleLPJ,sampleGeneric,setDocument,current,render,saveNow,openDocument,startAutosave,markDirty,addPhoto,getState:()=>state};
})();
