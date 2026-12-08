/*
 * "Three locks" illustration for the runtime case study (decision 2, the anatomy of the stepper).
 *
 * The installation stepper on the left, and the three systems the Runtime needs access to on
 * the right: their servers, their code and Codefresh. Each step opens part of one lock, and a
 * lock opens once all of its steps are done. Readers click through it with Next / Back or by
 * clicking a step. The panel underneath says what each step does and why it comes there.
 *
 * It lives in its own file because the page template rewrites inline markup. This script fills
 * any element with data-locks-illustration once it appears on the page.
 * On screens 760px and narrower the stepper stacks above the diagram and the step-to-lock line
 * is hidden. Reduced motion turns off the moving line and the spin.
 */
(function () {
  'use strict';

  var STEPS = [
    ['Choose Git Provider', 'code', 'Tell the Runtime where the team keeps its code: GitHub, GitLab or Bitbucket.', 'It comes first because the rest of the setup is shaped by it, from the install command to the Git steps at the end.'],
    ['Cluster Requirements Check', 'srv', "Make sure the customer's servers can host the Runtime.", 'Before anything is installed, so a missing permission or tool shows up now, not halfway through.'],
    ['Choose Update Channel', 'srv', 'Decide how the Runtime gets updates once it lives there.', "It's one of the install settings, so it has to be decided before the install command is written."],
    ['Configure Runtime Installation', 'cf', 'Name the Runtime and create the key that ties it to this Codefresh account.', 'Everything entered here, including the Codefresh key, is written into the install command in the next step.'],
    ['Installing', 'srv', "The customer runs one command on their servers, and the Runtime moves in.", "It's the only step that leaves Codefresh: the command runs in the customer's terminal. Everything after it needs the Runtime to exist."],
    ['Configure Git Credentials', 'code', "Give the Runtime permission to read the team's code.", "Only now, because the credentials are stored inside the Runtime, which didn't exist until the last step."],
    ['Connect Git repository', 'code', 'Point it at the repository it should watch.', 'It needs the credentials from the step before to be able to read the repository.'],
    ['Configure as Argo Application', 'cf', 'Register the Runtime so Codefresh can follow and manage it.', 'Last, because it registers everything set up so far as one application Codefresh can follow.']
  ];
  // Diagram coordinates are relative to the diagram box (450 x 510), which sits at left 450 on desktop.
  var DX = 450, O = { x: 215, y: 262 };
  var SYS = {
    srv:  { name: 'Their servers', sub: 'Where the app runs', tile: [110, 100], lock: [158, 181] },
    code: { name: 'Their code', sub: 'What developers write', tile: [332, 140], lock: [285, 201] },
    cf:   { name: 'Codefresh', sub: 'Where the team follows releases', tile: [235, 445], lock: [225, 358] }
  };
  STEPS.forEach(function (s) { SYS[s[1]].n = (SYS[s[1]].n || 0) + 1; });

  var CF_PATHS = '<path d="M16.405 5.152C19.51 8.785 20.787 13.63 19.84 18.319C24.706 16.382 26.6 13.123 27.172 9.864C27.172 9.864 28.824 3.677 31.422 1.123C26.336 1.894 25.829 -.11 16.405 5.152Z" fill="currentColor"/><path d="M8.609 11.472C7.596 8.323 5.835 5.46 3.479 3.127C3.479 3.127 10.569 4.998 14.664 18.231C10.811 17.064 9.16 13.255 8.609 11.472ZM17.395 20.125C17.505 19.486 19.398 13.079 15.655 7.883C9.424 .969 0 0 0 0C1.828 3.545 1.894 6.87 3.897 13.629C6.319 20.631 15.303 21.094 15.963 21.116C16.558 22.062 17.945 23.339 21.116 24L21.468 22.327C18.738 21.754 17.747 20.697 17.395 20.125Z" fill="currentColor"/>';
  var ICON = {
    srv: function (s) { return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="2.5" width="11" height="19" rx="2.8" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="9" y="16" width="6" height="2.4" rx="1.2" fill="currentColor"/></svg>'; },
    code: function (s) { return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7.5 4.5 12 9 16.5M15 7.5l4.5 4.5-4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>'; },
    cf: function (s) { return '<svg width="' + Math.round(s * 1.3) + '" height="' + s + '" viewBox="0 0 32 24" aria-hidden="true">' + CF_PATHS + '</svg>'; }
  };
  var LOCK = '<path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>';
  var UNLOCK = '<path d="M8 11V8a4 4 0 0 1 7.6-1.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>';
  var CHECK = '<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var SYNC = '<svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 12a7.5 7.5 0 0 1-12.8 5.3M4.5 12a7.5 7.5 0 0 1 12.8-5.3M17.5 3.2v3.6h-3.6M6.5 20.8v-3.6h3.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  var CSS = [
    '.lk-wrap{width:100%;max-width:900px;font-family:Inter,system-ui,sans-serif;color:#3d4550}',
    '.lk-fit{width:100%}',
    '.lk-stage{position:relative;width:900px;height:510px;box-sizing:border-box;background:#fafaf9;border:1px solid #efeeec;border-radius:28px;overflow:hidden}',
    '.lk-tether{position:absolute;left:0;top:0;pointer-events:none}',
    '.lk-tether path{stroke-dasharray:6 6;animation:lk-dash .6s linear infinite}',
    '@keyframes lk-dash{to{stroke-dashoffset:-12}}',
    /* stepper, a copy of the real installation UI */
    '.lk-stepper{position:absolute;left:28px;top:24px;width:322px;box-sizing:border-box;padding:18px 18px 26px;background:#f6f7fc;border-radius:16px;box-shadow:0 0 0 1px rgba(13,17,23,.05),0 10px 28px -16px rgba(13,17,23,.2)}',
    '.lk-ph{font-size:13px;color:#8b8fc0;font-weight:500;height:32px;display:flex;align-items:center}',
    '.lk-row{all:unset;box-sizing:border-box;width:100%;min-height:44px;display:flex;align-items:center;gap:14px;position:relative;cursor:pointer;font-family:inherit}',
    '.lk-row:focus-visible{outline:2px solid #12a594;outline-offset:2px;border-radius:8px}',
    '.lk-row .c{width:26px;height:26px;border-radius:50%;box-sizing:border-box;border:1.5px solid #aab0c8;color:#8b90a8;font-size:11.5px;font-weight:500;display:flex;align-items:center;justify-content:center;flex:none;background:#f6f7fc;position:relative;z-index:1;transition:all .25s}',
    '.lk-row .t{font-size:13px;color:#8b90a8;flex:1;white-space:nowrap;transition:color .25s}',
    '.lk-row .s{width:20px;display:flex;justify-content:center;color:#c4c7d6;transition:color .25s}',
    '.lk-row:not(.last)::after{content:"";position:absolute;left:12.25px;top:35px;height:18px;width:1.5px;background:#d9dce8}',
    '.lk-row.done .c{border-color:#1bb5a4;background:#e3f6f3;color:#1bb5a4}',
    '.lk-row.done .t{color:#1f2340}.lk-row.done::after{background:#1bb5a4}',
    '.lk-row.cur .c{background:#12a594;border-color:#12a594;color:#fff}',
    '.lk-row.cur .t{color:#1f2340;font-weight:600}',
    '.lk-row.done .s{color:#6b7280}.lk-row.cur .s{color:#15803d}',
    '.lk-row:hover .t{color:#1f2340}',
    /* diagram */
    '.lk-dia{position:absolute;left:' + DX + 'px;top:0;width:450px;height:510px}',
    '.lk-dia>svg{position:absolute;left:0;top:0}',
    '.lk-tile{position:absolute;transform:translate(-50%,-50%);background:#fff;border-radius:14px;box-shadow:0 0 0 1px rgba(13,17,23,.06),0 8px 24px -12px rgba(13,17,23,.12);padding:10px 14px;display:flex;align-items:center;gap:9px;font-size:13px;font-weight:600;color:#0d1117;white-space:nowrap;transition:box-shadow .3s}',
    '.lk-tile.on{box-shadow:0 0 0 1.5px #15803d,0 8px 24px -12px rgba(21,128,61,.33)}',
    '.lk-tile .x{display:flex;flex-direction:column;gap:2px}.lk-tile small{font-size:11px;font-weight:400;color:#6b7280}',
    '.lk-tile .i{width:30px;height:30px;border-radius:8px;background:#f0f0ef;display:flex;align-items:center;justify-content:center;color:#0d1117}',
    '.lk-tile .i.cf{background:#ecfdf5;color:#0BA890}',
    '.lk-lock{position:absolute;transform:translate(-50%,-50%)}',
    '.lk-lock .b{position:relative;width:32px;height:32px;border-radius:50%;background:#fff;box-shadow:0 0 0 1px rgba(13,17,23,.14),0 4px 10px -4px rgba(13,17,23,.15);display:flex;align-items:center;justify-content:center;color:#0d1117;transition:all .35s}',
    '.lk-lock.flash .b{box-shadow:0 0 0 5px rgba(21,128,61,.15),0 0 0 1px #15803d}',
    '.lk-lock.open .b{background:#15803d;color:#fff;box-shadow:0 6px 14px -6px rgba(21,128,61,.6)}',
    '.lk-ring{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) rotate(-90deg);overflow:visible}',
    '.lk-ring path{transition:stroke .3s}',
    '.lk-orb{position:absolute;left:' + O.x + 'px;top:' + O.y + 'px;width:68px;height:68px;transform:translate(-50%,-50%);border-radius:50%;background:#fff;box-shadow:0 0 0 1.5px #15803d;display:flex;align-items:center;justify-content:center;color:#15803d;transition:all .4s}',
    '.lk-orb.run{background:#15803d;color:#fff;box-shadow:0 10px 24px -8px rgba(21,128,61,.6)}',
    '.lk-orb.run svg{animation:lk-spin 6s linear infinite}',
    '@keyframes lk-spin{to{transform:rotate(360deg)}}',
    '.lk-tag{position:absolute;left:' + O.x + 'px;top:' + (O.y + 46) + 'px;transform:translateX(-50%);font-size:11px;font-weight:600;color:#6b7280;white-space:nowrap}',
    '.lk-tag.run{color:#15803d}',
    /* caption, controls, notes */
    '.lk-bar{display:flex;align-items:flex-start;gap:16px;margin-top:20px}',
    '.lk-cap{flex:1;min-height:44px}.lk-cap b{display:block;color:#0d1117;font-size:15px;line-height:1.4;margin-bottom:2px}.lk-cap span{font-size:14px;line-height:1.5}',
    '.lk-cap em{font-style:normal;font-size:11px;font-weight:600;color:#15803d;background:#dcfce7;border-radius:99px;padding:2px 8px;margin-left:6px;vertical-align:2px;white-space:nowrap}',
    '.lk-btns{display:flex;gap:8px;flex:none}',
    '.lk-btn{font:600 13px Inter,system-ui,sans-serif;border:0;border-radius:99px;padding:10px 16px;cursor:pointer}',
    '.lk-next{background:#0d1117;color:#fff}.lk-back{background:#f0f0ef;color:#0d1117}',
    '.lk-btn:disabled{opacity:.35;cursor:default}',
    '.lk-notes{display:grid;grid-template-columns:1fr 1fr;gap:28px;margin-top:14px;padding-top:16px;border-top:1px solid #e7e5e4}',
    '.lk-notes h4{margin:0 0 4px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#6b7280;font-weight:600}',
    '.lk-notes p{margin:0;font-size:14.5px;line-height:1.6;color:#3d4550}',
    /* phones: stepper on top, diagram below, no step-to-lock line */
    '@media (max-width:760px){',
    ' .lk-stage{width:auto;height:auto;padding:12px;display:flex;flex-direction:column;gap:4px;border-radius:20px}',
    ' .lk-tether{display:none}',
    ' .lk-stepper{position:relative;left:auto;top:auto;width:auto;padding:14px 14px 20px}',
    ' .lk-row .t{white-space:normal;line-height:1.3;padding:6px 0}',
    ' .lk-dia{position:relative;left:auto;margin:0 auto}',
    ' .lk-tile small{font-size:12.5px}.lk-tile{font-size:14px}',
    ' .lk-bar{flex-direction:column;gap:12px}',
    ' .lk-notes{grid-template-columns:1fr;gap:16px}',
    '}',
    '@media (prefers-reduced-motion:reduce){.lk-tether path,.lk-orb.run svg{animation:none}.lk-row .c,.lk-lock .b,.lk-orb{transition:none}}'
  ].join('\n');

  function ringSvg(n) {
    var r = 24, g = 16, o = '<svg class="lk-ring" width="58" height="58" viewBox="-29 -29 58 58" aria-hidden="true"><circle r="29" fill="#fafaf9"/>';
    for (var i = 0; i < n; i++) {
      var a0 = (i * 360 / n + g / 2) * Math.PI / 180, a1 = ((i + 1) * 360 / n - g / 2) * Math.PI / 180;
      o += '<path d="M' + (r * Math.cos(a0)).toFixed(2) + ' ' + (r * Math.sin(a0)).toFixed(2) + ' A' + r + ' ' + r + ' 0 0 1 ' + (r * Math.cos(a1)).toFixed(2) + ' ' + (r * Math.sin(a1)).toFixed(2) + '" fill="none" stroke="#d6d3d1" stroke-width="3.5" stroke-linecap="round"/>';
    }
    return o + '</svg>';
  }

  function build() {
    var h = '<div class="lk-fit"><div class="lk-stage">';
    h += '<svg class="lk-tether" width="900" height="510" viewBox="0 0 900 510"><path fill="none" stroke="#15803d" stroke-width="1.5" opacity="0"/></svg>';
    h += '<div class="lk-stepper"><div class="lk-ph">Setup &amp; Installation</div>';
    STEPS.forEach(function (s, i) {
      if (i === 5) h += '<div class="lk-ph">Configuration &amp; Management</div>';
      h += '<button type="button" class="lk-row' + (i === 4 || i === 7 ? ' last' : '') + '" data-i="' + i + '"><span class="c">' + (i < 5 ? i + 1 : i - 4) + '</span><span class="t">' + s[0] + '</span><span class="s">' + ICON[s[1]](13) + '</span></button>';
    });
    h += '</div><div class="lk-dia"><svg width="450" height="510" viewBox="0 0 450 510" aria-hidden="true">';
    Object.keys(SYS).forEach(function (k) {
      var s = SYS[k];
      h += '<path data-link="' + k + '" d="M' + O.x + ' ' + O.y + ' L' + s.tile[0] + ' ' + s.tile[1] + '" fill="none" stroke="#c9c6c2" stroke-width="1.5" stroke-dasharray="4 5"/>';
    });
    h += '</svg>';
    Object.keys(SYS).forEach(function (k) {
      var s = SYS[k];
      h += '<div class="lk-tile" data-tile="' + k + '" style="left:' + s.tile[0] + 'px;top:' + s.tile[1] + 'px"><span class="i' + (k === 'cf' ? ' cf' : '') + '">' + ICON[k](k === 'cf' ? 13 : 17) + '</span><span class="x">' + s.name + '<small>' + s.sub + '</small></span></div>';
      h += '<div class="lk-lock" data-lock="' + k + '" style="left:' + s.lock[0] + 'px;top:' + s.lock[1] + 'px">' + ringSvg(s.n) + '<div class="b"><svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><g>' + LOCK + '</g></svg></div></div>';
    });
    h += '<div class="lk-orb">' + SYNC + '</div><div class="lk-tag">Runtime · waiting</div></div>';
    h += '</div></div>';
    h += '<div class="lk-bar"><div class="lk-cap" aria-live="polite"></div><div class="lk-btns"><button type="button" class="lk-btn lk-back">Back</button><button type="button" class="lk-btn lk-next">Start</button></div></div>';
    h += '<div class="lk-notes"><div><h4>What it does</h4><p class="lk-what"></p></div><div><h4>Why it comes here</h4><p class="lk-why"></p></div></div>';
    return h;
  }

  function phone() { return window.innerWidth <= 760; }

  function fit(host) {
    var stage = host.querySelector('.lk-stage'), dia = host.querySelector('.lk-dia');
    if (!stage) return;
    if (phone()) {
      stage.style.zoom = 1;
      var w = stage.clientWidth - 24;
      dia.style.zoom = Math.min(1, w / 450);
    } else {
      dia.style.zoom = 1;
      stage.style.zoom = Math.min(1, host.clientWidth / 900);
    }
    host._lkGo(host._lkCur || 0);
  }

  function wire(host) {
    var q = function (s) { return host.querySelector(s); };
    var rows = [].slice.call(host.querySelectorAll('.lk-row'));
    var tether = q('.lk-tether path'), stepper = q('.lk-stepper'), stage = q('.lk-stage');

    function go(n) {
      var cur = host._lkCur = Math.max(0, Math.min(8, n)), all = cur === 8;
      var cnt = { srv: 0, code: 0, cf: 0 };
      for (var i = 0; i < cur; i++) cnt[STEPS[i][1]]++;
      rows.forEach(function (r, i) {
        var done = i < cur - 1 || (all && i === 7), c = !all && i === cur - 1;
        r.className = 'lk-row' + (i === 4 || i === 7 ? ' last' : '') + (done ? ' done' : '') + (c ? ' cur' : '');
        r.setAttribute('aria-current', c ? 'step' : 'false');
        r.querySelector('.c').innerHTML = done ? CHECK : (i < 5 ? i + 1 : i - 4);
      });
      Object.keys(SYS).forEach(function (k) {
        var s = SYS[k], open = cnt[k] === s.n, lock = q('[data-lock="' + k + '"]');
        [].forEach.call(lock.querySelectorAll('.lk-ring path'), function (p, j) { p.setAttribute('stroke', j < cnt[k] ? '#15803d' : '#d6d3d1'); });
        lock.className = 'lk-lock' + (open ? ' open' : '') + (cur && !all && STEPS[cur - 1][1] === k && !open ? ' flash' : '');
        lock.querySelector('g').innerHTML = open ? UNLOCK : LOCK;
        var link = q('[data-link="' + k + '"]');
        link.setAttribute('stroke', open ? '#15803d' : '#c9c6c2');
        link.setAttribute('stroke-dasharray', open ? 'none' : '4 5');
        q('[data-tile="' + k + '"]').className = 'lk-tile' + (open ? ' on' : '');
      });
      q('.lk-orb').className = 'lk-orb' + (all ? ' run' : '');
      var tag = q('.lk-tag');
      tag.textContent = all ? 'Runtime · running' : 'Runtime · waiting';
      tag.className = 'lk-tag' + (all ? ' run' : '');

      if (cur && !all && !phone()) {
        var z = stage.getBoundingClientRect().width / 900 || 1;
        var sr = stage.getBoundingClientRect(), rr = rows[cur - 1].getBoundingClientRect();
        var x0 = (stepper.getBoundingClientRect().right - sr.left) / z + 2, y0 = (rr.top - sr.top + rr.height / 2) / z;
        var L = SYS[STEPS[cur - 1][1]].lock, x1 = DX + L[0] - 30, y1 = L[1], mx = (x0 + x1) / 2;
        tether.setAttribute('d', 'M' + x0 + ' ' + y0 + ' C' + mx + ' ' + y0 + ' ' + mx + ' ' + y1 + ' ' + x1 + ' ' + y1);
        tether.setAttribute('opacity', 1);
      } else tether.setAttribute('opacity', 0);

      var cap = q('.lk-cap'), what = q('.lk-what'), why = q('.lk-why');
      if (!cur) {
        cap.innerHTML = '<b>Three locks stand between the Runtime and its job.</b><span>Step through the installation to see which lock each step opens.</span>';
        what.textContent = "Each step in the installation hands the Runtime part of a key: to the customer's servers, to their code, or to their Codefresh account.";
        why.textContent = 'The order follows what each step depends on. Settings come before the install command, and anything stored inside the Runtime waits until it exists. The two phases split where the command leaves Codefresh for the terminal.';
      } else if (all) {
        cap.innerHTML = '<b>All three open. The Runtime is running.</b><span>It can now read the code, run on the servers, and report back to Codefresh.</span>';
        what.textContent = 'With all three open, the Runtime can watch the code, put each new version live on the servers, and report every release back to Codefresh.';
        why.textContent = 'Nothing can be skipped: each lock belongs to a different system, and only the customer can open it.';
      } else {
        var s = STEPS[cur - 1], sys = SYS[s[1]], o = cnt[s[1]] === sys.n;
        cap.innerHTML = '<b>' + s[0] + (o ? '<em>' + sys.name + ' unlocked</em>' : '') + '</b><span>Opens: ' + sys.name + ' · step ' + cnt[s[1]] + ' of ' + sys.n + '</span>';
        what.textContent = s[2];
        why.textContent = s[3];
      }
      q('.lk-back').disabled = !cur;
      q('.lk-next').textContent = !cur ? 'Start' : all ? 'Replay' : 'Next step';
    }
    host._lkGo = go;
    rows.forEach(function (r, i) { r.addEventListener('click', function () { go(i + 1); }); });
    q('.lk-next').addEventListener('click', function () { go(host._lkCur === 8 ? 0 : (host._lkCur || 0) + 1); });
    q('.lk-back').addEventListener('click', function () { go((host._lkCur || 0) - 1); });
  }

  function mount() {
    var hosts = document.querySelectorAll('[data-locks-illustration]:not([data-lk-ready])');
    if (!hosts.length) return;
    if (!document.getElementById('lk-illustration-css')) {
      var st = document.createElement('style');
      st.id = 'lk-illustration-css';
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    hosts.forEach(function (h) {
      h.setAttribute('data-lk-ready', '');
      h.classList.add('lk-wrap');
      h.innerHTML = build();
      wire(h);
      fit(h);
    });
  }

  window.addEventListener('resize', function () {
    document.querySelectorAll('[data-lk-ready]').forEach(fit);
  });

  function start() {
    mount();
    new MutationObserver(mount).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
