// ШІ-Лабораторія — спільний скрипт сайту.
// Крок 2: тема й мобільне меню. Крок 4: перевірка форми заявки. Крок 7: уроки (копіювання, «пройдено», прогрес, тест, угода). Копіювання, позначки «пройдено» й угода учня — крок 7 (plan.md).
(function () {
  'use strict';

  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
  };

  /* ---------- Тема ---------- */
  // Тему до першого малювання ставить короткий скрипт у <head> (див. _template.html).
  var root = document.documentElement;
  var themeBtn = document.querySelector('[data-theme-toggle]');

  function isDark() {
    var t = root.getAttribute('data-theme');
    if (t) return t === 'dark';
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  function paintTheme() {
    if (themeBtn) themeBtn.setAttribute('aria-pressed', isDark() ? 'true' : 'false');
  }
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = isDark() ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      store.set('theme', next);
      paintTheme();
    });
  }
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    if (mq.addEventListener) mq.addEventListener('change', paintTheme);
  }
  paintTheme();

  /* ---------- Мобільне меню ---------- */
  var header = document.querySelector('.site-header');
  var menuBtn = document.querySelector('[data-menu-toggle]');

  function setMenu(open, returnFocus) {
    if (!header || !menuBtn) return;
    header.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (!open && returnFocus) menuBtn.focus();
  }
  if (menuBtn) {
    menuBtn.addEventListener('click', function () {
      setMenu(menuBtn.getAttribute('aria-expanded') !== 'true', false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') setMenu(false, true);
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth >= 720) setMenu(false, false);
    });
  }

  /* ---------- Вкладки «Тріо ШІ» (стрілки ←/→, Home, End) ---------- */
  document.querySelectorAll('[role="tablist"]').forEach(function (list) {
    var tabs = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
    var panel = document.getElementById(tabs[0] && tabs[0].getAttribute('aria-controls'));
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
      });
      if (panel) {
        panel.setAttribute('aria-labelledby', tab.id);
        panel.querySelectorAll('[data-tool-panel]').forEach(function (p) {
          p.hidden = p.getAttribute('data-tool-panel') !== tab.getAttribute('data-tool');
        });
      }
      if (focus) tab.focus();
    }
    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { select(tab, false); });
      tab.addEventListener('keydown', function (e) {
        var j = null;
        if (e.key === 'ArrowRight') j = (i + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = tabs.length - 1;
        if (j !== null) { e.preventDefault(); select(tabs[j], true); }
      });
    });
  });

  /* ---------- Форма заявки (крок 4) ---------- */
  // Поки замовник не вирішив, куди надсилати заявки, дані НІКУДИ не надсилаються й не зберігаються:
  // після перевірки просто відкриваємо apply-thanks.html (без даних в адресі).
  var form = document.getElementById('apply-form');
  if (form) {
    var summary = document.getElementById('apply-summary');
    var fields = [
      { el: form.elements.name, check: function (v) { return v.trim() ? '' : 'Введи ім’я.'; } },
      { el: form.elements.age, check: function (v) {
          v = v.trim();
          if (!/^\d{1,2}$/.test(v)) return 'Вкажи вік числом, наприклад 15.';
          var n = parseInt(v, 10);
          if (n < 14) return 'Курс для учнів від 14 років.';
          if (n > 18) return 'Курс для учнів до 18 років.';
          return '';
        } },
      { el: form.elements.email, check: function (v) {
          return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Перевір email: він має виглядати як name@example.com.';
        } },
      { el: form.elements.consent, check: function () {
          return form.elements.consent.checked ? '' : 'Без згоди ми не можемо прийняти заявку.';
        } }
    ];
    function showError(f, msg) {
      var el = f.el, box = document.getElementById(el.id + '-error');
      var hint = el.id + '-hint';
      var ids = document.getElementById(hint) ? [hint] : [];
      if (msg) {
        el.setAttribute('aria-invalid', 'true');
        box.querySelector('span').textContent = msg;
        box.hidden = false;
        ids.push(box.id);
      } else {
        el.removeAttribute('aria-invalid');
        box.hidden = true;
      }
      if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
      else el.removeAttribute('aria-describedby');
    }
    var submitted = false;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      submitted = true;
      var list = summary.querySelector('ul');
      list.textContent = '';
      var bad = [];
      fields.forEach(function (f) {
        var msg = f.check(f.el.value);
        showError(f, msg);
        if (msg) bad.push({ f: f, msg: msg });
      });
      if (!bad.length) {
        form.reset();
        window.location.href = 'apply-thanks.html';
        return;
      }
      bad.forEach(function (b) {
        var li = document.createElement('li');
        var a = document.createElement('a');
        a.href = '#' + b.f.el.id;
        a.textContent = b.msg;
        a.addEventListener('click', function (ev) { ev.preventDefault(); b.f.el.focus(); });
        li.appendChild(a);
        list.appendChild(li);
      });
      summary.hidden = false;
      summary.focus();
    });
    // Після першої спроби помилка зникає, щойно поле виправлено.
    fields.forEach(function (f) {
      var evt = f.el.type === 'checkbox' ? 'change' : 'input';
      f.el.addEventListener(evt, function () {
        if (submitted && !f.check(f.el.value)) showError(f, '');
      });
    });
  }

  /* ---------- Курс (крок 7): усе зберігається лише в цьому браузері ---------- */
  function svg(path, cls) {
    return '<svg class="' + (cls || 'ds-ico ds-ico--xs') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + '</svg>';
  }
  var P_DONE = '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>';
  var P_PLAY = '<polygon points="6 3 20 12 6 21 6 3"/>';
  var P_CHECK = '<path d="M20 6 9 17l-5-5"/>';
  var P_ALERT = '<circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/>';
  function done(k) { return store.get(k) === '1'; }

  function paintCourse() {
    // мітки «Пройдено» біля уроків
    document.querySelectorAll('[data-lesson-state]').forEach(function (el) {
      var d = done(el.getAttribute('data-lesson-state'));
      if (el.hasAttribute('data-lesson-card')) {
        el.innerHTML = d ? '<span class="ds-chip ds-chip--done">' + svg(P_DONE) + 'Пройдено</span>'
                         : '<span class="ds-chip ds-chip--current">' + svg(P_PLAY) + 'Доступний</span>';
      } else {
        el.innerHTML = d ? '<span class="ds-chip ds-chip--done">' + svg(P_DONE) + 'Пройдено</span>' : '';
      }
    });
    // прогрес модуля: смуга + «N з M уроків» + кроки
    document.querySelectorAll('[data-progress-keys]').forEach(function (box) {
      var keys = box.getAttribute('data-progress-keys').split(' ');
      var n = keys.filter(done).length, m = keys.length;
      var bar = box.querySelector('[role="progressbar"]');
      var txt = n + ' з ' + m + ' уроків';
      if (bar) {
        bar.setAttribute('aria-valuenow', n);
        bar.setAttribute('aria-valuetext', 'Пройдено ' + txt);
        bar.firstElementChild.style.width = Math.round(n / m * 100) + '%';
      }
      var t = box.querySelector('[data-progress-text]'); if (t) t.textContent = txt;
      var firstOpen = true;
      box.querySelectorAll('[data-step-key]').forEach(function (li) {
        var d = done(li.getAttribute('data-step-key')), name = li.getAttribute('data-step-name');
        if (d) { li.className = 'is-done'; li.innerHTML = svg(P_DONE) + '<span>' + name + ' — пройдено</span>'; }
        else if (firstOpen) { firstOpen = false; li.className = 'is-current'; li.innerHTML = svg(P_PLAY) + '<span>' + name + ' — зараз</span>'; }
        else { li.className = ''; li.innerHTML = svg(P_PLAY) + '<span>' + name + '</span>'; }
      });
    });
  }

  // «Позначити урок пройденим»
  document.querySelectorAll('[data-done-key]').forEach(function (btn) {
    var key = btn.getAttribute('data-done-key');
    var status = btn.parentNode.querySelector('.done-status');
    function paint() {
      var d = done(key);
      btn.setAttribute('aria-pressed', d ? 'true' : 'false');
      btn.className = 'ds-btn ' + (d ? 'ds-btn--secondary' : 'ds-btn--primary');
      btn.querySelector('span').textContent = d ? 'Зняти позначку «пройдено»' : 'Позначити урок пройденим';
      if (status) status.innerHTML = d ? '<span class="ds-chip ds-chip--done">' + svg(P_DONE) + 'Урок пройдено</span>' : '';
    }
    btn.addEventListener('click', function () {
      if (done(key)) store.del(key); else store.set(key, '1');
      paint(); paintCourse();
    });
    paint();
  });
  paintCourse();

  // Перемикач мови прикладу UA / EN
  document.querySelectorAll('[data-prompt-pair]').forEach(function (box) {
    var btns = box.querySelectorAll('[data-lang]');
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        var lang = b.getAttribute('data-lang');
        btns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        box.querySelectorAll('pre[data-ua]').forEach(function (pre) { pre.textContent = pre.getAttribute('data-' + lang); });
      });
    });
  });

  // Копіювання (промпт, чернетка)
  function setStatus(el, ok, msg) {
    if (!el) return;
    el.className = 'ds-prompt__status ' + (ok ? 'is-ok' : 'is-err');
    el.innerHTML = svg(ok ? P_CHECK : P_ALERT) + '<span></span>';
    el.lastChild.textContent = msg;
    clearTimeout(el._t);
    if (ok) el._t = setTimeout(function () { el.textContent = ''; }, 3000);
  }
  document.querySelectorAll('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var src = document.querySelector(btn.getAttribute('data-copy'));
      var status = btn.parentNode.querySelector('.ds-prompt__status');
      var text = src ? (src.value !== undefined && src.tagName === 'TEXTAREA' ? src.value : src.textContent) : '';
      if (!text.trim()) { setStatus(status, false, btn.getAttribute('data-copy-empty') || 'Немає що копіювати.'); if (src) src.focus(); return; }
      var okMsg = btn.getAttribute('data-copy-ok') || 'Скопійовано';
      var failMsg = 'Не вдалося скопіювати — виділи текст і скопіюй вручну.';
      function fallback() {
        var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', '');
        ta.style.position = 'absolute'; ta.style.left = '-9999px';
        document.body.appendChild(ta); ta.select();
        var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
        document.body.removeChild(ta);
        setStatus(status, ok, ok ? okMsg : failMsg);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { setStatus(status, true, okMsg); }, fallback);
      } else fallback();
    });
  });

  // Чернетка — лише на цьому пристрої
  document.querySelectorAll('[data-draft-key]').forEach(function (ta) {
    var k = ta.getAttribute('data-draft-key');
    ta.value = store.get(k) || '';
    ta.addEventListener('input', function () { store.set(k, ta.value); });
  });

  // Тест «можна чи не можна»
  document.querySelectorAll('[data-quiz-answer]').forEach(function (item) {
    var fb = item.querySelector('.quiz-feedback');
    var btns = item.querySelectorAll('[data-choice]');
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        btns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        var right = b.getAttribute('data-choice') === item.getAttribute('data-quiz-answer');
        fb.className = 'quiz-feedback small ' + (right ? 'is-ok' : 'is-err');
        fb.innerHTML = svg(right ? P_DONE : P_ALERT) + '<span></span>';
        fb.lastChild.textContent = (right ? 'Правильно. ' : 'Не зовсім. ') + item.getAttribute('data-quiz-why');
      });
    });
  });

  // Угода учня — позначка лише на цьому пристрої
  var agree = document.querySelector('[data-agree-key]');
  if (agree) {
    var ak = agree.getAttribute('data-agree-key'), agreeStatus = document.getElementById('agree-status');
    var paintAgree = function () {
      var d = store.get(ak);
      agree.checked = !!d;
      agreeStatus.textContent = d ? 'Угоду прийнято ' + d + '. Не забудь позначити це завдання в Google Classroom.' : '';
    };
    agree.addEventListener('change', function () {
      if (agree.checked) store.set(ak, new Date().toLocaleDateString('uk-UA')); else store.del(ak);
      paintAgree();
    });
    paintAgree();
  }

  /* ---------- «Перейти до змісту» ---------- */
  var skip = document.querySelector('.skip-link');
  var main = document.getElementById('main');
  if (skip && main) {
    skip.addEventListener('click', function (e) {
      e.preventDefault();
      main.focus();
      main.scrollIntoView();
    });
  }
})();
