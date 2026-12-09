/* MforMathodology · MforMathodology · Pakistan Studies: shared behaviour (standalone copy of the course engine, own storage key) */
(function () {
  'use strict';
  var KEY = 'mfm.pak.v1';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  var S = (function () {
    try { var o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o && o.v === 1) return o; } catch (e) { /* storage blocked */ }
    return { v: 1, ch: {}, mode: 'story' };
  })();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } }
  function chData(n) { S.ch[n] = S.ch[n] || { visited: false, best: 0, last: 0, attempts: 0 }; return S.ch[n]; }
  function chPct(n) { var c = S.ch[n]; if (!c) return 0; return Math.round((c.visited ? 10 : 0) + c.best * 0.9); }

  /* ---------- header / nav / mode ---------- */
  function initChrome() {
    var mb = $('.menubtn'), nav = $('.nav');
    if (mb && nav) mb.addEventListener('click', function () { var o = nav.classList.toggle('open'); mb.setAttribute('aria-expanded', String(o)); });
    document.body.setAttribute('data-mode', S.mode || 'story');
    var m = $('#modebtn');
    if (m) {
      var paint = function () { var ex = document.body.getAttribute('data-mode') === 'exam'; m.setAttribute('aria-pressed', String(ex)); m.textContent = ex ? 'امتحانی موڈ: آن' : 'کہانی موڈ'; };
      paint();
      m.addEventListener('click', function () { var ex = document.body.getAttribute('data-mode') === 'exam'; S.mode = ex ? 'story' : 'exam'; document.body.setAttribute('data-mode', S.mode); save(); paint(); });
    }
    $$('[data-setmode]').forEach(function (b) {
      b.addEventListener('click', function () { S.mode = b.getAttribute('data-setmode'); document.body.setAttribute('data-mode', S.mode); save(); if (m) { m.setAttribute('aria-pressed', String(S.mode === 'exam')); m.textContent = S.mode === 'exam' ? 'امتحانی موڈ: آن' : 'کہانی موڈ'; } b.textContent = S.mode === 'exam' ? 'امتحانی موڈ آن ہے' : 'کہانی موڈ آن ہے'; });
    });
    var nv = $('.nav');
    if (nv && m) {
      var tot = 0; for (var i = 2; i <= 2; i++) tot += chPct(i);
      var pill = document.createElement('span'); pill.className = 'mypro'; pill.id = 'mypro';
      pill.title = 'اس ڈیوائس پر محفوظ آپ کی پیش رفت';
      pill.textContent = 'کورس ' + Math.round(tot) + '%';
      nv.insertBefore(pill, m);
    }
    var sb = $('.scrollbar');
    if (sb) {
      var upd = function () { var h = document.documentElement; var max = h.scrollHeight - h.clientHeight; sb.style.width = (max > 0 ? Math.min(100, h.scrollTop / max * 100) : 0) + '%'; };
      window.addEventListener('scroll', upd, { passive: true }); upd();
    }
  }

  /* ---------- keyboard access for wide tables ---------- */
  function initTables() {
    var set = function () {
      $$('.tbl').forEach(function (t) {
        if (t.scrollWidth > t.clientWidth + 1) { t.setAttribute('tabindex', '0'); t.setAttribute('role', 'region'); t.setAttribute('aria-label', 'Table, scrolls sideways'); }
        else { t.removeAttribute('tabindex'); t.removeAttribute('role'); t.removeAttribute('aria-label'); }
      });
    };
    set(); window.addEventListener('resize', set);
  }

  /* ---------- toc highlight ---------- */
  function initToc() {
    var links = $$('.toc a'); if (!links.length || !('IntersectionObserver' in window)) return;
    var map = {}; links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { links.forEach(function (l) { l.classList.remove('on'); }); var a = map[e.target.id]; if (a) { a.classList.add('on'); var bx = a.parentNode; if (bx.scrollWidth > bx.clientWidth + 4 && getComputedStyle(bx).display === 'flex') bx.scrollTo({ left: a.offsetLeft - 16, behavior: 'smooth' }); } } });
    }, { rootMargin: '-20% 0px -70% 0px' });
    Object.keys(map).forEach(function (id) { var el = document.getElementById(id); if (el) io.observe(el); });
  }

  /* ---------- small widgets ---------- */
  function initWidgets() {
    document.addEventListener('click', function (e) {
      var r = e.target.closest('.think .reveal');
      if (r) { var box = r.closest('.think'); var open = box.classList.toggle('open'); r.textContent = open ? 'جواب چھپائیں' : 'جواب دیکھیں'; r.setAttribute('aria-expanded', String(open)); }
      var f = e.target.closest('.flip');
      if (f) f.setAttribute('aria-pressed', String(f.getAttribute('aria-pressed') !== 'true'));
    });
    $$('[data-tabs]').forEach(function (box) {
      var tabs = $$('[role=tab]', box), panels = $$('[role=tabpanel]', box);
      function pick(id) {
        tabs.forEach(function (t) { t.setAttribute('aria-selected', String(t.dataset.tab === id)); });
        panels.forEach(function (p) { p.hidden = p.dataset.panel !== id; });
        box.dispatchEvent(new CustomEvent('tabchange', { detail: id }));
      }
      tabs.forEach(function (t) { t.addEventListener('click', function () { pick(t.dataset.tab); }); });
      if (tabs[0]) pick(tabs[0].dataset.tab);
    });
  }

  /* ---------- mini one-at-a-time quiz (instant feedback) ---------- */
  function mini(host, items, opts) {
    opts = opts || {};
    var i = 0, correct = 0;
    function draw() {
      if (i >= items.length) {
        host.innerHTML = '<div class="out"><b>اسکور: ' + correct + ' / ' + items.length + '</b><p style="margin:.3rem 0 .6rem">' + esc(opts.done || 'شاباش!') + '</p><button type="button" class="btn sm line" data-again>دوبارہ کوشش کریں</button></div>';
        $('[data-again]', host).addEventListener('click', function () { i = 0; correct = 0; draw(); });
        return;
      }
      var it = items[i];
      var order = shuffle(it.o.map(function (_, k) { return k; }));
      host.innerHTML = '<div class="qq mini"><p class="qt">' + (i + 1) + '/' + items.length + '. ' + esc(it.q) + '</p>' + order.map(function (k) { return '<button type="button" class="opt" data-k="' + k + '">' + esc(it.o[k]) + '</button>'; }).join('') + '<div class="feedback" hidden></div></div>';
      $$('.opt', host).forEach(function (b) {
        b.addEventListener('click', function () {
          var k = Number(b.dataset.k), ok = k === it.a;
          if (ok) correct++;
          $$('.opt', host).forEach(function (x) { x.disabled = true; if (Number(x.dataset.k) === it.a) x.classList.add('right'); });
          if (!ok) b.classList.add('wrong');
          var fb = $('.feedback', host); fb.hidden = false;
          fb.innerHTML = '<b>' + (ok ? 'درست!' : 'ابھی نہیں۔') + '</b> ' + esc(it.why) + '<div style="margin-top:.5rem"><button type="button" class="btn sm" data-next>' + (i + 1 < items.length ? 'اگلا' : 'اسکور دیکھیں') + '</button></div>';
          $('[data-next]', host).addEventListener('click', function () { i++; draw(); });
        });
      });
    }
    draw();
  }

  /* ---------- full chapter quiz ---------- */
  function quiz(hostId, chNo, items) {
    var host = document.getElementById(hostId); if (!host) return;
    var run = null;
    function view() {
      var d = chData(chNo);
      if (!run) {
        host.innerHTML = '<span class="kicker">باب کا کوئز</span><h3 style="margin:0 0 .4rem">خود کو آزمائیں: ' + items.length + ' سوالات</h3><p>ہر بار آپشنز کی ترتیب بدلتی ہے۔ باب کو پاس شمار کرنے کے لیے 60 فیصد درکار ہیں۔</p>' +
          (d.attempts ? '<p><b>بہترین:</b> ' + d.best + '% &nbsp; <b>آخری:</b> ' + d.last + '% &nbsp; <b>کوششیں:</b> ' + d.attempts + '</p>' : '') +
          '<button type="button" class="btn" data-start>' + (d.attempts ? 'کوئز دوبارہ دیں' : 'کوئز شروع کریں') + '</button>';
        $('[data-start]', host).addEventListener('click', function () {
          run = { done: false, list: shuffle(items.map(function (_, k) { return k; })).map(function (qi) { return { qi: qi, order: shuffle(items[qi].o.map(function (_, k) { return k; })), pick: null }; }) };
          view();
        });
        return;
      }
      if (!run.done) {
        host.innerHTML = '<span class="kicker">کوئز جاری ہے</span>' + run.list.map(function (it, n) {
          var q = items[it.qi];
          return '<div class="qq"><p class="qt">' + (n + 1) + '. ' + esc(q.q) + '</p>' + it.order.map(function (k) { return '<label class="qopt"><input type="radio" name="q' + n + '" value="' + k + '"><span>' + esc(q.o[k]) + '</span></label>'; }).join('') + '</div>';
        }).join('') + '<div class="btn-row"><button type="button" class="btn" data-submit>جوابات جمع کریں</button><button type="button" class="btn line" data-cancel>منسوخ</button></div>';
        $('[data-cancel]', host).addEventListener('click', function () { run = null; view(); });
        $('[data-submit]', host).addEventListener('click', function () {
          var score = 0;
          run.list.forEach(function (it, n) { var c = $('input[name="q' + n + '"]:checked', host); it.pick = c ? Number(c.value) : null; if (it.pick === items[it.qi].a) score++; });
          run.score = score; run.done = true;
          var pct = Math.round(score / run.list.length * 100);
          var dd = chData(chNo); dd.best = Math.max(dd.best, pct); dd.last = pct; dd.attempts++; dd.visited = true; save();
          view(); host.scrollIntoView({ block: 'start' });
        });
        return;
      }
      var pct = Math.round(run.score / run.list.length * 100);
      host.innerHTML = '<span class="kicker">نتیجہ</span><div class="score">' + run.score + ' / ' + run.list.length + ' (' + pct + '%)</div><div class="pbar"><i style="width:' + pct + '%"></i></div>' +
        '<p>' + (pct >= 80 ? 'شاباش! اس باب پر آپ کی گرفت مضبوط ہے۔' : pct >= 60 ? 'پاس۔ نیچے وضاحتیں پڑھ کر اسے پکا کریں۔' : 'ابھی نہیں۔ کہانی والے حصے دوبارہ پڑھیں اور پھر کوشش کریں۔') + '</p>' +
        run.list.map(function (it, n) {
          var q = items[it.qi], ok = it.pick === q.a;
          return '<div class="qq ' + (ok ? 'ok' : 'bad') + '"><p class="qt">' + (n + 1) + '. ' + esc(q.q) + '</p><p style="margin:0">آپ کا جواب: <b>' + (it.pick === null ? 'جواب نہیں دیا' : esc(q.o[it.pick])) + '</b> ' + (ok ? '✓' : '✗') + (ok ? '' : '<br>درست جواب: <b>' + esc(q.o[q.a]) + '</b>') + '</p><p style="margin:.4rem 0 0;font-size:.9rem">' + esc(q.why) + (q.wu ? ' <em style="color:var(--teal-700)">' + esc(q.wu) + '</em>' : '') + '</p></div>';
        }).join('') + '<button type="button" class="btn" data-start>کوئز دوبارہ دیں</button>';
      $('[data-start]', host).addEventListener('click', function () {
        run = { done: false, list: shuffle(items.map(function (_, k) { return k; })).map(function (qi) { return { qi: qi, order: shuffle(items[qi].o.map(function (_, k) { return k; })), pick: null }; }) };
        view();
      });
    }
    view();
  }

  /* ---------- progress on cards ---------- */
  function paintProgress() {
    $$('[data-progress]').forEach(function (el) {
      var n = el.getAttribute('data-progress'); var p = chPct(n); var c = S.ch[n];
      var bar = $('.bar i', el); if (bar) bar.style.width = p + '%';
      var tx = $('.ptxt', el); if (tx) tx.textContent = c ? (c.attempts ? 'کوئز بہترین ' + c.best + '%' : 'شروع کیا') : 'شروع نہیں';
    });
  }


  /* ---------- Pakistan Studies widgets ---------- */
  function initTimeline() {
    var box = $('#tlbox'); if (!box) return;
    var btns = $$('.decades button', box), items = $$('.tl li', box);
    function pick(d) {
      btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.d === d)); });
      var first = null;
      items.forEach(function (li) { var on = d === 'all' || li.dataset.d === d; li.hidden = !on; li.classList.toggle('focus', on && d !== 'all'); });
      var c = $('#tlcount'); if (c) c.textContent = items.filter(function (l) { return !l.hidden; }).length;
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { pick(b.dataset.d); }); });
    pick('all');
  }
  function initBogra() {
    var host = $('#bogra'); if (!host) return;
    var data = {
      upper: { t: 'ایوانِ بالا (50 نشستیں)', rows: [['مشرقی بنگال', 10, 'e'], ['چار مغربی اکائیاں (ہر ایک 10)', 40, 'w']], note: 'پانچ اکائیوں میں ہر ایک کے 10، یعنی کل 50۔' },
      lower: { t: 'ایوانِ زیریں (300 نشستیں، آبادی کے لحاظ سے)', rows: [['مشرقی بنگال', 165, 'e'], ['مغربی پاکستان', 135, 'w']], note: 'آبادی زیادہ ہونے کے باعث مشرقی بنگال کو 165 نشستیں۔' },
      joint: { t: 'مشترکہ اجلاس (350 اراکین)', rows: [['مشرقی بنگال (165 + 10)', 175, 'e'], ['مغربی پاکستان (135 + 40)', 175, 'w']], note: '175 بمقابلہ 175: ہوشیار مساوات (parity)۔' }
    };
    var cur = 'lower';
    function draw() {
      var d = data[cur], tot = d.rows.reduce(function (a, r) { return a + r[1]; }, 0);
      $('.seatbar', host).innerHTML = d.rows.map(function (r) {
        return '<div class="row"><span><b>' + esc(r[0]) + '</b></span><div class="trk" role="img" aria-label="' + esc(r[0]) + ': ' + r[1] + ' / ' + tot + '"><i class="' + r[2] + '" style="width:' + (r[1] / tot * 100) + '%">' + r[1] + '</i></div></div>';
      }).join('');
      $('.bnote', host).textContent = d.note;
      $$('.tabs button', host).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.k === cur)); });
    }
    $$('.tabs button', host).forEach(function (b) { b.addEventListener('click', function () { cur = b.dataset.k; draw(); }); });
    draw();
  }
  /* order game: tap events in chronological order */
  function orderGame(hostId, items, title) {
    var host = document.getElementById(hostId); if (!host) return;
    var next = 0, tries = 0;
    function draw() {
      var left = shuffle(items.map(function (_, k) { return k; }).filter(function (k) { return k >= next; }));
      host.innerHTML = '<p class="msg" role="status" aria-live="polite">' + (next >= items.length ? 'شاباش! ' + items.length + ' میں سے ترتیب مکمل، غلط کوششیں: ' + tries : 'اگلا واقعہ منتخب کریں، سب سے پہلے کون سا ہوا؟') + '</p>' +
        '<ol class="done" start="1">' + items.slice(0, next).map(function (it, k) { return '<li><span class="no">' + (k + 1) + '</span><span>' + esc(it.t) + '<small>' + esc(it.d) + '</small></span></li>'; }).join('') + '</ol>' +
        (next < items.length ? '<ul class="pool">' + left.map(function (k) { return '<li style="list-style:none"><button type="button" class="ev" data-k="' + k + '">' + esc(items[k].t) + '</button></li>'; }).join('') + '</ul>' : '<button type="button" class="btn sm line" data-again>دوبارہ کھیلیں</button>');
      $$('.ev', host).forEach(function (b) {
        b.addEventListener('click', function () {
          if (Number(b.dataset.k) === next) { next++; draw(); var m = $('.pool button', host); if (m) m.focus(); }
          else { tries++; b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); var ms = $('.msg', host); ms.textContent = 'یہ ابھی نہیں، پھر سوچیں۔ (غلط کوششیں: ' + tries + ')'; }
        });
      });
      var ag = $('[data-again]', host); if (ag) ag.addEventListener('click', function () { next = 0; tries = 0; draw(); });
    }
    draw();
  }
  /* spaced-repetition planner: day 1, +1, +3, +7, +21, +60 (counted from first reading, my reading of the PDF) */
  function initPlanner() {
    var host = $('#planner'); if (!host) return;
    var inp = $('input[type="date"]', host), out = $('.plan', host);
    var gaps = [[0, 'دن 1', 'پوری کہانی پڑھیں'], [1, 'اگلے دن', 'صرف «یاد رکھیں» والے حصے'], [3, '3 دن بعد', 'صرف «یاد رکھیں»، تاریخیں بغیر دیکھے لکھیں'], [7, '7 دن بعد', 'ٹائم لائن اور «یاد رکھیں»'], [21, '21 دن بعد', 'ٹائم لائن اور «یاد رکھیں»'], [60, '60 دن بعد', 'آخری دہرائی']];
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function draw() {
      var v = inp.value; if (!v) { out.innerHTML = ''; return; }
      var p = v.split('-'); var base = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]), 12);
      out.innerHTML = gaps.map(function (g) { var d = new Date(base.getTime()); d.setDate(d.getDate() + g[0]); return '<li><b>' + g[1] + '</b><span class="ltr">' + pad(d.getDate()) + '-' + pad(d.getMonth() + 1) + '-' + d.getFullYear() + '</span><small>' + g[2] + '</small></li>'; }).join('');
    }
    var t = new Date(); inp.value = t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());
    inp.addEventListener('input', draw); draw();
  }
  /* flip cards: Enter/Space already work on buttons; mark mnemonic read */
  function initPak() { initTimeline(); initBogra(); initPlanner(); }

  function init() {
    initChrome(); initToc(); initWidgets(); initTables();
    var ch = document.body.getAttribute('data-chapter');
    if (ch) { var d = chData(ch); d.visited = true; save(); }
    paintProgress(); initResume(); initReveal(); initPak();
  }

  /* ---------- resume where you left off (home) ---------- */
  function initResume() {
    var box = $('#resume'); if (!box) return;
    var best = 0; for (var i = 2; i <= 2; i++) { var c = S.ch[i]; if (c && c.visited) best = i; }
    if (!best) return;
    var t = $('#chapters [data-progress="' + best + '"] h3');
    box.href = 'chapter-' + best + '.html';
    box.innerHTML = '<span><small>خوش آمدید</small><b>جاری رکھیں: باب ' + best + (t ? ' · ' + esc(t.textContent) : '') + '</b></span><span class="go">← جاری رکھیں</span>';
    box.hidden = false;
  }

  /* ---------- gentle reveal on scroll ---------- */
  function initReveal() {
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var els = $$('.ccard, .person, .steps li, .mode, .stats div, .faq details, .section .card');
    if (!els.length) return;
    document.documentElement.classList.add('js');
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { var t = e.target; t.classList.add('in'); io.unobserve(t); setTimeout(function () { t.classList.remove('rv', 'in'); t.style.transitionDelay = ''; }, 1000); } }); }, { rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (el, k) { el.classList.add('rv'); el.style.transitionDelay = (k % 4) * 60 + 'ms'; io.observe(el); });
  }
  window.MFM = { orderGame: orderGame, quiz: quiz, mini: mini, esc: esc, shuffle: shuffle, state: function () { return S; } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
