/* MforMathodology · Kahani Suno · Management (GE-192): shared behaviour */
(function () {
  'use strict';
  var KEY = 'mfm.ge192.v1';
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
      var paint = function () { var ex = document.body.getAttribute('data-mode') === 'exam'; m.setAttribute('aria-pressed', String(ex)); m.textContent = ex ? 'EXAM MODE: ON' : 'STORY MODE'; };
      paint();
      m.addEventListener('click', function () { var ex = document.body.getAttribute('data-mode') === 'exam'; S.mode = ex ? 'story' : 'exam'; document.body.setAttribute('data-mode', S.mode); save(); paint(); });
    }
    $$('[data-setmode]').forEach(function (b) {
      b.addEventListener('click', function () { S.mode = b.getAttribute('data-setmode'); document.body.setAttribute('data-mode', S.mode); save(); if (m) { m.setAttribute('aria-pressed', String(S.mode === 'exam')); m.textContent = S.mode === 'exam' ? 'EXAM MODE: ON' : 'STORY MODE'; } b.textContent = S.mode === 'exam' ? 'Exam Mode is on' : 'Story Mode is on'; });
    });
    var nv = $('.nav');
    if (nv && m) {
      var tot = 0; for (var i = 1; i <= 8; i++) tot += chPct(i);
      var pill = document.createElement('span'); pill.className = 'mypro'; pill.id = 'mypro';
      pill.title = 'Your progress across all 8 chapters (saved on this device)';
      pill.textContent = 'Course ' + Math.round(tot / 8) + '%';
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
      if (r) { var box = r.closest('.think'); var open = box.classList.toggle('open'); r.textContent = open ? 'Hide answer' : 'Show answer'; r.setAttribute('aria-expanded', String(open)); }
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
        host.innerHTML = '<div class="out"><b>Score: ' + correct + ' / ' + items.length + '</b><p style="margin:.3rem 0 .6rem">' + esc(opts.done || 'Well done!') + '</p><button type="button" class="btn sm line" data-again>Try again</button></div>';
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
          fb.innerHTML = '<b>' + (ok ? 'Sahi!' : 'Not quite.') + '</b> ' + esc(it.why) + '<div style="margin-top:.5rem"><button type="button" class="btn sm" data-next>' + (i + 1 < items.length ? 'Next' : 'See score') + '</button></div>';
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
        host.innerHTML = '<span class="kicker">Chapter quiz</span><h3 style="margin:0 0 .4rem">Test yourself: ' + items.length + ' questions</h3><p>Options shuffle every attempt. You need 60% to count the chapter as passed.</p>' +
          (d.attempts ? '<p><b>Best:</b> ' + d.best + '% &nbsp; <b>Last:</b> ' + d.last + '% &nbsp; <b>Attempts:</b> ' + d.attempts + '</p>' : '') +
          '<button type="button" class="btn" data-start>' + (d.attempts ? 'Retake quiz' : 'Start quiz') + '</button>';
        $('[data-start]', host).addEventListener('click', function () {
          run = { done: false, list: shuffle(items.map(function (_, k) { return k; })).map(function (qi) { return { qi: qi, order: shuffle(items[qi].o.map(function (_, k) { return k; })), pick: null }; }) };
          view();
        });
        return;
      }
      if (!run.done) {
        host.innerHTML = '<span class="kicker">Quiz in progress</span>' + run.list.map(function (it, n) {
          var q = items[it.qi];
          return '<div class="qq"><p class="qt">' + (n + 1) + '. ' + esc(q.q) + '</p>' + it.order.map(function (k) { return '<label class="qopt"><input type="radio" name="q' + n + '" value="' + k + '"><span>' + esc(q.o[k]) + '</span></label>'; }).join('') + '</div>';
        }).join('') + '<div class="btn-row"><button type="button" class="btn" data-submit>Submit answers</button><button type="button" class="btn line" data-cancel>Cancel</button></div>';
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
      host.innerHTML = '<span class="kicker">Result</span><div class="score">' + run.score + ' / ' + run.list.length + ' (' + pct + '%)</div><div class="pbar"><i style="width:' + pct + '%"></i></div>' +
        '<p>' + (pct >= 80 ? 'Shabash! You are strong in this chapter.' : pct >= 60 ? 'Pass. Read the explanations below to lock it in.' : 'Not yet. Re-read the story sections and try again.') + '</p>' +
        run.list.map(function (it, n) {
          var q = items[it.qi], ok = it.pick === q.a;
          return '<div class="qq ' + (ok ? 'ok' : 'bad') + '"><p class="qt">' + (n + 1) + '. ' + esc(q.q) + '</p><p style="margin:0">Your answer: <b>' + (it.pick === null ? 'not answered' : esc(q.o[it.pick])) + '</b> ' + (ok ? '✓' : '✗') + (ok ? '' : '<br>Correct: <b>' + esc(q.o[q.a]) + '</b>') + '</p><p style="margin:.4rem 0 0;font-size:.9rem">' + esc(q.why) + (q.wu ? ' <em style="color:var(--teal-700)">' + esc(q.wu) + '</em>' : '') + '</p></div>';
        }).join('') + '<button type="button" class="btn" data-start>Retake quiz</button>';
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
      var tx = $('.ptxt', el); if (tx) tx.textContent = c ? (c.attempts ? 'Quiz best ' + c.best + '%' : 'Started') : 'Not started';
    });
  }

  function init() {
    initChrome(); initToc(); initWidgets(); initTables();
    var ch = document.body.getAttribute('data-chapter');
    if (ch) { var d = chData(ch); d.visited = true; save(); }
    paintProgress(); initResume(); initReveal();
  }

  /* ---------- resume where you left off (home) ---------- */
  function initResume() {
    var box = $('#resume'); if (!box) return;
    var best = 0; for (var i = 1; i <= 8; i++) { var c = S.ch[i]; if (c && c.visited) best = i; }
    if (!best) return;
    var t = $('#chapters [data-progress="' + best + '"] h3');
    box.href = 'chapter-' + best + '.html';
    box.innerHTML = '<span><small>Welcome back</small><b>Continue: Chapter ' + best + (t ? ' · ' + esc(t.textContent) : '') + '</b></span><span class="go">Resume →</span>';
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
  window.MFM = { quiz: quiz, mini: mini, esc: esc, shuffle: shuffle, state: function () { return S; } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
