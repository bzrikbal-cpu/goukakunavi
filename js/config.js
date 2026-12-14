// Satu-satunya konfigurasi publik di frontend (tanpa rahasia apa pun)
// - Buka URL normal: Mode Live GAS (USE_MOCK: false)
// - Tambahkan ?demo=1 di akhir URL: Mode Demo aktif otomatis
var _isDemoQuery = new URLSearchParams(window.location.search).get('demo') === '1';

window.CONFIG = {
  GAS_API_URL: 'https://script.google.com/macros/s/GANTI_DENGAN_ID_DEPLOYMENT/exec',
  USE_MOCK: _isDemoQuery,
  APP_VERSION: '2.0.0'
};
