/* ==========================================================================
   GoukakuNavi — Aplikasi SPA Frontend (Router Instan + 13 Halaman + 4 Peran)
   ========================================================================== */
(function () {
  var CFG = window.CONFIG || {};
  var HST = {}; // State filter per halaman

  // --------------------------------------------------------------------------
  // TOAST & MODAL HELPERS
  // --------------------------------------------------------------------------
  window.Toast = function (msg, type) {
    var box = document.getElementById('toast-box');
    if (!box) return;
    var el = document.createElement('div');
    el.className = 'toast ' + (type || 'info');
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 3400);
  };

  function openModal(html) {
    var root = document.getElementById('modal-root');
    root.innerHTML = '<div class="modal-backdrop" id="modal-bg"><div class="modal-card">' + html + '</div></div>';
    document.getElementById('modal-bg').addEventListener('click', function (e) {
      if (e.target.id === 'modal-bg') closeModal();
    });
  }
  function closeModal() {
    document.getElementById('modal-root').innerHTML = '';
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function badgeStatus(st) {
    var k = String(st || '').toUpperCase();
    var cls = k === 'AKTIF' ? 'badge-success' : (k === 'MENUNGGU' ? 'badge-warning' : 'badge-error');
    return '<span class="badge ' + cls + '">' + esc(st) + '</span>';
  }
  // Menyamakan angka badge "Cohorts & Users" dengan jumlah pendaftar yang benar-benar menunggu
  function syncBadgePending(n) {
    var b = Sesi.boot;
    if (b) { b.pendingUsersCount = n; Sesi.terapkanBoot(b); }
    var el = document.getElementById('nav-pending');
    if (el) {
      if (n > 0) el.textContent = n;
      else if (el.parentNode) el.parentNode.removeChild(el);
    } else if (n > 0) {
      var nav = document.querySelector('.nav-item[data-nav="students"]');
      if (nav) {
        var sp = document.createElement('span');
        sp.className = 'nav-badge';
        sp.id = 'nav-pending';
        sp.textContent = n;
        nav.appendChild(sp);
      }
    }
  }
  function katLabel(k) {
    var m = { GOI_KANJI: 'Goi / Kanji', BUNPOU: 'Bunpou', DOKKAI: 'Dokkai', CHOUKAI: 'Choukai' };
    return m[k] || k;
  }

  // --------------------------------------------------------------------------
  // SESI & BOOT INSTAN (1 PANGGILAN LOGIN + 0 MENUNGGU SAAT F5)
  // --------------------------------------------------------------------------
  window.Sesi = {
    uid: '',
    boot: null,
    init: function () {
      try {
        var tok = localStorage.getItem('gn_token') || '';
        var uid = localStorage.getItem('gn_uid') || '';
        if (tok && uid) { API.token = tok; this.uid = uid; return true; }
      } catch (e) {}
      return false;
    },
    simpanToken: function (tok) {
      try { localStorage.setItem('gn_token', tok); } catch (e) {}
    },
    simpan: function (tok, me) {
      API.token = tok;
      this.uid = me.user_id;
      try {
        localStorage.setItem('gn_token', tok);
        localStorage.setItem('gn_uid', me.user_id);
      } catch (e) {}
    },
    terapkanBoot: function (b) {
      this.boot = b;
      if (b && b.me) this.uid = b.me.user_id;
      try { sessionStorage.setItem('boot_' + this.uid, JSON.stringify(b)); } catch (e) {}
    },
    bootTersimpan: function () {
      try {
        var raw = sessionStorage.getItem('boot_' + this.uid);
        return raw ? JSON.parse(raw) : null;
      } catch (e) { return null; }
    },
    hapus: function () {
      Data.hapusSemua();
      try {
        localStorage.removeItem('gn_token');
        if (this.uid) sessionStorage.removeItem('boot_' + this.uid);
        localStorage.removeItem('gn_uid');
      } catch (e) {}
      API.token = '';
      this.uid = '';
      this.boot = null;
    },
    berakhir: function (msg) {
      this.hapus();
      Toast(msg || 'Sesi berakhir. Silakan masuk kembali.', 'warning');
      renderLogin();
    },
    masuk: function (u, pin, isDarurat) {
      Data.hapusSemua();
      var action = isDarurat ? 'auth.darurat' : 'auth.login';
      var payload = isDarurat ? { username: u, password: pin } : { username: u, pin: pin };
      return T(action, payload, {
        lengkap: true,
        sesudah: [['auth.boot', {}], ['dash.student', {}]]
      }).then(function (res) {
        Sesi.simpan(res.data.token, res.data.me);
        var b = res.sesudah && res.sesudah[0];
        var d = res.sesudah && res.sesudah[1];
        if (d && d.ok) Data.c[Data.kunci('dash.student', {})] = { d: d.data, t: Date.now(), h: hashData(d.data) };
        if (b && b.ok) {
          Sesi.terapkanBoot(b.data);
          return b.data;
        }
        return T('auth.boot', {}).then(function (bootData) {
          Sesi.terapkanBoot(bootData);
          return bootData;
        });
      });
    }
  };

  // --------------------------------------------------------------------------
  // ROUTER INSTAN (SKELETON > 90ms, SEQ GUARD, REFRESH DIAM, PREFETCH)
  // --------------------------------------------------------------------------
  var Halaman = {};
  var _segarkanTimer = null;

  window.Router = {
    seq: 0,
    daftar: function (id, cfg) { Halaman[id] = cfg; },
    currentId: function () {
      var h = (location.hash || '#/dashboard').replace(/^#\/?/, '').split('?')[0];
      return Halaman[h] ? h : 'dashboard';
    },
    tampilkan: function () {
      if (!Sesi.boot) return renderLogin();
      var id = this.currentId();
      var h = Halaman[id];
      var mySeq = ++this.seq;
      Shell.render(id, h.judul);

      var isi = document.getElementById('isi');
      var ctx = {
        id: id,
        el: isi,
        q: HST[id] || {},
        basi: function () { return mySeq !== Router.seq; }
      };

      var skelTimer = setTimeout(function () {
        if (!ctx.basi() && isi) isi.innerHTML = skeletonHtml();
      }, 90);

      Promise.resolve(h.render(ctx)).then(function () {
        clearTimeout(skelTimer);
        if (!ctx.basi() && isi) isi.classList.remove('memuat-ulang');
      }).catch(function (err) {
        clearTimeout(skelTimer);
        if (!ctx.basi() && isi) {
          isi.classList.remove('memuat-ulang');
          isi.innerHTML = '<div class="clay-card"><h3>Gagal memuat halaman</h3><p style="color:#5B6980">' + esc(err.message) + '</p></div>';
        }
      });
    },
    muatUlang: function () {
      var isi = document.getElementById('isi');
      if (isi) isi.classList.add('memuat-ulang');
      this.tampilkan();
    },
    segarkanDiam: function () {
      clearTimeout(_segarkanTimer);
      _segarkanTimer = setTimeout(function () {
        if (Sesi.boot && document.getElementById('isi')) Router.tampilkan();
      }, 120);
    }
  };

  function skeletonHtml() {
    return '<div class="kpi-grid">' +
      '<div class="skel" style="height:120px"></div><div class="skel" style="height:120px"></div>' +
      '<div class="skel" style="height:120px"></div><div class="skel" style="height:120px"></div>' +
      '</div><div class="skel" style="height:240px;margin-top:18px"></div>';
  }

  // Prefetch niat saat kursor / sentuhan / fokus pada menu
  var niatTerakhir = {};
  ['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#/"]');
      if (!a || !Sesi.boot) return;
      var id = a.getAttribute('href').slice(2).split(/[?\/]/)[0];
      var d = Halaman[id];
      if (!d || !d.muat || Date.now() - (niatTerakhir[id] || 0) < 30000) return;
      niatTerakhir[id] = Date.now();
      Data.prefetch(d.muat(HST[id] || {}), true);
    }, { passive: true });
  });

  // --------------------------------------------------------------------------
  // SHELL (SIDEBAR PERIWINKLE + TOPBAR + MOBILE BOTTOM NAV)
  // --------------------------------------------------------------------------
  var Shell = {
    drawnFor: '',
    render: function (activeId, title) {
      var b = Sesi.boot;
      var me = b.me;
      if (this.drawnFor !== me.user_id || !document.getElementById('isi')) {
        this.drawnFor = me.user_id;
        var navHtml = b.menu.map(function (m) {
          var badge = '';
          if (m.badgeKey === 'tryout' && b.paketCount) badge = '<span class="nav-badge">' + b.paketCount + '</span>';
          else if (m.id === 'students' && b.pendingUsersCount) badge = '<span class="nav-badge" id="nav-pending">' + b.pendingUsersCount + '</span>';
          return '<a class="nav-item" data-nav="' + m.id + '" href="#/' + m.id + '">' + IKON(m.icon) + '<span>' + esc(m.label) + '</span>' + badge + '</a>';
        }).join('');

        var mobNav = b.menu.slice(0, 5).map(function (m) {
          return '<button class="m-nav-btn" data-mnav="' + m.id + '" onclick="location.hash=\'#/\'+\'' + m.id + '\'">' + IKON(m.icon) + '<span>' + esc(m.label.split(' ')[0]) + '</span></button>';
        }).join('');

        var initials = (me.nama_lengkap || 'GN').split(' ').map(function (w) { return w[0]; }).slice(0, 2).join('').toUpperCase();

        document.getElementById('app').innerHTML =
          '<div class="shell">' +
            '<aside class="sidebar" id="sidebar">' +
              '<div class="brand-box">' +
                '<div class="brand-circle">合</div>' +
                '<div class="brand-name">GoukakuNavi</div>' +
                '<div class="brand-hi">Hi, ' + esc(me.nama_lengkap.split(' ')[0]) + '! 👋</div>' +
              '</div>' +
              '<nav class="nav-list">' + navHtml + '</nav>' +
              '<div class="sidebar-promo">' +
                '<h4>Target JLPT ' + esc(me.target_level || 'N4') + '</h4>' +
                '<p>Latih bagian terlemahmu 15 menit setiap hari.</p>' +
                '<button class="btn-promo" onclick="location.hash=\'#/practice\'">Mulai Latihan</button>' +
              '</div>' +
              '<button class="btn-logout" id="btn-logout">' + IKON('logout') + '<span>Keluar</span></button>' +
            '</aside>' +
            '<div class="main-wrap">' +
              '<header class="topbar">' +
                '<div class="topbar-left">' +
                  '<button class="icon-circle mobile-menu-btn" id="btn-mob-menu">' + IKON('menu') + '</button>' +
                  '<h1 class="page-title" id="page-title">' + esc(title) + '</h1>' +
                '</div>' +
                '<div class="pill-search">' + IKON('search') + '<input id="global-search" type="search" placeholder="Cari kanji, materi, atau siswa..."></div>' +
                '<div class="topbar-right">' +
                  '<button class="icon-circle" title="Segarkan Data" id="btn-refresh">' + IKON('refresh') + '</button>' +
                  '<div class="avatar-pill">' +
                    '<div class="avatar-circle">' + esc(initials) + '</div>' +
                    '<span class="role-chip">' + esc(me.role) + '</span>' +
                  '</div>' +
                '</div>' +
              '</header>' +
              '<main id="isi"></main>' +
            '</div>' +
            '<nav class="mobile-nav">' + mobNav + '</nav>' +
          '</div>';

        document.getElementById('btn-logout').addEventListener('click', function () {
          Sesi.hapus();
          Shell.drawnFor = '';
          renderLogin();
        });
        document.getElementById('btn-mob-menu').addEventListener('click', function () {
          document.getElementById('sidebar').classList.toggle('open');
        });
        document.getElementById('btn-refresh').addEventListener('click', function () {
          Data.hapusSemua();
          Router.muatUlang();
          Toast('Data disegarkan dari server.', 'info');
        });
        document.getElementById('global-search').addEventListener('keydown', function (e) {
          if (e.key === 'Enter' && this.value.trim()) {
            var q = this.value.trim();
            if (['SUPER_USER', 'ADMIN', 'SENSEI'].indexOf(me.role) > -1) {
              HST.reports = Object.assign(HST.reports || {}, { search: q });
              location.hash = '#/reports';
            } else {
              HST.flashcard = Object.assign(HST.flashcard || {}, { search: q });
              location.hash = '#/flashcard';
            }
          }
        });
      }

      document.getElementById('page-title').textContent = title;
      document.querySelectorAll('.nav-item').forEach(function (el) {
        el.classList.toggle('active', el.getAttribute('data-nav') === activeId);
      });
      document.querySelectorAll('.m-nav-btn').forEach(function (el) {
        el.classList.toggle('active', el.getAttribute('data-mnav') === activeId);
      });
      var sb = document.getElementById('sidebar');
      if (sb) sb.classList.remove('open');
    }
  };

  // --------------------------------------------------------------------------
  // W-01: HALAMAN LOGIN
  // --------------------------------------------------------------------------
  function renderLogin(isDarurat) {
    Shell.drawnFor = '';
    API.hangatkan('boot');
    var demoHtml = CFG.USE_MOCK
      ? '<div class="demo-box"><strong>Mode Demo Aktif</strong> — klik akun untuk masuk instan:' +
        '<div class="demo-pills">' +
        '<button type="button" class="demo-pill" data-u="siswa1">Siswa (Budi)</button>' +
        '<button type="button" class="demo-pill" data-u="sensei">Sensei (Tanaka)</button>' +
        '<button type="button" class="demo-pill" data-u="admin">Admin LPK</button>' +
        '<button type="button" class="demo-pill" data-u="super">Super User</button>' +
        '</div></div>'
      : '';

    document.getElementById('app').innerHTML =
      '<div class="auth-wrap">' +
        '<div class="auth-card">' +
          '<div class="auth-logo jp">合</div>' +
          '<h1 class="auth-title">GoukakuNavi</h1>' +
          '<p class="auth-sub">' + (isDarurat ? 'Gerbang Akses Darurat Super User' : 'Portal Belajar & Tryout JLPT N4–N3 LPK') + '</p>' +
          '<form id="login-form">' +
            '<div class="field"><label>Username / ID Peserta</label><input class="input" id="f-user" required placeholder="contoh: siswa1" autocomplete="username"></div>' +
            '<div class="field"><label>Password / PIN</label><input class="input" id="f-pin" type="password" required placeholder="Masukkan password" autocomplete="current-password"></div>' +
            '<div id="login-err" style="color:#D83D3D;font-size:12.5px;margin-bottom:10px;display:none"></div>' +
            '<button class="btn btn-primary btn-full" type="submit" id="btn-login">' + (isDarurat ? 'Masuk Darurat' : 'Masuk ke Portal') + '</button>' +
          '</form>' +
          demoHtml +
          '<div style="text-align:center;margin-top:14px;font-size:12px">' +
            (isDarurat ? '' : '<div style="margin-bottom:8px;color:#5B6980">Belum punya akun? <a href="#" id="go-signup" style="color:#7C5CFC;font-weight:600;text-decoration:none">Daftar</a></div>') +
            '<a href="#" id="toggle-darurat" style="color:#5B6980;text-decoration:none">' + (isDarurat ? '← Kembali ke Login Normal' : 'Akses Darurat Admin') + '</a>' +
          '</div>' +
        '</div>' +
      '</div>';

    document.querySelectorAll('.demo-pill').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.getElementById('f-user').value = btn.getAttribute('data-u');
        document.getElementById('f-pin').value = 'demo1234';
        document.getElementById('login-form').dispatchEvent(new Event('submit', { cancelable: true }));
      });
    });

    var goSignup = document.getElementById('go-signup');
    if (goSignup) goSignup.addEventListener('click', function (e) {
      e.preventDefault();
      renderSignup();
    });

    document.getElementById('toggle-darurat').addEventListener('click', function (e) {
      e.preventDefault();
      renderLogin(!isDarurat);
    });

    document.getElementById('login-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var u = document.getElementById('f-user').value.trim();
      var p = document.getElementById('f-pin').value;
      var errEl = document.getElementById('login-err');
      var btn = document.getElementById('btn-login');
      errEl.style.display = 'none';
      btn.disabled = true;
      btn.textContent = 'Memeriksa...';

      Sesi.masuk(u, p, !!isDarurat).then(function (boot) {
        Toast('Selamat datang, ' + boot.me.nama_lengkap + '!', 'success');
        var target = boot.me.role === 'SENSEI' ? '#/sensei' : '#/dashboard';
        location.hash = target;
        Router.tampilkan();
        // Prefetch 4 menu teratas saat idle
        Data.prefetch(boot.menu.slice(0, 4).reduce(function (a, m) {
          var d = Halaman[m.id];
          return d && d.muat ? a.concat(d.muat({})) : a;
        }, []));
      }).catch(function (err) {
        btn.disabled = false;
        btn.textContent = isDarurat ? 'Masuk Darurat' : 'Masuk ke Portal';
        errEl.textContent = err.message;
        errEl.style.display = 'block';
      });
    });
  }

  // --------------------------------------------------------------------------
  // W-01b: PENDAFTARAN AKUN (AKTIF SETELAH DISETUJUI ADMIN / SUPER USER)
  // --------------------------------------------------------------------------
  function renderSignup() {
    Shell.drawnFor = '';
    document.getElementById('app').innerHTML =
      '<div class="auth-wrap">' +
        '<div class="auth-card">' +
          '<div class="auth-logo jp">合</div>' +
          '<h1 class="auth-title">Daftar Akun</h1>' +
          '<p class="auth-sub">Akun baru aktif setelah disetujui Admin atau Super User</p>' +
          '<form id="signup-form" autocomplete="off">' +
            '<div class="field"><label>Nama Lengkap</label><input class="input" id="su-nama" required maxlength="60" placeholder="contoh: Budi Santoso" autocomplete="name"></div>' +
            '<div class="field"><label>Username / Email</label><input class="input" id="su-user" required maxlength="40" placeholder="contoh: budi01 atau budi@email.com" autocapitalize="none" autocomplete="username"></div>' +
            '<div class="field"><label>Password / PIN (min. 6 karakter)</label><input class="input" id="su-pass" type="password" required minlength="6" maxlength="100" placeholder="Buat password" autocomplete="new-password"></div>' +
            '<div class="field"><label>Ulangi Password / PIN</label><input class="input" id="su-pass2" type="password" required minlength="6" maxlength="100" placeholder="Ketik ulang password" autocomplete="new-password"></div>' +
            '<div class="form-grid-2">' +
              '<div class="field"><label>Target Level</label><select class="select" id="su-lvl"><option value="N4">N4</option><option value="N3">N3</option></select></div>' +
              '<div class="field"><label>Kode Angkatan (opsional)</label><input class="input" id="su-ang" maxlength="20" placeholder="contoh: ANG-12" autocapitalize="characters"></div>' +
            '</div>' +
            // Honeypot anti-bot: disembunyikan dari manusia dan pembaca layar, tidak boleh diisi
            '<div aria-hidden="true" style="position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden"><label>Website</label><input id="su-web" tabindex="-1" autocomplete="off"></div>' +
            '<div id="su-err" style="color:#D83D3D;font-size:12.5px;margin-bottom:10px;display:none"></div>' +
            '<button class="btn btn-primary btn-full" type="submit" id="btn-signup">Kirim Pendaftaran</button>' +
          '</form>' +
          '<div style="text-align:center;margin-top:14px;font-size:12px">' +
            '<a href="#" id="back-login" style="color:#5B6980;text-decoration:none">← Kembali ke Login</a>' +
          '</div>' +
        '</div>' +
      '</div>';

    document.getElementById('back-login').addEventListener('click', function (e) {
      e.preventDefault();
      renderLogin();
    });

    document.getElementById('signup-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var errEl = document.getElementById('su-err');
      var btn = document.getElementById('btn-signup');
      var pass = document.getElementById('su-pass').value;
      var tampilGalat = function (msg) { errEl.textContent = msg; errEl.style.display = 'block'; };
      errEl.style.display = 'none';

      if (pass !== document.getElementById('su-pass2').value) { tampilGalat('Password dan pengulangannya tidak sama.'); return; }
      if (pass.length < 6) { tampilGalat('Password minimal 6 karakter.'); return; }

      var nama = document.getElementById('su-nama').value.trim();
      btn.disabled = true;
      btn.textContent = 'Mengirim...';
      T('auth.signup', {
        nama_lengkap: nama,
        username_email: document.getElementById('su-user').value.trim(),
        password: pass,
        target_level: document.getElementById('su-lvl').value,
        kode_angkatan: document.getElementById('su-ang').value.trim(),
        website: document.getElementById('su-web').value
      }).then(function () {
        renderSignupTerkirim(nama);
      }).catch(function (err) {
        btn.disabled = false;
        btn.textContent = 'Kirim Pendaftaran';
        tampilGalat(err.message);
      });
    });
  }

  function renderSignupTerkirim(nama) {
    document.getElementById('app').innerHTML =
      '<div class="auth-wrap">' +
        '<div class="auth-card" style="text-align:center">' +
          '<div class="auth-logo jp">✓</div>' +
          '<h1 class="auth-title">Pendaftaran Terkirim</h1>' +
          '<p class="auth-sub" style="margin-bottom:14px">Terima kasih, <strong>' + esc(nama) + '</strong>.</p>' +
          '<p style="color:#5B6980;font-size:13.5px;line-height:1.6;margin:0 0 20px">Akun Anda sedang menunggu persetujuan Admin atau Super User. Anda baru bisa masuk setelah akun disetujui. Silakan hubungi Admin LPK bila perlu.</p>' +
          '<button class="btn btn-primary btn-full" id="signup-done">Kembali ke Login</button>' +
        '</div>' +
      '</div>';
    document.getElementById('signup-done').addEventListener('click', function () { renderLogin(); });
  }

  // --------------------------------------------------------------------------
  // W-02 / W-03: DASHBOARD SISWA
  // --------------------------------------------------------------------------
  Router.daftar('dashboard', {
    judul: 'Dashboard',
    muat: function () { return [['dash.student', {}]]; },
    render: function (ctx) {
      return Q('dash.student', {}).then(function (d) {
        if (ctx.basi() || !d) return;
        var k = d.kpi;
        var recentHtml = (d.recent || []).length
          ? d.recent.map(function (r) {
              var cls = r.status_lulus === 'LULUS' ? 'badge-success' : 'badge-warning';
              return '<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid #EFEAE4">' +
                '<div><strong>' + esc(r.mode) + ' ' + esc(r.level) + '</strong><div style="font-size:12px;color:#5B6980">' + esc(String(r.tanggal_kerjakan).slice(0, 10)) + '</div></div>' +
                '<div style="display:flex;align-items:center;gap:10px"><strong>' + r.skor_total + '/180</strong><span class="badge ' + cls + '">' + esc(r.status_lulus) + '</span></div>' +
              '</div>';
            }).join('')
          : '<div style="text-align:center;padding:24px;color:#5B6980">Belum ada riwayat latihan. Ayo mulai sekarang!</div>';

        var notesHtml = (d.notes || []).length
          ? d.notes.map(function (n, idx) {
              return '<div style="display:flex;gap:12px;padding:10px 0;border-bottom:1px solid #EFEAE4">' +
                '<div style="width:26px;height:26px;border-radius:999px;background:#FFF4D6;color:#854D0E;display:flex;align-items:center;justify-content:center;font-weight:700;flex-shrink:0">' + (idx + 1) + '</div>' +
                '<div><div style="font-size:12px;font-weight:700;color:#6A48EE">Fokus: ' + katLabel(n.kategori_fokus) + '</div><div>' + esc(n.isi_catatan) + '</div></div>' +
              '</div>';
            }).join('')
          : '<div style="text-align:center;padding:24px;color:#5B6980">Belum ada catatan dari Sensei.</div>';

        ctx.el.innerHTML =
          '<div class="hero-banner" style="margin-bottom:18px">' +
            '<div>' +
              '<h2>Siap Lulus JLPT ' + esc(k.targetLevel) + '?</h2>' +
              '<p>Fokus pada bagian terlemahmu (<strong>' + katLabel(k.weakestSection) + '</strong>) dan latih kecepatan waktu ujian dengan simulasi tryout.</p>' +
              '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
                '<a class="btn btn-primary" href="#/tryout">' + IKON('plus') + '<span>Mulai Tryout</span></a>' +
                '<a class="btn btn-secondary" href="#/flashcard">Buka Flashcard</a>' +
              '</div>' +
            '</div>' +
            '<div class="hero-art jp">合格<span>JLPT ' + esc(k.targetLevel) + '</span></div>' +
          '</div>' +
          '<div class="kpi-grid" style="margin-bottom:18px">' +
            '<div class="clay-kpi kpi-blue"><div class="kpi-ico">' + IKON('target') + '</div><div class="kpi-label">Target Level</div><div class="kpi-val">JLPT ' + esc(k.targetLevel) + '</div><div class="kpi-sub">Angkatan ' + esc(k.angkatan) + '</div></div>' +
            '<div class="clay-kpi kpi-pink"><div class="kpi-ico">' + IKON('layers') + '</div><div class="kpi-label">Kartu Dihafal</div><div class="kpi-val">' + k.cardsMastered + ' / ' + k.cardsTotal + '</div><div class="kpi-sub">Flashcard aktif</div></div>' +
            '<div class="clay-kpi kpi-yellow"><div class="kpi-ico">' + IKON('award') + '</div><div class="kpi-label">Rata-rata Tryout</div><div class="kpi-val">' + k.avgTryoutScore + ' / 180</div><div class="kpi-sub">Target lulus ≥ 90</div></div>' +
            '<div class="clay-kpi kpi-mint"><div class="kpi-ico">' + IKON('alert') + '</div><div class="kpi-label">Bagian Terlemah</div><div class="kpi-val" style="font-size:20px">' + katLabel(k.weakestSection) + '</div><div class="kpi-sub" style="color:#854D0E">Penguasaan ' + k.weakestScore + '%</div></div>' +
          '</div>' +
          '<div class="grid-analytics" style="margin-bottom:18px">' +
            '<div class="clay-card"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><h3 style="margin:0">Tren Skor Latihan & Tryout</h3><span class="badge badge-info">7 Sesi Terakhir</span></div>' + Charts.barChart(d.trend) + '</div>' +
            '<div class="clay-card"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><h3 style="margin:0">Penguasaan 4 Bagian</h3><a href="#/results" style="font-size:12px;font-weight:700;color:#6A48EE">Lihat Semua</a></div>' + Charts.donutChart(d.categories) + '</div>' +
          '</div>' +
          '<div class="grid-2">' +
            '<div class="clay-card"><h3 style="margin:0 0 8px">Riwayat Terbaru</h3>' + recentHtml + '</div>' +
            '<div class="clay-card"><h3 style="margin:0 0 8px">Catatan Bimbingan Sensei</h3>' + notesHtml + '</div>' +
          '</div>';
      });
    }
  });

  // --------------------------------------------------------------------------
  // W-04: FLASHCARD LEARNING MODE
  // --------------------------------------------------------------------------
  Router.daftar('flashcard', {
    judul: 'Flashcards N4–N3',
    muat: function (q) { return [['flashcard.list', { level: q.level || 'ALL', kategori: q.kategori || 'ALL', status: q.status || 'ALL' }]]; },
    render: function (ctx) {
      var st = HST.flashcard = HST.flashcard || { level: 'ALL', kategori: 'ALL', status: 'ALL', idx: 0 };
      return Q('flashcard.list', { level: st.level, kategori: st.kategori, status: st.status }).then(function (cards) {
        if (ctx.basi()) return;
        if (st.search) {
          var kw = st.search.toLowerCase();
          cards = cards.filter(function (c) { return (c.kanji_kata + c.furigana_bacaan + c.arti_indonesia).toLowerCase().indexOf(kw) > -1; });
        }
        if (st.idx >= cards.length) st.idx = 0;
        var c = cards[st.idx];

        var cardHtml = c
          ? '<div class="flashcard-stage">' +
              '<div class="flashcard-box" id="fc-box">' +
                '<div class="flashcard-face">' +
                  '<span class="badge badge-info">' + esc(c.level) + ' • ' + esc(c.kategori) + '</span>' +
                  '<div class="kanji-big jp">' + esc(c.kanji_kata) + '</div>' +
                  '<div style="color:#5B6980;font-size:12.5px">Klik kartu untuk membalik (Furigana & Arti)</div>' +
                '</div>' +
                '<div class="flashcard-face flashcard-back">' +
                  '<div class="jp" style="font-size:22px;font-weight:700;color:#6A48EE">' + esc(c.furigana_bacaan) + '</div>' +
                  '<div style="font-size:20px;font-weight:700;margin:8px 0">' + esc(c.arti_indonesia) + '</div>' +
                  '<div style="background:#fff;padding:12px 16px;border-radius:14px;border:1px solid #EFEAE4;margin-top:8px;max-width:440px">' +
                    '<div class="jp" style="font-weight:600">' + esc(c.contoh_kalimat) + '</div>' +
                    '<div style="font-size:12px;color:#5B6980;margin-top:4px">' + esc(c.terjemahan_contoh) + '</div>' +
                  '</div>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap">' +
              '<button class="btn btn-secondary" id="fc-prev">← Sebelumnya</button>' +
              '<button class="btn btn-secondary" data-fcstat="BELUM">Belum Hafal</button>' +
              '<button class="btn btn-secondary" data-fcstat="RAGU">Ragu</button>' +
              '<button class="btn btn-primary" data-fcstat="HAFAL">Hafal ✓</button>' +
              '<button class="btn btn-secondary" id="fc-next">Berikutnya →</button>' +
            '</div>'
          : '<div class="clay-card" style="text-align:center;padding:36px">Tidak ada kartu sesuai filter.</div>';

        ctx.el.innerHTML =
          '<div class="clay-card">' +
            '<div class="filter-bar">' +
              '<select class="select" id="fc-lvl"><option value="ALL">Semua Level</option><option value="N4">JLPT N4</option><option value="N3">JLPT N3</option></select>' +
              '<select class="select" id="fc-kat"><option value="ALL">Semua Kategori</option><option value="KANJI">Kanji</option><option value="KOSAKATA">Kosakata</option><option value="BUNPOU">Bunpou</option></select>' +
              '<select class="select" id="fc-stat"><option value="ALL">Semua Status</option><option value="BELUM">Belum Hafal</option><option value="RAGU">Ragu</option><option value="HAFAL">Sudah Hafal</option></select>' +
              '<span style="margin-left:auto;font-weight:700;color:#5B6980">' + (cards.length ? (st.idx + 1) + ' / ' + cards.length : '0 kartu') + '</span>' +
            '</div>' +
            cardHtml +
          '</div>';

        document.getElementById('fc-lvl').value = st.level;
        document.getElementById('fc-kat').value = st.kategori;
        document.getElementById('fc-stat').value = st.status;

        ['fc-lvl', 'fc-kat', 'fc-stat'].forEach(function (eid) {
          document.getElementById(eid).addEventListener('change', function () {
            st.level = document.getElementById('fc-lvl').value;
            st.kategori = document.getElementById('fc-kat').value;
            st.status = document.getElementById('fc-stat').value;
            st.idx = 0;
            Router.muatUlang();
          });
        });

        var box = document.getElementById('fc-box');
        if (box) box.addEventListener('click', function () { box.classList.toggle('flipped'); });
        var prev = document.getElementById('fc-prev');
        if (prev) prev.addEventListener('click', function () { st.idx = (st.idx - 1 + cards.length) % cards.length; Router.tampilkan(); });
        var next = document.getElementById('fc-next');
        if (next) next.addEventListener('click', function () { st.idx = (st.idx + 1) % cards.length; Router.tampilkan(); });

        document.querySelectorAll('[data-fcstat]').forEach(function (b) {
          b.addEventListener('click', function () {
            var newStat = b.getAttribute('data-fcstat');
            T('flashcard.progress', { card_id: c.card_id, status_hafal: newStat }).then(function () {
              Toast('Status kartu disimpan: ' + newStat, 'success');
              st.idx = (st.idx + 1) % Math.max(1, cards.length);
              Router.muatUlang();
            });
          });
        });
      });
    }
  });

  // --------------------------------------------------------------------------
  // W-05: DAILY PRACTICE QUIZ & INSTANT REVIEW
  // --------------------------------------------------------------------------
  Router.daftar('practice', {
    judul: 'Daily Practice',
    muat: function (q) { return [['quiz.questions', { level: q.level || 'ALL', kategori: q.kategori || 'ALL', limit: 10 }]]; },
    render: function (ctx) {
      var st = HST.practice = HST.practice || { level: 'ALL', kategori: 'ALL', idx: 0, answers: {}, checked: {} };
      return Q('quiz.questions', { level: st.level, kategori: st.kategori, limit: 10 }).then(function (soal) {
        if (ctx.basi()) return;
        if (!soal.length) {
          ctx.el.innerHTML = '<div class="clay-card"><h3>Belum ada soal untuk filter ini.</h3></div>';
          return;
        }
        if (st.idx >= soal.length) st.idx = 0;
        var q = soal[st.idx];
        var chosen = st.answers[q.soal_id];
        var isChecked = st.checked[q.soal_id];

        var opts = ['A', 'B', 'C', 'D'].map(function (k) {
          var txt = q['opsi_' + k.toLowerCase()];
          var sel = chosen === k ? ' selected' : '';
          return '<button type="button" class="option-card' + sel + '" data-opt="' + k + '"><span class="option-key">' + k + '</span><span class="jp">' + esc(txt) + '</span></button>';
        }).join('');

        var explainHtml = '';
        if (isChecked && q.pembahasan) {
          var isOk = chosen === q.kunci_jawaban;
          explainHtml = '<div style="margin-top:12px;padding:14px;border-radius:14px;background:' + (isOk ? '#E0F8EE' : '#FFE8EE') + '">' +
            '<strong>' + (isOk ? 'Benar! ✓' : 'Kurang Tepat — Kunci: ' + esc(q.kunci_jawaban)) + '</strong>' +
            '<div style="margin-top:4px;font-size:13px">' + esc(q.pembahasan) + '</div></div>';
        }

        var mapHtml = soal.map(function (item, i) {
          var cls = 'q-num' + (st.answers[item.soal_id] ? ' ans' : '') + (i === st.idx ? ' cur' : '');
          return '<button type="button" class="' + cls + '" data-qidx="' + i + '">' + (i + 1) + '</button>';
        }).join('');

        ctx.el.innerHTML =
          '<div class="clay-card" style="margin-bottom:16px">' +
            '<div class="filter-bar" style="margin-bottom:0">' +
              '<select class="select" id="pr-lvl"><option value="ALL">Semua Level</option><option value="N4">JLPT N4</option><option value="N3">JLPT N3</option></select>' +
              '<select class="select" id="pr-kat"><option value="ALL">Semua Bagian</option><option value="GOI_KANJI">Goi / Kanji</option><option value="BUNPOU">Bunpou</option><option value="DOKKAI">Dokkai</option><option value="CHOUKAI">Choukai</option></select>' +
              '<button class="btn btn-primary btn-sm" id="pr-submit" style="margin-left:auto">Selesai & Simpan Skor</button>' +
            '</div>' +
          '</div>' +
          '<div class="grid-split">' +
            '<div class="clay-card">' +
              '<div style="display:flex;justify-content:space-between;margin-bottom:10px"><span class="badge badge-info">' + esc(q.level) + ' • ' + katLabel(q.kategori) + '</span><strong>Soal ' + (st.idx + 1) + ' / ' + soal.length + '</strong></div>' +
              (q.teks_bacaan ? '<div class="jp" style="background:#FDF9F3;padding:14px;border-radius:14px;margin-bottom:14px;border:1px solid #EFEAE4">' + esc(q.teks_bacaan) + '</div>' : '') +
              '<div class="jp" style="font-size:17px;font-weight:700;margin-bottom:14px">' + esc(q.pertanyaan) + '</div>' +
              opts + explainHtml +
              '<div style="display:flex;justify-content:space-between;margin-top:16px">' +
                '<button class="btn btn-secondary btn-sm" id="pr-prev">← Sebelumnya</button>' +
                '<button class="btn btn-secondary btn-sm" id="pr-check">Cek Jawaban</button>' +
                '<button class="btn btn-primary btn-sm" id="pr-next">Berikutnya →</button>' +
              '</div>' +
            '</div>' +
            '<div class="clay-card"><h3 style="margin:0 0 12px">Peta Soal</h3><div class="q-map">' + mapHtml + '</div></div>' +
          '</div>';

        document.getElementById('pr-lvl').value = st.level;
        document.getElementById('pr-kat').value = st.kategori;
        ['pr-lvl', 'pr-kat'].forEach(function (eid) {
          document.getElementById(eid).addEventListener('change', function () {
            st.level = document.getElementById('pr-lvl').value;
            st.kategori = document.getElementById('pr-kat').value;
            st.idx = 0; st.answers = {}; st.checked = {};
            Router.muatUlang();
          });
        });

        document.querySelectorAll('[data-opt]').forEach(function (b) {
          b.addEventListener('click', function () {
            st.answers[q.soal_id] = b.getAttribute('data-opt');
            Router.tampilkan();
          });
        });
        document.querySelectorAll('[data-qidx]').forEach(function (b) {
          b.addEventListener('click', function () { st.idx = Number(b.getAttribute('data-qidx')); Router.tampilkan(); });
        });
        document.getElementById('pr-check').addEventListener('click', function () { st.checked[q.soal_id] = true; Router.tampilkan(); });
        document.getElementById('pr-prev').addEventListener('click', function () { st.idx = (st.idx - 1 + soal.length) % soal.length; Router.tampilkan(); });
        document.getElementById('pr-next').addEventListener('click', function () { st.idx = (st.idx + 1) % soal.length; Router.tampilkan(); });
        document.getElementById('pr-submit').addEventListener('click', function () {
          T('quiz.submit', { answers: st.answers, level: st.level === 'ALL' ? 'N4' : st.level }, { sesudah: [['dash.student', {}]] }).then(function (res) {
            HST.lastResult = res;
            st.answers = {}; st.checked = {}; st.idx = 0;
            Toast('Latihan disimpan! Skor: ' + res.riwayat.skor_total, 'success');
            location.hash = '#/results';
          });
        });
      });
    }
  });

  // --------------------------------------------------------------------------
  // W-06: SIMULASI TRYOUT JLPT BER-TIMER + AUDIO CHOUKAI + AUTOSAVE
  // --------------------------------------------------------------------------
  var _tryoutTimer = null;
  Router.daftar('tryout', {
    judul: 'Simulasi Tryout JLPT',
    muat: function () { return [['tryout.packages', {}]]; },
    render: function (ctx) {
      var st = HST.tryout = HST.tryout || { active: null, idx: 0, answers: {}, secLeft: 0 };
      if (!st.active) {
        return Q('tryout.packages', {}).then(function (pkgs) {
          if (ctx.basi()) return;
          ctx.el.innerHTML =
            '<div class="grid-2">' + pkgs.map(function (p) {
              var totalMin = Number(p.durasi_goi_menit) + Number(p.durasi_bunpou_dokkai_menit) + Number(p.durasi_choukai_menit);
              return '<div class="clay-card">' +
                '<span class="badge badge-info">JLPT ' + esc(p.level) + '</span>' +
                '<h3 style="margin:10px 0 6px">' + esc(p.nama_paket) + '</h3>' +
                '<p style="color:#5B6980;font-size:13px">Total Durasi: <strong>' + totalMin + ' menit</strong> • Passing Grade: <strong>' + p.passing_grade + '/180</strong></p>' +
                '<button class="btn btn-primary" data-start-pkt="' + esc(p.paket_id) + '">' + IKON('play') + '<span>Mulai Simulasi Tryout</span></button>' +
              '</div>';
            }).join('') + '</div>';

          document.querySelectorAll('[data-start-pkt]').forEach(function (b) {
            b.addEventListener('click', function () {
              var pid = b.getAttribute('data-start-pkt');
              T('tryout.start', { paket_id: pid }).then(function (data) {
                var saved = {};
                try { saved = JSON.parse(localStorage.getItem('gn_autosave_' + pid) || '{}'); } catch (e) {}
                st.active = data;
                st.idx = 0;
                st.answers = saved;
                st.secLeft = (Number(data.paket.durasi_goi_menit) + Number(data.paket.durasi_bunpou_dokkai_menit) + Number(data.paket.durasi_choukai_menit)) * 60;
                st.startedAt = Date.now();
                clearInterval(_tryoutTimer);
                _tryoutTimer = setInterval(function () {
                  st.secLeft = Math.max(0, st.secLeft - 1);
                  var tm = document.getElementById('to-timer');
                  if (tm) tm.textContent = fmtTime(st.secLeft);
                  if (st.secLeft === 0) clearInterval(_tryoutTimer);
                }, 1000);
                Router.tampilkan();
              });
            });
          });
        });
      }

      var soal = st.active.soal;
      var pk = st.active.paket;
      if (!soal.length) {
        ctx.el.innerHTML = '<div class="clay-card">Paket ini belum memiliki soal aktif.</div>';
        return;
      }
      var q = soal[st.idx];
      var chosen = st.answers[q.soal_id];

      var mediaHtml = '';
      if (q.media_tipe === 'AUDIO' || q.kategori === 'CHOUKAI') {
        var audioSrc = q.media_drive_id ? ('https://drive.google.com/uc?export=download&id=' + esc(q.media_drive_id)) : '';
        mediaHtml = '<div style="background:#EDE9FE;padding:14px;border-radius:16px;margin-bottom:14px">' +
          '<div style="display:flex;align-items:center;gap:10px;font-weight:700;margin-bottom:8px">' + IKON('headphones') + '<span>Pemutar Audio Choukai</span></div>' +
          (audioSrc ? '<audio controls style="width:100%"><source src="' + audioSrc + '" type="audio/mpeg"></audio>'
                    : '<div style="font-size:12.5px;color:#5B6980">Mode simulasi: audio MP3 dari Google Drive akan diputar di sini saat file audio diunggah oleh Admin.</div>') +
        '</div>';
      }

      var opts = ['A', 'B', 'C', 'D'].map(function (k) {
        return '<button type="button" class="option-card' + (chosen === k ? ' selected' : '') + '" data-topt="' + k + '"><span class="option-key">' + k + '</span><span class="jp">' + esc(q['opsi_' + k.toLowerCase()]) + '</span></button>';
      }).join('');

      var mapHtml = soal.map(function (item, i) {
        return '<button type="button" class="q-num' + (st.answers[item.soal_id] ? ' ans' : '') + (i === st.idx ? ' cur' : '') + '" data-tidx="' + i + '">' + (i + 1) + '</button>';
      }).join('');

      ctx.el.innerHTML =
        '<div class="exam-bar" style="margin-bottom:18px">' +
          '<div><strong>' + esc(pk.nama_paket) + '</strong><div style="font-size:12px;opacity:0.85">Autosave lokal aktif • ' + Object.keys(st.answers).length + '/' + soal.length + ' terjawab</div></div>' +
          '<div class="timer-pill" id="to-timer">' + fmtTime(st.secLeft) + '</div>' +
          '<button class="btn btn-secondary btn-sm" id="to-submit">Kumpulkan Tryout</button>' +
        '</div>' +
        '<div class="grid-split">' +
          '<div class="clay-card">' +
            '<div style="display:flex;justify-content:space-between;margin-bottom:10px"><span class="badge badge-info">' + katLabel(q.kategori) + '</span><strong>Soal ' + (st.idx + 1) + ' / ' + soal.length + '</strong></div>' +
            mediaHtml +
            (q.teks_bacaan ? '<div class="jp" style="background:#FDF9F3;padding:14px;border-radius:14px;margin-bottom:14px;border:1px solid #EFEAE4">' + esc(q.teks_bacaan) + '</div>' : '') +
            '<div class="jp" style="font-size:17px;font-weight:700;margin-bottom:14px">' + esc(q.pertanyaan) + '</div>' +
            opts +
            '<div style="display:flex;justify-content:space-between;margin-top:14px">' +
              '<button class="btn btn-secondary btn-sm" id="to-prev">← Sebelumnya</button>' +
              '<button class="btn btn-primary btn-sm" id="to-next">Berikutnya →</button>' +
            '</div>' +
          '</div>' +
          '<div class="clay-card"><h3 style="margin:0 0 12px">Navigasi Nomor</h3><div class="q-map">' + mapHtml + '</div></div>' +
        '</div>';

      document.querySelectorAll('[data-topt]').forEach(function (b) {
        b.addEventListener('click', function () {
          st.answers[q.soal_id] = b.getAttribute('data-topt');
          try { localStorage.setItem('gn_autosave_' + pk.paket_id, JSON.stringify(st.answers)); } catch (e) {}
          Router.tampilkan();
        });
      });
      document.querySelectorAll('[data-tidx]').forEach(function (b) {
        b.addEventListener('click', function () { st.idx = Number(b.getAttribute('data-tidx')); Router.tampilkan(); });
      });
      document.getElementById('to-prev').addEventListener('click', function () { st.idx = (st.idx - 1 + soal.length) % soal.length; Router.tampilkan(); });
      document.getElementById('to-next').addEventListener('click', function () { st.idx = (st.idx + 1) % soal.length; Router.tampilkan(); });
      document.getElementById('to-submit').addEventListener('click', function () {
        clearInterval(_tryoutTimer);
        var dur = Math.round((Date.now() - st.startedAt) / 1000);
        T('tryout.submit', { paket_id: pk.paket_id, level: pk.level, answers: st.answers, durasi_detik: dur }, { sesudah: [['dash.student', {}]] }).then(function (res) {
          try { localStorage.removeItem('gn_autosave_' + pk.paket_id); } catch (e) {}
          HST.lastResult = res;
          st.active = null; st.answers = {}; st.idx = 0;
          Toast('Tryout selesai! Skor Anda: ' + res.riwayat.skor_total + '/180', 'success');
          location.hash = '#/results';
        });
      });
    }
  });

  function fmtTime(sec) {
    var m = Math.floor(sec / 60), s = sec % 60;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  // --------------------------------------------------------------------------
  // W-07: HASIL & DIAGNOSIS KELEMAHAN
  // --------------------------------------------------------------------------
  Router.daftar('results', {
    judul: 'Hasil & Diagnosis',
    muat: function () { return [['reports.list', {}]]; },
    render: function (ctx) {
      var res = HST.lastResult;
      if (res && res.riwayat) {
        var r = res.riwayat;
        var cats = { GOI_KANJI: r.skor_goi_kanji, BUNPOU: r.skor_bunpou, DOKKAI: r.skor_dokkai, CHOUKAI: r.skor_choukai };
        var revHtml = (res.review || []).map(function (it, i) {
          return '<div style="padding:12px 0;border-bottom:1px solid #EFEAE4">' +
            '<div style="display:flex;justify-content:space-between;gap:10px"><strong>' + (i + 1) + '. [' + katLabel(it.kategori) + '] <span class="jp">' + esc(it.pertanyaan) + '</span></strong>' +
            '<span class="badge ' + (it.benar ? 'badge-success' : 'badge-error') + '">' + (it.benar ? 'Benar' : 'Salah (Kunci: ' + it.kunci_jawaban + ')') + '</span></div>' +
            '<div style="font-size:12.5px;color:#5B6980;margin-top:4px">' + esc(it.pembahasan) + '</div>' +
          '</div>';
        }).join('');

        ctx.el.innerHTML =
          '<div class="hero-banner" style="margin-bottom:18px">' +
            '<div>' +
              '<span class="badge ' + (r.status_lulus === 'LULUS' ? 'badge-success' : 'badge-warning') + '">' + esc(r.status_lulus) + '</span>' +
              '<h2 style="margin-top:8px">Skor Akhir: ' + r.skor_total + ' / 180</h2>' +
              '<p>Benar ' + r.jumlah_benar + ' dari ' + r.jumlah_soal + ' soal • Level ' + esc(r.level) + '</p>' +
              '<div style="display:flex;gap:10px" class="no-print">' +
                '<button class="btn btn-primary" onclick="ExportUtil.toPdfPrint()">' + IKON('download') + '<span>Unduh Rapor PDF</span></button>' +
                '<button class="btn btn-secondary" id="res-clear">Lihat Semua Riwayat</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="clay-card" style="margin-bottom:18px"><h3 style="margin:0 0 12px">Diagnosis 4 Bagian JLPT</h3>' + Charts.donutChart(cats) + '</div>' +
          '<div class="clay-card"><h3 style="margin:0 0 10px">Pembahasan Soal</h3>' + revHtml + '</div>';

        document.getElementById('res-clear').addEventListener('click', function () { HST.lastResult = null; Router.tampilkan(); });
        return;
      }

      return Q('reports.list', {}).then(function (rows) {
        if (ctx.basi()) return;
        ctx.el.innerHTML =
          '<div class="clay-card">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px"><h3 style="margin:0">Riwayat Nilai Saya</h3><button class="btn btn-secondary btn-sm no-print" onclick="ExportUtil.toPdfPrint()">Unduh PDF</button></div>' +
            '<div class="table-wrap"><table><thead><tr><th>Tanggal</th><th>Mode</th><th>Level</th><th>Goi</th><th>Bunpou</th><th>Dokkai</th><th>Choukai</th><th>Total</th><th>Status</th></tr></thead><tbody>' +
            rows.map(function (r) {
              return '<tr><td>' + esc(String(r.tanggal_kerjakan).slice(0, 10)) + '</td><td>' + esc(r.mode) + '</td><td>' + esc(r.level) + '</td><td>' + r.skor_goi_kanji + '%</td><td>' + r.skor_bunpou + '%</td><td>' + r.skor_dokkai + '%</td><td>' + r.skor_choukai + '%</td><td><strong>' + r.skor_total + '</strong></td><td><span class="badge ' + (r.status_lulus === 'LULUS' ? 'badge-success' : 'badge-warning') + '">' + esc(r.status_lulus) + '</span></td></tr>';
            }).join('') +
            '</tbody></table></div>' +
          '</div>';
      });
    }
  });

  // --------------------------------------------------------------------------
  // W-08: DASHBOARD MONITORING SENSEI
  // --------------------------------------------------------------------------
  Router.daftar('sensei', {
    judul: 'Sensei Monitor',
    muat: function (q) { return [['dash.sensei', { angkatan: q.angkatan || 'ALL', level: q.level || 'ALL' }]]; },
    render: function (ctx) {
      var st = HST.sensei = HST.sensei || { angkatan: 'ALL', level: 'ALL' };
      return Q('dash.sensei', { angkatan: st.angkatan, level: st.level }).then(function (d) {
        if (ctx.basi() || !d) return;
        var k = d.kpi;
        var angOpts = (Sesi.boot.angkatan || []).map(function (a) { return '<option value="' + esc(a.kode_angkatan) + '">' + esc(a.nama_angkatan) + '</option>'; }).join('');

        ctx.el.innerHTML =
          '<div class="clay-card" style="margin-bottom:18px"><div class="filter-bar" style="margin-bottom:0">' +
            '<select class="select" id="sn-ang"><option value="ALL">Semua Angkatan</option>' + angOpts + '</select>' +
            '<select class="select" id="sn-lvl"><option value="ALL">Semua Level</option><option value="N4">N4</option><option value="N3">N3</option></select>' +
            '<a class="btn btn-primary btn-sm" href="#/reports" style="margin-left:auto">Buka Laporan & Ekspor →</a>' +
          '</div></div>' +
          '<div class="kpi-grid" style="margin-bottom:18px">' +
            '<div class="clay-kpi kpi-blue"><div class="kpi-ico">' + IKON('users') + '</div><div class="kpi-label">Siswa Aktif</div><div class="kpi-val">' + k.totalStudents + '</div></div>' +
            '<div class="clay-kpi kpi-mint"><div class="kpi-ico">' + IKON('award') + '</div><div class="kpi-label">Kesiapan Lulus</div><div class="kpi-val">' + k.passReadiness + '%</div></div>' +
            '<div class="clay-kpi kpi-pink"><div class="kpi-ico">' + IKON('alert') + '</div><div class="kpi-label">Perlu Bimbingan</div><div class="kpi-val">' + k.needGuidanceCount + '</div></div>' +
            '<div class="clay-kpi kpi-yellow"><div class="kpi-ico">' + IKON('chart') + '</div><div class="kpi-label">Kelemahan Kelas</div><div class="kpi-val" style="font-size:20px">' + katLabel(k.weakestSection) + '</div><div class="kpi-sub" style="color:#854D0E">Rata-rata ' + k.weakestScore + '%</div></div>' +
          '</div>' +
          '<div class="grid-analytics" style="margin-bottom:18px">' +
            '<div class="clay-card"><h3 style="margin:0 0 10px">Tren Rata-rata Angkatan</h3>' + Charts.barChart(d.trend) + '</div>' +
            '<div class="clay-card"><h3 style="margin:0 0 10px">Distribusi Penguasaan Materi</h3>' + Charts.donutChart(d.categories) + '</div>' +
          '</div>' +
          '<div class="clay-card"><h3 style="margin:0 0 12px">Siswa Membutuhkan Pendampingan</h3>' +
            '<div class="table-wrap"><table><thead><tr><th>Nama Siswa</th><th>Angkatan</th><th>Level</th><th>Skor Terakhir</th><th>Kelemahan</th><th>Aksi</th></tr></thead><tbody>' +
            d.needGuidance.map(function (s) {
              return '<tr><td><strong>' + esc(s.nama_lengkap) + '</strong></td><td>' + esc(s.kode_angkatan) + '</td><td>' + esc(s.target_level) + '</td><td>' + s.skor_terakhir + '</td><td><span class="badge badge-warning">' + katLabel(s.weakest) + '</span></td><td><button class="btn btn-secondary btn-sm" data-note-uid="' + esc(s.user_id) + '" data-note-name="' + esc(s.nama_lengkap) + '">Beri Catatan</button></td></tr>';
            }).join('') +
            '</tbody></table></div>' +
          '</div>';

        document.getElementById('sn-ang').value = st.angkatan;
        document.getElementById('sn-lvl').value = st.level;
        ['sn-ang', 'sn-lvl'].forEach(function (eid) {
          document.getElementById(eid).addEventListener('change', function () {
            st.angkatan = document.getElementById('sn-ang').value;
            st.level = document.getElementById('sn-lvl').value;
            Router.muatUlang();
          });
        });

        document.querySelectorAll('[data-note-uid]').forEach(function (b) {
          b.addEventListener('click', function () { openNoteModal(b.getAttribute('data-note-uid'), b.getAttribute('data-note-name')); });
        });
      });
    }
  });

  function openNoteModal(uid, name) {
    openModal(
      '<h3 style="margin-top:0">Catatan Bimbingan — ' + esc(name) + '</h3>' +
      '<form id="note-form">' +
        '<div class="field"><label>Prioritas</label><select class="select" id="nf-prio"><option value="PERLU_PENDAMPINGAN">Perlu Pendampingan</option><option value="NORMAL">Normal</option></select></div>' +
        '<div class="field"><label>Fokus Materi</label><select class="select" id="nf-kat"><option value="DOKKAI">Dokkai</option><option value="BUNPOU">Bunpou</option><option value="GOI_KANJI">Goi / Kanji</option><option value="CHOUKAI">Choukai</option></select></div>' +
        '<div class="field"><label>Isi Catatan</label><textarea class="textarea" id="nf-isi" rows="4" required placeholder="Tulis arahan latihan untuk siswa..."></textarea></div>' +
        '<div style="display:flex;gap:10px;justify-content:flex-end"><button type="button" class="btn btn-secondary" onclick="document.getElementById(\'modal-root\').innerHTML=\'\'">Batal</button><button type="submit" class="btn btn-primary">Simpan & Kirim</button></div>' +
      '</form>'
    );
    document.getElementById('note-form').addEventListener('submit', function (e) {
      e.preventDefault();
      T('reports.note', {
        siswa_id: uid,
        prioritas_bimbingan: document.getElementById('nf-prio').value,
        kategori_fokus: document.getElementById('nf-kat').value,
        isi_catatan: document.getElementById('nf-isi').value
      }).then(function () {
        closeModal();
        Toast('Catatan bimbingan disimpan!', 'success');
        Router.muatUlang();
      });
    });
  }

  // --------------------------------------------------------------------------
  // W-09: LAPORAN NILAI, FILTER & EKSPOR EXCEL / PDF
  // --------------------------------------------------------------------------
  Router.daftar('reports', {
    judul: 'Student Reports & Export',
    muat: function (q) { return [['reports.list', { angkatan: q.angkatan || 'ALL', level: q.level || 'ALL', status: q.status || 'ALL' }]]; },
    render: function (ctx) {
      var st = HST.reports = HST.reports || { angkatan: 'ALL', level: 'ALL', status: 'ALL', search: '' };
      return Q('reports.list', { angkatan: st.angkatan, level: st.level, status: st.status }).then(function (rows) {
        if (ctx.basi()) return;
        var filtered = rows.filter(function (r) {
          if (!st.search) return true;
          var kw = st.search.toLowerCase();
          return (r.nama_lengkap + ' ' + r.user_id + ' ' + r.kode_angkatan).toLowerCase().indexOf(kw) > -1;
        });
        var angOpts = (Sesi.boot.angkatan || []).map(function (a) { return '<option value="' + esc(a.kode_angkatan) + '">' + esc(a.kode_angkatan) + '</option>'; }).join('');

        ctx.el.innerHTML =
          '<div class="clay-card">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px">' +
              '<h3 style="margin:0">Rekap Nilai & Analisis Kelemahan Siswa</h3>' +
              '<div style="display:flex;gap:8px" class="no-print">' +
                '<button class="btn btn-secondary btn-sm" id="rep-excel">' + IKON('download') + '<span>Unduh Excel (CSV)</span></button>' +
                '<button class="btn btn-primary btn-sm" onclick="ExportUtil.toPdfPrint()">' + IKON('download') + '<span>Unduh PDF</span></button>' +
              '</div>' +
            '</div>' +
            '<div class="filter-bar no-print">' +
              '<input class="input" id="rp-q" placeholder="Cari nama / ID siswa..." value="' + esc(st.search) + '">' +
              '<select class="select" id="rp-ang"><option value="ALL">Semua Angkatan</option>' + angOpts + '</select>' +
              '<select class="select" id="rp-lvl"><option value="ALL">Semua Level</option><option value="N4">N4</option><option value="N3">N3</option></select>' +
              '<select class="select" id="rp-stat"><option value="ALL">Semua Status</option><option value="LULUS">LULUS</option><option value="BELUM_LULUS">BELUM LULUS</option></select>' +
            '</div>' +
            '<div class="table-wrap"><table><thead><tr><th>Nama Siswa</th><th>Angkatan</th><th>Level</th><th>Goi/Kanji</th><th>Bunpou</th><th>Dokkai</th><th>Choukai</th><th>Total</th><th>Status</th><th class="no-print">Aksi</th></tr></thead><tbody>' +
            (filtered.length ? filtered.map(function (r) {
              return '<tr><td><strong>' + esc(r.nama_lengkap) + '</strong><div style="font-size:11px;color:#5B6980">' + esc(r.user_id) + '</div></td><td>' + esc(r.kode_angkatan) + '</td><td>' + esc(r.level) + '</td><td>' + r.skor_goi_kanji + '%</td><td>' + r.skor_bunpou + '%</td><td>' + r.skor_dokkai + '%</td><td>' + r.skor_choukai + '%</td><td><strong>' + r.skor_total + '</strong></td><td><span class="badge ' + (r.status_lulus === 'LULUS' ? 'badge-success' : 'badge-warning') + '">' + esc(r.status_lulus) + '</span></td><td class="no-print"><button class="btn btn-secondary btn-sm" data-rnote="' + esc(r.user_id) + '" data-rname="' + esc(r.nama_lengkap) + '">Catatan</button></td></tr>';
            }).join('') : '<tr><td colspan="10" style="text-align:center;padding:28px;color:#5B6980">Tidak ada data yang cocok dengan filter.</td></tr>') +
            '</tbody></table></div>' +
          '</div>';

        document.getElementById('rp-ang').value = st.angkatan;
        document.getElementById('rp-lvl').value = st.level;
        document.getElementById('rp-stat').value = st.status;

        document.getElementById('rp-q').addEventListener('input', function () { st.search = this.value; Router.tampilkan(); });
        ['rp-ang', 'rp-lvl', 'rp-stat'].forEach(function (eid) {
          document.getElementById(eid).addEventListener('change', function () {
            st.angkatan = document.getElementById('rp-ang').value;
            st.level = document.getElementById('rp-lvl').value;
            st.status = document.getElementById('rp-stat').value;
            Router.muatUlang();
          });
        });

        document.getElementById('rep-excel').addEventListener('click', function () {
          ExportUtil.toExcelCsv(
            'Laporan_Nilai_GoukakuNavi',
            ['ID Siswa', 'Nama Lengkap', 'Angkatan', 'Level', 'Mode', 'Goi/Kanji (%)', 'Bunpou (%)', 'Dokkai (%)', 'Choukai (%)', 'Skor Total', 'Status'],
            filtered.map(function (r) { return [r.user_id, r.nama_lengkap, r.kode_angkatan, r.level, r.mode, r.skor_goi_kanji, r.skor_bunpou, r.skor_dokkai, r.skor_choukai, r.skor_total, r.status_lulus]; })
          );
        });

        document.querySelectorAll('[data-rnote]').forEach(function (b) {
          b.addEventListener('click', function () { openNoteModal(b.getAttribute('data-rnote'), b.getAttribute('data-rname')); });
        });
      });
    }
  });

  // --------------------------------------------------------------------------
  // W-10 & W-11: MANAJEMEN BANK SOAL, MEDIA DRIVE & PAKET TRYOUT (ADMIN)
  // --------------------------------------------------------------------------
  Router.daftar('questions', {
    judul: 'Question Bank & Media',
    muat: function () { return [['admin.questions.list', {}]]; },
    render: function (ctx) {
      return Q('admin.questions.list', {}).then(function (rows) {
        if (ctx.basi()) return;
        ctx.el.innerHTML =
          '<div class="clay-card">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px">' +
              '<h3 style="margin:0">Bank Soal JLPT N4–N3 (' + rows.length + ' soal)</h3>' +
              '<div style="display:flex;gap:8px">' +
                '<button class="btn btn-secondary btn-sm" id="btn-add-fc">+ Tambah Flashcard</button>' +
                '<button class="btn btn-primary btn-sm" id="btn-add-q">' + IKON('plus') + '<span>Tambah Soal</span></button>' +
              '</div>' +
            '</div>' +
            '<div class="table-wrap"><table><thead><tr><th>ID</th><th>Level</th><th>Kategori</th><th>Pertanyaan</th><th>Kunci</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
            rows.map(function (q) {
              return '<tr><td>' + esc(q.soal_id) + '</td><td><span class="badge badge-info">' + esc(q.level) + '</span></td><td>' + katLabel(q.kategori) + '</td><td class="jp" style="max-width:320px">' + esc(q.pertanyaan) + '</td><td><strong>' + esc(q.kunci_jawaban) + '</strong></td><td><span class="badge ' + (q.status_aktif === 'AKTIF' ? 'badge-success' : 'badge-error') + '">' + esc(q.status_aktif) + '</span></td><td><button class="btn btn-secondary btn-sm" data-tog-q="' + esc(q.soal_id) + '">Toggle</button></td></tr>';
            }).join('') +
            '</tbody></table></div>' +
          '</div>';

        document.getElementById('btn-add-q').addEventListener('click', openAddQuestionModal);
        document.getElementById('btn-add-fc').addEventListener('click', openAddFlashcardModal);
        document.querySelectorAll('[data-tog-q]').forEach(function (b) {
          b.addEventListener('click', function () {
            T('admin.questions.toggle', { soal_id: b.getAttribute('data-tog-q') }, { sesudah: [['admin.questions.list', {}]] }).then(function () {
              Toast('Status soal diubah.', 'success');
              Router.muatUlang();
            });
          });
        });
      });
    }
  });

  function openAddQuestionModal() {
    openModal(
      '<h3 style="margin-top:0">Tambah Soal JLPT Baru</h3>' +
      '<form id="q-form">' +
        '<div class="form-grid-2">' +
          '<div class="field"><label>Level</label><select class="select" id="qf-lvl"><option value="N4">N4</option><option value="N3">N3</option></select></div>' +
          '<div class="field"><label>Kategori</label><select class="select" id="qf-kat"><option value="GOI_KANJI">Goi / Kanji</option><option value="BUNPOU">Bunpou</option><option value="DOKKAI">Dokkai</option><option value="CHOUKAI">Choukai</option></select></div>' +
        '</div>' +
        '<div class="field"><label>Pertanyaan (Jepang/Indonesia)</label><textarea class="textarea jp" id="qf-tanya" rows="2" required></textarea></div>' +
        '<div class="field"><label>Teks Bacaan (Opsional untuk Dokkai)</label><textarea class="textarea jp" id="qf-baca" rows="2"></textarea></div>' +
        '<div class="form-grid-2">' +
          '<div class="field"><label>Opsi A</label><input class="input jp" id="qf-a" required></div>' +
          '<div class="field"><label>Opsi B</label><input class="input jp" id="qf-b" required></div>' +
          '<div class="field"><label>Opsi C</label><input class="input jp" id="qf-c" required></div>' +
          '<div class="field"><label>Opsi D</label><input class="input jp" id="qf-d" required></div>' +
        '</div>' +
        '<div class="form-grid-2">' +
          '<div class="field"><label>Kunci Jawaban</label><select class="select" id="qf-kunci"><option value="A">A</option><option value="B">B</option><option value="C">C</option><option value="D">D</option></select></div>' +
          '<div class="field"><label>Paket Tryout (Opsional)</label><input class="input" id="qf-pkt" value="PKT-N4-01"></div>' +
        '</div>' +
        '<div class="field"><label>Pembahasan</label><textarea class="textarea" id="qf-bahas" rows="2"></textarea></div>' +
        '<div style="display:flex;gap:10px;justify-content:flex-end"><button type="button" class="btn btn-secondary" onclick="document.getElementById(\'modal-root\').innerHTML=\'\'">Batal</button><button type="submit" class="btn btn-primary">Simpan & Terbitkan</button></div>' +
      '</form>'
    );
    document.getElementById('q-form').addEventListener('submit', function (e) {
      e.preventDefault();
      T('admin.questions.save', {
        level: document.getElementById('qf-lvl').value,
        kategori: document.getElementById('qf-kat').value,
        mode: 'TRYOUT',
        paket_id: document.getElementById('qf-pkt').value,
        pertanyaan: document.getElementById('qf-tanya').value,
        teks_bacaan: document.getElementById('qf-baca').value,
        opsi_a: document.getElementById('qf-a').value,
        opsi_b: document.getElementById('qf-b').value,
        opsi_c: document.getElementById('qf-c').value,
        opsi_d: document.getElementById('qf-d').value,
        kunci_jawaban: document.getElementById('qf-kunci').value,
        pembahasan: document.getElementById('qf-bahas').value
      }, { sesudah: [['admin.questions.list', {}]] }).then(function () {
        closeModal();
        Toast('Soal baru berhasil disimpan!', 'success');
        Router.muatUlang();
      });
    });
  }

  function openAddFlashcardModal() {
    openModal(
      '<h3 style="margin-top:0">Tambah Flashcard Baru</h3>' +
      '<form id="fc-add-form">' +
        '<div class="form-grid-2">' +
          '<div class="field"><label>Level</label><select class="select" id="fa-lvl"><option value="N4">N4</option><option value="N3">N3</option></select></div>' +
          '<div class="field"><label>Kategori</label><select class="select" id="fa-kat"><option value="KANJI">Kanji</option><option value="KOSAKATA">Kosakata</option><option value="BUNPOU">Bunpou</option></select></div>' +
        '</div>' +
        '<div class="field"><label>Kanji / Kata</label><input class="input jp" id="fa-kanji" required></div>' +
        '<div class="field"><label>Furigana / Bacaan</label><input class="input jp" id="fa-furi" required></div>' +
        '<div class="field"><label>Arti Indonesia</label><input class="input" id="fa-arti" required></div>' +
        '<div class="field"><label>Contoh Kalimat</label><input class="input jp" id="fa-ex"></div>' +
        '<div style="display:flex;gap:10px;justify-content:flex-end"><button type="button" class="btn btn-secondary" onclick="document.getElementById(\'modal-root\').innerHTML=\'\'">Batal</button><button type="submit" class="btn btn-primary">Simpan Kartu</button></div>' +
      '</form>'
    );
    document.getElementById('fc-add-form').addEventListener('submit', function (e) {
      e.preventDefault();
      T('admin.flashcards.save', {
        level: document.getElementById('fa-lvl').value,
        kategori: document.getElementById('fa-kat').value,
        kanji_kata: document.getElementById('fa-kanji').value,
        furigana_bacaan: document.getElementById('fa-furi').value,
        arti_indonesia: document.getElementById('fa-arti').value,
        contoh_kalimat: document.getElementById('fa-ex').value
      }).then(function () {
        closeModal();
        Toast('Flashcard ditambahkan!', 'success');
      });
    });
  }

  // --------------------------------------------------------------------------
  // W-12: MANAJEMEN SISWA & ANGKATAN (ADMIN)
  // --------------------------------------------------------------------------
  Router.daftar('students', {
    judul: 'Cohorts & Users',
    muat: function () { return [['admin.users.list', {}]]; },
    render: function (ctx) {
      return Q('admin.users.list', {}).then(function (users) {
        if (ctx.basi()) return;
        var pend = users.filter(function (x) { return String(x.status_aktif).toUpperCase() === 'MENUNGGU'; });
        var isSuper = !!(Sesi.boot && Sesi.boot.me && Sesi.boot.me.role === 'SUPER_USER');
        var pendHtml = pend.length
          ? '<div class="clay-card" style="margin-bottom:16px">' +
              '<div style="display:flex;align-items:center;gap:10px;margin-bottom:6px"><h3 style="margin:0">Menunggu Persetujuan</h3><span class="badge badge-warning">' + pend.length + '</span></div>' +
              '<p style="margin:0 0 12px;color:#5B6980;font-size:13px">Pendaftar baru belum bisa masuk sampai disetujui Admin atau Super User.</p>' +
              '<div class="table-wrap"><table><thead><tr><th>Nama Lengkap</th><th>Username</th><th>Angkatan (usulan)</th><th>Target</th><th>Aksi</th></tr></thead><tbody>' +
              pend.map(function (u) {
                return '<tr><td><strong>' + esc(u.nama_lengkap) + '</strong><div style="font-size:11px;color:#5B6980">' + esc(u.user_id) + '</div></td><td>' + esc(u.username_email) + '</td><td>' + esc(u.kode_angkatan) + '</td><td>' + esc(u.target_level) + '</td>' +
                  '<td style="white-space:nowrap"><button class="btn btn-primary btn-sm" data-appr="' + esc(u.user_id) + '">Setujui</button> <button class="btn btn-secondary btn-sm" data-rej="' + esc(u.user_id) + '">Tolak</button></td></tr>';
              }).join('') +
              '</tbody></table></div>' +
            '</div>'
          : '';
        syncBadgePending(pend.length);
        ctx.el.innerHTML = pendHtml +
          '<div class="clay-card">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">' +
              '<h3 style="margin:0">Daftar Pengguna & Peserta LPK</h3>' +
              '<button class="btn btn-primary btn-sm" id="btn-add-usr">' + IKON('plus') + '<span>Tambah Pengguna</span></button>' +
            '</div>' +
            '<div class="table-wrap"><table><thead><tr><th>ID</th><th>Nama Lengkap</th><th>Username</th><th>Peran</th><th>Angkatan</th><th>Target</th><th>Status</th></tr></thead><tbody>' +
            users.map(function (u) {
              return '<tr><td>' + esc(u.user_id) + '</td><td><strong>' + esc(u.nama_lengkap) + '</strong></td><td>' + esc(u.username_email) + '</td><td><span class="badge badge-info">' + esc(u.role) + '</span></td><td>' + esc(u.kode_angkatan) + '</td><td>' + esc(u.target_level) + '</td><td>' + badgeStatus(u.status_aktif) + '</td></tr>';
            }).join('') +
            '</tbody></table></div>' +
          '</div>';

        var cariPend = function (id) { return pend.filter(function (x) { return x.user_id === id; })[0]; };

        ctx.el.querySelectorAll('[data-appr]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var u = cariPend(btn.getAttribute('data-appr'));
            if (!u) return;
            var roleField = isSuper
              ? '<div class="field"><label>Peran</label><select class="select" id="ap-role">' +
                  ['SISWA', 'SENSEI', 'ADMIN', 'SUPER_USER'].map(function (r) { return '<option value="' + r + '"' + (r === 'SISWA' ? ' selected' : '') + '>' + r + '</option>'; }).join('') +
                '</select></div>'
              : '';
            openModal(
              '<h3 style="margin-top:0">Setujui Pendaftaran</h3>' +
              '<p style="color:#5B6980;font-size:13px;margin-top:0"><strong>' + esc(u.nama_lengkap) + '</strong> (' + esc(u.username_email) + ')</p>' +
              '<form id="ap-form">' +
                '<div class="form-grid-2">' +
                  '<div class="field"><label>Kode Angkatan</label><input class="input" id="ap-ang" maxlength="20" value="' + esc(u.kode_angkatan === '-' ? '' : u.kode_angkatan) + '" placeholder="contoh: ANG-12"></div>' +
                  '<div class="field"><label>Target Level</label><select class="select" id="ap-lvl"><option value="N4"' + (u.target_level === 'N4' ? ' selected' : '') + '>N4</option><option value="N3"' + (u.target_level === 'N3' ? ' selected' : '') + '>N3</option></select></div>' +
                '</div>' +
                roleField +
                '<div style="display:flex;gap:10px;justify-content:flex-end"><button type="button" class="btn btn-secondary" id="ap-batal">Batal</button><button type="submit" class="btn btn-primary" id="ap-ok">Setujui & Aktifkan</button></div>' +
              '</form>'
            );
            document.getElementById('ap-batal').addEventListener('click', closeModal);
            document.getElementById('ap-form').addEventListener('submit', function (e) {
              e.preventDefault();
              var ok = document.getElementById('ap-ok');
              ok.disabled = true;
              var payload = {
                user_id: u.user_id,
                approve: true,
                kode_angkatan: document.getElementById('ap-ang').value.trim(),
                target_level: document.getElementById('ap-lvl').value
              };
              if (isSuper) payload.role = document.getElementById('ap-role').value;
              T('admin.users.approve', payload, { sesudah: [['admin.users.list', {}]] }).then(function () {
                closeModal();
                Toast('Akun ' + u.nama_lengkap + ' disetujui.', 'success');
                Router.muatUlang();
              }).catch(function (err) {
                ok.disabled = false;
                Toast(err.message, 'error');
              });
            });
          });
        });

        ctx.el.querySelectorAll('[data-rej]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var u = cariPend(btn.getAttribute('data-rej'));
            if (!u) return;
            openModal(
              '<h3 style="margin-top:0">Tolak Pendaftaran</h3>' +
              '<p style="color:#5B6980;font-size:13px;margin-top:0">Tolak pendaftaran <strong>' + esc(u.nama_lengkap) + '</strong> (' + esc(u.username_email) + ')? Akun tidak akan bisa masuk.</p>' +
              '<form id="rj-form">' +
                '<div class="field"><label>Alasan (opsional)</label><input class="input" id="rj-alasan" maxlength="200" placeholder="contoh: bukan peserta LPK"></div>' +
                '<div style="display:flex;gap:10px;justify-content:flex-end"><button type="button" class="btn btn-secondary" id="rj-batal">Batal</button><button type="submit" class="btn btn-primary" id="rj-ok">Tolak Pendaftaran</button></div>' +
              '</form>'
            );
            document.getElementById('rj-batal').addEventListener('click', closeModal);
            document.getElementById('rj-form').addEventListener('submit', function (e) {
              e.preventDefault();
              var ok = document.getElementById('rj-ok');
              ok.disabled = true;
              T('admin.users.approve', { user_id: u.user_id, approve: false, alasan: document.getElementById('rj-alasan').value.trim() }, { sesudah: [['admin.users.list', {}]] }).then(function () {
                closeModal();
                Toast('Pendaftaran ' + u.nama_lengkap + ' ditolak.', 'info');
                Router.muatUlang();
              }).catch(function (err) {
                ok.disabled = false;
                Toast(err.message, 'error');
              });
            });
          });
        });

        document.getElementById('btn-add-usr').addEventListener('click', function () {
          openModal(
            '<h3 style="margin-top:0">Tambah Pengguna Baru</h3>' +
            '<form id="u-form">' +
              '<div class="field"><label>Nama Lengkap</label><input class="input" id="uf-nama" required></div>' +
              '<div class="field"><label>Username / Email</label><input class="input" id="uf-uname" required></div>' +
              '<div class="form-grid-2">' +
                '<div class="field"><label>Peran</label><select class="select" id="uf-role"><option value="SISWA">SISWA</option><option value="SENSEI">SENSEI</option><option value="ADMIN">ADMIN</option></select></div>' +
                '<div class="field"><label>Target Level</label><select class="select" id="uf-lvl"><option value="N4">N4</option><option value="N3">N3</option></select></div>' +
              '</div>' +
              '<div class="field"><label>Kode Angkatan</label><input class="input" id="uf-ang" value="ANG-12"></div>' +
              '<div class="field"><label>Password Awal (kosongkan untuk acak otomatis)</label><input class="input" id="uf-pass" type="password"></div>' +
              '<div style="display:flex;gap:10px;justify-content:flex-end"><button type="button" class="btn btn-secondary" onclick="document.getElementById(\'modal-root\').innerHTML=\'\'">Batal</button><button type="submit" class="btn btn-primary">Simpan</button></div>' +
            '</form>'
          );
          document.getElementById('u-form').addEventListener('submit', function (e) {
            e.preventDefault();
            T('admin.users.save', {
              nama_lengkap: document.getElementById('uf-nama').value,
              username_email: document.getElementById('uf-uname').value,
              role: document.getElementById('uf-role').value,
              target_level: document.getElementById('uf-lvl').value,
              kode_angkatan: document.getElementById('uf-ang').value,
              password: document.getElementById('uf-pass').value
            }, { sesudah: [['admin.users.list', {}]] }).then(function (u) {
              closeModal();
              Toast(u.generatedPassword ? ('User dibuat! Password: ' + u.generatedPassword) : 'User disimpan!', 'success');
              Router.muatUlang();
            });
          });
        });
      });
    }
  });

  // --------------------------------------------------------------------------
  // W-13: SUPER USER CONTROL CENTER (RBAC, RAHASIA, MIGRASI, CACHE & LOGS)
  // --------------------------------------------------------------------------
  Router.daftar('super', {
    judul: 'Super User Control Center',
    muat: function () { return [['admin.users.list', {}], ['super.logs.list', {}], ['super.rahasia.status', {}]]; },
    render: function (ctx) {
      var st = HST.super = HST.super || { tab: 'rbac' };
      return Promise.all([Q('admin.users.list', {}), Q('super.logs.list', {}), Q('super.rahasia.status', {})]).then(function (res) {
        if (ctx.basi()) return;
        var users = res[0], logs = res[1], rahasia = res[2];
        var body = '';

        if (st.tab === 'rbac') {
          body = '<div class="table-wrap"><table><thead><tr><th>Nama</th><th>Username</th><th>Role</th><th>Ubah Akses</th></tr></thead><tbody>' +
            users.map(function (u) {
              return '<tr><td><strong>' + esc(u.nama_lengkap) + '</strong></td><td>' + esc(u.username_email) + '</td><td><span class="badge badge-info">' + esc(u.role) + '</span></td>' +
                '<td><select class="select" data-rbac-uid="' + esc(u.user_id) + '">' +
                ['SISWA', 'SENSEI', 'ADMIN', 'SUPER_USER'].map(function (r) { return '<option value="' + r + '"' + (u.role === r ? ' selected' : '') + '>' + r + '</option>'; }).join('') +
                '</select></td></tr>';
            }).join('') +
            '</tbody></table></div>';
        } else if (st.tab === 'rahasia') {
          body = '<p style="color:#5B6980;font-size:13px">Semua token & rahasia disimpan aman di <strong>Script Properties</strong> server (tidak pernah dikirim ke browser dalam bentuk utuh).</p>' +
            '<form id="rah-form" style="max-width:480px">' +
              '<div class="field"><label>Kunci Konfigurasi</label><select class="select" id="rk-key"><option value="GOOGLE_CLIENT_ID">GOOGLE_CLIENT_ID</option><option value="FONNTE_TOKEN">FONNTE_TOKEN</option><option value="KEEP_WARM">KEEP_WARM (on/off)</option></select></div>' +
              '<div class="field"><label>Nilai Baru (tersamar saat ini: <span id="rk-samar">' + esc((rahasia.GOOGLE_CLIENT_ID && rahasia.GOOGLE_CLIENT_ID.samar) || 'belum diisi') + '</span>)</label><input class="input" id="rk-val" type="password" autocomplete="off" placeholder="Masukkan nilai baru..."></div>' +
              '<button class="btn btn-primary" type="submit">Simpan ke Script Properties</button>' +
            '</form>';
        } else if (st.tab === 'migrasi') {
          body = '<p style="color:#5B6980;font-size:13px">Impor data dari Spreadsheet versi lama secara idempoten (aman diulang, dry-run terlebih dahulu).</p>' +
            '<div style="max-width:520px">' +
              '<div class="field"><label>ID atau URL Spreadsheet Sumber (Hanya Dibaca)</label><input class="input" id="imp-src" placeholder="https://docs.google.com/spreadsheets/d/..."></div>' +
              '<div style="display:flex;gap:10px;margin-bottom:14px">' +
                '<button class="btn btn-secondary" id="imp-dry">Pindai (Dry-run)</button>' +
                '<button class="btn btn-primary" id="imp-run">Jalankan Import</button>' +
              '</div>' +
              '<div id="imp-out"></div>' +
            '</div>';
        } else {
          body = '<div style="margin-bottom:12px"><button class="btn btn-primary btn-sm" id="sup-cache">' + IKON('refresh') + '<span>Segarkan Cache L1 & L2 Server</span></button></div>' +
            '<div class="table-wrap"><table><thead><tr><th>Waktu</th><th>Aktor</th><th>Role</th><th>Aksi</th><th>Detail</th></tr></thead><tbody>' +
            logs.map(function (l) { return '<tr><td>' + esc(String(l.timestamp).slice(0, 19)) + '</td><td>' + esc(l.actor_id) + '</td><td>' + esc(l.role) + '</td><td><strong>' + esc(l.aksi) + '</strong></td><td>' + esc(l.detail) + '</td></tr>'; }).join('') +
            '</tbody></table></div>';
        }

        ctx.el.innerHTML =
          '<div class="clay-card">' +
            '<div class="tabs">' +
              '<button class="tab-btn' + (st.tab === 'rbac' ? ' active' : '') + '" data-stab="rbac">RBAC Pengguna</button>' +
              '<button class="tab-btn' + (st.tab === 'rahasia' ? ' active' : '') + '" data-stab="rahasia">Script Properties</button>' +
              '<button class="tab-btn' + (st.tab === 'migrasi' ? ' active' : '') + '" data-stab="migrasi">Migrasi Database</button>' +
              '<button class="tab-btn' + (st.tab === 'logs' ? ' active' : '') + '" data-stab="logs">Cache & Log Audit</button>' +
            '</div>' +
            body +
          '</div>';

        document.querySelectorAll('[data-stab]').forEach(function (b) {
          b.addEventListener('click', function () { st.tab = b.getAttribute('data-stab'); Router.tampilkan(); });
        });
        document.querySelectorAll('[data-rbac-uid]').forEach(function (sel) {
          sel.addEventListener('change', function () {
            T('super.rbac.save', { user_id: sel.getAttribute('data-rbac-uid'), role: sel.value }, { sesudah: [['admin.users.list', {}]] }).then(function () {
              Toast('Peran diperbarui!', 'success');
            });
          });
        });
        var rf = document.getElementById('rah-form');
        if (rf) {
          document.getElementById('rk-key').addEventListener('change', function () {
            var info = rahasia[this.value] || {};
            document.getElementById('rk-samar').textContent = info.samar || 'belum diisi';
          });
          rf.addEventListener('submit', function (e) {
            e.preventDefault();
            T('super.rahasia.save', { kunci: document.getElementById('rk-key').value, nilai: document.getElementById('rk-val').value }).then(function (r) {
              document.getElementById('rk-val').value = '';
              document.getElementById('rk-samar').textContent = r.samar || 'tersimpan';
              Toast('Rahasia tersimpan di Script Properties.', 'success');
            });
          });
        }
        var impDry = document.getElementById('imp-dry');
        if (impDry) {
          var runImp = function (dry) {
            T('super.import.run', { source: document.getElementById('imp-src').value, dryRun: dry }).then(function (res) {
              var rowsHtml = Object.keys(res.report).map(function (k) {
                var x = res.report[k];
                return '<tr><td>' + k + '</td><td>' + x.source + '</td><td>' + x.inserted + '</td><td>' + x.updated + '</td><td>' + x.skipped + '</td></tr>';
              }).join('');
              document.getElementById('imp-out').innerHTML =
                '<div class="badge ' + (res.dryRun ? 'badge-info' : 'badge-success') + '" style="margin-bottom:8px">' + (res.dryRun ? 'Hasil Pindai (Dry-run)' : 'Import Selesai') + '</div>' +
                '<div class="table-wrap"><table><thead><tr><th>Sheet</th><th>Sumber</th><th>Tambah</th><th>Update</th><th>Lewati</th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div>';
            }).catch(function (err) { Toast(err.message, 'error'); });
          };
          impDry.addEventListener('click', function () { runImp(true); });
          document.getElementById('imp-run').addEventListener('click', function () { runImp(false); });
        }
        var sc = document.getElementById('sup-cache');
        if (sc) sc.addEventListener('click', function () {
          T('super.cache.refresh', {}).then(function () { Data.hapusSemua(); Toast('Cache server & browser disegarkan.', 'success'); });
        });
      });
    }
  });

  // --------------------------------------------------------------------------
  // INISIALISASI APLIKASI & SERVICE WORKER
  // --------------------------------------------------------------------------
  window.addEventListener('hashchange', function () {
    if (Sesi.boot) Router.tampilkan();
  });

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(function () {});
  }

  document.addEventListener('DOMContentLoaded', function () {
    var punyaSesi = Sesi.init();
    var bootLama = punyaSesi ? Sesi.bootTersimpan() : null;
    if (punyaSesi && bootLama) {
      // F5 tanpa menunggu server!
      Sesi.terapkanBoot(bootLama);
      Data.pulihkanSesi();
      Router.tampilkan();
      API.panggil('auth.boot', {}, { diam: true }).then(function (b) {
        if (hashData(b) !== hashData(bootLama)) {
          Sesi.terapkanBoot(b);
          Shell.drawnFor = '';
          Router.tampilkan();
        }
      }).catch(function (er) {
        if (er.code === 'AUTH_REQUIRED') Sesi.berakhir(er.message);
      });
    } else if (punyaSesi) {
      T('auth.boot', {}).then(function (b) {
        Sesi.terapkanBoot(b);
        Router.tampilkan();
      }).catch(function () {
        Sesi.hapus();
        renderLogin();
      });
    } else {
      renderLogin();
    }
  });
})();
