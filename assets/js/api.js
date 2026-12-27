(function () {
  'use strict';
  const C = window.RUANG_SEKRETARIS_CONFIG;

  async function request(action, payload = {}) {
    if (!C || !C.DOC_API_URL) {
      throw new Error('Backend Ruang Sekretaris belum dipasang. Isi DOC_API_URL pada assets/js/config.js setelah Apps Script di-deploy.');
    }
    const response = await fetch(C.DOC_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, ...payload })
    });
    const raw = await response.text();
    let result;
    try { result = JSON.parse(raw); }
    catch (_) { throw new Error('Respons backend bukan JSON. Pastikan URL Apps Script berakhiran /exec dan deployment sudah diperbarui.'); }
    if (!response.ok || !result || !result.ok) {
      throw new Error((result && result.error) || `Backend gagal (${response.status}).`);
    }
    return result.data;
  }

  async function publicBranding() {
    if (!C || !C.DOC_API_URL) return {};
    const response = await fetch(C.DOC_API_URL + '?action=publicBranding', {
      method: 'GET', cache: 'no-store'
    });
    const raw = await response.text();
    let result;
    try { result = JSON.parse(raw); }
    catch (_) { throw new Error('Konfigurasi tampilan publik tidak valid.'); }
    if (!response.ok || !result || !result.ok) {
      throw new Error((result && result.error) || 'Konfigurasi tampilan tidak dapat dimuat.');
    }
    return result.data || {};
  }

  const API = {
    request,
    publicBranding,
    init: token => request('init', { token }),
    listDocuments: (token, options = {}) => request('listDocuments', { token, ...options }),
    getDocument: (token, document_id) => request('getDocument', { token, document_id }),
    saveDocument: (token, document) => request('saveDocument', { token, document }),
    archiveDocument: (token, document_id) => request('archiveDocument', { token, document_id }),
    uploadActivityPhoto: (token, payload) => request('uploadActivityPhoto', { token, ...payload }),
    getAsset: (token, asset_id) => request('getAsset', { token, asset_id }),
    listAssets: token => request('listAssets', { token }),

    // Template Engine V2: full template schema, sections, and individual fields.
    listTemplates: (token, options = {}) => request('listTemplatesV2', { token, ...options }),
    getTemplateDefinition: (token, template_id) => request('getTemplateV2', { token, template_id }),
    saveTemplateDefinition: (token, template) => request('saveTemplateV2', { token, template }),
    // Alias kept so existing app.js calls do not break during migration.
    importTemplate: (token, template) => request('saveTemplateV2', { token, template }),
    updateTemplate: (token, template) => request('saveTemplateV2', { token, template }),

    exportGoogleDoc: (token, document_id) => request('exportGoogleDoc', { token, document_id }),
    exportFile: (token, document_id, format, include_download = true) =>
      request('exportFile', { token, document_id, format, include_download }),
    saveBranding: (token, data) => request('saveBranding', { token, data }),
    uploadBrandAsset: (token, payload) => request('uploadBrandAsset', { token, ...payload })
  };

  window.RUANG_SEKRETARIS_API = API;
})();
