/* Konfigurasi koneksi. URL login diambil dari repositori Ruang OSIM saat ini. */
window.RUANG_SEKRETARIS_CONFIG = Object.freeze({
  APP_NAME: 'Ruang Sekretaris OSIM',
  APP_SUBTITLE: 'MAN 1 MESUJI · SECRETARY WORKSPACE',
  BASE_PATH: window.location.hostname.endsWith('.github.io') ? '/Ruang-Sekretaris-OSIM' : '',
  OSIM_API_URL: 'https://script.google.com/macros/s/AKfycbwmxoA12TqIIB80Z3ddbM9w8tZbhOiaZquJ0Vr4BiiGgyc_BNT3JjtBnJpMwyBQ0M6pVg/exec',
  DOC_API_URL: 'https://script.google.com/macros/s/AKfycbx7etEO7fZ80r9qun5zjmW1ol3KmQjlnLCobSipsEEocrFnOt9kZugErT6YfMbc6uKf/exec', // Diisi setelah Apps Script Ruang Sekretaris OSIM di-deploy.
  SESSION_TOKEN_KEY: 'osim_session_token',
  SESSION_USER_KEY: 'osim_session_user',
  AUTOSAVE_INTERVAL_MS: 45000,
  PHOTO_QUEUE_INTERVAL_MS: 45000,
  PHOTO_MAX_EDGE: 1800,
  PHOTO_JPEG_QUALITY: 0.78,
  PHOTO_MAX_BYTES: 2500000,
  PHOTO_RETENTION_DAYS: 365,
  TIMEZONE: 'Asia/Jakarta'
});
