/* Dựng trang từ content.js + chế độ sửa trực tiếp (thêm / xoá / dán link)
   + Xuất PDF + Khoá. Không cần sửa file này. */
(function () {
  'use strict';
  var BASE = window.SITE || {};
  var DRAFT_KEY = 'neenee-ban-nhap-v2';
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

  var editing = false;
  var preview = {};               // "images/x.jpg" -> blob: URL để xem trước file vừa chọn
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
      e.preventDefault(); node.classList.remove('drag-over');
      var t = e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain');
      if (t) { setPath(path, t.split('\n')[0].trim()); changed(); }
    });
  }

  /* ---------- ảnh ---------- */
  function slot(path, label) {
    var src = get(path) || '';
    var box = el('div', 'slot');
    box.setAttribute('data-label', label || '');
    if (editing) { box.setAttribute('data-img-path', path); box.tabIndex = 0; box.title = 'Bấm để chọn ảnh'; }
    if (!src) { box.appendChild(el('span', 'slot__label', label)); return box; }
    var img = new Image();
    img.alt = label || '';
    img.loading = 'lazy';
    img.onerror = function () {
      box.classList.remove('has-img'); img.remove();
      box.appendChild(el('span', 'slot__label', label + (editing ? ' (chưa thấy file ' + src + ' – nhớ chép vào thư mục images/)' : '')));
    };
    img.src = preview[src] || src;
    box.classList.add('has-img');
    box.appendChild(img);
    return box;
  }

  /* ---------- nhận diện link video / nhạc ---------- */
  function parseVideo(link) {
    if (!link) return null;
    link = link.trim();
    var m;
    if (/^[\w-]{11}$/.test(link)) return { kind: 'iframe', src: 'https://www.youtube-nocookie.com/embed/' + link + '?rel=0', tall: false, name: 'YouTube' };
    if ((m = link.match(/youtube\.com\/shorts\/([\w-]{11})/))) return { kind: 'iframe', src: 'https://www.youtube-nocookie.com/embed/' + m[1] + '?rel=0', tall: true, name: 'YouTube' };
    if ((m = link.match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/live\/)([\w-]{11})/))) return { kind: 'iframe', src: 'https://www.youtube-nocookie.com/embed/' + m[1] + '?rel=0', tall: false, name: 'YouTube' };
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
      var f = document.createElement('iframe');
      f.src = v.src;
      f.title = opts.title || 'Video';
      f.loading = 'lazy';
      f.allow = 'accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen';
      f.allowFullscreen = true;
      box.appendChild(f);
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
  audio.addEventListener('play', function () { if (current) { current.btn.innerHTML = icon('pause'); current.btn.setAttribute('aria-label', 'Tạm dừng ' + current.name); } });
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
          var f = document.createElement('iframe');
          f.className = 'sc'; f.loading = 'lazy'; f.title = b.ten || 'Demo'; f.allow = 'autoplay';
          f.src = sc ? 'https://w.soundcloud.com/player/?url=' + encodeURIComponent(link) +
            '&color=%238e5a70&auto_play=false&hide_related=true&show_comments=false&show_user=false&show_reposts=false&show_teaser=false&download=false&sharing=false&buying=false'
            : 'https://drive.google.com/file/d/' + gd[1] + '/preview';
          if (gd) f.classList.add('sc--drive');
          row.appendChild(f);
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
      } else l1.appendChild(txt('span', 'accent', 'lienHe.email', 'email'));
      var l2 = el('p', 'lead');
      l2.appendChild(txt('span', '', 'lienHe.nhanDienThoai', 'Điện thoại'));
      l2.appendChild(document.createTextNode(': '));
      var tel = (L.dienThoai || '').replace(/[^\d+]/g, '');
      if (!editing && tel) { var at = el('a', '', L.dienThoai); at.href = 'tel:' + tel; l2.appendChild(at); }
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
      if (editing) box.appendChild(urlField('lienHe.filePdf', 'File PDF hồ sơ', 'vd ho-so-NEENEE.pdf (trống = ẩn nút tải)'));
      lh.appendChild(box);
      main.appendChild(lh);
    }

    buildMenu();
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
        if (act && window.innerWidth < 640) nav.scrollTo({ left: act.a.offsetLeft - 20, behavior: 'smooth' });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    links.forEach(function (l) { if (l.sec) io.observe(l.sec); });
  }

  /* ---------- chọn file (ảnh / nhạc / video) ---------- */
  var picker = document.createElement('input');
  picker.type = 'file'; picker.hidden = true;
  document.body.appendChild(picker);
  var pickTarget = null;
  function pickFile(accept, folder, path) {
    pickTarget = { folder: folder, path: path };
    picker.accept = accept; picker.value = ''; picker.click();
  }
  picker.addEventListener('change', function () {
    var f = picker.files && picker.files[0];
    if (!f || !pickTarget) return;
    var rel = pickTarget.folder + f.name;
    preview[rel] = URL.createObjectURL(f);
    setPath(pickTarget.path, rel);
    changed();
    say('Đã gắn "' + f.name + '". Nhớ chép file này vào thư mục ' + pickTarget.folder + ' của web khi upload.', 7000);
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
      setTimeout(function () { window.print(); }, 50);
    });
  }

  var btnEdit, btnSave, btnReset, btnLock;
  function syncTools() {
    if (!btnEdit) return;
    btnEdit.querySelector('span').textContent = editing ? 'Xong' : 'Sửa trực tiếp';
    btnEdit.classList.toggle('is-on', editing);
    btnSave.hidden = !editing && !usingDraft;
    btnReset.hidden = !usingDraft;
  }
  function downloadContent(data) {
    var out = '/* NỘI DUNG TRANG – xuất từ nút "Lưu bản sửa".\n' +
      '   Thay file content.js cũ bằng file này rồi upload lên. Hướng dẫn: HUONG-DAN.md */\n\n' +
      'window.SITE = ' + JSON.stringify(data, null, 2) + ';\n';
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([out], { type: 'text/javascript' }));
    a.download = 'content.js';
    a.setAttribute('data-dl', '');
    document.body.appendChild(a); a.click(); a.remove();
  }

  if (!locked) {
    btnEdit = tool('edit', 'Sửa trực tiếp');
    btnSave = tool('save', 'Lưu bản sửa');
    btnReset = tool('undo', 'Bỏ bản nháp');
    btnLock = tool('lock', 'Khoá chỉnh sửa');

    btnEdit.addEventListener('click', function () {
      editing = !editing;
      if (editing) usingDraft = true;
      render(); syncTools();
      if (editing) say('Bấm vào chữ để sửa · bấm ô ảnh để đổi ảnh · dán/kéo link vào ô Link · nút + để thêm, × để xoá, ↑ để đưa lên trước. Bản sửa tự lưu nháp trên máy này.', 8000);
    });
    btnSave.addEventListener('click', function () {
      downloadContent(DATA);
      say('Đã tải content.js mới. Thay file cũ bằng file này (đúng tên content.js) rồi upload lên.', 7000);
    });
    btnReset.addEventListener('click', function () {
      try { localStorage.removeItem(DRAFT_KEY); } catch (e) {}
      DATA = clone(BASE); usingDraft = false; editing = false;
      render(); syncTools();
      say('Đã bỏ bản nháp, trang quay về đúng nội dung trong content.js.');
    });
    btnLock.addEventListener('click', function () {
      editing = false;
      var out = clone(DATA); out.khoaChinhSua = true;
      downloadContent(out);
      try { localStorage.removeItem(DRAFT_KEY); } catch (e) {}
      [btnEdit, btnSave, btnReset, btnLock].forEach(function (b) { b.remove(); });
      btnEdit = null;
      render();
      say('Đã tải content.js bản khoá. Upload file này lên thì người xem chỉ còn nút Xuất PDF. Muốn sửa lại: thêm ?mo-khoa vào cuối link.', 9000);
    });
    syncTools();
    if (usingDraft) say('Đang hiện bản nháp bạn sửa trên máy này. Bấm "Lưu bản sửa" để tải content.js mới.', 6000);
  }
  if (bar.children.length) document.body.appendChild(bar);

  render();
})();
