// Satu-satunya konfigurasi publik di frontend (tanpa rahasia apa pun)
// - Buka URL normal: Mode Live GAS (USE_MOCK: false)
// - Tambahkan ?demo=1 di akhir URL: Mode Demo aktif otomatis
var _isDemoQuery = new URLSearchParams(window.location.search).get('demo') === '1';

window.CONFIG = {
  GAS_API_URL: 'https://script.google.com/macros/s/AKfycbxT8r8m2ZH5sBwZcEnVVQCWymPECew6MP27_0lGfgp_PowCjLv8ty4qMQX0wi_vxe8M/exec',
  USE_MOCK: _isDemoQuery,
  APP_VERSION: '2.0.0'
};
