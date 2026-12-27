/**
 * RUANG SEKRETARIS OSIM — TEMPLATE ENGINE V2
 * Tambahkan file ini sebagai file .gs BARU di project Apps Script yang sama.
 * Jangan menghapus Code.gs lama: autentikasi, Drive, dokumen, dan ekspor tetap ada di sana.
 */

const TEMPLATE_V2_HEADERS = {
  Template_Fields: [
    'field_id','template_id','section_key','field_key','label','field_type',
    'sort_order','default_value','placeholder','required','editable',
    'options_json','validation_json','config_json','status',
    'created_at','updated_at','updated_by'
  ],
  Template_Versions: [
    'version_id','template_id','version_no','snapshot_json',
    'created_at','created_by','note'
  ]
};

/** Jalankan SATU KALI dari dropdown fungsi Apps Script setelah file ini ditambahkan. */
function migrateTemplateV2() {
  const ss = getDb_();
  Object.keys(TEMPLATE_V2_HEADERS).forEach(function(name) {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    const headers = TEMPLATE_V2_HEADERS[name];
    if (sh.getLastRow() === 0) {
      sh.getRange(1, 1, 1, headers.length).setValues([headers]);
    } else {
      const current = sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0].map(String);
      const same = headers.every(function(h, i) { return current[i] === h; });
      if (!same) throw new Error('Header sheet ' + name + ' tidak sesuai. Jangan hapus data; periksa header sebelum migrasi diulang.');
    }
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, headers.length)
      .setBackground('#4D9B8C').setFontColor('#FFFFFF').setFontWeight('bold').setWrap(true);
    sh.autoResizeColumns(1, headers.length);
  });
  return {
    success: true,
    spreadsheet_url: ss.getUrl(),
    created_sheets: Object.keys(TEMPLATE_V2_HEADERS)
  };
}

function listTemplatesV2_(req) {
  authUser_(req.token);
  migrateTemplateV2();
  const includeArchived = req.include_archived === true || String(req.include_archived) === 'true';
  const rows = readRows_('Templates').filter(function(row) {
    return includeArchived || String(row.status) === 'active';
  }).sort(function(a, b) {
    return String(a.name || '').localeCompare(String(b.name || ''), 'id');
  });
  return {
    items: rows.map(function(row) { return templateV2GetDefinition_(String(row.template_id)); }),
    total: rows.length
  };
}

function getTemplateV2_(req) {
  authUser_(req.token);
  migrateTemplateV2();
  const id = String(req.template_id || '').trim();
  if (!id) throw new Error('ID template wajib diisi.');
  const item = templateV2GetDefinition_(id);
  if (!item) throw new Error('Template tidak ditemukan.');
  return { item: item };
}

function templateV2GetDefinition_(templateId) {
  const template = findById_('Templates', 'template_id', templateId);
  if (!template) return null;
  const sections = readRows_('Template_Sections')
    .filter(function(row) { return String(row.template_id) === String(templateId) && String(row.status) !== 'archived'; })
    .sort(function(a, b) { return Number(a.sort_order || 0) - Number(b.sort_order || 0); })
    .map(function(row) {
      let config = {};
      try { config = JSON.parse(row.config_json || '{}'); } catch (_) {}
      return Object.assign({}, config, {
        key: String(row.section_key || config.key || ''),
        title: String(row.title || config.title || ''),
        sort_order: Number(row.sort_order || 0),
        optional: String(row.is_optional).toLowerCase() === 'true' || config.optional === true,
        fields: []
      });
    });
  const fields = readRows_('Template_Fields')
    .filter(function(row) { return String(row.template_id) === String(templateId) && String(row.status) !== 'archived'; })
    .sort(function(a, b) { return Number(a.sort_order || 0) - Number(b.sort_order || 0); })
    .map(function(row) {
      let config = {};
      let options = [];
      let validation = {};
      try { config = JSON.parse(row.config_json || '{}'); } catch (_) {}
      try { options = JSON.parse(row.options_json || '[]'); } catch (_) {}
      try { validation = JSON.parse(row.validation_json || '{}'); } catch (_) {}
      return Object.assign({}, config, {
        field_id: String(row.field_id || ''),
        key: String(row.field_key || config.key || ''),
        section_key: String(row.section_key || ''),
        label: String(row.label || config.label || ''),
        type: String(row.field_type || config.type || 'text'),
        value: templateV2ParseDefault_(row.default_value, config),
        placeholder: String(row.placeholder || config.placeholder || ''),
        required: String(row.required).toLowerCase() === 'true',
        editable: String(row.editable).toLowerCase() !== 'false',
        sort_order: Number(row.sort_order || 0),
        options: options,
        validation: validation
      });
    });
  sections.forEach(function(section) {
    section.fields = fields.filter(function(field) { return field.section_key === section.key; });
  });
  let config = {};
  try { config = JSON.parse(template.config_json || '{}'); } catch (_) {}
  return {
    template_id: String(template.template_id),
    name: String(template.name || ''),
    doc_type: String(template.doc_type || 'document'),
    category_id: String(template.category_id || 'activity'),
    description: String(template.description || ''),
    version: String(template.version || '1.0'),
    status: String(template.status || 'active'),
    config: config,
    sections: sections,
    fields: fields,
    created_at: template.created_at || '',
    updated_at: template.updated_at || '',
    updated_by: template.updated_by || ''
  };
}

function saveTemplateV2_(req) {
  const actor = authUser_(req.token);
  requireSuperAdmin_(actor);
  migrateTemplateV2();
  const input = req.template;
  if (!input || typeof input !== 'object') throw new Error('Data template tidak valid.');
  const id = String(input.template_id || '').trim();
  const name = String(input.name || '').trim();
  const docType = String(input.doc_type || 'document').trim();
  if (!id || !/^[a-zA-Z0-9_-]{3,100}$/.test(id)) throw new Error('ID template wajib berisi 3–100 karakter huruf, angka, garis bawah, atau tanda hubung.');
  if (!name) throw new Error('Nama template wajib diisi.');
  if (['proposal','lpj','document','sheet','slides'].indexOf(docType) < 0) throw new Error('Jenis dokumen template tidak dikenal.');

  const existing = findById_('Templates', 'template_id', id);
  const currentDefinition = existing ? templateV2GetDefinition_(id) : null;
  const hasSections = Array.isArray(input.sections);
  const hasTopFields = Array.isArray(input.fields);
  const hasSectionFields = hasSections && input.sections.some(function(section) { return Array.isArray(section.fields); });
  const sections = hasSections ? input.sections : (currentDefinition ? currentDefinition.sections : []);
  let fields;
  if (hasTopFields || hasSectionFields || hasSections) {
    fields = hasTopFields ? input.fields.slice() : [];
    if (hasSectionFields) {
      input.sections.forEach(function(section) {
        (section.fields || []).forEach(function(field) {
          fields.push(Object.assign({}, field, { section_key: field.section_key || section.key }));
        });
      });
    }
  } else {
    fields = currentDefinition ? currentDefinition.fields : [];
  }

  // Hindari duplikasi jika paket template mengirim fields pada level atas sekaligus di setiap section.
  const uniqueFields = {};
  fields.forEach(function(field) {
    const sectionKey = String(field.section_key || (sections[0] && sections[0].key) || 'general');
    const fieldKey = String(field.key || field.field_key || '');
    if (!fieldKey) return;
    const key = sectionKey + '::' + fieldKey;
    uniqueFields[key] = Object.assign({}, uniqueFields[key] || {}, field, { section_key: sectionKey, key: fieldKey });
  });
  fields = Object.keys(uniqueFields).map(function(key) { return uniqueFields[key]; });
  if (sections.length > 100) throw new Error('Maksimal 100 bagian dalam satu template.');
  if (fields.length > 500) throw new Error('Maksimal 500 field dalam satu template.');
  const normalizedSections = sections.map(function(section, index) {
    if (!section || !String(section.key || '').trim()) throw new Error('Setiap bagian template harus memiliki key.');
    const copy = Object.assign({}, section);
    delete copy.fields;
    return {
      section_id: Utilities.getUuid(),
      template_id: id,
      section_key: String(section.key),
      title: String(section.title || section.key),
      sort_order: Number(section.sort_order || index + 1),
      is_optional: String(section.optional === true),
      config_json: JSON.stringify(copy),
      status: 'active'
    };
  });
  const normalizedFields = fields.map(function(field, index) {
    if (!field || !String(field.key || field.field_key || '').trim()) throw new Error('Setiap field harus memiliki key.');
    const sectionKey = String(field.section_key || (sections[0] && sections[0].key) || 'general');
    const fieldKey = String(field.key || field.field_key);
    const fieldType = String(field.type || field.field_type || 'text');
    const allowedTypes = ['text','textarea','number','currency','date','time','select','checkbox','radio','repeater','table','logo','signature','readonly'];
    if (allowedTypes.indexOf(fieldType) < 0) throw new Error('Jenis field tidak didukung: ' + fieldType);
    const config = Object.assign({}, field, { key: fieldKey, section_key: sectionKey, type: fieldType });
    const opts = Array.isArray(field.options) ? field.options : [];
    return {
      field_id: String(field.field_id || (id + ':' + sectionKey + ':' + fieldKey)),
      template_id: id,
      section_key: sectionKey,
      field_key: fieldKey,
      label: String(field.label || fieldKey),
      field_type: fieldType,
      sort_order: Number(field.sort_order || index + 1),
      default_value: JSON.stringify(field.default_value !== undefined ? field.default_value : (field.value !== undefined ? field.value : '')),
      placeholder: String(field.placeholder || ''),
      required: String(field.required === true),
      editable: String(field.editable !== false && field.locked !== true),
      options_json: JSON.stringify(opts),
      validation_json: JSON.stringify(field.validation || {}),
      config_json: JSON.stringify(config),
      status: 'active',
      created_at: existing ? (field.created_at || '') : new Date().toISOString(),
      updated_at: new Date().toISOString(),
      updated_by: actor.user_id
    };
  });

  const now = new Date().toISOString();
  const config = Object.assign({}, input.config || {});
  ['schema_version','page_size','orientation','layout','settings'].forEach(function(key) {
    if (Object.prototype.hasOwnProperty.call(input, key)) config[key] = input[key];
  });
  delete config.sections;
  delete config.fields;
  const row = {
    template_id: id,
    name: name,
    doc_type: docType,
    category_id: String(input.category_id || (existing && existing.category_id) || 'activity'),
    description: String(input.description || ''),
    version: String(input.version || (existing && existing.version) || '1.0'),
    status: String(input.status || 'active'),
    config_json: JSON.stringify(config),
    created_at: existing ? existing.created_at : now,
    updated_at: now,
    updated_by: actor.user_id
  };

  if (existing) templateV2CreateVersion_(id, actor, 'Snapshot sebelum pembaruan');
  upsertTemplate_(row);
  if (hasSections) templateV2ReplaceRows_('Template_Sections', id, normalizedSections);
  if (hasTopFields || hasSectionFields || hasSections) templateV2ReplaceRows_('Template_Fields', id, normalizedFields);
  if (!existing) templateV2CreateVersion_(id, actor, 'Versi awal template');

  const definition = templateV2GetDefinition_(id);
  audit_(actor, existing ? 'template_update_v2' : 'template_create_v2', 'Templates', id,
    'Struktur template dan field disimpan melalui Template Engine V2.');
  return { item: definition, created: !existing };
}

function templateV2ParseDefault_(storedValue, config) {
  if (storedValue !== '' && storedValue != null) {
    try { return JSON.parse(String(storedValue)); } catch (_) { return storedValue; }
  }
  if (config && Object.prototype.hasOwnProperty.call(config, 'default_value')) return config.default_value;
  return config && config.value != null ? config.value : '';
}

function templateV2ReplaceRows_(sheetName, templateId, rows) {
  const sh = getDb_().getSheetByName(sheetName);
  if (!sh) throw new Error('Sheet ' + sheetName + ' belum tersedia. Jalankan migrateTemplateV2().');
  const values = sh.getDataRange().getValues();
  const headers = values[0].map(String);
  const keyIndex = headers.indexOf('template_id');
  if (keyIndex < 0) throw new Error('Kolom template_id tidak ditemukan pada ' + sheetName + '.');
  for (let i = values.length - 1; i >= 1; i--) {
    if (String(values[i][keyIndex]) === String(templateId)) sh.deleteRow(i + 1);
  }
  if (!rows.length) return;
  const output = rows.map(function(row) {
    return headers.map(function(header) { return Object.prototype.hasOwnProperty.call(row, header) ? row[header] : ''; });
  });
  sh.getRange(sh.getLastRow() + 1, 1, output.length, headers.length).setValues(output);
}

function templateV2CreateVersion_(templateId, actor, note) {
  const template = findById_('Templates', 'template_id', templateId);
  if (!template) return;
  const sections = readRows_('Template_Sections').filter(function(r) { return String(r.template_id) === String(templateId); });
  const fields = readRows_('Template_Fields').filter(function(r) { return String(r.template_id) === String(templateId); });
  const versions = readRows_('Template_Versions').filter(function(r) { return String(r.template_id) === String(templateId); });
  const versionNo = versions.reduce(function(max, row) { return Math.max(max, Number(row.version_no) || 0); }, 0) + 1;
  const snapshot = JSON.stringify({ template: template, sections: sections, fields: fields });
  if (snapshot.length > 45000) throw new Error('Snapshot template melebihi batas sel Spreadsheet. Kurangi konfigurasi atau pecah template.');
  const sh = getDb_().getSheetByName('Template_Versions');
  const headers = TEMPLATE_V2_HEADERS.Template_Versions;
  const row = {
    version_id: Utilities.getUuid(), template_id: templateId, version_no: versionNo,
    snapshot_json: snapshot, created_at: new Date().toISOString(),
    created_by: actor.user_id || 'system', note: String(note || '')
  };
  sh.appendRow(headers.map(function(h) { return Object.prototype.hasOwnProperty.call(row, h) ? row[h] : ''; }));
}
