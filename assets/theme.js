/* 講義まとめ 共通スクリプト（B案）
   1) 講義ページの見出しに進捗バーを出し、トップ用に進捗を localStorage 'lecture-progress-v1' へ書く
   2) 「前回の続き」用に、最後に開いた講義とタブを 'lecture-last-v1' へ書く
   3) 赤シート：右下のボタンで答えを赤く隠す。隠れたところはタップで一時的に見える
   ページ側の保存キー（*-solved-v1 など）には触らない。読むのは DOM のチェック状態だけ。 */
(function () {
  var root = document.documentElement;
  var id = root.getAttribute('data-lec');
  if (!id) return;

  // 講義ごとの設定。count: 進捗に数えるチェックボックス、sheet: 赤シートで隠すところ
  var CONF = {
    'linear-algebra': { count: '.q .done input', sheet: '.ans .fin', native: true },
    'linalg-basics':  { count: '.q .done input', sheet: '.ans .fin', native: true },
    'linalg-final':   { count: '.q .done input', sheet: '.ans .fin', native: true },
    'kiso-math':      { count: '.q .done input', sheet: '.ans .fin', native: true },
    'joho-tsushin':   { count: '.q .done input', sheet: '.ans .fin', native: true },
    'physics':        { count: '#checksF input', sheet: '.ans, .key mjx-container' },
    'denki-kairo':    { count: '#checks input', sheet: '.ans, .key mjx-container' },
    'denki-final':    { count: '#checks input', sheet: '.ans, .key mjx-container' },
    'calculus':       { count: '#checks input', sheet: '.ans, .box .mk' },
    'calculus-final': { count: '#checks input', sheet: '.ans, .key mjx-container' },
    'eigo-hyogen':    { count: '#checks input', sheet: '.ans, table.vocab td.ja' },
    'eigo-final':     { count: '#checks input', sheet: '.ans, table.vocab td.ja' },
    'chinese':        { count: '[data-mem]', sheet: '.ansline, table.vocab td.ja, table.wt td.m', unit: '問' },
    'rekishi':        { count: null, sheet: 'b.k, td.a span', unit: '問' }
  };
  var conf = CONF[id] || {};
  var UNIT = conf.unit || (conf.count && conf.count.indexOf('#checks') === 0 ? '項目' : '問');

  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  /* ---------- 進捗 ---------- */
  function measure() {
    if (id === 'rekishi') {
      // 一問一答の「覚えた n / N」表示をそのまま使う
      var m = /(\d+)\s*\/\s*(\d+)/.exec((document.getElementById('qCount') || {}).textContent || '');
      return m ? { s: +m[1], t: +m[2] } : { s: 0, t: 0 };
    }
    var boxes = conf.count ? document.querySelectorAll(conf.count) : [];
    var s = 0;
    for (var i = 0; i < boxes.length; i++) if (boxes[i].checked) s++;
    return { s: s, t: boxes.length };
  }

  var bar, txt, wrap;
  function mountBar() {
    var head = document.querySelector('header.top .wrap, header.hero .inner > :first-child, header.cover .wrap');
    if (!head) return;
    wrap = document.createElement('div');
    wrap.className = 'b-prog';
    wrap.setAttribute('aria-live', 'polite');
    wrap.innerHTML = '<div class="b-row"><span>進み具合</span><span><b>0</b> / 0 ' + UNIT + '</span></div><div class="b-bar"><i></i></div>';
    head.appendChild(wrap);
    bar = wrap.querySelector('i');
    txt = wrap.querySelector('.b-row span:last-child');
  }
  function update() {
    var m = measure();
    if (wrap) {
      txt.innerHTML = '<b>' + m.s + '</b> / ' + m.t + ' ' + UNIT;
      bar.style.width = (m.t ? m.s / m.t * 100 : 0) + '%';
      wrap.classList.toggle('is-all', m.t > 0 && m.s === m.t);
    }
    var all = lsGet('lecture-progress-v1') || {};
    all[id] = { s: m.s, t: m.t, unit: UNIT, at: Date.now() };
    lsSet('lecture-progress-v1', all);
  }

  /* ---------- 前回の続き ---------- */
  function tabLabel() {
    var el = document.querySelector('nav.tabs button[aria-selected="true"], .tabs a[aria-current="page"] b, nav.toc a[aria-current="page"]');
    return el ? el.textContent.replace(/\s+/g, ' ').trim() : '';
  }
  function remember() {
    setTimeout(function () {
      var title = (document.querySelector('header h1') || {}).textContent || document.title;
      lsSet('lecture-last-v1', {
        id: id, title: title.replace(/\s+/g, ' ').trim(), tab: tabLabel(),
        path: location.pathname, hash: location.hash, at: Date.now()
      });
    }, 0);
  }

  /* ---------- 赤シート ---------- */
  var btn, tip;
  function markSheet() {
    if (!conf.sheet) return;
    var els = document.querySelectorAll(conf.sheet);
    for (var i = 0; i < els.length; i++) els[i].classList.add('rs');
  }
  function setSheet(on) {
    document.body.classList.toggle('redsheet', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.textContent = on ? '赤シートをはずす' : '赤シート';
    tip.hidden = !on;
    if (on) setTimeout(function () { tip.hidden = true; }, 2600);
    if (!on) {
      var p = document.querySelectorAll('.rs.peek, .key.peek');
      for (var i = 0; i < p.length; i++) p[i].classList.remove('peek');
    }
    // 元からある赤シートボタン（基礎数学・線形代数・ベクトル解析）と表示をそろえる
    var old = document.getElementById('sheetBtn');
    if (old) { old.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  }
  function mountSheet() {
    btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'b-sheet';
    btn.setAttribute('aria-pressed', 'false');
    btn.title = '答えを赤シートで隠す';
    tip = document.createElement('div');
    tip.className = 'b-sheet-tip';
    tip.textContent = '赤いところをタップすると見える';
    tip.hidden = true;
    document.body.appendChild(tip);
    document.body.appendChild(btn);
    setSheet(false);
    btn.addEventListener('click', function () { setSheet(!document.body.classList.contains('redsheet')); });
    document.addEventListener('click', function (e) {
      if (!document.body.classList.contains('redsheet')) return;
      var t = e.target.closest && e.target.closest('.rs');
      if (!t) return;
      e.preventDefault();
      e.stopPropagation();
      t.classList.toggle('peek');
    }, true);
  }

  function init() {
    markSheet();
    mountBar();
    mountSheet();
    update();
    remember();
    document.addEventListener('change', function () { setTimeout(update, 0); });
    document.addEventListener('click', function () { setTimeout(update, 50); });
    window.addEventListener('hashchange', remember);
    window.addEventListener('pagehide', update);
    // MathJax が後から数式を差し込むので、少し待ってから赤シートの対象をつけ直す
    setTimeout(markSheet, 1500);
    setTimeout(markSheet, 4000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
