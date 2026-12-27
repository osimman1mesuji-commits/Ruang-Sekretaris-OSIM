(function () {
  const C = window.RUANG_SEKRETARIS_CONFIG;
  async function request(action, payload = {}) {
    if (!C.DOC_API_URL) throw new Error('Backend Ruang Sekretaris belum dipasang. Isi DOC_API_URL pada assets/js/config.js setelah Apps Script di-deploy.');
    const response = await fetch(C.DOC_API_URL, { method: 'POST', body: JSON.stringify({ action, ...payload }) });
    const raw = await response.text();
    let result;
    try { result = JSON.parse(raw); } catch (_) { throw new Error('Respons backend dokumen bukan JSON. Pastikan URL Apps Script berakhiran /exec.'); }
    if (!response.ok || !result.ok) throw new Error(result.error || `Backend gagal (${response.status}).`);
    return result.data;
  }
  window.RUANG_SEKRETARIS_API = {
    request,
    publicBranding: async () => {
      if (!C.DOC_API_URL) return {};
      const response = await fetch(C.DOC_API_URL + '?action=publicBranding', { method: 'GET', cache: 'no-store' });
      const raw = await response.text(); let result;
      try { result = JSON.parse(raw); } catch (_) { throw new Error('Konfigurasi tampilan publik tidak valid.'); }
      if (!response.ok || !result.ok) throw new Error(result.error || 'Konfigurasi tampilan tidak dapat dimuat.');
      return result.data || {};
    },
    init: token => request('init', { token }),
    listDocuments: (token, options = {}) => request('listDocuments', { token, ...options }),
    getDocument: (token, document_id) => request('getDocument', { token, document_id }),
    saveDocument: (token, document) => request('saveDocument', { token, document }),
    archiveDocument: (token, document_id) => request('archiveDocument', { token, document_id }),
    uploadActivityPhoto: (token, payload) => request('uploadActivityPhoto', { token, ...payload }),
    getAsset: (token, asset_id) => request('getAsset', { token, asset_id }),
    listAssets: token => request('listAssets', { token }),
    exportGoogleDoc: (token, document_id) => request('exportGoogleDoc', { token, document_id }),
    exportFile: (token, document_id, format, include_download = true) => request('exportFile', { token, document_id, format, include_download }),
    saveBranding: (token, data) => request('saveBranding', { token, data }),
    uploadBrandAsset: (token, payload) => request('uploadBrandAsset', { token, ...payload }),
    importTemplate: (token, template) => request('importTemplate', { token, template }),
    listTemplates: token => request('listTemplates', { token }),
    updateTemplate: (token, template) => request('updateTemplate', { token, template })
  };
})();
