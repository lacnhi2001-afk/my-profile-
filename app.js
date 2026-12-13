/* Dựng trang từ content.js + chế độ sửa trực tiếp (thêm / xoá / dán link)
   + Xuất PDF + Khoá. Không cần sửa file này. */
(function () {
  'use strict';
  var BASE = window.SITE || {};
  // Mỗi web (mỗi đường dẫn) có ô nháp riêng, để nhiều web chung một tài khoản GitHub không đè nhau
  var OLD_KEY = 'neenee-ban-nhap-v2';
  var DRAFT_KEY = 'portfolio-nhap-v2:' + location.pathname.replace(/index\.html$/, '');
  try {
    // Chuyển bản nháp cũ sang ô mới (chỉ sao chép, không xoá bản cũ)
    if (!localStorage.getItem(DRAFT_KEY) && localStorage.getItem(OLD_KEY) && !localStorage.getItem(OLD_KEY + ':da-chuyen')) {
      localStorage.setItem(DRAFT_KEY, localStorage.getItem(OLD_KEY));
      localStorage.setItem(OLD_KEY + ':da-chuyen', DRAFT_KEY);
    }
  } catch (e) {}
  var unlock = new URLSearchParams(location.search).has('mo-khoa');
  var locked = !!BASE.khoaChinhSua && !unlock;

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  var DATA = clone(BASE), usingDraft = false;
  if (!locked) {
    try {
      var raw = localStorage.getItem(DRAFT_KEY);
      if (raw) { DATA = JSON.parse(raw); usingDraft = true; }
    } catch (e) {}
  }
  if (unlock) DATA.khoaChinhSua = false;
  // Phần mới thêm sau này: dữ liệu cũ chưa có thì tạo phần trống (ẩn trên web cho tới khi thêm mục)
  var NEW_SECTIONS = {
    giaiThuong: { an: false, menu: 'Giải thưởng', tieuDe: 'Giải thưởng', ghiChu: '', muc: [] },
    sanKhau: { an: false, menu: 'Sân khấu', tieuDe: 'Sân khấu', ghiChu: '', muc: [] }
  };
  function withDefaults(d) {
    Object.keys(NEW_SECTIONS).forEach(function (k) { if (!d[k]) d[k] = clone(NEW_SECTIONS[k]); });
    return d;
  }
  withDefaults(BASE); withDefaults(DATA);

  var editing = false;
  var preview = {};               // "images/x.jpg" -> blob: URL để xem trước file vừa chọn

  /* ---------- Kho file chờ đăng: ảnh/nhạc/video bạn vừa gắn được giữ trên máy
     (không mất khi tải lại trang) cho tới khi đã thật sự có trên web ---------- */
  var SITE_PATH = location.pathname.replace(/index\.html$/, '');
  var pending = {};   // "images/x.jpg" -> { blob, uploaded, at }
  var store = (function () {
    var dbp = null;
    function open() {
      if (dbp) return dbp;
      dbp = new Promise(function (res, rej) {
        if (!window.indexedDB) return rej(new Error('no-idb'));
        var r = indexedDB.open('portfolio-file-cho:' + SITE_PATH, 1);
        r.onupgradeneeded = function () { r.result.createObjectStore('f'); };
        r.onsuccess = function () { res(r.result); };
        r.onerror = function () { rej(r.error); };
      });
      return dbp;
    }
    function run(mode, fn) {
      return open().then(function (db) {
        return new Promise(function (res, rej) {
          var t = db.transaction('f', mode);
          fn(t.objectStore('f'));
          t.oncomplete = function () { res(); };
          t.onerror = function () { rej(t.error); };
        });
      });
    }
    return {
      put: function (k, v) { return run('readwrite', function (st) { st.put(v, k); }); },
      del: function (k) { return run('readwrite', function (st) { st.delete(k); }); },
      all: function () {
        return open().then(function (db) {
          return new Promise(function (res, rej) {
            var out = {}, c = db.transaction('f').objectStore('f').openCursor();
            c.onsuccess = function () { var cur = c.result; if (cur) { out[cur.key] = cur.value; cur.continue(); } else res(out); };
            c.onerror = function () { rej(c.error); };
          });
        });
      }
    };
  })();
  function keepFile(rel, blob) {
    pending[rel] = { blob: blob, uploaded: false, at: Date.now() };
    preview[rel] = URL.createObjectURL(blob);
    return store.put(rel, pending[rel]).catch(function () {
      say('Trình duyệt không cho lưu file tạm – hãy bấm "Đăng lên web" trước khi tải lại trang.', 8000);
    });
  }
  var onHttp = /^https?:$/.test(location.protocol);
  function fileOnWeb(rel) {
    if (!onHttp) return Promise.resolve(false);
    return fetch(encodeURI(rel), { method: 'HEAD', cache: 'no-store' })
      .then(function (r) { return r.ok; }, function () { return false; });
  }
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- tiện ích dữ liệu ---------- */
  function get(path) {
    return path.split('.').reduce(function (o, k) { return o == null ? undefined : o[k]; }, DATA);
  }
  function setPath(path, val) {
    var ks = path.split('.'), o = DATA;
    for (var i = 0; i < ks.length - 1; i++) {
      if (o[ks[i]] == null) o[ks[i]] = /^\d+$/.test(ks[i + 1]) ? [] : {};
      o = o[ks[i]];
    }
    o[ks[ks.length - 1]] = val;
  }
  function saveDraft() {
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(DATA)); } catch (e) {}
  }
  function list(path) { var a = get(path); if (!Array.isArray(a)) { a = []; setPath(path, a); } return a; }

  /* ---------- tiện ích giao diện ---------- */
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  // Chữ sửa được: gắn data-path, khi đang sửa thì bật contentEditable
  function txt(tag, cls, path, fallback) {
    var v = get(path);
    var n = el(tag, cls, v != null && v !== '' ? v : (editing ? (fallback || '') : ''));
    n.setAttribute('data-path', path);
    if (editing) {
      n.contentEditable = 'true';
      n.spellcheck = false;
      if (fallback) n.setAttribute('data-ph', fallback);
    }
    return n;
  }
  function icon(name) {
    var p = {
      x: '<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
      plus: '<path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
      eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/>',
      eyeOff: '<path d="M3 3l18 18M10.6 5.1A10 10 0 0112 5c6.5 0 10 7 10 7a17 17 0 01-3.2 4.2M6.3 6.3C3.6 8 2 12 2 12s3.5 7 10 7a9.7 9.7 0 005.7-1.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
      arrow: '<path d="M7 17L17 7M9 7h8v8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
      play: '<path d="M4 2.5v11l9-5.5z" fill="currentColor"/>',
      pause: '<path d="M4 2.5h3v11H4zM9 2.5h3v11H9z" fill="currentColor"/>',
      up: '<path d="M12 19V5M6 11l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
      music: '<path d="M9 18V6l11-2v12M9 18a3 3 0 11-3-3 3 3 0 013 3zm11-2a3 3 0 11-3-3 3 3 0 013 3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>'
    }[name];
    var vb = (name === 'play' || name === 'pause') ? '0 0 16 16' : '0 0 24 24';
    return '<svg viewBox="' + vb + '" aria-hidden="true">' + p + '</svg>';
  }

  /* ---------- nút trong chế độ sửa ---------- */
  function addBtn(label, fn) {
    var b = el('button', 'edit-ui edit-add');
    b.type = 'button';
    b.innerHTML = icon('plus');
    b.appendChild(el('span', '', label));
    b.addEventListener('click', function () { fn(); changed(); });
    return b;
  }
  function delBtn(arrPath, i, what) {
    var b = el('button', 'edit-ui edit-del');
    b.type = 'button';
    b.innerHTML = icon('x');
    b.setAttribute('aria-label', 'Xoá ' + (what || 'mục này'));
    b.title = 'Xoá ' + (what || 'mục này');
    b.addEventListener('click', function () { list(arrPath).splice(i, 1); changed(); });
    return b;
  }
  function upBtn(arrPath, i) {
    var b = el('button', 'edit-ui edit-up');
    b.type = 'button';
    b.innerHTML = icon('up');
    b.setAttribute('aria-label', 'Đưa lên trước');
    b.title = 'Đưa lên trước';
    b.disabled = i === 0;
    b.addEventListener('click', function () {
      var a = list(arrPath); var t = a[i]; a[i] = a[i - 1]; a[i - 1] = t; changed();
    });
    return b;
  }
  function itemTools(arrPath, i, what) {
    var w = el('div', 'edit-ui item-tools');
    w.appendChild(upBtn(arrPath, i));
    w.appendChild(delBtn(arrPath, i, what));
    return w;
  }
  // Ô dán link (dán hoặc kéo thả link vào)
  function urlField(path, label, placeholder, extra) {
    var w = el('label', 'edit-ui edit-url');
    w.appendChild(el('span', '', label || 'Link'));
    var inp = el('input');
    inp.type = 'text';
    inp.value = get(path) || '';
    inp.placeholder = placeholder || 'Dán link vào đây';
    inp.addEventListener('input', function () { setPath(path, inp.value.trim()); saveDraft(); });
    inp.addEventListener('change', changed);
    w.appendChild(inp);
    if (extra) w.appendChild(extra);
    return w;
  }
  function dropLink(node, path) {
    if (!editing) return;
    node.setAttribute('data-drop', '');
    node.addEventListener('dragover', function (e) { e.preventDefault(); node.classList.add('drag-over'); });
    node.addEventListener('dragleave', function () { node.classList.remove('drag-over'); });
    node.addEventListener('drop', function (e) {
      e.preventDefault(); e.stopPropagation(); node.classList.remove('drag-over');
      var f = e.dataTransfer.files && e.dataTransfer.files[0];
      if (f) {
        if (/^video\//.test(f.type)) return useFile(f, { folder: 'videos/', path: path });
        if (/^audio\//.test(f.type)) return useFile(f, { folder: 'demos/', path: path });
        return say('File này không phải video/nhạc. Ô này nhận link hoặc file video/nhạc.', 5000);
      }
      var t = e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain');
      if (t) { setPath(path, t.split('\n')[0].trim()); changed(); }
    });
  }

  /* ---------- ảnh ---------- */
  function num(v, d) { v = parseFloat(v); return isNaN(v) ? d : v; }
  function frameOf(path) {
    var k = get(path + 'Khung') || {};
    return { x: num(k.x, 50), y: num(k.y, 50), z: num(k.z, 1) };
  }
  function applyFrame(img, k) {
    img.style.objectPosition = k.x + '% ' + k.y + '%';
    img.style.transformOrigin = k.x + '% ' + k.y + '%';
    img.style.transform = k.z > 1 ? 'scale(' + k.z + ')' : '';
  }
  function slot(path, label) {
    var src = get(path) || '';
    var box = el('div', 'slot');
    box.setAttribute('data-label', label || '');
    if (editing) {
      box.setAttribute('data-img-path', path);
      box.tabIndex = 0;
      box.title = 'Bấm hoặc kéo thả ảnh vào đây';
      box.addEventListener('dragover', function (e) { e.preventDefault(); box.classList.add('drag-over'); });
      box.addEventListener('dragleave', function () { box.classList.remove('drag-over'); });
      box.addEventListener('drop', function (e) {
        e.preventDefault(); e.stopPropagation(); box.classList.remove('drag-over');
        var f = e.dataTransfer.files && e.dataTransfer.files[0];
        if (f && /^image\//.test(f.type)) useFile(f, { folder: 'images/', path: path });
        else if (f) say('Ô này chỉ nhận file ảnh (jpg, png, webp…).', 5000);
      });
    }
    if (!src) { box.appendChild(el('span', 'slot__label', label)); return box; }
    var img = new Image();
    img.alt = label || '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.draggable = false;
    img.onerror = function () {
      box.classList.remove('has-img'); img.remove();
      var fb = box.querySelector('.frame-btn'); if (fb) fb.remove();
      box.appendChild(el('span', 'slot__label', label + (editing ? ' (chưa thấy file ' + src + ' – nhớ upload vào thư mục images/)' : '')));
    };
    img.src = preview[src] || src;
    applyFrame(img, frameOf(path));
    box.classList.add('has-img');
    box.appendChild(img);
    if (editing) {
      var fb = el('button', 'edit-ui frame-btn');
      fb.type = 'button';
      fb.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      fb.appendChild(el('span', '', 'Căn khung'));
      fb.setAttribute('aria-label', 'Căn khung ảnh ' + (label || ''));
      fb.addEventListener('click', function () { startFrame(box, img, path); });
      box.appendChild(fb);
    }
    return box;
  }

  /* ---------- căn khung ảnh: kéo để dời, thanh trượt để phóng to ---------- */
  var framing = null;
  var fPanel = el('div', 'edit-ui frame-panel no-print');
  fPanel.setAttribute('role', 'group');
  fPanel.setAttribute('aria-label', 'Căn khung ảnh');
  fPanel.innerHTML =
    '<span class="frame-panel__hint">Kéo ảnh để căn vị trí</span>' +
    '<label class="frame-panel__zoom"><span>Phóng to</span><input type="range" min="100" max="300" step="5" value="100"></label>' +
    '<button type="button" class="edit-toggle" data-f="reset"><span>Đặt lại</span></button>' +
    '<button type="button" class="tool tool--main" data-f="done"><span>Lưu khung</span></button>';
  fPanel.hidden = true;
  document.body.appendChild(fPanel);
  var fZoom = fPanel.querySelector('input');
  function startFrame(box, img, path) {
    if (framing) endFrame();
    var k = frameOf(path);
    framing = { box: box, img: img, path: path, k: k };
    box.classList.add('adjusting');
    fZoom.value = Math.round(k.z * 100);
    fPanel.hidden = false;
    var drag = null;
    function down(e) {
      if (e.target.closest('.edit-ui')) return;
      e.preventDefault();
      drag = { x: e.clientX, y: e.clientY, kx: k.x, ky: k.y };
      box.setPointerCapture(e.pointerId);
    }
    function move(e) {
      if (!drag) return;
      var r = box.getBoundingClientRect();
      k.x = Math.max(0, Math.min(100, drag.kx - (e.clientX - drag.x) / r.width * 100 * 1.5 / k.z));
      k.y = Math.max(0, Math.min(100, drag.ky - (e.clientY - drag.y) / r.height * 100 * 1.5 / k.z));
      applyFrame(img, k);
    }
    function up() { drag = null; }
    box.addEventListener('pointerdown', down);
    box.addEventListener('pointermove', move);
    box.addEventListener('pointerup', up);
    box.addEventListener('pointercancel', up);
    framing.off = function () {
      box.removeEventListener('pointerdown', down);
      box.removeEventListener('pointermove', move);
      box.removeEventListener('pointerup', up);
      box.removeEventListener('pointercancel', up);
    };
    say('Kéo ảnh để căn vị trí, dùng thanh Phóng to để zoom. Xong bấm "Lưu khung".', 6000);
  }
  function endFrame() {
    if (!framing) return;
    var f = framing; framing = null;
    f.off();
    f.box.classList.remove('adjusting');
    fPanel.hidden = true;
    var k = f.k;
    k.x = Math.round(k.x); k.y = Math.round(k.y); k.z = Math.round(k.z * 100) / 100;
    if (k.x === 50 && k.y === 50 && k.z === 1) setPath(f.path + 'Khung', undefined);
    else setPath(f.path + 'Khung', k);
    saveDraft();
  }
  fZoom.addEventListener('input', function () {
    if (!framing) return;
    framing.k.z = fZoom.value / 100;
    applyFrame(framing.img, framing.k);
  });
  fPanel.addEventListener('click', function (e) {
    var b = e.target.closest('[data-f]');
    if (!b || !framing) return;
    if (b.getAttribute('data-f') === 'reset') {
      framing.k.x = 50; framing.k.y = 50; framing.k.z = 1; fZoom.value = 100;
      applyFrame(framing.img, framing.k);
    } else endFrame();
  });

  /* ---------- nhận diện link video / nhạc ---------- */
  function yt(id, tall) {
    return { kind: 'iframe', src: 'https://www.youtube-nocookie.com/embed/' + id + '?rel=0', tall: tall, name: 'YouTube',
      thumb: 'https://i.ytimg.com/vi/' + id + '/' + (tall ? 'hq2' : 'hqdefault') + '.jpg' };
  }
  function parseVideo(link) {
    if (!link) return null;
    link = link.trim();
    var m;
    if (/^[\w-]{11}$/.test(link)) return yt(link, false);
    if ((m = link.match(/youtube\.com\/shorts\/([\w-]{11})/))) return yt(m[1], true);
    if ((m = link.match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/live\/)([\w-]{11})/))) return yt(m[1], false);
    if ((m = link.match(/tiktok\.com\/.*\/video\/(\d+)/))) return { kind: 'iframe', src: 'https://www.tiktok.com/embed/v2/' + m[1], tall: true, name: 'TikTok' };
    if ((m = link.match(/instagram\.com\/(reel|reels|p|tv)\/([\w-]+)/))) return { kind: 'iframe', src: 'https://www.instagram.com/' + (m[1] === 'p' ? 'p' : 'reel') + '/' + m[2] + '/embed', tall: true, name: 'Instagram' };
    if ((m = link.match(/drive\.google\.com\/file\/d\/([\w-]+)/))) return { kind: 'iframe', src: 'https://drive.google.com/file/d/' + m[1] + '/preview', tall: false, name: 'Google Drive' };
    if (/\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(link)) return { kind: 'video', src: preview[link] || link, tall: true, name: 'video' };
    return { kind: 'link', src: link, tall: false, name: 'link' };
  }
  function videoBox(path, opts) {
    opts = opts || {};
    var link = get(path) || '';
    var v = parseVideo(link);
    var box = el('div', 'video' + ((v ? v.tall : opts.tall) ? ' video--tall' : ''));
    if (!v) {
      box.appendChild(el('span', 'slot__label', editing ? (opts.empty || 'Kéo thả hoặc dán link video vào ô bên dưới') : (opts.empty || 'Video')));
    } else if (v.kind === 'iframe') {
      // Tiết kiệm data: chỉ hiện ảnh xem trước, bấm vào mới tải trình phát
      var fac = el('button', 'facade');
      fac.type = 'button';
      fac.setAttribute('aria-label', 'Phát ' + (opts.title || 'video') + ' (' + v.name + ')');
      if (v.thumb) {
        var th = new Image(); th.src = v.thumb; th.alt = ''; th.loading = 'lazy'; th.decoding = 'async';
        fac.appendChild(th);
      }
      var pb = el('span', 'facade__play'); pb.innerHTML = icon('play'); fac.appendChild(pb);
      fac.appendChild(el('span', 'facade__name', v.name + (editing ? ' · đã gắn link' : '')));
      fac.addEventListener('click', function () {
        if (editing) return;
        var f = document.createElement('iframe');
        f.src = v.src + (v.src.indexOf('?') > -1 ? '&' : '?') + 'autoplay=1';
        f.title = opts.title || 'Video';
        f.allow = 'autoplay; accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen';
        f.allowFullscreen = true;
        box.replaceChild(f, fac);
      });
      box.appendChild(fac);
    } else if (v.kind === 'video') {
      var vd = document.createElement('video');
      vd.src = v.src; vd.controls = true; vd.preload = 'metadata'; vd.playsInline = true;
      vd.setAttribute('controlsList', 'nodownload');
      box.appendChild(vd);
    } else {
      var a = el('a', 'video__link');
      a.href = v.src; a.target = '_blank'; a.rel = 'noopener';
      a.innerHTML = icon('arrow');
      a.appendChild(el('span', '', 'Xem video'));
      box.appendChild(a);
    }
    dropLink(box, path);
    var wrap = el('div', 'video-wrap');
    wrap.appendChild(box);
    if (link && /^https?:/.test(link)) wrap.appendChild(el('p', 'print-only muted small', link));
    return wrap;
  }

  /* ---------- trình phát demo ---------- */
  var audio = new Audio();
  audio.preload = 'none';
  var current = null;
  function fmt(s) { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  function resetRow(r) { if (r) { r.btn.innerHTML = icon('play'); r.btn.setAttribute('aria-label', 'Phát ' + r.name); } }
  audio.addEventListener('play', function () {
    if (!current) return;
    current.btn.innerHTML = icon('pause'); current.btn.setAttribute('aria-label', 'Tạm dừng ' + current.name);
    // Hiện tên bài + nút điều khiển trên màn hình khoá điện thoại / tai nghe
    if ('mediaSession' in navigator && window.MediaMetadata) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: current.name, artist: DATA.tenNgheSi || '', album: 'Demo' });
    }
  });
  if ('mediaSession' in navigator) {
    try {
      navigator.mediaSession.setActionHandler('play', function () { audio.play().catch(function () {}); });
      navigator.mediaSession.setActionHandler('pause', function () { audio.pause(); });
    } catch (e) {}
  }
  audio.addEventListener('pause', function () { resetRow(current); });
  audio.addEventListener('loadedmetadata', function () { if (current) current.time.textContent = fmt(audio.duration); });
  audio.addEventListener('timeupdate', function () {
    if (!current || !audio.duration) return;
    current.fill.style.width = (audio.currentTime / audio.duration * 100) + '%';
    current.time.textContent = fmt(audio.currentTime);
  });
  audio.addEventListener('ended', function () { if (current) { current.fill.style.width = '0'; current.time.textContent = fmt(audio.duration); } });

  /* ---------- khung một phần ---------- */
  var built = [];     // các phần đã dựng, để làm menu
  function section(key, id, opts) {
    opts = opts || {};
    var cfg = DATA[key];
    if (!cfg) return null;
    if (cfg.an && !editing) return null;
    if (!editing && opts.isEmpty && opts.isEmpty(cfg)) return null;
    var sec = el('section', 'sec wrap' + (opts.cls ? ' ' + opts.cls : '') + (cfg.an ? ' is-off' : ''));
    sec.id = id;
    if (editing) {
      var bar = el('div', 'edit-ui sec-tools');
      var t = el('button', 'edit-toggle');
      t.type = 'button';
      t.innerHTML = icon(cfg.an ? 'eye' : 'eyeOff');
      t.appendChild(el('span', '', cfg.an ? 'Hiện lại phần này' : 'Ẩn phần này'));
      t.addEventListener('click', function () { cfg.an = !cfg.an; changed(); });
      bar.appendChild(t);
      if ('menu' in cfg) {
        var ml = el('label', 'edit-menu');
        ml.appendChild(el('span', '', 'Tên trên menu'));
        var mi = el('input'); mi.type = 'text'; mi.value = cfg.menu || ''; mi.placeholder = '(trống = không có trên menu)';
        mi.addEventListener('input', function () { cfg.menu = mi.value; saveDraft(); });
        mi.addEventListener('change', changed);
        ml.appendChild(mi);
        bar.appendChild(ml);
      }
      sec.appendChild(bar);
    }
    if (opts.head !== false) {
      var h = el('div', 'sec__head');
      h.appendChild(txt('h2', 'h2', key + '.tieuDe', 'Tiêu đề'));
      if ('ghiChu' in cfg) {
        var g = txt('p', 'muted', key + '.ghiChu', '[Ghi chú ngắn – để trống nếu không cần]');
        if (!editing && !cfg.ghiChu) g.classList.add('hidden');
        h.appendChild(g);
      }
      sec.appendChild(h);
    }
    if (!cfg.an && cfg.menu) built.push({ id: id, label: cfg.menu, key: key });
    return sec;
  }

  /* ================= DỰNG TOÀN TRANG ================= */
  function render() {
    if (framing) endFrame();
    var y = window.scrollY;
    audio.pause(); current = null;
    built = [];
    var main = $('top');
    main.textContent = '';
    document.body.classList.toggle('editing', editing);

    var ten = DATA.tenNgheSi || '';
    $('logo').textContent = ten;
    document.title = DATA.tieuDeTab || ten;
    $('footer').textContent = '© ' + (DATA.namBanQuyen || new Date().getFullYear()) + ' ' + ten;

    /* ----- Đầu trang ----- */
    var hero = el('section', 'hero wrap');
    var ht = el('div', 'hero__text');
    var eb = el('p', 'eyebrow');
    eb.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0l2.6 9.4L24 12l-9.4 2.6L12 24l-2.6-9.4L0 12l9.4-2.6z" fill="#C9AE74"/></svg>';
    eb.appendChild(txt('span', '', 'dauTrang.dongNho', 'Ca sĩ · Vocalist'));
    ht.appendChild(eb);
    ht.appendChild(txt('h1', 'hero__name', 'tenNgheSi', 'Tên nghệ sĩ'));
    ht.appendChild(txt('p', 'hero__desc', 'dauTrang.moTa', '[Mô tả ngắn]'));
    var btns = el('div', 'btns');
    var b1 = txt('a', 'btn btn--dark', 'dauTrang.nutChinh', 'Nút chính'); b1.href = '#demo';
    var b2 = txt('a', 'btn btn--line', 'dauTrang.nutPhu', 'Nút phụ'); b2.href = '#lien-he';
    if (DATA.dauTrang && DATA.dauTrang.nutChinh || editing) btns.appendChild(b1);
    if (DATA.dauTrang && DATA.dauTrang.nutPhu || editing) btns.appendChild(b2);
    ht.appendChild(btns);
    hero.appendChild(ht);
    var hp = el('div', 'hero__photo');
    hp.appendChild(slot('dauTrang.anhChanDung', 'Ảnh chân dung chính'));
    hero.appendChild(hp);
    main.appendChild(hero);

    /* ----- Thông tin nhanh ----- */
    var TI = DATA.thongTin;
    if (TI && (editing || (!TI.an && TI.muc && TI.muc.length))) {
      var facts = section('thongTin', 'thong-tin', { head: false, cls: 'facts-sec' });
      if (facts) {
        var strip = el('div', 'facts');
        var grid = el('div', 'facts__grid');
        list('thongTin.muc').forEach(function (f, i) {
          var p = 'thongTin.muc.' + i;
          var d = el('div', 'item');
          d.appendChild(txt('div', 'fact__label', p + '.nhan', 'Nhãn'));
          d.appendChild(txt('div', 'fact__value', p + '.giaTri', 'Giá trị'));
          if (editing) d.appendChild(itemTools('thongTin.muc', i, 'ô thông tin'));
          grid.appendChild(d);
        });
        strip.appendChild(grid);
        facts.appendChild(strip);
        if (editing) facts.appendChild(addBtn('Thêm ô thông tin', function () { list('thongTin.muc').push({ nhan: 'Nhãn mới', giaTri: '[...]' }); }));
        main.appendChild(facts);
      }
    }

    /* ----- Giới thiệu ----- */
    var about = section('gioiThieu', 'gioi-thieu', { cls: 'about', head: false,
      isEmpty: function (c) { return !c.noiDung && !(c.kyNang || []).length; } });
    if (about) {
      about.appendChild(txt('h2', 'h2', 'gioiThieu.tieuDe', 'Tiêu đề'));
      var ab = el('div', 'about__body');
      ab.appendChild(txt('p', 'lead', 'gioiThieu.noiDung', '[Đoạn giới thiệu]'));
      var chips = el('div', 'chips');
      list('gioiThieu.kyNang').forEach(function (k, i) {
        var c = el('span', 'chip item');
        c.appendChild(txt('span', '', 'gioiThieu.kyNang.' + i, 'Kỹ năng'));
        if (editing) c.appendChild(delBtn('gioiThieu.kyNang', i, 'kỹ năng'));
        chips.appendChild(c);
      });
      if (editing) chips.appendChild(addBtn('Thêm kỹ năng', function () { list('gioiThieu.kyNang').push('[Kỹ năng mới]'); }));
      ab.appendChild(chips);
      about.appendChild(ab);
      main.appendChild(about);
    }

    /* ----- Giải thưởng ----- */
    var aw = section('giaiThuong', 'giai-thuong', { isEmpty: function (c) { return !(c.muc || []).length; } });
    if (aw) {
      var ar = el('div', 'awards');
      list('giaiThuong.muc').forEach(function (m, i) {
        var p = 'giaiThuong.muc.' + i;
        var row = el('div', 'award item');
        var ic = el('span', 'award__icon');
        ic.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8v5a4 4 0 01-8 0V4zM8 6H5a3 3 0 003 4M16 6h3a3 3 0 01-3 4M12 13v4M8 20h8M10 17h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        row.appendChild(ic);
        var body = el('div', 'award__body');
        body.appendChild(txt('div', 'award__name', p + '.ten', 'Tên giải'));
        var meta = el('div', 'award__meta');
        meta.appendChild(txt('span', 'award__year', p + '.nam', 'Năm'));
        meta.appendChild(el('span', 'dot', '·'));
        meta.appendChild(txt('span', '', p + '.toChuc', 'Cuộc thi / đơn vị trao giải'));
        body.appendChild(meta);
        if (!editing && m.link) {
          var a = el('a', 'credit__link'); a.href = m.link; a.target = '_blank'; a.rel = 'noopener';
          a.appendChild(el('span', '', 'Xem')); a.insertAdjacentHTML('beforeend', icon('arrow'));
          body.appendChild(a);
          body.appendChild(el('p', 'print-only muted small', m.link));
        }
        row.appendChild(body);
        if (editing) {
          row.appendChild(urlField(p + '.link', 'Link dẫn chứng (không bắt buộc)', 'Bài báo, video nhận giải, giấy chứng nhận trên Drive…'));
          row.appendChild(itemTools('giaiThuong.muc', i, 'giải thưởng'));
        }
        ar.appendChild(row);
      });
      aw.appendChild(ar);
      if (editing) aw.appendChild(addBtn('Thêm giải thưởng', function () {
        list('giaiThuong.muc').push({ ten: '[Tên giải]', nam: '[Năm]', toChuc: '[Cuộc thi / đơn vị trao giải]', link: '' });
      }));
      main.appendChild(aw);
    }

    /* ----- Showreel ----- */
    var sr = section('showreel', 'showreel', { isEmpty: function (c) { return !c.link; } });
    if (sr) {
      sr.appendChild(videoBox('showreel.link', { title: 'Showreel', empty: 'Kéo thả hoặc dán link showreel (YouTube, Google Drive…) vào ô bên dưới' }));
      if (editing) sr.appendChild(urlField('showreel.link', 'Link video', 'Dán link YouTube / Google Drive / TikTok…'));
      main.appendChild(sr);
    }

    /* ----- Âm nhạc ----- */
    var mu = section('amNhac', 'am-nhac', { isEmpty: function (c) { return !(c.bai || []).length; } });
    if (mu) {
      var g3 = el('div', 'grid-3');
      list('amNhac.bai').forEach(function (b, i) {
        var p = 'amNhac.bai.' + i;
        var c = el('div', 'song item');
        var cover = el('div', 'song__cover');
        cover.appendChild(slot(p + '.anhBia', 'Ảnh bìa'));
        c.appendChild(cover);
        c.appendChild(txt('div', 'song__name', p + '.ten', 'Tên bài'));
        var meta = el('div', 'song__meta');
        meta.appendChild(txt('span', '', p + '.nam', 'Năm'));
        list(p + '.links').forEach(function (l, j) {
          var lp = p + '.links.' + j;
          meta.appendChild(el('span', 'dot', '·'));
          if (editing) {
            meta.appendChild(txt('span', 'link-name', lp + '.ten', 'Tên link'));
          } else if (l.url) {
            var a = el('a', '', l.ten); a.href = l.url; a.target = '_blank'; a.rel = 'noopener';
            meta.appendChild(a);
          } else meta.appendChild(el('span', 'link-off', l.ten));
        });
        c.appendChild(meta);
        if (editing) {
          var lw = el('div', 'edit-ui link-list');
          list(p + '.links').forEach(function (l, j) {
            lw.appendChild(urlField(p + '.links.' + j + '.url', l.ten || 'Link', 'Dán link ' + (l.ten || ''), delBtn(p + '.links', j, 'link')));
          });
          lw.appendChild(addBtn('Thêm link', function () { list(p + '.links').push({ ten: 'Link mới', url: '' }); }));
          c.appendChild(lw);
          c.appendChild(itemTools('amNhac.bai', i, 'bài hát'));
        }
        g3.appendChild(c);
      });
      mu.appendChild(g3);
      if (editing) mu.appendChild(addBtn('Thêm bài hát', function () {
        list('amNhac.bai').push({ ten: '[Tên bài]', nam: '[Năm]', anhBia: '', links: [{ ten: 'Spotify', url: '' }, { ten: 'YouTube', url: '' }] });
      }));
      main.appendChild(mu);
    }

    /* ----- Vocal producer & Backing ----- */
    var vp = section('vocalProd', 'vocal-prod', { isEmpty: function (c) { return !(c.muc || []).length; } });
    if (vp) {
      var gv = el('div', 'grid-3 credits');
      list('vocalProd.muc').forEach(function (m, i) {
        var p = 'vocalProd.muc.' + i;
        var c = el('div', 'credit item');
        var cover = el('div', 'credit__cover');
        cover.appendChild(slot(p + '.anhBia', 'Ảnh bìa'));
        c.appendChild(cover);
        var body = el('div', 'credit__body');
        body.appendChild(txt('span', 'credit__role', p + '.vaiTro', 'Vai trò'));
        body.appendChild(txt('div', 'song__name', p + '.ten', 'Tên bài'));
        var meta = el('div', 'song__meta');
        meta.appendChild(txt('span', '', p + '.ngheSi', 'Nghệ sĩ'));
        meta.appendChild(el('span', 'dot', '·'));
        meta.appendChild(txt('span', '', p + '.nam', 'Năm'));
        body.appendChild(meta);
        if (!editing && m.link) {
          var a = el('a', 'credit__link');
          a.href = m.link; a.target = '_blank'; a.rel = 'noopener';
          a.appendChild(el('span', '', 'Nghe / xem'));
          a.insertAdjacentHTML('beforeend', icon('arrow'));
          body.appendChild(a);
          body.appendChild(el('p', 'print-only muted small', m.link));
        }
        c.appendChild(body);
        if (editing) {
          c.appendChild(urlField(p + '.link', 'Link dẫn chứng', 'Dán link bài hát (YouTube, Spotify, SoundCloud…)'));
          c.appendChild(itemTools('vocalProd.muc', i, 'dự án'));
        }
        gv.appendChild(c);
      });
      vp.appendChild(gv);
      if (editing) vp.appendChild(addBtn('Thêm dự án', function () {
        list('vocalProd.muc').push({ ten: '[Tên bài]', ngheSi: '[Nghệ sĩ]', vaiTro: '[Vai trò]', nam: '[Năm]', anhBia: '', link: '' });
      }));
      main.appendChild(vp);
    }

    /* ----- Sân khấu ----- */
    var st = section('sanKhau', 'san-khau', { isEmpty: function (c) { return !(c.muc || []).length; } });
    if (st) {
      var gst = el('div', 'grid-3 stages');
      list('sanKhau.muc').forEach(function (m, i) {
        var p = 'sanKhau.muc.' + i;
        var c = el('div', 'stage item');
        var ph = el('div', 'stage__photo');
        ph.appendChild(slot(p + '.anh', 'Ảnh sân khấu'));
        c.appendChild(ph);
        c.appendChild(txt('span', 'credit__role', p + '.vaiTro', 'Vai trò'));
        c.appendChild(txt('div', 'song__name', p + '.ten', 'Tên sự kiện / show'));
        var meta = el('div', 'song__meta');
        meta.appendChild(txt('span', '', p + '.diaDiem', 'Địa điểm'));
        meta.appendChild(el('span', 'dot', '·'));
        meta.appendChild(txt('span', '', p + '.nam', 'Năm'));
        c.appendChild(meta);
        if (!editing && m.link) {
          var a = el('a', 'credit__link'); a.href = m.link; a.target = '_blank'; a.rel = 'noopener';
          a.appendChild(el('span', '', 'Xem video')); a.insertAdjacentHTML('beforeend', icon('arrow'));
          c.appendChild(a);
          c.appendChild(el('p', 'print-only muted small', m.link));
        }
        if (editing) {
          c.appendChild(urlField(p + '.link', 'Link video biểu diễn (không bắt buộc)', 'YouTube, TikTok, Facebook, Drive…'));
          c.appendChild(itemTools('sanKhau.muc', i, 'sân khấu'));
        }
        gst.appendChild(c);
      });
      st.appendChild(gst);
      if (editing) st.appendChild(addBtn('Thêm sân khấu', function () {
        list('sanKhau.muc').push({ ten: '[Tên sự kiện / show]', diaDiem: '[Địa điểm]', nam: '[Năm]', vaiTro: '[Hát chính / khách mời / hát bè…]', anh: '', link: '' });
      }));
      main.appendChild(st);
    }

    /* ----- Demo ----- */
    var de = section('demo', 'demo', { isEmpty: function (c) { return !(c.bai || []).length; } });
    if (de) {
      var rows = el('div', 'rows');
      list('demo.bai').forEach(function (b, i) {
        var p = 'demo.bai.' + i;
        var row = el('div', 'row item');
        var info = el('div', 'demo__info');
        info.appendChild(txt('div', 'demo__name', p + '.ten', 'Tên demo'));
        info.appendChild(txt('div', 'demo__note', p + '.ghiChu', '[Ghi chú]'));
        var link = b.link || b.file || b.soundcloud || '';
        var sc = /soundcloud\.com/.test(link), gd = link.match(/drive\.google\.com\/file\/d\/([\w-]+)/);
        if (sc || gd) {
          row.appendChild(info);
          var src = sc ? 'https://w.soundcloud.com/player/?url=' + encodeURIComponent(link) +
            '&color=%238e5a70&auto_play=true&hide_related=true&show_comments=false&show_user=false&show_reposts=false&show_teaser=false&download=false&sharing=false&buying=false'
            : 'https://drive.google.com/file/d/' + gd[1] + '/preview';
          var lb = el('button', 'play'); lb.type = 'button';
          lb.innerHTML = icon('play');
          lb.setAttribute('aria-label', 'Mở trình phát ' + (b.ten || 'demo'));
          row.insertBefore(lb, info);
          var hint = el('div', 'demo__src', sc ? 'SoundCloud' : 'Google Drive');
          row.appendChild(hint);
          (function (lb, hint, src, isDrive, title) {
            lb.addEventListener('click', function () {
              if (editing) return;
              var f = document.createElement('iframe');
              f.className = 'sc' + (isDrive ? ' sc--drive' : ''); f.title = title; f.allow = 'autoplay';
              f.src = src;
              lb.remove(); hint.replaceWith(f);
            });
          })(lb, hint, src, !!gd, b.ten || 'Demo');
        } else {
          var btn = el('button', 'play'); btn.type = 'button';
          var bar = el('div', 'bar'); var fill = el('div', 'bar__fill'); bar.appendChild(fill);
          var time = el('div', 'time', '0:00');
          var r = { btn: btn, fill: fill, time: time, src: preview[link] || link, name: b.ten || 'demo' };
          resetRow(r);
          if (!link) { btn.disabled = true; btn.title = 'Chưa có file demo'; }
          btn.addEventListener('click', function () {
            if (editing) return;
            if (current === r && !audio.paused) { audio.pause(); return; }
            if (current !== r) {
              if (current) { resetRow(current); current.fill.style.width = '0'; }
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
        }
        if (editing) {
          var pick = el('button', 'edit-pick');
          pick.type = 'button';
          pick.innerHTML = icon('music');
          pick.appendChild(el('span', '', 'Chọn file nhạc'));
          pick.addEventListener('click', function () { pickFile('audio/*', 'demos/', p + '.link'); });
          dropLink(row, p + '.link');
          row.appendChild(urlField(p + '.link', 'File / link demo', 'demos/ten-file.mp3 hoặc link SoundCloud private / Google Drive', pick));
          row.appendChild(itemTools('demo.bai', i, 'demo'));
        }
        rows.appendChild(row);
      });
      de.appendChild(rows);
      if (editing) de.appendChild(addBtn('Thêm demo', function () { list('demo.bai').push({ ten: '[Tên demo]', ghiChu: '[Ghi chú]', link: '' }); }));
      de.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      if (/^https?:/.test(location.href)) de.appendChild(el('p', 'print-only muted small', 'Nghe demo tại: ' + location.href.split('#')[0].split('?')[0] + '#demo'));
      main.appendChild(de);
    }

    /* ----- Clip nhảy ----- */
    var dn = section('nhay', 'nhay', { isEmpty: function (c) { return !(c.clip || []).length; } });
    if (dn) {
      var gc = el('div', 'clips');
      list('nhay.clip').forEach(function (c, i) {
        var p = 'nhay.clip.' + i;
        var card = el('div', 'clip item');
        card.appendChild(videoBox(p + '.link', { tall: true, title: c.tieuDe, empty: editing ? 'Kéo thả hoặc dán link clip vào ô bên dưới' : 'Clip nhảy' }));
        card.appendChild(txt('div', 'clip__title', p + '.tieuDe', 'Tên clip'));
        if (editing) {
          var pick = el('button', 'edit-pick');
          pick.type = 'button';
          pick.innerHTML = icon('plus');
          pick.appendChild(el('span', '', 'Chọn file video'));
          pick.addEventListener('click', function () { pickFile('video/*', 'videos/', p + '.link'); });
          card.appendChild(urlField(p + '.link', 'Link clip', 'TikTok, Instagram Reels, YouTube Shorts, Google Drive…', pick));
          card.appendChild(itemTools('nhay.clip', i, 'clip'));
        }
        gc.appendChild(card);
      });
      dn.appendChild(gc);
      if (editing) dn.appendChild(addBtn('Thêm clip', function () { list('nhay.clip').push({ tieuDe: '[Tên clip]', link: '' }); }));
      main.appendChild(dn);
    }

    /* ----- Hình ảnh ----- */
    var ga = section('hinhAnh', 'hinh-anh', { isEmpty: function (c) { return !(c.anh || []).length; } });
    if (ga) {
      var g4 = el('div', 'grid-4');
      list('hinhAnh.anh').forEach(function (ph, i) {
        var p = 'hinhAnh.anh.' + i;
        var box = el('div', 'photo-item item');
        var ph1 = el('div', 'photo');
        ph1.appendChild(slot(p + '.file', ph.nhan || 'Ảnh'));
        if (!editing && ph.file) {
          var openBtn = el('button', 'photo__open');
          openBtn.type = 'button';
          openBtn.setAttribute('aria-label', 'Xem ảnh ' + (ph.nhan || '') + ' toàn màn hình');
          (function (src) { openBtn.addEventListener('click', function () { openLightbox(src); }); })(ph.file);
          ph1.appendChild(openBtn);
        }
        box.appendChild(ph1);
        if (editing) {
          box.appendChild(txt('div', 'photo__label', p + '.nhan', 'Nhãn ảnh'));
          box.appendChild(itemTools('hinhAnh.anh', i, 'ảnh'));
        }
        g4.appendChild(box);
      });
      ga.appendChild(g4);
      if (editing) ga.appendChild(addBtn('Thêm ảnh', function () { list('hinhAnh.anh').push({ file: '', nhan: 'Ảnh mới' }); }));
      main.appendChild(ga);
    }

    /* ----- Mạng xã hội ----- */
    var sx = section('mangXaHoi', 'mang-xa-hoi', { isEmpty: function (c) { return !(c.kenh || []).length; } });
    if (sx) {
      var gs = el('div', 'social');
      list('mangXaHoi.kenh').forEach(function (k, i) {
        var p = 'mangXaHoi.kenh.' + i;
        var card;
        if (!editing && k.url) { card = el('a', 'social__card item'); card.href = k.url; card.target = '_blank'; card.rel = 'noopener'; }
        else card = el('div', 'social__card item');
        var t = el('span', 'social__text');
        t.appendChild(txt('span', 'social__name', p + '.ten', 'Tên kênh'));
        var meta = el('span', 'social__meta');
        meta.appendChild(txt('span', '', p + '.taiKhoan', '@tài khoản'));
        meta.appendChild(document.createTextNode(' · '));
        meta.appendChild(txt('span', '', p + '.follower', 'số follower'));
        t.appendChild(meta);
        if (k.url) t.appendChild(el('span', 'print-only social__url', k.url));
        card.appendChild(t);
        if (editing) {
          card.appendChild(urlField(p + '.url', 'Link trang', 'https://...'));
          card.appendChild(itemTools('mangXaHoi.kenh', i, 'kênh'));
        } else card.insertAdjacentHTML('beforeend', '<span class="social__arrow no-print">' + icon('arrow') + '</span>');
        gs.appendChild(card);
      });
      sx.appendChild(gs);
      if (editing) sx.appendChild(addBtn('Thêm kênh', function () { list('mangXaHoi.kenh').push({ ten: 'Tên kênh', taiKhoan: '[@tài khoản]', follower: '[số follower]', url: '' }); }));
      main.appendChild(sx);
    }

    /* ----- Liên hệ ----- */
    var lh = section('lienHe', 'lien-he', { head: false });
    if (lh) {
      var L = DATA.lienHe;
      var box = el('div', 'contact');
      var ct = el('div', 'contact__text');
      ct.appendChild(txt('h2', 'h2', 'lienHe.tieuDe', 'Liên hệ'));
      var info = el('div', 'contact__lines');
      var l1 = el('p', 'lead');
      l1.appendChild(document.createTextNode('Email: '));
      if (!editing && L.email && /@/.test(L.email) && !/\[/.test(L.email)) {
        var am = el('a', '', L.email); am.href = 'mailto:' + L.email; l1.appendChild(am);
        l1.appendChild(copyBtn(L.email, 'email'));
      } else l1.appendChild(txt('span', 'accent', 'lienHe.email', 'email'));
      var l2 = el('p', 'lead');
      l2.appendChild(txt('span', '', 'lienHe.nhanDienThoai', 'Điện thoại'));
      l2.appendChild(document.createTextNode(': '));
      var tel = (L.dienThoai || '').replace(/[^\d+]/g, '');
      if (!editing && tel) { var at = el('a', '', L.dienThoai); at.href = 'tel:' + tel; l2.appendChild(at); l2.appendChild(copyBtn(L.dienThoai, 'số điện thoại')); }
      else l2.appendChild(txt('span', 'accent', 'lienHe.dienThoai', 'số điện thoại'));
      if (L.email || editing) info.appendChild(l1);
      if (L.dienThoai || editing) info.appendChild(l2);
      ct.appendChild(info);
      box.appendChild(ct);
      if (L.filePdf && !editing) {
        var pdf = el('a', 'btn btn--dark no-print', 'Tải hồ sơ PDF');
        pdf.href = L.filePdf; pdf.setAttribute('download', '');
        box.appendChild(pdf);
      }
      if (editing) box.appendChild(urlField('lienHe.filePdf', 'File PDF hồ sơ', 'vd ho-so.pdf (trống = ẩn nút tải)'));
      lh.appendChild(box);
      main.appendChild(lh);
    }

    buildMenu();
    fitMenu();
    reveal();
    window.scrollTo(0, y);
  }

  /* ---------- menu ---------- */
  var io = null;
  function buildMenu() {
    var nav = $('menu');
    nav.textContent = '';
    if (io) io.disconnect();
    var links = [];
    built.forEach(function (b) {
      var a = el('a', b.key === 'lienHe' ? 'noi-bat' : '', b.label);
      a.href = '#' + b.id;
      nav.appendChild(a);
      links.push({ a: a, sec: $(b.id) });
    });
    if (!('IntersectionObserver' in window) || !links.length) return;
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (l) { l.a.classList.toggle('is-active', l.sec === en.target); });
        var act = links.filter(function (l) { return l.sec === en.target; })[0];
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    links.forEach(function (l) { if (l.sec) io.observe(l.sec); });
  }
  // Menu nhiều mục mà không đủ chỗ trên một hàng thì tự gập vào nút "Menu"
  function fitMenu() {
    var bar = document.querySelector('.topbar');
    var nav = $('menu');
    bar.classList.remove('compact');
    if (window.innerWidth > 1100 && nav.scrollWidth > nav.clientWidth + 2) bar.classList.add('compact');
  }
  var fitT;
  window.addEventListener('resize', function () { clearTimeout(fitT); fitT = setTimeout(fitMenu, 120); });


  /* ---------- sao chép nhanh ---------- */
  function copyText(t) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t);
    var ta = el('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    ta.remove();
    return Promise.resolve();
  }
  function copyBtn(text, what) {
    var b = el('button', 'copy-btn no-print');
    b.type = 'button';
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
    b.appendChild(el('span', '', 'Sao chép'));
    b.setAttribute('aria-label', 'Sao chép ' + what);
    b.addEventListener('click', function () { copyText(text).then(function () { say('Đã sao chép ' + what + '.'); }); });
    return b;
  }

  /* ---------- hiện dần khi cuộn tới (tắt nếu máy bật giảm chuyển động) ---------- */
  var revealIO = null;
  function reveal() {
    if (revealIO) revealIO.disconnect();
    var secs = document.querySelectorAll('main > section');
    var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (editing || calm || !('IntersectionObserver' in window)) return;
    revealIO = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); revealIO.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    secs.forEach(function (sct, i) {
      if (i === 0) return;               // đầu trang hiện ngay
      var r = sct.getBoundingClientRect();
      if (r.top < innerHeight) return;   // đang thấy trên màn hình thì không ẩn
      sct.classList.add('reveal');
      revealIO.observe(sct);
    });
  }
  window.addEventListener('beforeprint', function () {
    document.querySelectorAll('.reveal').forEach(function (n) { n.classList.add('in'); });
  });

  /* ---------- xem ảnh toàn màn hình ---------- */
  var lb = el('div', 'lightbox no-print');
  lb.setAttribute('role', 'dialog');
  lb.setAttribute('aria-modal', 'true');
  lb.setAttribute('aria-label', 'Xem ảnh');
  lb.hidden = true;
  lb.innerHTML =
    '<img class="lightbox__img" alt="">' +
    '<button type="button" class="lightbox__btn lightbox__close" aria-label="Đóng"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>' +
    '<button type="button" class="lightbox__btn lightbox__prev" aria-label="Ảnh trước"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
    '<button type="button" class="lightbox__btn lightbox__next" aria-label="Ảnh sau"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
    '<p class="lightbox__count" aria-live="polite"></p>';
  document.body.appendChild(lb);
  var lbImg = lb.querySelector('.lightbox__img'), lbCount = lb.querySelector('.lightbox__count');
  var lbList = [], lbIdx = 0, lbBack = null;
  function lbShow() {
    var it = lbList[lbIdx];
    lbImg.src = preview[it.file] || it.file;
    lbImg.alt = it.nhan || '';
    lbCount.textContent = (lbIdx + 1) + ' / ' + lbList.length + (it.nhan ? ' · ' + it.nhan : '');
    var many = lbList.length > 1;
    lb.querySelector('.lightbox__prev').hidden = !many;
    lb.querySelector('.lightbox__next').hidden = !many;
  }
  function openLightbox(src) {
    lbList = ((DATA.hinhAnh || {}).anh || []).filter(function (a) { return a.file; });
    lbIdx = Math.max(0, lbList.map(function (a) { return a.file; }).indexOf(src));
    if (!lbList.length) return;
    lbBack = document.activeElement;
    lb.hidden = false;
    document.documentElement.classList.add('no-scroll');
    lbShow();
    lb.querySelector('.lightbox__close').focus();
  }
  function closeLightbox() {
    lb.hidden = true;
    document.documentElement.classList.remove('no-scroll');
    if (lbBack && lbBack.focus) lbBack.focus();
  }
  function lbStep(d) { lbIdx = (lbIdx + d + lbList.length) % lbList.length; lbShow(); }
  lb.addEventListener('click', function (e) {
    if (e.target.closest('.lightbox__close') || e.target === lb) return closeLightbox();
    if (e.target.closest('.lightbox__prev')) return lbStep(-1);
    if (e.target.closest('.lightbox__next')) return lbStep(1);
  });
  document.addEventListener('keydown', function (e) {
    if (lb.hidden) return;
    if (e.key === 'Escape') closeLightbox();
    else if (e.key === 'ArrowLeft') lbStep(-1);
    else if (e.key === 'ArrowRight') lbStep(1);
  });
  var tx = null;
  lb.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', function (e) {
    if (tx == null) return;
    var dx = e.changedTouches[0].clientX - tx; tx = null;
    if (Math.abs(dx) > 50 && lbList.length > 1) lbStep(dx < 0 ? 1 : -1);
  });

  /* ---------- nút Menu trên màn hình nhỏ ---------- */
  (function () {
    var btn = $('menu-btn'), nav = $('menu');
    function setOpen(on) {
      nav.classList.toggle('open', on);
      btn.setAttribute('aria-expanded', on ? 'true' : 'false');
    }
    btn.addEventListener('click', function () { setOpen(!nav.classList.contains('open')); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
    document.addEventListener('click', function (e) { if (!e.target.closest('.topbar')) setOpen(false); });
  })();

  /* ---------- chọn file (ảnh / nhạc / video) ---------- */
  var picker = document.createElement('input');
  picker.type = 'file'; picker.hidden = true;
  document.body.appendChild(picker);
  var pickTarget = null;
  function pickFile(accept, folder, path) {
    pickTarget = { folder: folder, path: path };
    picker.accept = accept; picker.value = ''; picker.click();
  }
  function kb(n) { return n > 1048576 ? (n / 1048576).toFixed(1) + 'MB' : Math.round(n / 1024) + 'KB'; }
  function saveBlob(blob, name) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; a.setAttribute('data-dl', '');
    document.body.appendChild(a); a.click(); a.remove();
  }
  // Ảnh lớn được thu về tối đa 1600px, JPEG ~82% → nhẹ hơn nhiều mà vẫn nét
  function compressImage(file, done) {
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      var max = 1600, w = img.naturalWidth, h = img.naturalHeight;
      if (file.size < 350 * 1024 && Math.max(w, h) <= max) { done(file, file.name, false); return; }
      var k = Math.min(1, max / Math.max(w, h));
      var c = document.createElement('canvas');
      c.width = Math.round(w * k); c.height = Math.round(h * k);
      var g = c.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      c.toBlob(function (blob) {
        if (!blob || blob.size >= file.size) { done(file, file.name, false); return; }
        var name = file.name.replace(/\.[^.]+$/, '').toLowerCase()
          .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd')
          .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.jpg';
        done(blob, name, true);
      }, 'image/jpeg', 0.82);
    };
    img.onerror = function () { done(file, file.name, false); };
    img.src = url;
  }
  // Tên file gọn: không dấu, không khoảng trắng/ngoặc, không trùng
  function slug(name) {
    return name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'file';
  }
  function usedPaths() {
    var out = {};
    (function walk(o) {
      if (o && typeof o === 'object') { for (var k in o) walk(o[k]); }
      else if (typeof o === 'string') out[o] = true;
    })(DATA);
    for (var k in pending) out[k] = true;
    return out;
  }
  function freshName(folder, original, ext) {
    var base = slug(original.replace(/\.[^.]+$/, ''));
    var used = usedPaths(), n = 1, rel = folder + base + '.' + ext;
    while (used[rel]) { n++; rel = folder + base + '-' + n + '.' + ext; }
    return rel;
  }
  function extOf(f, fallback) {
    var m = (f.name || '').match(/\.([a-z0-9]{2,5})$/i);
    return m ? m[1].toLowerCase() : fallback;
  }
  // Dùng chung cho chọn file và kéo thả file
  function useFile(f, t) {
    if (!f || !t) return;
    if (t.folder === 'images/') {
      compressImage(f, function (blob, name, shrunk) {
        var rel = freshName('images/', f.name, shrunk ? 'jpg' : extOf(f, 'jpg'));
        keepFile(rel, blob).then(function () {
          setPath(t.path, rel);
          setPath(t.path + 'Khung', undefined);
          changed();
          say((shrunk ? 'Đã nén ảnh ' + kb(f.size) + ' → ' + kb(blob.size) + '. ' : 'Đã gắn ảnh. ') +
            'Ảnh được giữ trên máy và sẽ lên web khi bạn bấm "Đăng lên web". Bấm "Căn khung" để chỉnh khung.', 8000);
        });
      });
      return;
    }
    var rel = freshName(t.folder, f.name, extOf(f, t.folder === 'demos/' ? 'mp3' : 'mp4'));
    keepFile(rel, f).then(function () {
      setPath(t.path, rel);
      changed();
      var warn = f.size > 90 * 1048576 ? ' File ' + kb(f.size) + ' quá lớn cho GitHub (tối đa ~100MB) – nên dùng link TikTok/YouTube/Drive.' : '';
      say('Đã gắn "' + f.name + '". File sẽ lên web khi bạn bấm "Đăng lên web".' + warn, 8000);
    });
  }
  picker.addEventListener('change', function () {
    useFile(picker.files && picker.files[0], pickTarget);
  });
  // Thả file trượt ra ngoài ô: không để trình duyệt mở file thay trang
  ['dragover', 'drop'].forEach(function (ev) {
    window.addEventListener(ev, function (e) {
      if (editing && e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') > -1) e.preventDefault();
    });
  });

  /* ---------- sự kiện khi đang sửa ---------- */
  document.addEventListener('input', function (e) {
    if (!editing) return;
    var n = e.target.closest && e.target.closest('[data-path]');
    if (!n || n.tagName === 'INPUT') return;
    var v = n.innerText.replace(/\n$/, '');
    setPath(n.getAttribute('data-path'), v);
    if (n.getAttribute('data-path') === 'tenNgheSi') $('logo').textContent = v;
    saveDraft();
  });
  document.addEventListener('click', function (e) {
    if (!editing) return;
    if (e.target.closest('.edit-ui, .tools, .edit-pick, input, [data-dl]')) return;
    var a = e.target.closest('a');
    if (a) e.preventDefault();
    var s = e.target.closest('[data-img-path]');
    if (s && s.classList.contains('adjusting')) return;
    if (s && !e.target.closest('[data-path]')) pickFile('image/*', 'images/', s.getAttribute('data-img-path'));
  }, true);
  document.addEventListener('keydown', function (e) {
    if (!editing) return;
    var s = e.target.closest && e.target.closest('[data-img-path]');
    if (s && e.target === s && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pickFile('image/*', 'images/', s.getAttribute('data-img-path')); }
  });
  function changed() { saveDraft(); render(); }

  /* ================= THANH CÔNG CỤ ================= */
  var TICON = {
    pdf: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m0 0l-5-5m5 5l5-5M5 21h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    edit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    save: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 11V8a4 4 0 018 0v3" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    undo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  var bar = el('div', 'tools no-print');
  bar.setAttribute('role', 'toolbar');
  bar.setAttribute('aria-label', 'Công cụ trang');
  function tool(ic, text, cls) {
    var b = el('button', 'tool ' + (cls || ''));
    b.type = 'button';
    b.innerHTML = TICON[ic];
    b.appendChild(el('span', '', text));
    b.title = text;
    b.setAttribute('aria-label', text);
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

  if (!locked || DATA.hienNutXuatPdf !== false) {
    tool('pdf', 'Xuất PDF', 'tool--main').addEventListener('click', function () {
      if (editing) { editing = false; render(); syncTools(); }
      document.querySelectorAll('.reveal').forEach(function (n) { n.classList.add('in'); });
      setTimeout(function () { window.print(); }, 50);
    });
  }

  var BACKUP_KEY = DRAFT_KEY + '-du-phong';
  var btnEdit, btnSave, btnReset, btnRestore;
  function hasBackup() { try { return !!localStorage.getItem(BACKUP_KEY); } catch (e) { return false; } }
  function syncTools() {
    if (!btnEdit) return;
    btnEdit.querySelector('span').textContent = editing ? 'Xong' : 'Sửa trực tiếp';
    btnEdit.title = editing ? 'Xong' : 'Sửa trực tiếp';
    btnEdit.setAttribute('aria-label', btnEdit.title);
    btnEdit.classList.toggle('is-on', editing);
    var np = referencedPending().length;
    btnSave.querySelector('span').textContent = 'Đăng lên web' + (np ? ' (' + np + ' file mới)' : '');
    btnSave.title = btnSave.querySelector('span').textContent;
    btnSave.setAttribute('aria-label', btnSave.title);
    btnReset.hidden = !usingDraft;
    btnRestore.hidden = usingDraft || !hasBackup();
  }
  function contentText(data, note) {
    return '/* NỘI DUNG TRANG – ' + note + '\n' +
      '   Dán đè toàn bộ file content.js trên GitHub bằng nội dung này. Hướng dẫn: HUONG-DAN.md */\n\n' +
      'window.SITE = ' + JSON.stringify(data, null, 2) + ';\n';
  }

  /* Bảng xuất nội dung: sao chép (khuyên dùng) hoặc tải file. Không xoá bản nháp. */
  var panel = el('div', 'export no-print');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-labelledby', 'export-title');
  panel.hidden = true;
  panel.innerHTML =
    '<div class="export__box">' +
    '<h2 class="export__title" id="export-title"></h2>' +
    '<ol class="export__steps">' +
    '<li>Bấm <b>Sao chép nội dung</b>.</li>' +
    '<li>Vào repo trên GitHub → bấm file <b>content.js</b> → bấm biểu tượng <b>bút chì</b> (Edit).</li>' +
    '<li>Bấm vào khung chữ, <b>Ctrl + A</b> để chọn hết, rồi <b>Ctrl + V</b> để dán đè.</li>' +
    '<li>Bấm <b>Commit changes</b>. Khoảng 1–2 phút sau web cập nhật.</li>' +
    '</ol>' +
    '<p class="export__note"></p>' +
    '<textarea class="export__text" readonly aria-label="Nội dung content.js"></textarea>' +
    '<div class="export__btns">' +
    '<button type="button" class="tool tool--main" data-act="copy"><span>Sao chép nội dung</span></button>' +
    '<button type="button" class="tool" data-act="file"><span>Tải file content.js</span></button>' +
    '<button type="button" class="tool" data-act="media"><span>Tải các file mới</span></button>' +
    '<button type="button" class="tool" data-act="close"><span>Đóng</span></button>' +
    '</div></div>';
  document.body.appendChild(panel);
  var pText = panel.querySelector('.export__text');
  var pTitle = panel.querySelector('.export__title');
  var pNote = panel.querySelector('.export__note');
  function openExport(title, text, note) {
    pTitle.textContent = title;
    pText.value = text;
    pNote.textContent = note || '';
    panel.hidden = false;
    panel.querySelector('[data-act="copy"]').focus();
  }
  function closeExport() { panel.hidden = true; }
  panel.addEventListener('click', function (e) {
    if (e.target === panel) return closeExport();
    var b = e.target.closest('[data-act]');
    if (!b) return;
    var act = b.getAttribute('data-act');
    if (act === 'close') return closeExport();
    if (act === 'copy') {
      var done = function () { say('Đã sao chép. Giờ vào GitHub dán đè vào content.js nhé.', 6000); };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(pText.value).then(done, function () { pText.select(); document.execCommand('copy'); done(); });
      } else { pText.focus(); pText.select(); document.execCommand('copy'); done(); }
    }
    if (act === 'media') {
      var list = referencedPending();
      if (!list.length) { say('Không có file mới nào cần upload.'); return; }
      list.forEach(function (k, i) { setTimeout(function () { saveBlob(pending[k].blob, k.split('/').pop()); }, i * 400); });
      say('Đang tải ' + list.length + ' file. Upload chúng vào đúng thư mục: ' + list.join(', '), 10000);
      return;
    }
    if (act === 'file') {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([pText.value], { type: 'text/plain' }));
      a.download = 'content.js';
      a.setAttribute('data-dl', '');
      document.body.appendChild(a); a.click(); a.remove();
      say('Nếu máy cảnh báo file .js, cứ chọn Giữ lại (Keep) – đây là file chữ bạn vừa sửa. Hoặc dùng nút Sao chép cho nhanh.', 8000);
    }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) closeExport(); });

  /* ================= ĐĂNG LÊN WEB (GitHub) ================= */
  function guessRepo() {
    var m = location.hostname.match(/^([^.]+)\.github\.io$/i);
    if (!m) return { owner: '', repo: '' };
    var seg = location.pathname.split('/').filter(Boolean)[0];
    if (seg && /\.html?$/i.test(seg)) seg = '';
    return { owner: m[1], repo: seg || (m[1] + '.github.io') };
  }
  var GH_KEY = 'gh-dang-web:' + location.host + SITE_PATH;
  function ghCfg() { try { return JSON.parse(localStorage.getItem(GH_KEY)) || {}; } catch (e) { return {}; } }
  function ghSave(c) { try { localStorage.setItem(GH_KEY, JSON.stringify(c)); } catch (e) {} }

  function referencedPending() {
    var used = usedPaths(), out = [];
    for (var k in pending) if (!pending[k].uploaded && used[k] && DATA_REFS()[k]) out.push(k);
    return out;
  }
  function DATA_REFS() {
    var out = {};
    (function walk(o) {
      if (o && typeof o === 'object') { for (var k in o) walk(o[k]); }
      else if (typeof o === 'string' && /^(images|demos|videos)\//.test(o)) out[o] = true;
    })(DATA);
    return out;
  }
  function missingOnWeb() {
    var refs = Object.keys(DATA_REFS()).filter(function (k) { return !(pending[k] && !pending[k].uploaded); });
    return Promise.all(refs.map(function (k) { return fileOnWeb(k).then(function (ok) { return ok ? null : k; }); }))
      .then(function (r) { return r.filter(Boolean); });
  }
  function b64Text(str) { return btoa(unescape(encodeURIComponent(str))); }
  function b64Blob(blob) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onload = function () { res(String(fr.result).split(',')[1]); };
      fr.onerror = function () { rej(fr.error); };
      fr.readAsDataURL(blob);
    });
  }
  function gh(token, method, url, body) {
    var h = { 'Authorization': 'Bearer ' + token, 'Accept': 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
    if (body) h['Content-Type'] = 'application/json';
    return fetch('https://api.github.com' + url, { method: method, headers: h, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) {
        if (r.ok) return r.status === 204 ? null : r.json();
        return r.json().catch(function () { return {}; }).then(function (j) {
          var e = new Error(j.message || ('HTTP ' + r.status)); e.status = r.status; throw e;
        });
      });
  }
  async function publishToGitHub(lock, progress) {
    var c = ghCfg();
    if (!c.token || !c.owner || !c.repo) throw Object.assign(new Error('thiếu cài đặt'), { status: 'setup' });
    var base = '/repos/' + encodeURIComponent(c.owner) + '/' + encodeURIComponent(c.repo);
    progress('Đang kết nối GitHub…');
    var info = await gh(c.token, 'GET', base);
    var branch = info.default_branch || 'main';
    var ref = await gh(c.token, 'GET', base + '/git/ref/heads/' + encodeURIComponent(branch));
    var head = await gh(c.token, 'GET', base + '/git/commits/' + ref.object.sha);
    var out = clone(DATA); out.khoaChinhSua = !!lock;
    var files = [{ path: 'content.js', text: contentText(out, lock ? 'bản đã khoá chỉnh sửa' : 'bản đang sửa') }];
    referencedPending().forEach(function (k) { files.push({ path: k, blob: pending[k].blob }); });
    var tree = [];
    for (var i = 0; i < files.length; i++) {
      progress('Đang tải lên ' + (i + 1) + '/' + files.length + ': ' + files[i].path);
      var content = files[i].text != null ? b64Text(files[i].text) : await b64Blob(files[i].blob);
      var blob = await gh(c.token, 'POST', base + '/git/blobs', { content: content, encoding: 'base64' });
      tree.push({ path: files[i].path, mode: '100644', type: 'blob', sha: blob.sha });
    }
    progress('Đang lưu thay đổi…');
    var t = await gh(c.token, 'POST', base + '/git/trees', { base_tree: head.tree.sha, tree: tree });
    var cm = await gh(c.token, 'POST', base + '/git/commits', {
      message: 'Cập nhật web' + (files.length > 1 ? ' + ' + (files.length - 1) + ' file' : '') + (lock ? ' (khoá chỉnh sửa)' : ''),
      tree: t.sha, parents: [ref.object.sha]
    });
    await gh(c.token, 'PATCH', base + '/git/refs/heads/' + encodeURIComponent(branch), { sha: cm.sha });
    // Đánh dấu đã đăng – vẫn giữ file trên máy cho tới khi web thật đã có (kiểm tra ở lần mở sau)
    for (var j = 1; j < files.length; j++) {
      pending[files[j].path].uploaded = true;
      try { await store.put(files[j].path, pending[files[j].path]); } catch (e) {}
    }
    return { files: files.length, branch: branch, url: 'https://' + c.owner + '.github.io/' + (/\.github\.io$/i.test(c.repo) ? '' : c.repo + '/') };
  }
  function ghErrorText(e) {
    if (e.status === 'setup') return 'Chưa cài mã GitHub.';
    if (e.status === 401) return 'Mã GitHub sai hoặc đã hết hạn. Bấm "Đổi mã GitHub" để nhập mã mới.';
    if (e.status === 403 || e.status === 404) return 'Mã chưa có quyền ghi vào repo này, hoặc tên tài khoản/repo chưa đúng. Kiểm tra lại ở "Đổi mã GitHub" (mã cần quyền Contents: Read and write cho repo này).';
    if (e.status === 422 || e.status === 409) return 'GitHub vừa có thay đổi khác cùng lúc. Bấm Đăng lại lần nữa.';
    if (e instanceof TypeError) return 'Không kết nối được GitHub – kiểm tra mạng rồi thử lại.';
    return 'Lỗi: ' + (e.message || e);
  }

  var pub = el('div', 'export no-print');
  pub.setAttribute('role', 'dialog');
  pub.setAttribute('aria-modal', 'true');
  pub.setAttribute('aria-labelledby', 'pub-title');
  pub.hidden = true;
  pub.innerHTML =
    '<div class="export__box">' +
    '<h2 class="export__title" id="pub-title">Đăng lên web</h2>' +
    '<div class="pub-setup">' +
    '<p class="pub-text">Lần đầu cần một <b>mã GitHub</b> để trang được phép tự đưa nội dung và ảnh lên. Mã chỉ lưu trên trình duyệt của máy này, không nằm trong web.</p>' +
    '<ol class="export__steps">' +
    '<li>Mở <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">trang tạo mã GitHub</a> (đăng nhập nếu cần).</li>' +
    '<li><b>Token name</b>: gõ tên bất kỳ, vd <i>dang-web</i>. <b>Expiration</b>: chọn thời hạn (vd 1 năm).</li>' +
    '<li><b>Repository access</b>: chọn <i>Only select repositories</i> → chọn repo web của bạn.</li>' +
    '<li><b>Permissions</b> → <b>Repository permissions</b> → <b>Contents</b>: chọn <i>Read and write</i>.</li>' +
    '<li>Bấm <b>Generate token</b>, sao chép mã (bắt đầu bằng <i>github_pat_</i>) và dán vào ô dưới.</li>' +
    '</ol>' +
    '<label class="pub-field"><span>Mã GitHub</span><input type="password" autocomplete="off" spellcheck="false" data-k="token" placeholder="github_pat_…"></label>' +
    '<div class="pub-row">' +
    '<label class="pub-field"><span>Tài khoản GitHub</span><input type="text" spellcheck="false" data-k="owner"></label>' +
    '<label class="pub-field"><span>Tên repo</span><input type="text" spellcheck="false" data-k="repo"></label>' +
    '</div>' +
    '<div class="export__btns"><button type="button" class="tool tool--main" data-p="save"><span>Lưu mã</span></button>' +
    '<button type="button" class="tool" data-p="close"><span>Đóng</span></button></div>' +
    '</div>' +
    '<div class="pub-main">' +
    '<p class="pub-text pub-summary"></p>' +
    '<div class="pub-warn" hidden></div>' +
    '<label class="pub-check"><input type="checkbox" data-k="lock"><span><b>Khoá chỉnh sửa</b> – người xem chỉ thấy nút Xuất PDF (sửa tiếp bằng link có <i>?mo-khoa</i>)</span></label>' +
    '<p class="pub-status" role="status" aria-live="polite"></p>' +
    '<div class="export__btns">' +
    '<button type="button" class="tool tool--main" data-p="go"><span>Đăng lên web</span></button>' +
    '<button type="button" class="tool" data-p="old"><span>Cách cũ: sao chép</span></button>' +
    '<button type="button" class="tool" data-p="setup"><span>Đổi mã GitHub</span></button>' +
    '<button type="button" class="tool" data-p="close"><span>Đóng</span></button>' +
    '</div></div></div>';
  document.body.appendChild(pub);
  var pubSetup = pub.querySelector('.pub-setup'), pubMain = pub.querySelector('.pub-main');
  var pubStatus = pub.querySelector('.pub-status'), pubWarn = pub.querySelector('.pub-warn');
  var pubLock = pub.querySelector('[data-k="lock"]'), pubGo = pub.querySelector('[data-p="go"]');
  var busy = false;
  function showSetup(on) {
    var c = ghCfg(), g = guessRepo();
    pub.querySelector('[data-k="token"]').value = c.token || '';
    pub.querySelector('[data-k="owner"]').value = c.owner || g.owner;
    pub.querySelector('[data-k="repo"]').value = c.repo || g.repo;
    pubSetup.hidden = !on; pubMain.hidden = on;
  }
  function openPublish() {
    if (editing) { editing = false; render(); syncTools(); }
    var c = ghCfg();
    pub.hidden = false;
    pubStatus.textContent = ''; pubStatus.className = 'pub-status';
    if (!c.token) { showSetup(true); pub.querySelector('[data-k="token"]').focus(); return; }
    showSetup(false);
    pubLock.checked = !!(BASE.khoaChinhSua || unlock);
    var n = referencedPending();
    pub.querySelector('.pub-summary').textContent = 'Sẽ đăng: toàn bộ nội dung' + (n.length ? ' + ' + n.length + ' file mới (' + n.map(function (k) { return k.split('/').pop(); }).join(', ') + ')' : '') + ' lên repo ' + c.owner + '/' + c.repo + '.';
    pubWarn.hidden = true;
    missingOnWeb().then(function (miss) {
      if (!miss.length || pub.hidden) return;
      pubWarn.hidden = false;
      pubWarn.textContent = '';
      pubWarn.appendChild(el('b', '', 'Còn ' + miss.length + ' file chưa có trên web và không có trên máy này: '));
      pubWarn.appendChild(document.createTextNode(miss.map(function (k) { return k.split('/').pop(); }).join(', ') + '. '));
      pubWarn.appendChild(document.createTextNode('Bật Sửa trực tiếp và kéo thả lại ảnh vào các ô đó, rồi Đăng – hoặc vẫn đăng phần còn lại ngay bây giờ.'));
    });
    pubGo.focus();
  }
  function closePublish() { if (!busy) pub.hidden = true; }
  pub.addEventListener('click', async function (e) {
    if (e.target === pub) return closePublish();
    var b = e.target.closest('[data-p]');
    if (!b || busy) return;
    var act = b.getAttribute('data-p');
    if (act === 'close') return closePublish();
    if (act === 'setup') return showSetup(true);
    if (act === 'old') {
      pub.hidden = true;
      var lockOld = pubLock.checked;
      var out = clone(DATA); out.khoaChinhSua = lockOld;
      return openExport(lockOld ? 'Khoá chỉnh sửa (cách cũ)' : 'Lưu bản sửa (cách cũ)', contentText(out, lockOld ? 'bản đã khoá chỉnh sửa' : 'bản đang sửa'),
        referencedPending().length ? 'Cách này cần upload thêm các file mới bằng tay: bấm "Tải các file mới" rồi đưa vào đúng thư mục trên GitHub.' : 'Bản nháp vẫn được giữ trên máy này.');
    }
    if (act === 'save') {
      var c = {
        token: pub.querySelector('[data-k="token"]').value.trim(),
        owner: pub.querySelector('[data-k="owner"]').value.trim(),
        repo: pub.querySelector('[data-k="repo"]').value.trim().replace(/\/+$/, '')
      };
      if (!c.token || !c.owner || !c.repo) { say('Điền đủ mã, tài khoản và tên repo nhé.'); return; }
      ghSave(c);
      return openPublish();
    }
    if (act === 'go') {
      busy = true; pubGo.disabled = true;
      pubStatus.className = 'pub-status';
      try {
        var r = await publishToGitHub(pubLock.checked, function (m) { pubStatus.textContent = m; });
        if (pubLock.checked) BASE.khoaChinhSua = true;
        pubStatus.className = 'pub-status is-ok';
        pubStatus.textContent = 'Đã đăng xong ' + r.files + ' file! Khoảng 1–2 phút nữa web cập nhật. Mở cửa sổ ẩn danh để xem giống người khác thấy.';
        syncTools();
        say('Đã đăng lên web.', 5000);
      } catch (err) {
        pubStatus.className = 'pub-status is-err';
        pubStatus.textContent = ghErrorText(err) + ' Không có gì bị thay đổi, bản nháp vẫn còn.';
        if (err.status === 'setup') showSetup(true);
      } finally { busy = false; pubGo.disabled = false; }
    }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !pub.hidden) closePublish(); });

  if (!locked) {
    btnEdit = tool('edit', 'Sửa trực tiếp');
    btnSave = tool('save', 'Đăng lên web');
    btnReset = tool('undo', 'Bỏ bản nháp');
    btnRestore = tool('undo', 'Khôi phục bản nháp');

    btnEdit.addEventListener('click', function () {
      editing = !editing;
      if (editing) usingDraft = true;
      render(); syncTools();
      if (editing) say('Bấm vào chữ để sửa · kéo thả ảnh vào ô · dán/kéo link vào ô Link · nút + để thêm, × để xoá, ↑ để đưa lên trước. Bản sửa và ảnh tự lưu trên máy này.', 8000);
    });
    btnSave.addEventListener('click', openPublish);
    var resetArmed = null;
    btnReset.addEventListener('click', function () {
      if (!resetArmed) {
        btnReset.querySelector('span').textContent = 'Bấm lần nữa để bỏ';
        btnReset.classList.add('is-warn');
        resetArmed = setTimeout(function () { resetArmed = null; btnReset.querySelector('span').textContent = 'Bỏ bản nháp'; btnReset.classList.remove('is-warn'); }, 3500);
        return;
      }
      clearTimeout(resetArmed); resetArmed = null;
      btnReset.querySelector('span').textContent = 'Bỏ bản nháp'; btnReset.classList.remove('is-warn');
      try { localStorage.setItem(BACKUP_KEY, JSON.stringify(DATA)); localStorage.removeItem(DRAFT_KEY); } catch (e) {}
      DATA = withDefaults(clone(BASE)); usingDraft = false; editing = false;
      render(); syncTools();
      say('Đã bỏ bản nháp. Lỡ tay thì bấm "Khôi phục bản nháp" để lấy lại.', 6000);
    });
    btnRestore.addEventListener('click', function () {
      try {
        var b = localStorage.getItem(BACKUP_KEY);
        if (b) { DATA = JSON.parse(b); localStorage.setItem(DRAFT_KEY, b); usingDraft = true; }
      } catch (e) {}
      render(); syncTools();
      say('Đã khôi phục bản nháp trước đó.');
    });
    syncTools();
    if (usingDraft) say('Đang hiện bản nháp bạn sửa trên máy này. Bấm "Đăng lên web" để đưa lên.', 6000);
  }
  if (bar.children.length) document.body.appendChild(bar);

  render();

  if (!locked) store.all().then(function (all) {
    var keys = Object.keys(all);
    if (!keys.length) return;
    keys.forEach(function (k) {
      if (!all[k] || !all[k].blob) return;
      pending[k] = all[k];
      preview[k] = URL.createObjectURL(all[k].blob);
    });
    render(); syncTools();
    // File đã đăng: chỉ xoá bản giữ trên máy khi web thật đã có file đó
    keys.forEach(function (k) {
      if (pending[k] && pending[k].uploaded) fileOnWeb(k).then(function (ok) {
        if (ok) store.del(k).then(function () { delete pending[k]; syncTools(); });
      });
    });
  }).catch(function () {});
})();
