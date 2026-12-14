// Mode Demo / Fallback lokal di browser (memori + localStorage, mensimulasikan API Kode.gs)
window.DEMO_API = (function () {
  var LS_KEY = 'goukakunavi_demo_db_v2';

  function seed() {
    return {
      users: [
        { user_id: 'USR-SUPER', nama_lengkap: 'Super User LPK', username_email: 'super', role: 'SUPER_USER', kode_angkatan: 'ALL', target_level: 'N3', status_aktif: 'AKTIF', terakhir_login: '2026-12-13' },
        { user_id: 'USR-ADMIN', nama_lengkap: 'Admin LPK', username_email: 'admin', role: 'ADMIN', kode_angkatan: 'ALL', target_level: 'N3', status_aktif: 'AKTIF', terakhir_login: '2026-12-13' },
        { user_id: 'USR-SENSEI', nama_lengkap: 'Tanaka Sensei', username_email: 'sensei', role: 'SENSEI', kode_angkatan: 'ANG-12', target_level: 'N3', status_aktif: 'AKTIF', terakhir_login: '2026-12-13' },
        { user_id: 'USR-SISWA1', nama_lengkap: 'Budi Santoso', username_email: 'siswa1', role: 'SISWA', kode_angkatan: 'ANG-12', target_level: 'N4', status_aktif: 'AKTIF', terakhir_login: '2026-12-13' },
        { user_id: 'USR-SISWA2', nama_lengkap: 'Siti Rahma', username_email: 'siswa2', role: 'SISWA', kode_angkatan: 'ANG-12', target_level: 'N4', status_aktif: 'AKTIF', terakhir_login: '2026-12-12' },
        { user_id: 'USR-SISWA3', nama_lengkap: 'Andi Wijaya', username_email: 'siswa3', role: 'SISWA', kode_angkatan: 'ANG-13', target_level: 'N3', status_aktif: 'AKTIF', terakhir_login: '2026-12-11' }
      ],
      angkatan: [
        { kode_angkatan: 'ANG-12', nama_angkatan: 'Angkatan 12 — Persiapan JLPT', sensei_id: 'USR-SENSEI', target_ujian_jlpt: 'N4', tanggal_mulai: '2026-10-01', tanggal_ujian: '2027-07-04', status: 'AKTIF' },
        { kode_angkatan: 'ANG-13', nama_angkatan: 'Angkatan 13 — Intensif N3', sensei_id: 'USR-SENSEI', target_ujian_jlpt: 'N3', tanggal_mulai: '2026-11-15', tanggal_ujian: '2027-12-07', status: 'AKTIF' }
      ],
      paket: [
        { paket_id: 'PKT-N4-01', nama_paket: 'Tryout Simulasi JLPT N4 — Paket 01', level: 'N4', durasi_goi_menit: 25, durasi_bunpou_dokkai_menit: 55, durasi_choukai_menit: 35, passing_grade: 90, kode_angkatan_akses: 'ALL', status_aktif: 'AKTIF' },
        { paket_id: 'PKT-N3-01', nama_paket: 'Tryout Simulasi JLPT N3 — Paket 01', level: 'N3', durasi_goi_menit: 30, durasi_bunpou_dokkai_menit: 70, durasi_choukai_menit: 40, passing_grade: 95, kode_angkatan_akses: 'ALL', status_aktif: 'AKTIF' }
      ],
      flashcards: [
        { card_id: 'CRD-001', level: 'N4', kategori: 'KANJI', kanji_kata: '経験', furigana_bacaan: 'けいけん (keiken)', arti_indonesia: 'Pengalaman', contoh_kalimat: '日本での経験が役に立つ。', terjemahan_contoh: 'Pengalaman di Jepang sangat bermanfaat.', status_aktif: 'AKTIF' },
        { card_id: 'CRD-002', level: 'N4', kategori: 'KOSAKATA', kanji_kata: '準備', furigana_bacaan: 'じゅんび (junbi)', arti_indonesia: 'Persiapan', contoh_kalimat: '試験の準備をしています。', terjemahan_contoh: 'Sedang melakukan persiapan ujian.', status_aktif: 'AKTIF' },
        { card_id: 'CRD-003', level: 'N4', kategori: 'KANJI', kanji_kata: '安全', furigana_bacaan: 'あんぜん (anzen)', arti_indonesia: 'Aman / Keselamatan', contoh_kalimat: '工場では安全が一番大切です。', terjemahan_contoh: 'Di pabrik, keselamatan adalah yang paling utama.', status_aktif: 'AKTIF' },
        { card_id: 'CRD-004', level: 'N3', kategori: 'BUNPOU', kanji_kata: '〜おかげで', furigana_bacaan: '〜おかげで', arti_indonesia: 'Berkat ~ (hasil positif)', contoh_kalimat: '先生のおかげで合格できました。', terjemahan_contoh: 'Berkat sensei, saya bisa lulus.', status_aktif: 'AKTIF' },
        { card_id: 'CRD-005', level: 'N3', kategori: 'KOSAKATA', kanji_kata: '確認', furigana_bacaan: 'かくにん (kakunin)', arti_indonesia: 'Konfirmasi / Pengecekan', contoh_kalimat: '作業の前に必ず確認してください。', terjemahan_contoh: 'Pastikan mengecek sebelum bekerja.', status_aktif: 'AKTIF' }
      ],
      progres_fc: [
        { progress_id: 'PRG-1', user_id: 'USR-SISWA1', card_id: 'CRD-001', status_hafal: 'HAFAL', jumlah_ulas: 3 },
        { progress_id: 'PRG-2', user_id: 'USR-SISWA1', card_id: 'CRD-002', status_hafal: 'RAGU', jumlah_ulas: 1 }
      ],
      soal: [
        { soal_id: 'SOAL-001', level: 'N4', kategori: 'GOI_KANJI', mode: 'TRYOUT', paket_id: 'PKT-N4-01', pertanyaan: '「経験」の読み方はどれですか。', teks_bacaan: '', opsi_a: 'けいけん', opsi_b: 'けいかん', opsi_c: 'きけん', opsi_d: 'けいげん', kunci_jawaban: 'A', pembahasan: '経験 dibaca けいけん (keiken) yang berarti pengalaman.', media_drive_id: '', media_tipe: 'NONE', status_aktif: 'AKTIF' },
        { soal_id: 'SOAL-002', level: 'N4', kategori: 'GOI_KANJI', mode: 'TRYOUT', paket_id: 'PKT-N4-01', pertanyaan: '工場では「安全」に気をつけてください。', teks_bacaan: '', opsi_a: 'あんせん', opsi_b: 'あんぜん', opsi_c: 'あぜん', opsi_d: 'かんぜん', kunci_jawaban: 'B', pembahasan: '安全 dibaca あんぜん (anzen) = keselamatan.', media_drive_id: '', media_tipe: 'NONE', status_aktif: 'AKTIF' },
        { soal_id: 'SOAL-003', level: 'N4', kategori: 'BUNPOU', mode: 'TRYOUT', paket_id: 'PKT-N4-01', pertanyaan: '雨が降っている（　）、出かけなければなりません。', teks_bacaan: '', opsi_a: 'ので', opsi_b: 'のに', opsi_c: 'から', opsi_d: 'ため', kunci_jawaban: 'B', pembahasan: 'のに menyatakan pertentangan ("meskipun hujan, tetap harus pergi").', media_drive_id: '', media_tipe: 'NONE', status_aktif: 'AKTIF' },
        { soal_id: 'SOAL-004', level: 'N4', kategori: 'DOKKAI', mode: 'TRYOUT', paket_id: 'PKT-N4-01', pertanyaan: '筆者が一番伝えたいことは何ですか。', teks_bacaan: '毎日少しずつ日本語を勉強すれば、忙しい人でもJLPTに合格できます。大切なのは毎日続けることです。', opsi_a: '毎日5時間勉強すること', opsi_b: '毎日続けることが大切だ', opsi_c: 'JLPTはとても難しい', opsi_d: '忙しい人は合格できない', kunci_jawaban: 'B', pembahasan: 'Kalimat terakhir menegaskan pentingnya konsistensi setiap hari.', media_drive_id: '', media_tipe: 'NONE', status_aktif: 'AKTIF' },
        { soal_id: 'SOAL-005', level: 'N4', kategori: 'CHOUKAI', mode: 'TRYOUT', paket_id: 'PKT-N4-01', pertanyaan: '男の人はこれからまず何をしますか。', teks_bacaan: '[Transkrip Latihan] 女：田中さん、会議の前に資料をコピーしておいてください。男：はい、わかりました。すぐやります。', opsi_a: '資料をコピーする', opsi_b: '会議室へ行く', opsi_c: '先生に電話する', opsi_d: '教室を掃除する', kunci_jawaban: 'A', pembahasan: 'Wanita meminta Tanaka memfotokopi dokumen sebelum rapat.', media_drive_id: '', media_tipe: 'AUDIO', status_aktif: 'AKTIF' },
        { soal_id: 'SOAL-006', level: 'N3', kategori: 'BUNPOU', mode: 'LATIHAN', paket_id: 'PKT-N3-01', pertanyaan: '先生の（　）、N3に合格することができました。', teks_bacaan: '', opsi_a: 'せいで', opsi_b: 'おかげで', opsi_c: 'ために', opsi_d: 'ことに', kunci_jawaban: 'B', pembahasan: '〜おかげで digunakan untuk hasil positif ("berkat sensei").', media_drive_id: '', media_tipe: 'NONE', status_aktif: 'AKTIF' }
      ],
      riwayat: [
        { riwayat_id: 'RYW-101', user_id: 'USR-SISWA1', kode_angkatan: 'ANG-12', mode: 'TRYOUT', paket_id: 'PKT-N4-01', level: 'N4', skor_total: 108, skor_goi_kanji: 75, skor_bunpou: 68, skor_dokkai: 48, skor_choukai: 70, jumlah_benar: 24, jumlah_soal: 40, durasi_detik: 4200, status_lulus: 'LULUS', tanggal_kerjakan: '2026-12-09T09:30:00Z' },
        { riwayat_id: 'RYW-102', user_id: 'USR-SISWA1', kode_angkatan: 'ANG-12', mode: 'TRYOUT', paket_id: 'PKT-N4-01', level: 'N4', skor_total: 122, skor_goi_kanji: 82, skor_bunpou: 74, skor_dokkai: 54, skor_choukai: 76, jumlah_benar: 27, jumlah_soal: 40, durasi_detik: 3900, status_lulus: 'LULUS', tanggal_kerjakan: '2026-12-12T14:15:00Z' },
        { riwayat_id: 'RYW-103', user_id: 'USR-SISWA2', kode_angkatan: 'ANG-12', mode: 'TRYOUT', paket_id: 'PKT-N4-01', level: 'N4', skor_total: 78, skor_goi_kanji: 60, skor_bunpou: 50, skor_dokkai: 38, skor_choukai: 52, jumlah_benar: 17, jumlah_soal: 40, durasi_detik: 4400, status_lulus: 'BELUM_LULUS', tanggal_kerjakan: '2026-12-12T15:00:00Z' }
      ],
      notes: [
        { catatan_id: 'CTN-1', siswa_id: 'USR-SISWA1', sensei_id: 'USR-SENSEI', prioritas_bimbingan: 'NORMAL', kategori_fokus: 'DOKKAI', isi_catatan: 'Pertahankan Goi & Choukai! Tingkatkan kecepatan membaca paragraf Dokkai.', tanggal: '2026-12-12T16:00:00Z' },
        { catatan_id: 'CTN-2', siswa_id: 'USR-SISWA2', sensei_id: 'USR-SENSEI', prioritas_bimbingan: 'PERLU_PENDAMPINGAN', kategori_fokus: 'DOKKAI', isi_catatan: 'Perlu bimbingan tambahan pola kalimat dasar N4 & latihan membaca cepat.', tanggal: '2026-12-12T16:30:00Z' }
      ],
      logs: [
        { log_id: 'LOG-1', timestamp: '2026-12-13T08:00:00Z', actor_id: 'USR-SUPER', role: 'SUPER_USER', aksi: 'SYSTEM_INIT', detail: 'Inisialisasi GoukakuNavi v2.0' }
      ],
      rahasia: {
        GOOGLE_CLIENT_ID: { ada: false, samar: '' },
        FONNTE_TOKEN: { ada: false, samar: '' },
        KEEP_WARM: { ada: true, samar: 'on' }
      }
    };
  }

  function loadDb() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    var s = seed();
    saveDb(s);
    return s;
  }
  function saveDb(db) {
    try { localStorage.setItem(LS_KEY, JSON.stringify(db)); } catch (e) {}
  }

  function userFromToken(token, db) {
    if (!token) return null;
    var uid = String(token).replace('DEMO_', '');
    return db.users.filter(function (u) { return u.user_id === uid; })[0] || db.users[0];
  }

  function execOne(action, payload, token) {
    var db = loadDb();
    var p = payload || {};
    var u = userFromToken(token, db);

    if (action === 'auth.login') {
      var uname = String(p.username || '').trim().toLowerCase();
      var found = db.users.filter(function (x) { return x.username_email.toLowerCase() === uname; })[0];
      if (!found) return { ok: false, error: { code: 'VALIDATION', message: 'Username demo tidak ditemukan (gunakan: siswa1, sensei, admin, atau super).' } };
      var stDemo = String(found.status_aktif || 'AKTIF').toUpperCase();
      if (stDemo === 'MENUNGGU') return { ok: false, error: { code: 'VALIDATION', message: 'Akun Anda masih menunggu persetujuan Admin atau Super User.' } };
      if (stDemo === 'DITOLAK') return { ok: false, error: { code: 'VALIDATION', message: 'Pendaftaran akun Anda ditolak. Silakan hubungi Admin LPK.' } };
      if (stDemo !== 'AKTIF') return { ok: false, error: { code: 'VALIDATION', message: 'Akun Anda sedang nonaktif.' } };
      return { ok: true, data: { token: 'DEMO_' + found.user_id, me: found } };
    }
    if (action === 'auth.boot') {
      if (!u) return { ok: false, error: { code: 'AUTH_REQUIRED', message: 'Silakan login.' } };
      var menu = [
        { id: 'dashboard', label: 'Dashboard', icon: 'home' },
        { id: 'flashcard', label: 'Flashcards', icon: 'layers' },
        { id: 'practice', label: 'Daily Practice', icon: 'edit' },
        { id: 'tryout', label: 'JLPT Tryout', icon: 'clock', badgeKey: 'tryout' },
        { id: 'results', label: 'My Results', icon: 'chart' }
      ];
      if (['SUPER_USER', 'ADMIN', 'SENSEI'].indexOf(u.role) > -1) {
        menu.push({ id: 'sensei', label: 'Sensei Monitor', icon: 'monitor' });
        menu.push({ id: 'reports', label: 'Student Reports', icon: 'file' });
      }
      if (['SUPER_USER', 'ADMIN'].indexOf(u.role) > -1) {
        menu.push({ id: 'questions', label: 'Question Bank', icon: 'book' });
        menu.push({ id: 'students', label: 'Cohorts & Users', icon: 'users' });
      }
      if (u.role === 'SUPER_USER') menu.push({ id: 'super', label: 'Super Control', icon: 'shield' });
      var pendDemo = ['SUPER_USER', 'ADMIN'].indexOf(u.role) > -1
        ? db.users.filter(function (x) { return x.status_aktif === 'MENUNGGU'; }).length : 0;
      return { ok: true, data: { me: u, menu: menu, angkatan: db.angkatan, paketCount: db.paket.length, pendingUsersCount: pendDemo } };
    }
    if (action === 'dash.student') {
      var riw = db.riwayat.filter(function (r) { return r.user_id === u.user_id; });
      if (!riw.length) riw = db.riwayat.filter(function (r) { return r.user_id === 'USR-SISWA1'; });
      var hafal = db.progres_fc.filter(function (x) { return x.user_id === u.user_id && x.status_hafal === 'HAFAL'; }).length;
      var kat = { GOI_KANJI: 78, BUNPOU: 71, DOKKAI: 51, CHOUKAI: 73 };
      if (riw.length) {
        kat = { GOI_KANJI: 0, BUNPOU: 0, DOKKAI: 0, CHOUKAI: 0 };
        riw.forEach(function (r) {
          kat.GOI_KANJI += r.skor_goi_kanji; kat.BUNPOU += r.skor_bunpou;
          kat.DOKKAI += r.skor_dokkai; kat.CHOUKAI += r.skor_choukai;
        });
        Object.keys(kat).forEach(function (k) { kat[k] = Math.round(kat[k] / riw.length); });
      }
      var avg = riw.length ? Math.round(riw.reduce(function (a, b) { return a + b.skor_total; }, 0) / riw.length) : 0;
      var notes = db.notes.filter(function (n) { return n.siswa_id === u.user_id; });
      return {
        ok: true,
        data: {
          kpi: { targetLevel: u.target_level || 'N4', angkatan: u.kode_angkatan, cardsMastered: hafal, cardsTotal: db.flashcards.length, avgTryoutScore: avg, weakestSection: 'DOKKAI', weakestScore: kat.DOKKAI },
          categories: kat,
          trend: riw.map(function (r, i) { return { label: 'S' + (i + 1), score: r.skor_total }; }),
          recent: riw.slice().reverse(),
          notes: notes
        }
      };
    }
    if (action === 'dash.sensei') {
      var siswa = db.users.filter(function (x) { return x.role === 'SISWA' && x.status_aktif === 'AKTIF'; });
      if (p.angkatan && p.angkatan !== 'ALL') siswa = siswa.filter(function (x) { return x.kode_angkatan === p.angkatan; });
      var need = siswa.map(function (s) {
        var r = db.riwayat.filter(function (x) { return x.user_id === s.user_id; }).pop();
        return { user_id: s.user_id, nama_lengkap: s.nama_lengkap, kode_angkatan: s.kode_angkatan, target_level: s.target_level, skor_terakhir: r ? r.skor_total : 0, weakest: 'DOKKAI', prioritas: (!r || r.skor_total < 90) ? 'PERLU_PENDAMPINGAN' : 'NORMAL' };
      });
      return {
        ok: true,
        data: {
          kpi: { totalStudents: siswa.length, passReadiness: 67, needGuidanceCount: need.filter(function (x) { return x.prioritas === 'PERLU_PENDAMPINGAN'; }).length, weakestSection: 'DOKKAI', weakestScore: 48 },
          categories: { GOI_KANJI: 72, BUNPOU: 64, DOKKAI: 48, CHOUKAI: 66 },
          trend: [{ label: 'M1', score: 92 }, { label: 'M2', score: 104 }, { label: 'M3', score: 112 }, { label: 'M4', score: 118 }],
          needGuidance: need
        }
      };
    }
    if (action === 'flashcard.list') {
      var pm = {};
      db.progres_fc.filter(function (x) { return x.user_id === u.user_id; }).forEach(function (x) { pm[x.card_id] = x.status_hafal; });
      var fc = db.flashcards.map(function (c) { return Object.assign({}, c, { status_hafal: pm[c.card_id] || 'BELUM' }); });
      if (p.level && p.level !== 'ALL') fc = fc.filter(function (c) { return c.level === p.level; });
      if (p.kategori && p.kategori !== 'ALL') fc = fc.filter(function (c) { return c.kategori === p.kategori; });
      if (p.status && p.status !== 'ALL') fc = fc.filter(function (c) { return c.status_hafal === p.status; });
      return { ok: true, data: fc };
    }
    if (action === 'flashcard.progress') {
      var ex = db.progres_fc.filter(function (x) { return x.user_id === u.user_id && x.card_id === p.card_id; })[0];
      if (ex) ex.status_hafal = p.status_hafal;
      else db.progres_fc.push({ progress_id: 'PRG-' + Date.now(), user_id: u.user_id, card_id: p.card_id, status_hafal: p.status_hafal });
      saveDb(db);
      return { ok: true, data: { card_id: p.card_id, status_hafal: p.status_hafal } };
    }
    if (action === 'quiz.questions') {
      var q = db.soal.slice();
      if (p.level && p.level !== 'ALL') q = q.filter(function (x) { return x.level === p.level; });
      if (p.kategori && p.kategori !== 'ALL') q = q.filter(function (x) { return x.kategori === p.kategori; });
      return { ok: true, data: q.slice(0, Number(p.limit || 10)) };
    }
    if (action === 'tryout.packages') return { ok: true, data: db.paket };
    if (action === 'tryout.start') {
      var pk = db.paket.filter(function (x) { return x.paket_id === p.paket_id; })[0] || db.paket[0];
      var sl = db.soal.filter(function (s) { return s.paket_id === pk.paket_id || s.level === pk.level; });
      return { ok: true, data: { paket: pk, soal: sl } };
    }
    if (action === 'quiz.submit' || action === 'tryout.submit') {
      var ans = p.answers || {};
      var target = p.paket_id ? db.soal.filter(function (s) { return s.paket_id === p.paket_id || ans[s.soal_id]; }) : db.soal.filter(function (s) { return ans[s.soal_id]; });
      if (!target.length) target = db.soal.slice(0, 4);
      var kb = { GOI_KANJI: 0, BUNPOU: 0, DOKKAI: 0, CHOUKAI: 0 }, kt = { GOI_KANJI: 0, BUNPOU: 0, DOKKAI: 0, CHOUKAI: 0 }, benar = 0;
      var rev = target.map(function (s) {
        kt[s.kategori] = (kt[s.kategori] || 0) + 1;
        var ua = ans[s.soal_id] || '-';
        var ok = ua === s.kunci_jawaban;
        if (ok) { benar++; kb[s.kategori] = (kb[s.kategori] || 0) + 1; }
        return { soal_id: s.soal_id, kategori: s.kategori, pertanyaan: s.pertanyaan, jawaban_user: ua, kunci_jawaban: s.kunci_jawaban, benar: ok, pembahasan: s.pembahasan };
      });
      var pct = function (k) { return kt[k] ? Math.round((kb[k] / kt[k]) * 100) : 0; };
      var skor = Math.round((benar / target.length) * 180);
      var row = {
        riwayat_id: 'RYW-' + String(Date.now()).slice(-4), user_id: u.user_id, kode_angkatan: u.kode_angkatan,
        mode: action === 'tryout.submit' ? 'TRYOUT' : 'LATIHAN', paket_id: p.paket_id || 'DRILL', level: p.level || u.target_level,
        skor_total: skor, skor_goi_kanji: pct('GOI_KANJI'), skor_bunpou: pct('BUNPOU'), skor_dokkai: pct('DOKKAI'), skor_choukai: pct('CHOUKAI'),
        jumlah_benar: benar, jumlah_soal: target.length, durasi_detik: p.durasi_detik || 120,
        status_lulus: skor >= 90 ? 'LULUS' : 'BELUM_LULUS', tanggal_kerjakan: new Date().toISOString()
      };
      db.riwayat.push(row); saveDb(db);
      return { ok: true, data: { riwayat: row, review: rev } };
    }
    if (action === 'reports.list') {
      var list = db.riwayat.slice();
      if (u.role === 'SISWA') list = list.filter(function (r) { return r.user_id === u.user_id; });
      if (p.angkatan && p.angkatan !== 'ALL') list = list.filter(function (r) { return r.kode_angkatan === p.angkatan; });
      if (p.level && p.level !== 'ALL') list = list.filter(function (r) { return r.level === p.level; });
      if (p.status && p.status !== 'ALL') list = list.filter(function (r) { return r.status_lulus === p.status; });
      return {
        ok: true,
        data: list.map(function (r) {
          var us = db.users.filter(function (x) { return x.user_id === r.user_id; })[0] || {};
          var nt = db.notes.filter(function (n) { return n.siswa_id === r.user_id; }).pop();
          return Object.assign({}, r, { nama_lengkap: us.nama_lengkap || r.user_id, prioritas_bimbingan: nt ? nt.prioritas_bimbingan : 'NORMAL', catatan_terakhir: nt ? nt.isi_catatan : '' });
        }).reverse()
      };
    }
    if (action === 'reports.note') {
      var nr = { catatan_id: 'CTN-' + Date.now(), siswa_id: p.siswa_id, sensei_id: u.user_id, prioritas_bimbingan: p.prioritas_bimbingan || 'PERLU_PENDAMPINGAN', kategori_fokus: p.kategori_fokus || 'DOKKAI', isi_catatan: p.isi_catatan, tanggal: new Date().toISOString() };
      db.notes.push(nr); saveDb(db);
      return { ok: true, data: nr, message: 'Catatan bimbingan tersimpan.' };
    }
    if (action === 'admin.questions.list') return { ok: true, data: db.soal.slice().reverse() };
    if (action === 'admin.questions.save') {
      var id = p.soal_id || ('SOAL-' + String(Date.now()).slice(-4));
      var idx = db.soal.findIndex(function (x) { return x.soal_id === id; });
      var obj = Object.assign({ soal_id: id, status_aktif: 'AKTIF', media_tipe: 'NONE', media_drive_id: '' }, p);
      if (idx > -1) db.soal[idx] = obj; else db.soal.push(obj);
      saveDb(db);
      return { ok: true, data: obj, message: 'Soal berhasil disimpan.' };
    }
    if (action === 'admin.questions.toggle') {
      var qs = db.soal.filter(function (x) { return x.soal_id === p.soal_id; })[0];
      if (qs) qs.status_aktif = qs.status_aktif === 'AKTIF' ? 'NONAKTIF' : 'AKTIF';
      saveDb(db);
      return { ok: true, data: qs };
    }
    if (action === 'admin.users.list') return { ok: true, data: db.users };
    if (action === 'admin.users.save') {
      var uid = p.user_id || ('USR-' + String(Date.now()).slice(-4));
      var ui = db.users.findIndex(function (x) { return x.user_id === uid; });
      var uo = Object.assign({ user_id: uid, status_aktif: 'AKTIF', terakhir_login: '' }, p);
      if (ui > -1) db.users[ui] = uo; else db.users.push(uo);
      saveDb(db);
      return { ok: true, data: uo, message: 'Data pengguna tersimpan.' };
    }
    if (action === 'auth.signup') {
      if (String(p.website || '').trim() !== '') return { ok: false, error: { code: 'VALIDATION', message: 'Pendaftaran tidak dapat diproses.' } };
      var sNama = String(p.nama_lengkap || '').trim().replace(/\s+/g, ' ');
      var sUser = String(p.username_email || '').trim().toLowerCase();
      var sPass = String(p.password || '');
      var sErr = function (m) { return { ok: false, error: { code: 'VALIDATION', message: m } }; };
      if (!sNama || !sUser || !sPass) return sErr('Nama lengkap, username, dan password wajib diisi.');
      if (sNama.length < 3 || sNama.length > 60) return sErr('Nama lengkap harus 3–60 karakter.');
      if (!/^[a-z0-9._@+-]{3,40}$/.test(sUser)) return sErr('Username 3–40 karakter: huruf kecil, angka, titik, garis bawah, atau alamat email.');
      if (sUser === 'darurat') return sErr('Username ini tidak dapat digunakan. Pilih yang lain.');
      if (sPass.length < 6) return sErr('Password minimal 6 karakter.');
      if (db.users.some(function (x) { return String(x.username_email).toLowerCase() === sUser; })) return sErr('Username / Email sudah terdaftar. Gunakan yang lain.');
      var sAng = String(p.kode_angkatan || '').trim().toUpperCase();
      if (!/^[A-Z0-9-]{1,20}$/.test(sAng)) sAng = '-';
      var sNew = { user_id: 'USR-' + String(Date.now()).slice(-6), nama_lengkap: sNama, username_email: sUser, role: 'SISWA', kode_angkatan: sAng, target_level: p.target_level === 'N3' ? 'N3' : 'N4', status_aktif: 'MENUNGGU', terakhir_login: '' };
      db.users.push(sNew);
      db.logs.push({ log_id: 'LOG-' + Date.now(), timestamp: new Date().toISOString(), actor_id: sNew.user_id, role: 'GUEST', aksi: 'SIGNUP_PENDING', detail: sUser + ' mendaftar (menunggu persetujuan)' });
      saveDb(db);
      return { ok: true, data: { user_id: sNew.user_id, status_aktif: 'MENUNGGU' }, message: 'Pendaftaran berhasil! Tunggu persetujuan Admin atau Super User sebelum masuk.' };
    }
    if (action === 'admin.users.approve') {
      if (!u || ['SUPER_USER', 'ADMIN'].indexOf(u.role) === -1) return { ok: false, error: { code: 'FORBIDDEN', message: 'Akses ditolak untuk peran ' + (u ? u.role : '-') + '.' } };
      var au = db.users.filter(function (x) { return x.user_id === p.user_id; })[0];
      if (!au) return { ok: false, error: { code: 'VALIDATION', message: 'Pengguna tidak ditemukan.' } };
      if (au.status_aktif !== 'MENUNGGU' && au.status_aktif !== 'DITOLAK') return { ok: false, error: { code: 'VALIDATION', message: 'Akun ini sudah diproses sebelumnya (status: ' + au.status_aktif + ').' } };
      var aOk = p.approve !== false;
      if (aOk) {
        if (p.role && p.role !== au.role) {
          if (u.role !== 'SUPER_USER') return { ok: false, error: { code: 'FORBIDDEN', message: 'Hanya Super User yang dapat menetapkan peran selain SISWA.' } };
          au.role = p.role;
        }
        if (p.kode_angkatan) au.kode_angkatan = String(p.kode_angkatan).toUpperCase();
        if (p.target_level === 'N3' || p.target_level === 'N4') au.target_level = p.target_level;
      }
      au.status_aktif = aOk ? 'AKTIF' : 'DITOLAK';
      db.logs.push({ log_id: 'LOG-' + Date.now(), timestamp: new Date().toISOString(), actor_id: u.user_id, role: u.role, aksi: aOk ? 'APPROVE_USER' : 'REJECT_USER', detail: au.user_id + ' (' + au.username_email + ')' });
      saveDb(db);
      return { ok: true, data: au, message: aOk ? 'Akun berhasil disetujui dan diaktifkan.' : 'Pendaftaran akun ditolak.' };
    }
    if (action === 'admin.cohorts.save') {
      var ci = db.angkatan.findIndex(function (x) { return x.kode_angkatan === p.kode_angkatan; });
      if (ci > -1) db.angkatan[ci] = p; else db.angkatan.push(p);
      saveDb(db);
      return { ok: true, data: p, message: 'Angkatan tersimpan.' };
    }
    if (action === 'super.rbac.save') {
      var ru = db.users.filter(function (x) { return x.user_id === p.user_id; })[0];
      if (ru) ru.role = p.role;
      db.logs.push({ log_id: 'LOG-' + Date.now(), timestamp: new Date().toISOString(), actor_id: u.user_id, role: u.role, aksi: 'RBAC_CHANGE', detail: p.user_id + ' -> ' + p.role });
      saveDb(db);
      return { ok: true, data: ru, message: 'Hak akses diperbarui.' };
    }
    if (action === 'super.logs.list') return { ok: true, data: db.logs.slice().reverse() };
    if (action === 'super.cache.refresh') return { ok: true, data: { refreshed: true }, message: 'Cache L1 & L2 disegarkan.' };
    if (action === 'super.rahasia.status') return { ok: true, data: db.rahasia };
    if (action === 'super.rahasia.save') {
      db.rahasia[p.kunci] = { ada: p.nilai !== '__HAPUS__', samar: p.nilai === '__HAPUS__' ? '' : 'demo••••••xyz' };
      saveDb(db);
      return { ok: true, data: db.rahasia[p.kunci], message: 'Konfigurasi tersimpan.' };
    }
    if (action === 'super.import.run') {
      return {
        ok: true,
        data: {
          source: { name: 'Database_LPK_Lama (Simulasi)', id: 'SIM-SRC-01' },
          dryRun: p.dryRun !== false,
          report: { Angkatan: { source: 2, inserted: 0, updated: 0, skipped: 2 }, Users: { source: 45, inserted: 12, updated: 0, skipped: 33 }, Bank_Soal: { source: 120, inserted: 40, updated: 0, skipped: 80 } },
          warnings: ['Akun admin lama dilewati demi keamanan RBAC.']
        }
      };
    }
    return { ok: true, data: null };
  }

  return function callDemo(req) {
    return new Promise(function (resolve) {
      setTimeout(function () {
        var t0 = Date.now();
        if (req.action === 'batch') {
          var calls = (req.payload && req.payload.calls) || [];
          resolve({
            ok: true,
            data: calls.map(function (c) { return execOne(c.action, c.payload, req.token); }),
            ms: 72, v: '2.1.0-demo', cached: true
          });
          return;
        }
        var sesudah = req.payload && req.payload._sesudah;
        var pCopy = Object.assign({}, req.payload || {});
        delete pCopy._sesudah;
        var res = execOne(req.action, pCopy, req.token);
        if (res.ok && sesudah) {
          var tok = (res.data && res.data.token) || req.token;
          res.sesudah = sesudah.map(function (c) { return execOne(c[0], c[1], tok); });
        }
        res.ms = Math.max(45, Date.now() - t0);
        res.v = '2.1.0-demo';
        resolve(res);
      }, 65);
    });
  };
})();
