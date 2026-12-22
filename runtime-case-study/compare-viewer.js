/*
 * Before / after compare viewer for the runtime case study.
 *
 * HOW IT WORKS
 *  - Any element with data-compare="<group>" and data-compare-index="<n>" opens the viewer on that slide.
 *  - Any element with data-compare-open="<group>" (optionally data-compare-mode="side") opens it on slide 0.
 *  - Left / Right arrow keys (or the on-screen arrows, or a swipe) move between slides.
 *  - "S" toggles side by side, for groups that have sideBySide: true (off for now).
 *  - Esc or a click on the dark backdrop closes it.
 *
 * HOW TO EDIT THE CONTENT
 *  - Everything you read in the viewer lives in GROUPS below.
 *  - Pins: x and y are percentages of the image (0-100), measured from the top-left corner.
 *  - A note with "answers: [3, 5]" shows "Answers question 3, 5" under the improvement.
 *
 * To add the viewer to another before/after pair, add a group here, then put
 * data-compare="<group>" data-compare-index="0|1" on the two image wrappers.
 */
(function () {
  'use strict';

  var GROUPS = {
    'setup-pair': {
      title: 'Setup and execution',
      ratio: '4 / 3', // all three screens share one frame so nothing shifts between them
      slides: [
        {
          side: 'before',
          label: 'Before',
          src: 'assets/crop/config-merged-before.webp',
          alt: 'Before: configuration and terminal command merged in one drawer',
          heading: 'What users were asking',
          notes: [
            { x: 72.0, y: 15.0, text: '"Okay, I generated — where do I see it?"' },
            { x: 98.6, y: 24.3, text: '"Do I need to customize the runtime values? I check the box and suddenly there’s more to fill in — an annoying surprise."' },
            { x: 98.6, y: 33.4, text: '"Where do I add this? I see a copy button — where am I supposed to paste it?"' },
            { x: 98.6, y: 43.1, text: '"Aha! This is the most important part. Finally." It is also a wall of placeholders the user has to edit by hand.' },
            { x: 75.4, y: 57.4, text: 'How much is left, and where does the work in the UI end and the work in the terminal begin?' }
          ]
        },
        {
          side: 'after',
          label: 'After \u00b7 Configure',
          src: 'assets/Configure-1440.png',
          alt: 'After, step 1: Configure the runtime values and generate the API key',
          heading: 'What changed: Configure',
          notes: [
            { x: 53.3, y: 28.1, text: 'The stepper shows where you are. Configure comes first, and Run is the next step.', answers: [5] },
            { x: 99.5, y: 30.9, text: 'Instructions up front set the contract: what you enter here will generate the Helm install command in the next step.', answers: [3] },
            { x: 98.3, y: 42.3, text: 'Name and namespace come pre-populated with sensible defaults, but stay visible and editable. No checkbox surprise.', answers: [2] },
            { x: 98.3, y: 54.9, text: 'The API key is generated right here, and it lands in the command automatically, so there is nothing to lose track of.', answers: [1] }
          ]
        },
        {
          side: 'after',
          label: 'After \u00b7 Run',
          src: 'assets/Run Runtime Installation.webp',
          alt: 'After, step 2: Run is its own phase',
          heading: 'What changed: Run',
          notes: [
            { x: 89.0, y: 16.6, text: 'A plain explanation comes first: the command already includes the name, namespace and API key you provided. Copy it and run it in your terminal.', answers: [3] },
            { x: 90.3, y: 42.8, text: 'The command is formatted for readability, with one clear Copy action.', answers: [3, 4] },
            { x: 42.4, y: 34.8, text: 'Once the command runs, Codefresh detects it and advances automatically.', answers: [5] }
          ]
        }
      ]
    }
  };

  var CSS = [
    '.cmp-root{position:fixed;inset:0;z-index:10000;display:flex;flex-direction:column;background:rgba(11,15,20,.985);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);color:#e5e7eb;font-family:Inter,system-ui,sans-serif;-webkit-font-smoothing:antialiased}',
    '.cmp-root *{box-sizing:border-box}',
    '.cmp-head{display:flex;align-items:center;gap:16px;padding:14px 24px;min-height:60px}',
    '.cmp-chip{font-size:11px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;padding:5px 11px;border-radius:4px;white-space:nowrap}',
    '.cmp-chip.before{background:#fef2f2;color:#991b1b;border:1px solid #fecaca}',
    '.cmp-chip.after{background:#f0fdf4;color:#14532d;border:1px solid #bbf7d0}',
    '.cmp-title{font-size:14px;font-weight:500;color:#cbd5e1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.cmp-count{font-size:13px;color:#94a3b8;font-variant-numeric:tabular-nums}',
    '.cmp-spacer{flex:1}',
    '.cmp-btn{font:inherit;font-size:13px;font-weight:500;color:#e5e7eb;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.16);border-radius:999px;padding:8px 14px;cursor:pointer;display:inline-flex;align-items:center;gap:8px}',
    '.cmp-btn:hover{background:rgba(255,255,255,.16)}',
    '.cmp-btn[aria-pressed="true"]{background:#e5e7eb;color:#0d1117;border-color:#e5e7eb}',
    '.cmp-btn:focus-visible,.cmp-arrow:focus-visible,.cmp-pin:focus-visible{outline:2px solid #93c5fd;outline-offset:2px}',
    '.cmp-btn kbd{font:inherit;font-size:11px;opacity:.7;border:1px solid currentColor;border-radius:4px;padding:0 5px}',
    '.cmp-x{width:38px;height:38px;padding:0;justify-content:center;font-size:20px;line-height:1}',
    '.cmp-main{flex:1;min-height:0;display:grid;grid-template-columns:64px minmax(0,1fr) 64px;align-items:center}',
    '.cmp-arrow{justify-self:center;width:44px;height:44px;border-radius:50%;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:#fff;font-size:20px;cursor:pointer;display:flex;align-items:center;justify-content:center}',
    '.cmp-arrow:hover:not(:disabled){background:rgba(255,255,255,.18)}',
    '.cmp-arrow:disabled{opacity:.25;cursor:default}',
    '.cmp-body{height:100%;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:28px;align-items:center;padding:4px 0 20px}',
    '.cmp-body.side{grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:start;overflow:auto}',
    '.cmp-stage{display:flex;align-items:center;justify-content:center;min-width:0;min-height:0}',
    '.cmp-wrap{position:relative;display:inline-block;line-height:0;border-radius:8px}',
    '.cmp-img{display:block;max-width:100%;width:auto;height:auto;max-height:calc(100vh - 110px);border-radius:8px;box-shadow:0 20px 60px -20px rgba(0,0,0,.6)}',
    '.side .cmp-img{max-height:calc(100vh - 470px);min-height:180px}',
    '.side .cmp-panel{padding:14px 16px}',
    '.side .cmp-h{margin-bottom:8px}',
    '.side .cmp-note{font-size:14px;line-height:1.45;padding:4px 8px;gap:10px}',
    '.side .cmp-ans{margin-top:3px;font-size:11px}',
    '.cmp-link{font:inherit;font-size:13px;font-weight:500;color:#93c5fd;background:none;border:0;padding:0;cursor:pointer;text-decoration:underline;text-underline-offset:3px}',
    '.cmp-link:hover{color:#bfdbfe}',
    '.cmp-img.before{filter:grayscale(30%) saturate(.9)}',
    '.cmp-pin{position:absolute;transform:translate(-50%,-50%);width:26px;height:26px;border-radius:50%;border:2px solid #fff;color:#fff;font:600 13px/1 Inter,system-ui,sans-serif;display:flex;align-items:center;justify-content:center;padding:0;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.45);transition:box-shadow .12s}',
    '.cmp-pin.before{background:#b91c1c}',
    '.cmp-pin.after{background:#15803d}',
    '.cmp-pin.on{box-shadow:0 0 0 5px rgba(255,255,255,.4),0 2px 8px rgba(0,0,0,.45)}',
    '.cmp-panel{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:12px;padding:20px;max-height:calc(100vh - 130px);overflow:auto;min-width:0}',
    '.side .cmp-panel{max-height:none;margin-top:14px}',
    '.cmp-h{margin:0 0 14px;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:#94a3b8}',
    '.cmp-notes{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}',
    '.cmp-note{display:flex;gap:12px;padding:8px;border-radius:8px;font-size:15px;line-height:1.55;color:#e5e7eb}',
    '.cmp-note.on{background:rgba(255,255,255,.1)}',
    '.cmp-num{flex:none;width:22px;height:22px;margin-top:1px;border-radius:50%;color:#fff;font-size:12px;font-weight:600;display:flex;align-items:center;justify-content:center}',
    '.cmp-num.before{background:#b91c1c}',
    '.cmp-num.after{background:#15803d}',
    '.cmp-ans{display:block;margin-top:6px;font-size:12px;font-weight:500;color:#86efac}',
    '.cmp-foot-note{margin:14px 0 0;font-size:13px;line-height:1.5;color:#94a3b8}',
    '.cmp-caption{margin:0;font-size:17px;line-height:1.6;color:#f1f5f9}',
    '.cmp-caption.quote{font-style:italic}',
    '.cmp-col{min-width:0;padding:0 8px 24px}',
    '.cmp-col-head{display:flex;margin-bottom:12px}',
    '.cmp-nav{display:none}',
    '@media (max-width:900px){',
    '.cmp-head{padding:10px 14px;gap:10px}',
    '.cmp-title{display:none}',
    '.cmp-main{grid-template-columns:minmax(0,1fr)}',
    '.cmp-arrow.side-arrow{display:none}',
    '.cmp-body,.cmp-body.side{display:flex;flex-direction:column;align-items:stretch;justify-content:flex-start;gap:14px;padding:0 14px 8px;overflow:auto}',
    '.cmp-stage{display:block;text-align:center;flex:none}',
    '.cmp-panel{flex:none}',
    '.cmp-col{padding:0 0 16px}',
    '.cmp-img{max-height:42vh}',
    '.side .cmp-img{max-height:36vh}',
    '.cmp-panel{max-height:none}',
    '.cmp-nav{display:flex;justify-content:center;gap:16px;padding:10px 0 16px}',
    '}',
    '@media (prefers-reduced-motion:no-preference){.cmp-root{animation:cmpfade .14s ease-out}@keyframes cmpfade{from{opacity:0}to{opacity:1}}}'
  ].join('\n');

  var root = null;
  var st = null; // { key, group, i, mode, active, lastFocus }
  var touchX = null;

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function injectStyle() {
    if (document.getElementById('cmp-style')) return;
    var s = document.createElement('style');
    s.id = 'cmp-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function pinsHtml(slide) {
    if (!slide.notes) return '';
    return slide.notes.map(function (n, k) {
      return '<button type="button" class="cmp-pin ' + slide.side + '" data-n="' + k + '" style="left:' + n.x + '%;top:' + n.y + '%" aria-label="Note ' + (k + 1) + '">' + (k + 1) + '</button>';
    }).join('');
  }

  function notesHtml(slide) {
    if (!slide.notes) return '';
    var items = slide.notes.map(function (n, k) {
      var ans = n.answers ? '<span class="cmp-ans">Answers question ' + n.answers.join(', ') + '</span>' : '';
      return '<li class="cmp-note" data-n="' + k + '"><span class="cmp-num ' + slide.side + '">' + (k + 1) + '</span><span>' + esc(n.text) + ans + '</span></li>';
    }).join('');
    var link = slide.footnoteLink
      ? ' <button type="button" class="cmp-link" data-act="open-group" data-group="' + esc(slide.footnoteLink.group) + '" data-index="' + (slide.footnoteLink.index || 0) + '">' + esc(slide.footnoteLink.label) + '</button>'
      : '';
    var foot = slide.footnote ? '<p class="cmp-foot-note">' + esc(slide.footnote) + link + '</p>' : '';
    return '<ol class="cmp-notes">' + items + '</ol>' + foot;
  }

  function figureHtml(slide) {
    var ratio = GROUPS[st.group].ratio;
    var style = ratio ? ' style="aspect-ratio:' + ratio + ';object-fit:fill"' : '';
    return '<div class="cmp-stage"><div class="cmp-wrap"><img class="cmp-img ' + slide.side + '" src="' + esc(slide.src) + '" alt="' + esc(slide.alt || '') + '" draggable="false" decoding="sync"' + style + '>' + pinsHtml(slide) + '</div></div>';
  }

  // Load and decode an image before it is shown, so the swap never flashes a half-loaded picture.
  var decoded = {};
  function ready(src) {
    if (!decoded[src]) {
      decoded[src] = new Promise(function (resolve) {
        var im = new Image();
        im.src = src;
        if (im.decode) im.decode().then(resolve, resolve);
        else { im.onload = resolve; im.onerror = resolve; }
      });
    }
    return decoded[src];
  }

  function panelHtml(slide) {
    if (slide.notes) {
      return '<aside class="cmp-panel"><h3 class="cmp-h">' + esc(slide.heading || '') + '</h3>' + notesHtml(slide) + '</aside>';
    }
    return '<aside class="cmp-panel"><h3 class="cmp-h">' + esc(slide.label) + '</h3><p class="cmp-caption' + (slide.quote ? ' quote' : '') + '">' + esc(slide.caption || '') + '</p></aside>';
  }

  function render() {
    var g = GROUPS[st.group];
    var side = st.mode === 'side' && g.sideBySide;
    var slide = g.slides[st.i];
    var total = g.slides.length;
    var body;

    if (side) {
      body = g.slides.slice(0, 2).map(function (s) {
        return '<div class="cmp-col"><div class="cmp-col-head"><span class="cmp-chip ' + s.side + '">' + esc(s.label) + '</span></div>' + figureHtml(s) + panelHtml(s) + '</div>';
      }).join('');
    } else {
      body = figureHtml(slide) + panelHtml(slide);
    }

    var toggle = g.sideBySide
      ? '<button type="button" class="cmp-btn" data-act="side" aria-pressed="' + side + '">Side by side <kbd>S</kbd></button>'
      : '';
    var chip = side ? '' : '<span class="cmp-chip ' + slide.side + '">' + esc(slide.label) + '</span>';
    var count = side ? '' : '<span class="cmp-count" aria-live="polite">' + (st.i + 1) + ' / ' + total + '</span>';
    var prevDis = side || st.i === 0 ? ' disabled' : '';
    var nextDis = side || st.i === total - 1 ? ' disabled' : '';

    root.innerHTML =
      '<div class="cmp-head">' + chip + '<span class="cmp-title">' + esc(g.title) + '</span>' + count +
      '<span class="cmp-spacer"></span>' + toggle +
      '<button type="button" class="cmp-btn cmp-x" data-act="close" aria-label="Close (Esc)">×</button></div>' +
      '<div class="cmp-main">' +
      '<button type="button" class="cmp-arrow side-arrow" data-act="prev" aria-label="Previous (Left arrow)"' + prevDis + '>←</button>' +
      '<div class="cmp-body' + (side ? ' side' : '') + '" data-body>' + body + '</div>' +
      '<button type="button" class="cmp-arrow side-arrow" data-act="next" aria-label="Next (Right arrow)"' + nextDis + '>→</button>' +
      '</div>' +
      (side ? '' : '<div class="cmp-nav"><button type="button" class="cmp-arrow" data-act="prev" aria-label="Previous"' + prevDis + '>←</button><button type="button" class="cmp-arrow" data-act="next" aria-label="Next"' + nextDis + '>→</button></div>');

    root.setAttribute('aria-label', g.title + ' before and after');
    var keep = root.querySelector('[data-act="close"]');
    if (keep && !root.contains(document.activeElement)) keep.focus();
  }

  function setActive(n, on) {
    var sel = '[data-n="' + n + '"]';
    var els = root.querySelectorAll(sel);
    for (var k = 0; k < els.length; k++) els[k].classList.toggle('on', on);
  }

  function go(delta) {
    var g = GROUPS[st.group];
    var next = Math.max(0, Math.min(g.slides.length - 1, st.i + delta));
    if (next === st.i) return;
    var token = st;
    ready(g.slides[next].src).then(function () {
      if (st !== token) return; // closed or reopened while loading
      st.i = next;
      render();
      refocus('[data-act="' + (delta > 0 ? 'next' : 'prev') + '"]');
    });
  }

  function refocus(sel) {
    var b = root.querySelector(sel + ':not(:disabled)');
    if (b) b.focus();
  }

  function toggleSide() {
    var g = GROUPS[st.group];
    if (!g.sideBySide) return;
    st.mode = st.mode === 'side' ? 'single' : 'side';
    render();
    refocus('[data-act="side"]');
  }

  function open(key, index, mode, from) {
    var g = GROUPS[key];
    if (!g) return;
    injectStyle();
    close(true);
    st = { key: key, group: key, i: Math.max(0, Math.min(g.slides.length - 1, index || 0)), mode: mode === 'side' ? 'side' : 'single', lastFocus: from || document.activeElement };
    root = document.createElement('div');
    root.className = 'cmp-root';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    document.body.appendChild(root);
    document.documentElement.style.overflow = 'hidden';
    g.slides.forEach(function (s) { ready(s.src); });
    render();
  }

  function close(silent) {
    if (!root) return;
    root.parentNode.removeChild(root);
    root = null;
    document.documentElement.style.overflow = '';
    var back = st && st.lastFocus;
    st = null;
    if (!silent && back && back.focus) { try { back.focus(); } catch (e) { /* ignore */ } }
  }

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;

    if (root && root.contains(t)) {
      var actEl = t.closest('[data-act]');
      if (actEl) {
        var act = actEl.getAttribute('data-act');
        if (act === 'close') close();
        else if (act === 'prev') go(-1);
        else if (act === 'next') go(1);
        else if (act === 'side') toggleSide();
        else if (act === 'open-group') open(actEl.getAttribute('data-group'), parseInt(actEl.getAttribute('data-index') || '0', 10), null, st && st.lastFocus);
        return;
      }
      var pin = t.closest('.cmp-pin');
      if (pin) { setActive(pin.getAttribute('data-n'), true); return; }
      // click on the dark backdrop (not on image, panel, arrows or header controls) closes
      if (!t.closest('.cmp-wrap, .cmp-panel, .cmp-head, .cmp-arrow, .cmp-chip')) close();
      return;
    }

    var opener = t.closest('[data-compare-open]');
    if (opener) {
      e.preventDefault();
      open(opener.getAttribute('data-compare-open'), 0, opener.getAttribute('data-compare-mode'), opener);
      return;
    }
    var item = t.closest('[data-compare]');
    if (item) {
      e.preventDefault();
      open(item.getAttribute('data-compare'), parseInt(item.getAttribute('data-compare-index') || '0', 10), null, item);
    }
  });

  document.addEventListener('keydown', function (e) {
    if (!root) {
      var el = e.target && e.target.closest ? e.target.closest('[data-compare]') : null;
      if (el && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        open(el.getAttribute('data-compare'), parseInt(el.getAttribute('data-compare-index') || '0', 10), null, el);
      }
      return;
    }
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    else if (e.key === 'Home') { e.preventDefault(); go(-999); }
    else if (e.key === 'End') { e.preventDefault(); go(999); }
    else if ((e.key === 's' || e.key === 'S') && !e.metaKey && !e.ctrlKey) { e.preventDefault(); toggleSide(); }
    else if (e.key === 'Tab') {
      var f = root.querySelectorAll('button:not(:disabled)');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }, true);

  document.addEventListener('mouseover', function (e) {
    if (!root || !e.target.closest) return;
    var el = e.target.closest('.cmp-pin, .cmp-note');
    if (!el) return;
    setActive(el.getAttribute('data-n'), true);
  });
  document.addEventListener('mouseout', function (e) {
    if (!root || !e.target.closest) return;
    var el = e.target.closest('.cmp-pin, .cmp-note');
    if (!el) return;
    setActive(el.getAttribute('data-n'), false);
  });
  document.addEventListener('focusin', function (e) {
    if (!root || !e.target.closest) return;
    var el = e.target.closest('.cmp-pin');
    if (el) setActive(el.getAttribute('data-n'), true);
  });
  document.addEventListener('focusout', function (e) {
    if (!root || !e.target.closest) return;
    var el = e.target.closest('.cmp-pin');
    if (el) setActive(el.getAttribute('data-n'), false);
  });

  document.addEventListener('touchstart', function (e) {
    touchX = root && e.touches.length === 1 ? e.touches[0].clientX : null;
  }, { passive: true });
  document.addEventListener('touchend', function (e) {
    if (!root || touchX === null) return;
    var dx = e.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(dx) > 60) go(dx < 0 ? 1 : -1);
  }, { passive: true });

  window.CompareViewer = { open: open, close: close, groups: GROUPS };
})();
