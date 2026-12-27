/**
 * RUANG SEKRETARIS OSIM — Google Apps Script backend
 * Login dan identitas pengguna divalidasi ke backend Ruang OSIM yang sudah ada.
 * Jalankan setupDatabase() sekali dari editor Apps Script, lalu deploy sebagai Web App.
 */
const APP = {
  name: 'Ruang Sekretaris OSIM',
  timezone: 'Asia/Jakarta',
  osimApiUrl: 'https://script.google.com/macros/s/AKfycbwmxoA12TqIIB80Z3ddbM9w8tZbhOiaZquJ0Vr4BiiGgyc_BNT3JjtBnJpMwyBQ0M6pVg/exec',
  photoRetentionDays: 365,
  maxActivityPhotoBytes: 2500000,
  maxBrandAssetBytes: 4 * 1024 * 1024,
  appFolderName: 'Ruang Sekretaris OSIM'
};
const SCHEMA = {
  Settings: ['setting_key','setting_value','value_type','description','updated_at','updated_by'],
  Categories: ['category_id','name','sort_order','status','created_at','updated_at'],
  Templates: ['template_id','name','doc_type','category_id','description','version','status','config_json','created_at','updated_at','updated_by'],
  Template_Sections: ['section_id','template_id','section_key','title','sort_order','is_optional','config_json','status'],
  Documents: ['document_id','title','doc_type','template_id','category_id','activity_name','academic_year','status','content_file_id','google_doc_id','archive_doc_id','workspace_file_id','workspace_file_url','owner_user_id','owner_name','created_at','updated_at','archived_at'],
  Document_Versions: ['version_id','document_id','version_no','content_file_id','created_at','created_by','note'],
  Assets: ['asset_id','file_name','mime_type','size_bytes','drive_file_id','purpose','document_id','uploaded_by','uploaded_at','expires_at','embedded_document_id','cleanup_status','is_active','deleted_at'],
  App_Content: ['content_key','page_key','content_value','value_type','asset_id','updated_at','updated_by'],
  App_Content_Versions: ['version_id','content_key','content_value','asset_id','created_at','created_by'],
  Export_Log: ['export_id','document_id','format','drive_file_id','file_name','created_at','created_by','status'],
  Activity_Log: ['log_id','actor_user_id','actor_username','action','module','record_id','summary','timestamp'],
  Backup_Log: ['backup_id','backup_type','drive_file_id','created_by','created_at','status','notes']
};

function doGet(e) {
  const action=String(e&&e.parameter&&e.parameter.action||'');
  if(action==='publicBranding')return json_({ok:true,data:publicBranding_()});
  return json_({ok:true, app:APP.name, status:'online', timestamp:new Date().toISOString()});
}
function publicBranding_(){
  const all=getBranding_();
  const allowed=['app_name','subtitle','login_title','login_description','login_visual_title','login_visual_description','dashboard_title','dashboard_description','rules_title','rules_description','page404_title','page404_description','sidebar_org_name','workspace_name'];
  const out={};allowed.forEach(k=>{if(Object.prototype.hasOwnProperty.call(all,k))out[k]=all[k];});
  const imageKeys=['sidebar_logo_asset_id','cover_logo_asset_id','login_visual_asset_id','dashboard_hero_asset_id','page404_asset_id','workspace_logo_asset_id'];
  imageKeys.forEach(function(key){
    const id=String(all[key]||'');if(!id)return;
    const asset=findById_('Assets','asset_id',id);
    if(!asset||asset.purpose!=='brand_asset'||asset.is_active==='FALSE'||!asset.drive_file_id)return;
    const blob=DriveApp.getFileById(asset.drive_file_id).getBlob();
    if(blob.getBytes().length>1500000)return;
    out[key]=id;out[key+'_data']='data:'+asset.mime_type+';base64,'+Utilities.base64Encode(blob.getBytes());
  });
  return out;
}
function doPost(e) {
  try {
    const req = parseRequest_(e);
    const action = String(req.action || '');
    const dispatch = function(){
      switch (action) {
        case 'init': return init_(req);
        case 'listDocuments': return listDocuments_(req);
        case 'getDocument': return getDocument_(req);
        case 'saveDocument': return saveDocument_(req);
        case 'archiveDocument': return archiveDocument_(req);
        case 'uploadActivityPhoto': return uploadActivityPhoto_(req);
        case 'getAsset': return getAsset_(req);
        case 'listAssets': return listAssets_(req);
        case 'uploadBrandAsset': return uploadBrandAsset_(req);
        case 'exportGoogleDoc': return exportGoogleDocAction_(req);
        case 'exportFile': return exportFile_(req);
        case 'saveBranding': return saveBranding_(req);
        case 'importTemplate': return importTemplate_(req);
        case 'updateTemplate': return updateTemplate_(req);
        default: throw new Error('Aksi Ruang Sekretaris OSIM tidak dikenal.');
      }
    };
    const mutating=['saveDocument','archiveDocument','uploadActivityPhoto','uploadBrandAsset','exportGoogleDoc','exportFile','saveBranding','importTemplate','updateTemplate'].indexOf(action)>=0;
    const data=mutating?withScriptLock_(dispatch):dispatch();
    return json_({ok:true,data:data});
  } catch (err) {
    console.error(err && err.stack ? err.stack : err);
    return json_({ok:false,error:safeError_(err)});
  }
}

function setupDatabase() {
  const props = PropertiesService.getScriptProperties();
  let spreadsheetId = props.getProperty('DB_SPREADSHEET_ID');
  let ss;
  if (spreadsheetId) {
    ss = SpreadsheetApp.openById(spreadsheetId);
  } else {
    ss = SpreadsheetApp.create('Ruang Sekretaris OSIM');
    spreadsheetId = ss.getId();
    props.setProperty('DB_SPREADSHEET_ID', spreadsheetId);
  }
  Object.keys(SCHEMA).forEach(function(name) {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    const headers = SCHEMA[name];
    if (sh.getLastRow() === 0 || sh.getRange(1,1,1,Math.max(1,sh.getLastColumn())).getValues()[0].every(v => !String(v || '').trim())) {
      sh.getRange(1,1,1,headers.length).setValues([headers]);
    }
    sh.setFrozenRows(1);
    sh.getRange(1,1,1,headers.length).setBackground('#4D9B8C').setFontColor('#FFFFFF').setFontWeight('bold').setWrap(true);
    sh.autoResizeColumns(1,headers.length);
  });
  // Hapus sheet kosong bawaan hanya setelah seluruh sheet aplikasi tersedia.
  ensureFolderTree_();
  seedDefaults_();
  ss.getSheets().forEach(sh => { if (!Object.prototype.hasOwnProperty.call(SCHEMA, sh.getName()) && sh.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(sh); });
  installPhotoCleanupTrigger();
  Logger.log('Spreadsheet Ruang Sekretaris OSIM: ' + ss.getUrl());
  return {spreadsheet_url:ss.getUrl(), spreadsheet_id:ss.getId(), folders_ready:true, trigger_installed:true};
}

function installPhotoCleanupTrigger() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'cleanupExpiredActivityPhotos').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'backupSecretaryDatabase').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('cleanupExpiredActivityPhotos').timeBased().everyDays(1).atHour(3).create();
  ScriptApp.newTrigger('backupSecretaryDatabase').timeBased().everyDays(1).atHour(2).create();
  return 'Backup database harian dan pemeliharaan retensi foto dijadwalkan.';
}

function seedDefaults_() {
  const now = new Date().toISOString();
  upsertByKey_('Categories','category_id',{category_id:'activity',name:'Dokumen Kegiatan',sort_order:1,status:'active',created_at:now,updated_at:now});
  const proposalConfig = {doc_type:'proposal',page_size:'A4',orientation:'portrait',sections:['cover','opening','introduction','goals','implementation','committee','budget','closing','approval']};
  const lpjConfig = {doc_type:'lpj',page_size:'A4',orientation:'portrait',sections:['cover','identity','introduction','execution','results','finance','documentation','closing','approval']};
  upsertTemplate_({template_id:'proposal-osim-v1',name:'Proposal',doc_type:'proposal',category_id:'activity',description:'Template proposal kegiatan OSIM berdasarkan contoh Proposal Class Meeting 2026/2027.',version:'1.0',status:'active',config_json:JSON.stringify(proposalConfig),created_at:now,updated_at:now,updated_by:'system'});
  upsertTemplate_({template_id:'lpj-osim-draft-v1',name:'LPJ',doc_type:'lpj',category_id:'activity',description:'Kerangka awal LPJ terpisah; sesuaikan dengan contoh LPJ resmi yang digunakan OSIM.',version:'1.0',status:'active',config_json:JSON.stringify(lpjConfig),created_at:now,updated_at:now,updated_by:'system'});
  const defaults = {
    app_name:'Ruang Sekretaris OSIM', workspace_name:'Ruang OSIM', subtitle:'MAN 1 MESUJI · SECRETARY WORKSPACE',
    login_title:'Masuk ke ruang kerja sekretaris', dashboard_title:'Ruang Kerja Sekretaris',
    dashboard_description:'Pusat penyusunan, pengelolaan, dan pengarsipan dokumen OSIM MAN 1 Mesuji.',
    page404_title:'Halaman tidak ditemukan'
  };
  Object.keys(defaults).forEach(k => upsertSetting_(k,defaults[k],'text','Konten dasar aplikasi.','system'));
  return true;
}

function init_(req) {
  const actor = authUser_(req.token);
  const categories = readRows_('Categories').filter(r => r.status !== 'archived');
  const templates = readRows_('Templates').filter(r => r.status === 'active').map(function(t){
    let config={};try{config=JSON.parse(t.config_json||'{}');}catch(_){}
    return {template_id:t.template_id,name:t.name,doc_type:t.doc_type,category_id:t.category_id,description:t.description,version:t.version,status:t.status,config:config};
  });
  const docs = readRows_('Documents').filter(r => r.status !== 'archived');
  return {user:actor, categories:categories, templates:templates, branding:getBranding_(), stats:{documents:docs.length,templates:templates.length}};
}
function listDocuments_(req) {
  authUser_(req.token);
  const q = String(req.q || '').toLowerCase().trim();
  const includeArchived = req.include_archived === true || String(req.include_archived) === 'true';
  const limit = Math.min(Math.max(Number(req.limit) || 100,1),300);
  const offset = Math.max(Number(req.offset) || 0,0);
  let rows = readRows_('Documents');
  if (!includeArchived) rows = rows.filter(r => r.status !== 'archived');
  if (q) rows = rows.filter(r => [r.title,r.activity_name,r.doc_type,r.academic_year].join(' ').toLowerCase().includes(q));
  rows.sort((a,b) => String(b.updated_at).localeCompare(String(a.updated_at)));
  return {items:rows.slice(offset,offset+limit).map(publicDocument_),total:rows.length,limit:limit,offset:offset,has_more:offset+limit<rows.length};
}
function getDocument_(req) {
  const actor = authUser_(req.token);
  const id = String(req.document_id || '');
  const row = findById_('Documents','document_id',id);
  if (!row) throw new Error('Dokumen tidak ditemukan.');
  const content = readJsonFile_(row.content_file_id);
  (content.sections||[]).forEach(function(section){
    (section.images||[]).forEach(function(image){
      if(!image.asset_id)return;
      const asset=findById_('Assets','asset_id',String(image.asset_id));
      if(asset){image.archive_doc_id=String(asset.embedded_document_id||'');image.source_expires_at=String(asset.expires_at||'');image.source_deleted=asset.is_active==='FALSE'||!asset.drive_file_id;}
    });
  });
  audit_(actor,'open','Documents',id,'Dokumen dibuka.');
  return {document:Object.assign(publicDocument_(row),content)};
}
function saveDocument_(req) {
  const actor = authUser_(req.token);
  const doc = req.document;
  if (!doc || typeof doc !== 'object' || !Array.isArray(doc.sections)) throw new Error('Struktur dokumen tidak valid.');
  if (!String(doc.title || '').trim()) throw new Error('Judul dokumen wajib diisi.');
  if (doc.sections.length > 80) throw new Error('Jumlah bagian dokumen terlalu banyak.');
  const id = String(doc.document_id || Utilities.getUuid());
  const existing = findById_('Documents','document_id',id);
  const now = new Date().toISOString();
  const safeSections = doc.sections.map(function(section){
    const safe = Object.assign({}, section);
    safe.images = (section.images || []).map(function(image){
      return {id:String(image.id||''),asset_id:String(image.asset_id||''),file_name:String(image.file_name||''),caption:String(image.caption||''),expires_at:String(image.expires_at||''),status:String(image.status||'')};
    });
    return safe;
  });
  const content = {sections:safeSections,doc_type:String(doc.doc_type||'proposal'),template_id:String(doc.template_id||''),activity_name:String(doc.activity_name||''),academic_year:String(doc.academic_year||''),title:String(doc.title||'')};
  const json = JSON.stringify(content);
  if (json.length > 450000) throw new Error('Isi dokumen terlalu besar. Kurangi ukuran teks atau jumlah tabel. Foto disimpan terpisah di Drive.');
  const folder = folderByName_('02 - Dokumen Aktif');
  let contentFileId = existing ? existing.content_file_id : '';
  if (contentFileId) {
    const previousUpdated = existing && existing.updated_at ? new Date(existing.updated_at).getTime() : 0;
    // Version snapshots are throttled to once per 30 minutes per document,
    // avoiding one backup file for every 45-second autosave cycle.
    if (previousUpdated && Date.now() - previousUpdated >= 30 * 60 * 1000) {
      const oldFile = DriveApp.getFileById(contentFileId);
      const versions = readRows_('Document_Versions').filter(v => String(v.document_id) === id);
      const versionNo = versions.length + 1;
      const snapshot = folderByName_('05 - Backup').createFile('Dokumen-' + id + '-v' + versionNo + '.json', oldFile.getBlob().getDataAsString('UTF-8'), MimeType.PLAIN_TEXT);
      appendObject_('Document_Versions',{version_id:Utilities.getUuid(),document_id:id,version_no:versionNo,content_file_id:snapshot.getId(),created_at:now,created_by:actor.user_id,note:'Snapshot otomatis sebelum perubahan setelah interval 30 menit.'});
    }
    DriveApp.getFileById(contentFileId).setContent(json);
  } else {
    const file = folder.createFile('Draft-' + id + '.json',json,MimeType.PLAIN_TEXT);
    contentFileId = file.getId();
  }
  const row = {
    document_id:id,title:String(doc.title),doc_type:String(doc.doc_type||'proposal'),template_id:String(doc.template_id||''),category_id:String(doc.category_id||'activity'),activity_name:String(doc.activity_name||''),academic_year:String(doc.academic_year||''),status:existing?existing.status:'draft',content_file_id:contentFileId,
    google_doc_id:existing?existing.google_doc_id:'',archive_doc_id:existing?existing.archive_doc_id:'',workspace_file_id:existing?existing.workspace_file_id:'',workspace_file_url:existing?existing.workspace_file_url:'',owner_user_id:existing?existing.owner_user_id:actor.user_id,owner_name:existing?existing.owner_name:(actor.display_name||actor.username),created_at:existing?existing.created_at:now,updated_at:now,archived_at:''
  };
  upsertByKey_('Documents','document_id',row);
  audit_(actor,existing?'autosave':'create','Documents',id,'Dokumen disimpan melalui editor.');
  return {document_id:id,updated_at:now,status:row.status};
}
function archiveDocument_(req) {
  const actor = authUser_(req.token);
  const id = String(req.document_id || '');
  const row = findById_('Documents','document_id',id);
  if (!row) throw new Error('Dokumen tidak ditemukan.');
  row.status='archived';row.archived_at=new Date().toISOString();row.updated_at=row.archived_at;
  upsertByKey_('Documents','document_id',row);
  audit_(actor,'archive','Documents',id,'Dokumen diarsipkan.');
  return {archived:true,document_id:id};
}

function uploadActivityPhoto_(req) {
  const actor = authUser_(req.token);
  if (actor.role_id !== 'secretary' && actor.role_id !== 'super_admin') throw new Error('Hanya Sekretaris dan Super Admin yang dapat mengunggah foto kegiatan.');
  if (String(req.purpose || '') !== 'lpj_activity_photo') throw new Error('Unggahan ini bukan foto dokumentasi LPJ.');
  const documentId = String(req.document_id || '');
  const doc = findById_('Documents','document_id',documentId);
  if (!doc || doc.doc_type !== 'lpj') throw new Error('Foto kegiatan hanya dapat ditambahkan ke dokumen LPJ.');
  const name = safeFileName_(req.file_name || 'foto-kegiatan.jpg');
  const mime = String(req.mime_type || '').toLowerCase();
  if (mime !== 'image/jpeg') throw new Error('Foto harus dikompresi menjadi JPEG sebelum diunggah.');
  const encoded = String(req.base64 || '');
  if (!encoded || encoded.length * .75 > APP.maxActivityPhotoBytes) throw new Error('Foto melebihi batas 2,5 MB setelah kompresi.');
  const bytes = Utilities.base64Decode(encoded);
  if (!bytes.length || bytes.length > APP.maxActivityPhotoBytes) throw new Error('Data foto tidak valid atau terlalu besar.');
  if (bytes.length < 3 || bytes[0] !== -1 || bytes[1] !== -40 || bytes[2] !== -1) throw new Error('Isi file tidak terdeteksi sebagai JPEG yang valid.');
  const now = new Date();
  const expires = new Date(now.getTime() + APP.photoRetentionDays * 86400000);
  const file = folderByName_('LPJ - Foto Kegiatan Sementara').createFile(Utilities.newBlob(bytes,mime,name));
  const row = {asset_id:Utilities.getUuid(),file_name:name,mime_type:mime,size_bytes:bytes.length,drive_file_id:file.getId(),purpose:'lpj_activity_photo',document_id:documentId,uploaded_by:actor.user_id,uploaded_at:now.toISOString(),expires_at:expires.toISOString(),embedded_document_id:'',cleanup_status:'active',is_active:'TRUE'};
  appendObject_('Assets',row);
  audit_(actor,'upload_activity_photo','Assets',row.asset_id,'Foto kegiatan LPJ dikompresi dan diunggah; retensi 365 hari.');
  return {asset_id:row.asset_id,file_name:name,size_bytes:bytes.length,expires_at:row.expires_at};
}
function getAsset_(req) {
  const actor = authUser_(req.token);
  const row = findById_('Assets','asset_id',String(req.asset_id||''));
  if (!row || row.is_active === 'FALSE' || !row.drive_file_id) throw new Error('Sumber foto tidak tersedia. Buka dokumen final untuk melihat dokumentasinya.');
  if (row.purpose === 'lpj_activity_photo') {
    const doc = findById_('Documents','document_id',row.document_id);
    if (!doc) throw new Error('Dokumen induk foto tidak ditemukan.');
    if (actor.role_id !== 'super_admin' && actor.role_id !== 'secretary') throw new Error('Tidak memiliki izin melihat foto ini.');
    if (new Date(row.expires_at).getTime() <= Date.now()) throw new Error('Masa simpan foto sumber telah berakhir. Buka dokumen final untuk melihat foto.');
  } else if (actor.role_id !== 'super_admin' && row.purpose !== 'brand_asset') {
    throw new Error('Tidak memiliki izin melihat aset ini.');
  }
  const blob = DriveApp.getFileById(row.drive_file_id).getBlob();
  const previewLimit = row.purpose === 'brand_asset' ? APP.maxBrandAssetBytes : APP.maxActivityPhotoBytes + 500000;
  if (blob.getBytes().length > previewLimit) throw new Error('Aset terlalu besar untuk pratinjau.');
  return {file_name:row.file_name,mime_type:row.mime_type,base64:Utilities.base64Encode(blob.getBytes())};
}
function listAssets_(req) {
  const actor = authUser_(req.token);
  return readRows_('Assets').filter(r => r.purpose === 'brand_asset' && r.is_active !== 'FALSE').map(r=>({asset_id:r.asset_id,file_name:r.file_name,mime_type:r.mime_type,size_bytes:r.size_bytes,purpose:r.purpose,uploaded_at:r.uploaded_at}));
}
function uploadBrandAsset_(req) {
  const actor=authUser_(req.token);requireSuperAdmin_(actor);
  const name=safeFileName_(req.file_name||'aset');const mime=String(req.mime_type||'');
  if(!/^image\/(png|jpeg)$/.test(mime))throw new Error('Agar kompatibel dengan dokumen Google, aset identitas harus PNG atau JPEG.');
  const encoded=String(req.base64||'');if(!encoded||encoded.length*.75>APP.maxBrandAssetBytes)throw new Error('Ukuran aset maksimal 4 MB.');
  const placement=String(req.placement||'brand_logo');
  const placements={brand_logo:['sidebar_logo_asset_id','cover_logo_asset_id'],sidebar_logo:['sidebar_logo_asset_id'],cover_logo:['cover_logo_asset_id'],login_visual:['login_visual_asset_id'],dashboard_hero:['dashboard_hero_asset_id'],page404:['page404_asset_id'],workspace_logo:['workspace_logo_asset_id']};
  if(!placements[placement])throw new Error('Lokasi gambar tampilan tidak dikenal.');
  const bytes=Utilities.base64Decode(encoded);const file=folderByName_('00 - Aset dan Logo').createFile(Utilities.newBlob(bytes,mime,name));
  const row={asset_id:Utilities.getUuid(),file_name:name,mime_type:mime,size_bytes:bytes.length,drive_file_id:file.getId(),purpose:'brand_asset',document_id:'',uploaded_by:actor.user_id,uploaded_at:new Date().toISOString(),expires_at:'',embedded_document_id:'',cleanup_status:'not_applicable',is_active:'TRUE'};
  appendObject_('Assets',row);
  placements[placement].forEach(key=>upsertSetting_(key,row.asset_id,'asset_id','Aset gambar tampilan '+placement+'.',actor.user_id));
  audit_(actor,'upload_brand_asset','Assets',row.asset_id,'Aset identitas diunggah untuk '+placement+'.');return {asset_id:row.asset_id,file_name:name,placement:placement};
}

function exportGoogleDocAction_(req) {
  const actor=authUser_(req.token);const docRow=findById_('Documents','document_id',String(req.document_id||''));if(!docRow)throw new Error('Dokumen tidak ditemukan.');
  const native=createWorkspaceFile_(docRow,actor,false);
  return {url:native.url,workspace_file_id:native.id,workspace_type:native.type};
}
function exportFile_(req) {
  const actor=authUser_(req.token);const format=String(req.format||'').toLowerCase();
  if(!['pdf','docx','xlsx','pptx'].includes(format))throw new Error('Format ekspor belum didukung.');
  const docRow=findById_('Documents','document_id',String(req.document_id||''));
  if(!docRow)throw new Error('Dokumen tidak ditemukan.');
  const native=createWorkspaceFile_(docRow,actor,false);const source=DriveApp.getFileById(native.id);let blob;
  const mimeByFormat={
    pdf:MimeType.PDF,
    docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation'
  };
  if(format==='pdf')blob=source.getAs(MimeType.PDF);
  else {
    const expected=docRow.doc_type==='sheet'?'xlsx':docRow.doc_type==='slides'?'pptx':'docx';
    if(format!==expected)throw new Error('Format file tidak sesuai dengan jenis template. Format yang sesuai: '+expected.toUpperCase()+'.');
    const endpoint='https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(native.id)+'/export?mimeType='+encodeURIComponent(mimeByFormat[format]);
    const response=UrlFetchApp.fetch(endpoint,{method:'get',headers:{Authorization:'Bearer '+ScriptApp.getOAuthToken()},muteHttpExceptions:true});
    if(response.getResponseCode()!==200)throw new Error('Ekspor '+format.toUpperCase()+' gagal. Periksa izin Google Drive dan layanan ekspor.');
    blob=response.getBlob();
  }
  const fileName=safeFileName_(docRow.title)+'.'+format;blob.setName(fileName);
  const file=upsertExportFile_(docRow,format,blob,actor,fileName);
  const exportId=Utilities.getUuid();
  appendObject_('Export_Log',{export_id:exportId,document_id:docRow.document_id,format:format,drive_file_id:file.getId(),file_name:file.getName(),created_at:new Date().toISOString(),created_by:actor.user_id,status:'success'});
  audit_(actor,'export','Export_Log',exportId,'Dokumen diekspor ke '+format.toUpperCase()+'; file Drive diperbarui bila sudah tersedia.');
  const result={url:file.getUrl(),download_url:'https://drive.google.com/uc?export=download&id='+encodeURIComponent(file.getId()),file_id:file.getId(),file_name:file.getName(),format:format,mime_type:blob.getContentType(),size_bytes:blob.getBytes().length};
  const includeDownload=req.include_download!==false&&String(req.include_download).toLowerCase()!=='false';
  // Keep the JSON response bounded. Very large exports remain safely stored in Drive.
  if(includeDownload&&result.size_bytes<=18*1024*1024)result.base64=Utilities.base64Encode(blob.getBytes());
  else if(includeDownload)result.direct_download=false;
  return result;
}

function upsertExportFile_(docRow,format,blob,filename){
  const folder=folderByName_('04 - Hasil Ekspor');
  const marker='RuangSekretarisOSIM|'+String(docRow.document_id)+'|'+format;
  const logs=readRows_('Export_Log').filter(r=>String(r.document_id)===String(docRow.document_id)&&String(r.format)===format&&r.drive_file_id);
  logs.sort((a,b)=>String(b.created_at||'').localeCompare(String(a.created_at||'')));
  let file=null;
  // First choice: the exact file ID previously recorded for this document+format.
  for(const row of logs){
    try{const candidate=DriveApp.getFileById(String(row.drive_file_id));if(!candidate.isTrashed()){file=candidate;break;}}catch(_){}
  }
  // Recovery path for an export made before Export_Log was populated with its file ID.
  if(!file){
    const files=folder.getFiles();
    while(files.hasNext()){
      const candidate=files.next();
      if(!candidate.isTrashed()&&String(candidate.getDescription()||'')===marker){file=candidate;break;}
    }
  }
  if(file){
    const endpoint='https://www.googleapis.com/upload/drive/v3/files/'+encodeURIComponent(file.getId())+'?uploadType=media';
    const response=UrlFetchApp.fetch(endpoint,{method:'patch',contentType:blob.getContentType()||'application/octet-stream',payload:blob.getBytes(),headers:{Authorization:'Bearer '+ScriptApp.getOAuthToken()},muteHttpExceptions:true});
    if(response.getResponseCode()<200||response.getResponseCode()>=300)throw new Error('File ekspor lama ditemukan, tetapi gagal diperbarui di Drive ('+response.getResponseCode()+').');
    file.setName(filename);file.setDescription(marker);file.moveTo(folder);
  }else{
    file=folder.createFile(blob).setName(filename);file.setDescription(marker);
  }
  return file;
}
function createWorkspaceFile_(docRow,actor,isRetentionSnapshot){
  const type=String(docRow.doc_type||'proposal');
  if(type==='sheet')return buildGoogleSheet_(docRow,actor);
  if(type==='slides')return buildGoogleSlides_(docRow,actor);
  const url=buildGoogleDoc_(docRow,actor,isRetentionSnapshot);const row=findById_('Documents','document_id',docRow.document_id);
  return {url:url,id:row.google_doc_id,type:'docs'};
}
function buildGoogleSheet_(docRow,actor){
  const data=readJsonFile_(docRow.content_file_id);const ss=docRow.workspace_file_id?SpreadsheetApp.openById(docRow.workspace_file_id):SpreadsheetApp.create(docRow.title||'Dokumen OSIM');const sections=data.sections||[];
  const first=ss.getSheets()[0];first.clear();let usedFirst=false;
  ss.getSheets().slice(1).forEach(sh=>ss.deleteSheet(sh));
  sections.forEach(function(section,index){
    const name=safeSheetName_(section.title||('Bagian '+(index+1)));let sh;
    if(!usedFirst){sh=first;sh.setName(name);usedFirst=true;}else sh=ss.insertSheet(uniqueSheetName_(ss,name));
    sh.getRange('A1').setValue(section.title||'');sh.getRange('A1').setFontWeight('bold').setFontSize(14).setFontColor('#2F766D');
    if(section.content){sh.getRange(3,1,Math.max(1,String(section.content).split(/\r?\n/).length),1).setValues(String(section.content).split(/\r?\n/).map(line=>[line]));}
    if(section.table&&section.table.length){const start=String(section.content||'').split(/\r?\n/).length+5;sh.getRange(start,1,section.table.length,Math.max.apply(null,section.table.map(r=>r.length))).setValues(section.table.map(r=>r.map(v=>String(v==null?'':v))));sh.getRange(start,1,1,Math.max.apply(null,section.table.map(r=>r.length))).setBackground('#DFF1EB').setFontWeight('bold');}
    sh.getDataRange().setWrap(true);sh.autoResizeColumns(1,Math.max(1,sh.getLastColumn()));
  });
  if(!usedFirst)first.getRange('A1').setValue(docRow.title);
  const file=DriveApp.getFileById(ss.getId());file.moveTo(folderByName_('04 - Hasil Ekspor'));
  docRow.workspace_file_id=ss.getId();docRow.workspace_file_url=ss.getUrl();docRow.updated_at=new Date().toISOString();upsertByKey_('Documents','document_id',docRow);
  audit_(actor,'export_google_sheet','Documents',docRow.document_id,'Spreadsheet Google dibuat.');return {url:ss.getUrl(),id:ss.getId(),type:'sheets'};
}
function buildGoogleSlides_(docRow,actor){
  const data=readJsonFile_(docRow.content_file_id);const pres=docRow.workspace_file_id?SlidesApp.openById(docRow.workspace_file_id):SlidesApp.create(docRow.title||'Dokumen OSIM');const slides=pres.getSlides();const first=slides[0];
  slides.slice(1).forEach(slide=>slide.remove());first.getPageElements().forEach(el=>{try{el.remove();}catch(_){}});
  first.insertTextBox(docRow.title||'Dokumen OSIM',55,95,610,90).getText().getTextStyle().setFontSize(28).setBold(true).setForegroundColor('#2F766D');
  first.insertTextBox('ORGANISASI SISWA INTRA MADRASAH (OSIM)\nMAN 1 MESUJI\n'+String(docRow.academic_year||''),55,210,610,90).getText().getTextStyle().setFontSize(16).setForegroundColor('#466F9F');
  (data.sections||[]).filter(s=>s.key!=='cover'&&s.kind!=='cover').forEach(function(section){
    const slide=pres.appendSlide(SlidesApp.PredefinedLayout.BLANK);slide.insertTextBox(String(section.title||''),38,28,650,48).getText().getTextStyle().setFontSize(22).setBold(true).setForegroundColor('#2F766D');
    let body=String(section.content||'');if(section.table&&section.table.length)body+='\n\n'+section.table.map(r=>r.join(' | ')).join('\n');
    slide.insertTextBox(body,45,100,630,275).getText().getTextStyle().setFontSize(13).setForegroundColor('#18333C');
    (section.images||[]).forEach(img=>{if(img.asset_id){const a=findById_('Assets','asset_id',img.asset_id);if(a&&a.drive_file_id)slide.insertImage(DriveApp.getFileById(a.drive_file_id).getBlob()).setWidth(220);}});
  });
  const file=DriveApp.getFileById(pres.getId());file.moveTo(folderByName_('04 - Hasil Ekspor'));
  docRow.workspace_file_id=pres.getId();docRow.workspace_file_url=pres.getUrl();docRow.updated_at=new Date().toISOString();upsertByKey_('Documents','document_id',docRow);
  audit_(actor,'export_google_slides','Documents',docRow.document_id,'Google Slides dibuat.');return {url:pres.getUrl(),id:pres.getId(),type:'slides'};
}
function safeSheetName_(name){return String(name||'Bagian').replace(/[\\/?*\[\]:]/g,' ').slice(0,90)||'Bagian';}
function uniqueSheetName_(ss,name){let out=name,n=2;while(ss.getSheetByName(out)){out=(name.slice(0,85)+' '+n++).slice(0,99);}return out;}
function buildGoogleDoc_(docRow, actor, isRetentionSnapshot) {
  const data=readJsonFile_(docRow.content_file_id);
  const existingId=docRow.google_doc_id;
  const doc=(!isRetentionSnapshot && existingId)?DocumentApp.openById(existingId):DocumentApp.create((isRetentionSnapshot?'Arsip Dokumentasi - ':'')+(docRow.title||'Dokumen OSIM'));
  const body=doc.getBody();body.clear();body.setMarginTop(50).setMarginBottom(50).setMarginLeft(58).setMarginRight(58);
  const sections=data.sections||[];const assetsToMark=[];
  const hasMissingSourceImages=sections.some(function(s){return (s.images||[]).some(function(im){if(!im.asset_id)return false;const a=findById_('Assets','asset_id',String(im.asset_id));return !a||!a.drive_file_id;});});
  if(!isRetentionSnapshot && existingId && hasMissingSourceImages){return DocumentApp.openById(existingId).getUrl();}
  sections.forEach(function(section,index){
    const isCover=section.key==='cover'||section.kind==='cover';
    if(index>0)body.appendPageBreak();
    if(isCover){
      const coverLines=String(section.content||docRow.title).split(/\r?\n/);
      coverLines.forEach(function(line,i){const p=body.appendParagraph(line||'');p.setAlignment(DocumentApp.HorizontalAlignment.CENTER);p.setSpacingAfter(8);if(i<3){p.setBold(true);p.setFontSize(i===0?16:13);}else p.setFontSize(11);});
      body.appendParagraph('');
      const logoId=getBranding_().cover_logo_asset_id;const logo=logoId?findById_('Assets','asset_id',logoId):null;
      if(logo&&logo.drive_file_id){const logoParagraph=body.appendParagraph('');logoParagraph.setAlignment(DocumentApp.HorizontalAlignment.CENTER);logoParagraph.appendInlineImage(DriveApp.getFileById(logo.drive_file_id).getBlob()).setWidth(145);}
      else body.appendParagraph('LOGO OSIM / MAN 1 MESUJI').setAlignment(DocumentApp.HorizontalAlignment.CENTER).setForegroundColor('#557B6F');
      return;
    }
    const heading=body.appendParagraph(String(section.title||'Bagian Dokumen'));heading.setHeading(DocumentApp.ParagraphHeading.HEADING2);heading.setBold(true).setForegroundColor('#245D52');
    String(section.content||'').split(/\r?\n/).forEach(function(line){const p=body.appendParagraph(line);p.setFontSize(10).setLineSpacing(1.3).setSpacingAfter(5);});
    if(section.table&&section.table.length){const table=body.appendTable(section.table.map(row=>row.map(v=>String(v==null?'':v))));table.setBorderWidth(0.6);}
    (section.images||[]).forEach(function(image){
      if(!image.asset_id)return;
      const asset=findById_('Assets','asset_id',String(image.asset_id));if(!asset||!asset.drive_file_id)return;
      const img=body.appendImage(DriveApp.getFileById(asset.drive_file_id).getBlob());img.setWidth(Math.min(420,img.getWidth()));
      body.appendParagraph(String(image.caption||image.file_name||'Dokumentasi kegiatan')).setItalic(true).setFontSize(8).setAlignment(DocumentApp.HorizontalAlignment.CENTER);
      assetsToMark.push(asset.asset_id);
    });
  });
  if(isRetentionSnapshot){body.insertParagraph(0,'SALINAN ARSIP OTOMATIS — BUKAN DOKUMEN PENGESAHAN').setBold(true).setForegroundColor('#A45B32').setAlignment(DocumentApp.HorizontalAlignment.CENTER);}
  doc.saveAndClose();
  const file=DriveApp.getFileById(doc.getId());file.moveTo(folderByName_('04 - Hasil Ekspor'));
  if(!isRetentionSnapshot){docRow.google_doc_id=doc.getId();docRow.workspace_file_id=doc.getId();docRow.workspace_file_url=doc.getUrl();docRow.updated_at=new Date().toISOString();upsertByKey_('Documents','document_id',docRow);}
  else {docRow.archive_doc_id=doc.getId();upsertByKey_('Documents','document_id',docRow);}
  assetsToMark.forEach(id=>{const a=findById_('Assets','asset_id',id);if(a){a.embedded_document_id=doc.getId();a.cleanup_status='embedded';upsertByKey_('Assets','asset_id',a);}});
  if(!isRetentionSnapshot)audit_(actor,'export_google_doc','Documents',docRow.document_id,'Salinan Google Docs dibuat/diperbarui.');
  return doc.getUrl();
}

function cleanupExpiredActivityPhotos() {
  const cutoff=Date.now();let deleted=0,skipped=0,failed=0;
  const assets=readRows_('Assets').filter(a=>a.purpose==='lpj_activity_photo'&&a.is_active!=='FALSE'&&a.drive_file_id&&a.expires_at&&new Date(a.expires_at).getTime()<=cutoff);
  assets.forEach(function(asset){
    try {
      // Selalu baca ulang: foto lain dalam LPJ yang sama mungkin sudah ikut tertanam oleh snapshot yang baru dibuat.
      let current=findById_('Assets','asset_id',asset.asset_id);
      if(!current||current.is_active==='FALSE'||!current.drive_file_id){skipped++;return;}
      const docRow=findById_('Documents','document_id',current.document_id);
      if(!docRow){current.cleanup_status='orphaned_review';upsertByKey_('Assets','asset_id',current);skipped++;return;}
      // Buat satu salinan arsip yang menyematkan semua foto yang masih tersedia pada dokumen tersebut.
      if(!current.embedded_document_id) {
        buildGoogleDoc_(docRow,{user_id:'system',username:'system'},true);
        current=findById_('Assets','asset_id',asset.asset_id);
      }
      if(!current.embedded_document_id)throw new Error('Foto belum berhasil disematkan ke dokumen arsip; sumber tidak dihapus.');
      // Penghapusan permanen hanya dianggap berhasil jika Drive API mengonfirmasi.
      Drive.Files.delete(current.drive_file_id);
      current.drive_file_id='';current.is_active='FALSE';current.cleanup_status='source_permanently_deleted_after_embedding';current.deleted_at=new Date().toISOString();upsertByKey_('Assets','asset_id',current);
      appendObject_('Activity_Log',{log_id:Utilities.getUuid(),actor_user_id:'system',actor_username:'system',action:'retention_delete',module:'Assets',record_id:current.asset_id,summary:'Sumber foto LPJ dihapus permanen setelah 365 hari; foto tertanam dalam Google Docs arsip.',timestamp:new Date().toISOString()});
      deleted++;
    }catch(err){
      const latest=findById_('Assets','asset_id',asset.asset_id)||asset;latest.cleanup_status='cleanup_failed';upsertByKey_('Assets','asset_id',latest);failed++;console.error('Gagal menghapus foto '+asset.asset_id+': '+safeError_(err));
    }
  });
  return {checked:assets.length,deleted:deleted,skipped:skipped,failed:failed};
}

function backupSecretaryDatabase() {
  const spreadsheetId=PropertiesService.getScriptProperties().getProperty('DB_SPREADSHEET_ID');
  if(!spreadsheetId)throw new Error('Database belum dibuat.');
  const root=folderByName_('05 - Backup');
  const stamp=Utilities.formatDate(new Date(),APP.timezone,'yyyy-MM-dd_HHmm');
  const daily=root.createFolder('Ruang Sekretaris OSIM - Backup - '+stamp);
  const dbCopy=DriveApp.getFileById(spreadsheetId).makeCopy('Ruang Sekretaris OSIM - Database - '+stamp,daily);
  let contentCopies=0;
  const activeFolder=folderByName_('02 - Dokumen Aktif');
  const files=activeFolder.getFiles();
  while(files.hasNext()){
    const file=files.next();
    if(file.getMimeType()===MimeType.PLAIN_TEXT || /\.json$/i.test(file.getName())){file.makeCopy(file.getName(),daily);contentCopies++;}
  }
  appendObject_('Backup_Log',{backup_id:Utilities.getUuid(),backup_type:'daily_database_and_drafts',drive_file_id:daily.getId(),created_by:'system',created_at:new Date().toISOString(),status:'success',notes:'Database spreadsheet: '+dbCopy.getId()+'; draft JSON files: '+contentCopies});
  // Pertahankan backup harian selama 30 hari; pembersihan hanya menyasar folder backup bertanggal.
  const backupFolders=root.getFolders();
  const cutoff=Date.now()-30*86400000;
  while(backupFolders.hasNext()){
    const folder=backupFolders.next();
    if(folder.getId()===daily.getId())continue;
    if(folder.getName().indexOf('Ruang Sekretaris OSIM - Backup - ')===0 && folder.getDateCreated().getTime()<cutoff)folder.setTrashed(true);
  }
  return {backup_folder_id:daily.getId(),database_copy_id:dbCopy.getId(),draft_files:contentCopies};
}

function saveBranding_(req) {
  const actor=authUser_(req.token);requireSuperAdmin_(actor);const data=req.data||{};
  Object.keys(data).forEach(k=>{if(!/^[a-z0-9_]{2,60}$/.test(k))throw new Error('Kunci pengaturan tampilan tidak valid.');upsertSetting_(k,String(data[k]),'text','Konten tampilan aplikasi.',actor.user_id);});
  audit_(actor,'branding_update','App_Content','branding','Konten tampilan diperbarui.');return getBranding_();
}
function getBranding_(){const out={};readRows_('Settings').forEach(r=>{out[r.setting_key]=r.setting_value;});return out;}
function importTemplate_(req) {
  const actor=authUser_(req.token);requireSuperAdmin_(actor);const t=req.template;
  if(!t||typeof t!=='object'||!t.template_id||!t.name||!['proposal','lpj','document','sheet','slides'].includes(String(t.doc_type||'document')))throw new Error('Paket template tidak memiliki identitas atau jenis dokumen yang valid.');
  const now=new Date().toISOString();const config=JSON.stringify(t);if(config.length>200000)throw new Error('Paket template terlalu besar.');
  const categoryId=String(t.category_id||'activity');
  if(!findById_('Categories','category_id',categoryId))upsertByKey_('Categories','category_id',{category_id:categoryId,name:String(t.category_name||'Dokumen Lainnya'),sort_order:readRows_('Categories').length+1,status:'active',created_at:now,updated_at:now});
  const row={template_id:String(t.template_id),name:String(t.name),doc_type:String(t.doc_type),category_id:categoryId,description:String(t.description||''),version:String(t.version||'1.0'),status:'active',config_json:config,created_at:now,updated_at:now,updated_by:actor.user_id};upsertTemplate_(row);
  if(t.sections&&Array.isArray(t.sections))t.sections.forEach((s,i)=>appendObject_('Template_Sections',{section_id:Utilities.getUuid(),template_id:row.template_id,section_key:String(s.key||'section-'+(i+1)),title:String(s.title||'Bagian '+(i+1)),sort_order:i+1,is_optional:String(!!s.optional),config_json:JSON.stringify(s),status:'active'}));
  audit_(actor,'template_import','Templates',row.template_id,'Template baru diimpor.');return {template_id:row.template_id,name:row.name};
}
function updateTemplate_(req){const actor=authUser_(req.token);requireSuperAdmin_(actor);const t=req.template;if(!t||!t.template_id)throw new Error('Template tidak valid.');const old=findById_('Templates','template_id',String(t.template_id));if(!old)throw new Error('Template tidak ditemukan.');Object.keys(t).forEach(k=>{if(Object.prototype.hasOwnProperty.call(old,k)&&!['template_id','created_at'].includes(k))old[k]=t[k];});old.updated_at=new Date().toISOString();old.updated_by=actor.user_id;upsertTemplate_(old);audit_(actor,'template_update','Templates',old.template_id,'Template diperbarui.');return old;}

function authUser_(token) {
  if(!token)throw new Error('Sesi Ruang OSIM tidak ditemukan. Silakan login kembali.');
  const response=UrlFetchApp.fetch(APP.osimApiUrl,{method:'post',contentType:'text/plain',payload:JSON.stringify({action:'me',token:String(token)}),muteHttpExceptions:true});
  let result;try{result=JSON.parse(response.getContentText());}catch(_){throw new Error('Tidak dapat memvalidasi sesi ke Ruang OSIM.');}
  if(response.getResponseCode()!==200||!result.ok||!result.data||!result.data.user)throw new Error('Sesi Ruang OSIM tidak valid atau telah berakhir.');
  const user=result.data.user;const role=String(user.role_id||'');
  if(!['secretary','super_admin'].includes(role))throw new Error('Akun ini tidak memiliki akses ke Ruang Sekretaris OSIM.');
  if(String(user.status||'active')!=='active')throw new Error('Akun tidak aktif.');
  return user;
}
function requireSuperAdmin_(actor){if(!actor||actor.role_id!=='super_admin')throw new Error('Fitur ini hanya dapat digunakan Super Admin.');}
function withScriptLock_(fn){const lock=LockService.getScriptLock();if(!lock.tryLock(20000))throw new Error('Penyimpanan sedang sibuk. Coba lagi sebentar.');try{return fn();}finally{lock.releaseLock();}}
function getDb_(){const id=PropertiesService.getScriptProperties().getProperty('DB_SPREADSHEET_ID');if(!id)throw new Error('Database belum dibuat. Jalankan setupDatabase() terlebih dahulu.');return SpreadsheetApp.openById(id);}
function ensureFolderTree_(){
  const props=PropertiesService.getScriptProperties();let rootId=props.getProperty('ROOT_FOLDER_ID');let root;
  if(rootId){try{root=DriveApp.getFolderById(rootId);}catch(_){root=null;}}
  if(!root){root=DriveApp.createFolder(APP.appFolderName);props.setProperty('ROOT_FOLDER_ID',root.getId());}
  ['00 - Aset dan Logo','01 - Template','02 - Dokumen Aktif','03 - Arsip Dokumen','04 - Hasil Ekspor','05 - Backup','LPJ - Foto Kegiatan Sementara'].forEach(name=>{let f=root.getFoldersByName(name);if(!f.hasNext())root.createFolder(name);});
  return root;
}
function folderByName_(name){const root=DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('ROOT_FOLDER_ID'));const f=root.getFoldersByName(name);if(!f.hasNext())return root.createFolder(name);return f.next();}
function parseRequest_(e){if(!e||!e.postData||!e.postData.contents)throw new Error('Permintaan kosong.');return JSON.parse(e.postData.contents);}
function json_(obj){return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);}
function safeError_(e){return String(e&&e.message?e.message:e||'Terjadi kesalahan.').slice(0,500);}
function safeFileName_(name){return String(name||'file').replace(/[\\/:*?"<>|\r\n]/g,'_').slice(0,120);}
function readRows_(sheetName){const sh=getDb_().getSheetByName(sheetName);if(!sh||sh.getLastRow()<2)return [];const values=sh.getDataRange().getValues();const headers=values[0].map(String);return values.slice(1).filter(r=>r.some(v=>v!==''&&v!==null)).map(r=>{const o={};headers.forEach((h,i)=>o[h]=r[i] instanceof Date?r[i].toISOString():r[i]);return o;});}
function appendObject_(sheetName,obj){const sh=getDb_().getSheetByName(sheetName);const headers=SCHEMA[sheetName];const row=headers.map(h=>Object.prototype.hasOwnProperty.call(obj,h)?obj[h]:'');sh.appendRow(row);}
function upsertByKey_(sheetName,key,obj){const sh=getDb_().getSheetByName(sheetName);const headers=SCHEMA[sheetName];if(!headers)throw new Error('Tabel tidak dikenal: '+sheetName);const rows=readRows_(sheetName);const idx=rows.findIndex(r=>String(r[key])===String(obj[key]));const values=headers.map(h=>Object.prototype.hasOwnProperty.call(obj,h)?obj[h]:(idx>=0?rows[idx][h]:''));if(idx>=0)sh.getRange(idx+2,1,1,headers.length).setValues([values]);else sh.appendRow(values);}
function findById_(sheetName,key,id){return readRows_(sheetName).find(r=>String(r[key])===String(id))||null;}
function upsertSetting_(key,value,type,description,by){const now=new Date().toISOString();upsertByKey_('Settings','setting_key',{setting_key:key,setting_value:value,value_type:type||'text',description:description||'',updated_at:now,updated_by:by||'system'});}
function upsertTemplate_(row){upsertByKey_('Templates','template_id',row);}
function publicDocument_(r){return {document_id:r.document_id,title:r.title,doc_type:r.doc_type,template_id:r.template_id,category_id:r.category_id,activity_name:r.activity_name,academic_year:r.academic_year,status:r.status,google_doc_id:r.google_doc_id,archive_doc_id:r.archive_doc_id,workspace_file_id:r.workspace_file_id,workspace_file_url:r.workspace_file_url,owner_name:r.owner_name,created_at:r.created_at,updated_at:r.updated_at};}
function readJsonFile_(id){if(!id)throw new Error('Konten dokumen belum tersimpan.');return JSON.parse(DriveApp.getFileById(id).getBlob().getDataAsString('UTF-8'));}
function audit_(actor,action,module,id,summary){try{appendObject_('Activity_Log',{log_id:Utilities.getUuid(),actor_user_id:actor.user_id||'system',actor_username:actor.username||'system',action:action,module:module,record_id:id,summary:summary,timestamp:new Date().toISOString()});}catch(err){console.error('Audit log gagal: '+safeError_(err));}}
