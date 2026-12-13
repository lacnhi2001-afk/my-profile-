/* Dựng trang từ content.js + thanh công cụ (Xuất PDF / Sửa trực tiếp / Khóa).
   Không cần sửa file này. */
(function () {
  var BASE = window.SITE || {};
  var DRAFT_KEY = 'neenee-ban-nhap';
  var params = new URLSearchParams(location.search);
  var unlockParam = params.has('mo-khoa');
  var locked = !!BASE.khoaChinhSua && !unlockParam;

  // Bản nháp (chỉ dùng khi chưa khóa)
  var S = BASE, usingDraft = false;
  if (!locked) {
    try {
      var raw = localStorage.getItem(DRAFT_KEY);
      if (raw) { S = JSON.parse(raw); usingDraft = true; }
    } catch (e) {}
  }
  var DATA = JSON.parse(JSON.stringify(S)); // bản đang sửa
  if (unlockParam) DATA.khoaChinhSua = false;

  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text, path) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    if (path) n.setAttribute('data-path', path);
    return n;
  }
  function setText(id, text, path) {
    var n = $(id); if (!n) return;
    n.textContent = text || '';
    if (path) n.setAttribute('data-path', path);
  }
  function hide(id) { var n = $(id); if (n) n.classList.add('hidden'); }
  function has(list) { return Array.isArray(list) && list.length > 0; }

  function slot(src, label, path) {
    var box = el('div', 'slot');
    if (path) box.setAttribute('data-img-path', path);
    box.setAttribute('data-label', label || '');
    setSlot(box, src);
    return box;
  }
  function setSlot(box, src) {
    box.textContent = '';
    box.classList.remove('has-img');
    var label = box.getAttribute('data-label');
    if (!src) { box.textContent = label; return; }
    var img = new Image();
    img.alt = label || '';
    img.loading = 'lazy';
    img.onerror = function () { box.classList.remove('has-img'); box.textContent = label + ' (chưa thấy file: ' + src + ')'; };
    img.src = src;
    box.classList.add('has-img');
    box.appendChild(img);
  }

  function link(text, url, path) {
    var a = el('a', '', text, path);
    a.href = url || '#';
    if (url && /^https?:/.test(url)) { a.target = '_blank'; a.rel = 'noopener'; }
    return a;
  }

  /* ================= DỰNG TRANG ================= */
  var ten = S.tenNgheSi || '';
  document.querySelectorAll('[data-ten-nghe-si]').forEach(function (n) { n.textContent = ten; });
  document.querySelector('.hero__name').setAttribute('data-path', 'tenNgheSi');
  document.title = S.tieuDeTab || ten;
  $('footer').textContent = '© ' + (S.namBanQuyen || new Date().getFullYear()) + ' ' + ten;

  var H = S.dauTrang || {};
  setText('hero-dong-nho', H.dongNho, 'dauTrang.dongNho');
  setText('hero-mo-ta', H.moTa, 'dauTrang.moTa');
  $('hero-anh').appendChild(slot(H.anhChanDung, 'Ảnh chân dung chính', 'dauTrang.anhChanDung'));
  [['hero-nut-chinh', H.nutChinh, 'nutChinh'], ['hero-nut-phu', H.nutPhu, 'nutPhu']].forEach(function (p) {
    var a = $(p[0]);
    if (!p[1] || !p[1].chu) { a.classList.add('hidden'); return; }
    a.textContent = p[1].chu;
    a.setAttribute('data-path', 'dauTrang.' + p[2] + '.chu');
    a.href = '#' + (p[1].toi || '');
  });

  if (has(S.thongTin)) {
    S.thongTin.forEach(function (f, i) {
      var d = el('div');
      d.appendChild(el('div', 'fact__label', f.nhan, 'thongTin.' + i + '.nhan'));
      d.appendChild(el('div', 'fact__value', f.giaTri, 'thongTin.' + i + '.giaTri'));
      $('thong-tin').appendChild(d);
    });
  } else hide('thong-tin-wrap');

  var G = S.gioiThieu || {};
  if (G.noiDung || has(G.kyNang)) {
    setText('gioi-thieu-tieu-de', G.tieuDe, 'gioiThieu.tieuDe');
    setText('gioi-thieu-noi-dung', G.noiDung, 'gioiThieu.noiDung');
    (G.kyNang || []).forEach(function (k, i) { $('ky-nang').appendChild(el('span', 'chip', k, 'gioiThieu.kyNang.' + i)); });
  } else hide('gioi-thieu');

  var R = S.showreel;
  if (R) {
    setText('showreel-tieu-de', R.tieuDe, 'showreel.tieuDe');
    setText('showreel-ghi-chu', R.ghiChu, 'showreel.ghiChu');
    if (R.youtube) {
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(R.youtube) + '?rel=0&modestbranding=1';
      f.title = R.tieuDe || 'Showreel';
      f.allow = 'accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen';
      f.allowFullscreen = true;
      f.loading = 'lazy';
      $('showreel-video').appendChild(f);
      var pl = el('p', 'print-only muted', 'Xem showreel: https://youtu.be/' + R.youtube);
      $('showreel').appendChild(pl);
    } else {
      $('showreel-video').appendChild(slot('', 'Video showreel – dán mã YouTube vào content.js'));
      $('showreel').classList.add('no-print');
    }
  } else hide('showreel');

  var M = S.amNhac || {};
  if (has(M.bai)) {
    setText('am-nhac-tieu-de', M.tieuDe, 'amNhac.tieuDe');
    M.bai.forEach(function (b, i) {
      var p = 'amNhac.bai.' + i;
      var c = el('div', 'song');
      var cover = el('div', 'song__cover');
      cover.appendChild(slot(b.anhBia, 'Ảnh bìa', p + '.anhBia'));
      c.appendChild(cover);
      c.appendChild(el('div', 'song__name', b.ten, p + '.ten'));
      var meta = el('div', 'song__meta');
      meta.appendChild(el('span', '', b.nam || '', p + '.nam'));
      (b.links || []).forEach(function (l, j) {
        meta.appendChild(el('span', '', '·'));
        meta.appendChild(link(l.ten, l.url, p + '.links.' + j + '.ten'));
      });
      c.appendChild(meta);
      $('am-nhac-list').appendChild(c);
    });
  } else hide('am-nhac');

  var D = S.demo || {};
  var ICON_PLAY = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5v11l9-5.5z" fill="currentColor"/></svg>';
  var ICON_PAUSE = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5h3v11H4zM9 2.5h3v11H9z" fill="currentColor"/></svg>';
  function fmt(s) { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }

  if (has(D.bai)) {
    setText('demo-tieu-de', D.tieuDe, 'demo.tieuDe');
    setText('demo-ghi-chu', D.ghiChu, 'demo.ghiChu');
    var audio = new Audio();
    audio.preload = 'none';
    var current = null;
    function reset(r) { if (!r) return; r.btn.innerHTML = ICON_PLAY; r.btn.setAttribute('aria-label', 'Phát ' + r.name); }

    D.bai.forEach(function (b, i) {
      var p = 'demo.bai.' + i;
      var row = el('div', 'row');
      var info = el('div', 'demo__info');
      info.appendChild(el('div', 'demo__name', b.ten, p + '.ten'));
      info.appendChild(el('div', 'demo__note', b.ghiChu || '', p + '.ghiChu'));
      if (b.soundcloud) {
        row.appendChild(info);
        var sc = document.createElement('iframe');
        sc.className = 'sc';
        sc.loading = 'lazy';
        sc.title = b.ten || 'Demo';
        sc.allow = 'autoplay';
        sc.src = 'https://w.soundcloud.com/player/?url=' + encodeURIComponent(b.soundcloud) +
          '&color=%238e5a70&auto_play=false&hide_related=true&show_comments=false&show_user=false&show_reposts=false&show_teaser=false&download=false&sharing=false&buying=false';
        row.appendChild(sc);
        $('demo-list').appendChild(row);
        return;
      }
      var btn = el('button', 'play'); btn.type = 'button';
      var bar = el('div', 'bar'); var fill = el('div', 'bar__fill'); bar.appendChild(fill);
      var time = el('div', 'time', '0:00');
      var r = { btn: btn, fill: fill, time: time, src: b.file, name: b.ten || 'demo' };
      reset(r);
      if (!b.file) { btn.disabled = true; btn.title = 'Chưa có file demo'; }
      btn.addEventListener('click', function () {
        if (current === r && !audio.paused) { audio.pause(); return; }
        if (current !== r) {
          if (current) { reset(current); current.fill.style.width = '0'; }
          current = r; audio.src = r.src;
        }
        audio.play().catch(function () {});
      });
      bar.addEventListener('click', function (e) {
        if (current !== r || !audio.duration) return;
        var rect = bar.getBoundingClientRect();
        audio.currentTime = ((e.clientX - rect.left) / rect.width) * audio.duration;
      });
      row.appendChild(btn); row.appendChild(info); row.appendChild(bar); row.appendChild(time);
      $('demo-list').appendChild(row);
    });
    audio.addEventListener('play', function () { if (current) { current.btn.innerHTML = ICON_PAUSE; current.btn.setAttribute('aria-label', 'Tạm dừng ' + current.name); } });
    audio.addEventListener('pause', function () { reset(current); });
    audio.addEventListener('loadedmetadata', function () { if (current) current.time.textContent = fmt(audio.duration); });
    audio.addEventListener('timeupdate', function () {
      if (!current || !audio.duration) return;
      current.fill.style.width = (audio.currentTime / audio.duration * 100) + '%';
      current.time.textContent = fmt(audio.currentTime);
    });
    audio.addEventListener('ended', function () { if (current) { current.fill.style.width = '0'; current.time.textContent = fmt(audio.duration); } });
    $('demo').addEventListener('contextmenu', function (e) { e.preventDefault(); });
    if (/^https?:/.test(location.href)) {
      $('demo').appendChild(el('p', 'print-only muted', 'Nghe demo tại: ' + location.href.split('#')[0].split('?')[0] + '#demo'));
    }
  } else hide('demo');

  var K = S.kinhNghiem || {};
  if (has(K.muc)) {
    setText('kinh-nghiem-tieu-de', K.tieuDe, 'kinhNghiem.tieuDe');
    K.muc.forEach(function (m, i) {
      var p = 'kinhNghiem.muc.' + i;
      var row = el('div', 'row exp');
      row.appendChild(el('div', 'exp__year', m.nam, p + '.nam'));
      row.appendChild(el('div', 'exp__proj', m.duAn, p + '.duAn'));
      row.appendChild(el('div', 'exp__role', m.vaiTro, p + '.vaiTro'));
      $('kinh-nghiem-list').appendChild(row);
    });
  } else hide('kinh-nghiem');

  var A = S.hinhAnh || {};
  if (has(A.anh)) {
    setText('hinh-anh-tieu-de', A.tieuDe, 'hinhAnh.tieuDe');
    A.anh.forEach(function (ph, i) {
      var box = el('div', 'photo');
      box.appendChild(slot(ph.file, ph.nhan, 'hinhAnh.anh.' + i + '.file'));
      $('hinh-anh-list').appendChild(box);
    });
  } else hide('hinh-anh');

  var X = S.mangXaHoi || {};
  if (has(X.kenh)) {
    setText('mxh-tieu-de', X.tieuDe, 'mangXaHoi.tieuDe');
    setText('mxh-ghi-chu', X.ghiChu, 'mangXaHoi.ghiChu');
    X.kenh.forEach(function (k, i) {
      var p = 'mangXaHoi.kenh.' + i;
      var a = link('', k.url);
      a.className = 'social__card';
      var t = el('span');
      t.appendChild(el('span', 'social__name', k.ten, p + '.ten'));
      var meta = el('span', 'social__meta');
      meta.appendChild(el('span', '', k.taiKhoan || '', p + '.taiKhoan'));
      meta.appendChild(document.createTextNode(' · '));
      meta.appendChild(el('span', '', k.follower || '', p + '.follower'));
      t.appendChild(meta);
      if (k.url) t.appendChild(el('span', 'print-only social__url', k.url));
      a.appendChild(t);
      a.insertAdjacentHTML('beforeend', '<svg class="no-print" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:var(--nhan)"/></svg>');
      $('mxh-list').appendChild(a);
    });
  } else hide('mang-xa-hoi');

  var L = S.lienHe || {};
  setText('lien-he-tieu-de', L.tieuDe, 'lienHe.tieuDe');
  var info = $('lien-he-thong-tin');
  if (L.email) {
    info.appendChild(document.createTextNode('Email: '));
    info.appendChild(link(L.email, /@/.test(L.email) && !/\[/.test(L.email) ? 'mailto:' + L.email : '#', 'lienHe.email'));
  }
  if (L.dienThoai) {
    if (L.email) info.appendChild(document.createTextNode('\n'));
    info.appendChild(el('span', '', L.nhanDienThoai || 'Điện thoại', 'lienHe.nhanDienThoai'));
    info.appendChild(document.createTextNode(': '));
    var tel = L.dienThoai.replace(/[^\d+]/g, '');
    info.appendChild(link(L.dienThoai, tel ? 'tel:' + tel : '#', 'lienHe.dienThoai'));
  }
  if (L.filePdf) { $('lien-he-pdf').textContent = 'Tải hồ sơ PDF'; $('lien-he-pdf').href = L.filePdf; }
  else hide('lien-he-pdf');

  var nav = $('menu');
  var links = [];
  (S.menu || []).forEach(function (m, i) {
    var target = $(m.toi);
    if (!target || target.classList.contains('hidden')) return;
    var a = el('a', m.noiBat ? 'noi-bat' : '', m.ten, 'menu.' + i + '.ten');
    a.href = '#' + m.toi;
    nav.appendChild(a);
    links.push({ a: a, sec: target });
  });
  if ('IntersectionObserver' in window && links.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (l) { l.a.classList.toggle('is-active', l.sec === en.target); });
        var act = links.filter(function (l) { return l.sec === en.target; })[0];
        if (act && window.innerWidth < 640) nav.scrollTo({ left: act.a.offsetLeft - 20, behavior: 'smooth' });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    links.forEach(function (l) { io.observe(l.sec); });
  }

  /* ================= THANH CÔNG CỤ ================= */
  var ICON = {
    pdf: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m0 0l-5-5m5 5l5-5M5 21h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    edit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    save: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 11V8a4 4 0 018 0v3" fill="none" stroke="currentColor" stroke-width="2"/></svg>'
  };
  var bar = el('div', 'tools no-print');
  bar.setAttribute('role', 'toolbar');
  bar.setAttribute('aria-label', 'Công cụ trang');
  function tool(icon, text, cls) {
    var b = el('button', 'tool ' + (cls || ''));
    b.type = 'button';
    b.innerHTML = ICON[icon];
    b.appendChild(el('span', '', text));
    bar.appendChild(b);
    return b;
  }
  var toast = el('div', 'toast no-print');
  toast.setAttribute('role', 'status');
  document.body.appendChild(toast);
  var toastTimer;
  function say(msg, ms) {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('show'); }, ms || 4000);
  }

  // 1) Xuất PDF
  if (BASE.hienNutXuatPdf !== false || !locked) {
    tool('pdf', 'Xuất PDF', 'tool--main').addEventListener('click', function () {
      if (document.body.classList.contains('editing')) toggleEdit(false);
      window.print();
    });
  }

  if (!locked) {
    var btnEdit = tool('edit', 'Sửa trực tiếp');
    var btnSave = tool('save', 'Lưu bản sửa');
    var btnLock = tool('lock', 'Khóa chỉnh sửa');
    btnSave.hidden = true;

    var picker = document.createElement('input');
    picker.type = 'file'; picker.accept = 'image/*'; picker.hidden = true;
    document.body.appendChild(picker);
    var pickingSlot = null;

    function setPath(obj, path, val) {
      var ks = path.split('.'), o = obj;
      for (var i = 0; i < ks.length - 1; i++) {
        if (o[ks[i]] == null) o[ks[i]] = /^\d+$/.test(ks[i + 1]) ? [] : {};
        o = o[ks[i]];
      }
      o[ks[ks.length - 1]] = val;
    }
    function saveDraft() {
      try { localStorage.setItem(DRAFT_KEY, JSON.stringify(DATA)); } catch (e) {}
    }
    function onInput(e) {
      var n = e.target.closest('[data-path]');
      if (!n) return;
      var v = n.innerText.replace(/\n$/, '');
      setPath(DATA, n.getAttribute('data-path'), v);
      if (n.getAttribute('data-path') === 'tenNgheSi') document.querySelector('.logo').textContent = v;
      saveDraft();
    }
    function blockLinks(e) {
      if (!document.body.classList.contains('editing')) return;
      var a = e.target.closest('a, button.play');
      if (a && !a.closest('.tools') && !a.hasAttribute('data-dl')) e.preventDefault();
      var s = e.target.closest('[data-img-path]');
      if (s) { pickingSlot = s; picker.value = ''; picker.click(); }
    }
    picker.addEventListener('change', function () {
      var file = picker.files && picker.files[0];
      if (!file || !pickingSlot) return;
      var path = 'images/' + file.name;
      setPath(DATA, pickingSlot.getAttribute('data-img-path'), path);
      setSlot(pickingSlot, URL.createObjectURL(file));
      saveDraft();
      say('Đã gắn ảnh. Nhớ chép file "' + file.name + '" vào thư mục images/ của web.', 6000);
    });

    function toggleEdit(on) {
      document.body.classList.toggle('editing', on);
      document.querySelectorAll('[data-path]').forEach(function (n) {
        if (on) {
          try { n.contentEditable = 'plaintext-only'; } catch (e) { n.contentEditable = 'true'; }
          if (n.contentEditable !== 'plaintext-only') n.contentEditable = 'true';
          n.spellcheck = false;
        } else n.removeAttribute('contenteditable');
      });
      document.querySelectorAll('[data-img-path]').forEach(function (s) {
        if (on) { s.setAttribute('tabindex', '0'); s.setAttribute('title', 'Bấm để đổi ảnh'); }
        else { s.removeAttribute('tabindex'); s.removeAttribute('title'); }
      });
      btnEdit.querySelector('span').textContent = on ? 'Xong' : 'Sửa trực tiếp';
      btnEdit.classList.toggle('is-on', on);
      btnSave.hidden = !on && !usingDraft;
      if (on) say('Bấm vào chữ để sửa, bấm vào ô ảnh để đổi ảnh. Bản sửa tự lưu nháp trên máy này.', 5000);
    }
    btnEdit.addEventListener('click', function () { toggleEdit(!document.body.classList.contains('editing')); });
    document.addEventListener('input', onInput);
    document.addEventListener('click', blockLinks, true);
    document.addEventListener('keydown', function (e) {
      var s = e.target.closest && e.target.closest('[data-img-path]');
      if (s && document.body.classList.contains('editing') && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault(); pickingSlot = s; picker.value = ''; picker.click();
      }
    });

    function downloadContent(data, name) {
      var txt = '/* NỘI DUNG TRANG – file này được xuất từ nút "Lưu bản sửa".\n' +
        '   Thay file content.js cũ bằng file này rồi upload lên. Hướng dẫn: HUONG-DAN.md */\n\n' +
        'window.SITE = ' + JSON.stringify(data, null, 2) + ';\n';
      var blob = new Blob([txt], { type: 'text/javascript' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name || 'content.js';
      a.setAttribute('data-dl', '');
      document.body.appendChild(a); a.click(); a.remove();
    }
    btnSave.addEventListener('click', function () {
      downloadContent(DATA);
      say('Đã tải content.js mới. Thay file cũ trong thư mục web bằng file này để lưu hẳn.', 6000);
    });
    btnLock.addEventListener('click', function () {
      toggleEdit(false);
      var out = JSON.parse(JSON.stringify(DATA));
      out.khoaChinhSua = true;
      downloadContent(out);
      try { localStorage.removeItem(DRAFT_KEY); } catch (e) {}
      [btnEdit, btnSave, btnLock].forEach(function (b) { b.remove(); });
      document.removeEventListener('input', onInput);
      document.removeEventListener('click', blockLinks, true);
      say('Đã khóa và tải content.js bản khóa. Upload file này lên thì người xem chỉ còn nút Xuất PDF. Muốn mở lại: thêm ?mo-khoa vào cuối link.', 9000);
    });

    if (usingDraft) {
      btnSave.hidden = false;
      say('Đang hiện bản nháp bạn sửa trên máy này. Bấm "Lưu bản sửa" để tải content.js mới.', 6000);
    }
  }
  if (bar.children.length) document.body.appendChild(bar);
})();
