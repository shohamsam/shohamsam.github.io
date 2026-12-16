/*
 * "One release, three phases" illustration for the Lifecycle case study (Why Lifecycles matter).
 *
 * Built in the same visual language as the Runtime case study's three-locks illustration:
 * a soft stage, white tiles, green for progress, a lock on the manual gate, a marching dashed
 * line while something is moving, and a caption with "What happens" / "Why it works this way".
 *
 * A release node sits at the start of the row. Each step sends it along the next connector
 * (marching green dashes), then the environments in that phase deploy (a green fill sweeps each
 * row, a little after the one before). The connector into Production marches in orange up to
 * the lock and waits there until sign-off.
 *
 * It plays on its own while it is on screen (a few seconds per step, then it loops). Clicking
 * Back, Next or a step dot hands control to the reader; the play button resumes. Moving forward
 * one step animates; jumping or going back shows the end state at once.
 *
 * Fills any element with data-phases-illustration. On screens 760px and narrower the row stacks
 * and the connectors run downwards. Reduced motion turns off autoplay and the moving parts.
 */
(function () {
  'use strict';

  var PHASES = [
    { name: 'Dev', rule: 'Auto', envs: ['Development'] },
    { name: 'Test', rule: 'Auto', envs: ['Staging', 'QA'] },
    { name: 'Production', rule: 'Manual', envs: ['Prod-US-East', 'Prod-US-West', 'Prod-EU'] }
  ];

  // Per step: phases fully done, connector states ('' idle, 'open' travelled, 'wait' held at the
  // lock) for release->Dev, Dev->Test and Test->Production, the status line and the copy.
  var STEPS = [
    { done: 0, gates: ['', '', ''], tag: 'Release 1.4.0 · not created yet',
      cap: ['A lifecycle is the route every release takes to production.', 'Follow one release through it.'],
      what: 'Environments are grouped into phases: here Dev, Test and Production. A release moves through them in order.',
      why: 'Grouping lets a team set rules once for a whole stage, instead of once for every environment in it.' },
    { done: 1, gates: ['open', '', ''], tag: 'Release 1.4.0 · in Dev',
      cap: ['The release is created and lands in Dev.', 'Phase 1 · deploys on its own'],
      what: 'The release deploys to Development the moment it is created.',
      why: 'Dev is set to Auto. Early environments are low risk, so nobody needs to press anything.' },
    { done: 2, gates: ['open', 'open', ''], tag: 'Release 1.4.0 · in Test',
      cap: ['It moves into Test.', 'Phase 2 · two environments, one rule'],
      what: 'It deploys to Staging and QA at the same time.',
      why: 'Both sit in one phase, so both must succeed before the release can move on. The rule is set once, for the phase.' },
    { done: 2, gates: ['open', 'open', 'wait'], tag: 'Release 1.4.0 · waiting for sign-off',
      cap: ['It stops at the door to Production.', 'Phase 3 · needs sign-off'],
      what: 'The release waits. Nothing reaches Production until someone approves it.',
      why: 'Production is where customers see the change, so this phase is set to Manual.' },
    { done: 3, gates: ['open', 'open', 'open'], tag: 'Release 1.4.0 · live',
      cap: ['Approved. It is live in all three regions.', 'Production unlocked'],
      what: 'One approval deploys the release to Prod-US-East, Prod-US-West and Prod-EU.',
      why: 'Three regions, one rule. Without phases, each region would need its own approval setting.' }
  ];
  var LAST = STEPS.length - 1;
  var DUR = [3800, 4000, 4600, 4000, 5800];   // how long autoplay stays on each step
  var TRAVEL = 900, DEPLOY = 1100, STAGGER = 220; // the moving part of a forward step

  var PAUSE = '<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.2" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1.2" fill="currentColor"/></svg>';
  var PLAY = '<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5L8 5.5Z" fill="currentColor"/></svg>';
  var CHECK = '<svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var RING = '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="7.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-dasharray="3.2 3" stroke-linecap="round"/></svg>';
  var ENV = '<svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="6" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="3.5" y="13.5" width="17" height="6" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="7.5" cy="7.5" r="1.1" fill="currentColor"/><circle cx="7.5" cy="16.5" r="1.1" fill="currentColor"/></svg>';
  var PKG = '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 20 7.5v9L12 21l-8-4.5v-9L12 3ZM4 7.5 12 12l8-4.5M12 12v9" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>';
  var BOLT = '<svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 3 5 13.5h6L10 21l8-10.5h-6L13 3Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
  function lockSvg(open) {
    return '<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="' + (open ? 'M8 11V8a4 4 0 0 1 7.6-1.8' : 'M8 11V8a4 4 0 0 1 8 0v3') + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  }

  var CSS = [
    '.pl-wrap{width:100%;max-width:960px;font-family:Inter,system-ui,sans-serif;color:#3d4550}',
    '.pl-stage{position:relative;background:#fff;border:1px solid #ebe9e6;border-radius:28px;padding:24px 28px 30px}',
    '.pl-top{display:flex;align-items:center;gap:10px;margin-bottom:22px}',
    '.pl-status{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600;color:#0d1117}',
    '.pl-status i{width:8px;height:8px;border-radius:50%;background:#c9c6c2;transition:background .3s}',
    '.pl-status.go i{background:#15803d}.pl-status.wait i{background:#ea580c}',
    '.pl-row{display:grid;grid-template-columns:64px 44px 1fr 52px 1fr 52px 1fr;align-items:center}',
    /* release node, like the Runtime orb */
    '.pl-rel{display:flex;flex-direction:column;align-items:center;gap:8px}',
    '.pl-orb{width:56px;height:56px;border-radius:50%;background:#fff;box-shadow:0 0 0 1.5px #c9c6c2;display:flex;align-items:center;justify-content:center;color:#8b8f99;transition:all .4s}',
    '.pl-rel.made .pl-orb{box-shadow:0 0 0 1.5px #15803d;color:#15803d}',
    '.pl-rel.live .pl-orb{background:#15803d;color:#fff;box-shadow:0 10px 24px -8px rgba(21,128,61,.6)}',
    '.pl-rel small{font-size:11px;font-weight:600;color:#6b7280}',
    /* phases */
    '.pl-ph{align-self:stretch;background:#fff;border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:12px;min-width:0;box-shadow:0 0 0 1px rgba(13,17,23,.07),0 8px 24px -14px rgba(13,17,23,.16);transition:box-shadow .3s}',
    '.pl-ph.cur{box-shadow:0 0 0 1.5px #15803d,0 10px 26px -12px rgba(21,128,61,.3)}',
    '.pl-hd{display:flex;align-items:center;gap:9px}',
    '.pl-n{width:26px;height:26px;border-radius:50%;box-sizing:border-box;border:1.5px solid #c9c6c2;color:#8b8f99;font-size:11.5px;font-weight:600;display:flex;align-items:center;justify-content:center;flex:none;transition:all .3s}',
    '.pl-ph.done .pl-n{border-color:#15803d;background:#15803d;color:#fff}',
    '.pl-ph.cur:not(.done) .pl-n{border-color:#15803d;color:#15803d}',
    '.pl-nm{font-size:14px;font-weight:600;color:#0d1117;flex:1}',
    '.pl-rule{font-size:11px;font-weight:600;color:#6b7280;background:#f4f4f3;border-radius:99px;padding:3px 9px;white-space:nowrap}',
    '.pl-rule.man{color:#c2410c;background:#fff7ed}',
    '.pl-envs{display:flex;flex-direction:column;gap:6px}',
    '.pl-env{position:relative;overflow:hidden;display:flex;align-items:center;gap:9px;background:#fafaf9;border-radius:10px;padding:8px 10px;font-size:13px;font-weight:500;color:#6b7280;transition:color .3s}',
    '.pl-env::before{content:"";position:absolute;inset:0;z-index:0;background:#f0fdf4;transform-origin:left;transform:scaleX(0)}',
    '.pl-env>*{position:relative;z-index:1}','.pl-en{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.pl-env .pl-ei{color:#a8a29e;display:flex;transition:color .3s}',
    '.pl-env .pl-st{margin-left:auto;width:18px;height:18px;border-radius:50%;box-sizing:border-box;border:1.5px dashed #d6d3d1;display:flex;align-items:center;justify-content:center;color:#fff;flex:none}',
    '.pl-env.run{color:#0d1117}.pl-env.run .pl-ei{color:#15803d}',
    '.pl-env.run::before{animation:pl-sweep var(--dd) ease-in-out forwards}',
    '.pl-env.run .pl-st{border:0;color:#15803d}.pl-env.run .pl-st svg{animation:pl-spin 1.2s linear infinite}',
    '.pl-env.ok{color:#0d1117}.pl-env.ok::before{transform:scaleX(1)}.pl-env.ok .pl-ei{color:#15803d}',
    '.pl-env.ok .pl-st{border:0;background:#15803d}',
    '@keyframes pl-sweep{to{transform:scaleX(1)}}',
    '@keyframes pl-spin{to{transform:rotate(360deg)}}',
    /* connectors: a line that marches while the release travels along it */
    '.pl-gate{position:relative;align-self:stretch;display:flex;align-items:center;justify-content:center}',
    '.pl-gate svg.ln{position:absolute;inset:0;width:100%;height:100%;overflow:visible}',
    '.pl-gate line{stroke:#c9c6c2;stroke-width:1.5;stroke-dasharray:4 5;transition:stroke .3s}',
    '.pl-gate .v{display:none}',
    '.pl-gate.flow line{stroke:#15803d;stroke-dasharray:6 6;animation:pl-dash .6s linear infinite}',
    '.pl-gate.open line{stroke:#15803d;stroke-dasharray:none}',
    '.pl-gate.wait line{stroke:#ea580c;stroke-dasharray:6 6;animation:pl-dash .6s linear infinite}',
    '@keyframes pl-dash{to{stroke-dashoffset:-12}}',
    '.pl-gb{position:relative;width:32px;height:32px;border-radius:50%;background:#fff;box-shadow:0 0 0 1px rgba(13,17,23,.14),0 4px 10px -4px rgba(13,17,23,.15);display:flex;align-items:center;justify-content:center;color:#0d1117;transition:all .35s}',
    '.pl-gate.open .pl-gb{background:#15803d;color:#fff;box-shadow:0 6px 14px -6px rgba(21,128,61,.6)}',
    '.pl-gate.flow .pl-gb{color:#15803d;box-shadow:0 0 0 1.5px #15803d,0 0 0 5px rgba(21,128,61,.15)}',
    '.pl-gate.wait .pl-gb{color:#c2410c;box-shadow:0 0 0 1.5px #ea580c,0 0 0 6px rgba(234,88,12,.14);animation:pl-pulse 1.6s ease-in-out infinite}',
    '@keyframes pl-pulse{50%{box-shadow:0 0 0 1.5px #ea580c,0 0 0 10px rgba(234,88,12,.06)}}',
    /* caption, controls, notes: same as the Runtime illustration */
    '.pl-bar{display:flex;align-items:flex-start;gap:16px;margin-top:20px}',
    '.pl-cap{flex:1;min-height:44px}.pl-cap b{display:block;color:#0d1117;font-size:15px;line-height:1.4;margin-bottom:2px}.pl-cap span{font-size:14px;line-height:1.5}',
    '.pl-btns{display:flex;gap:8px;flex:none}',
    '.pl-btn{font:600 13px Inter,system-ui,sans-serif;border:0;border-radius:99px;padding:10px 16px;cursor:pointer}',
    '.pl-next{background:#0d1117;color:#fff}.pl-back{background:#f0f0ef;color:#0d1117}',
    '.pl-btn:disabled{opacity:.35;cursor:default}',
    '.pl-btn:focus-visible,.pl-dot:focus-visible{outline:2px solid #15803d;outline-offset:2px}',
    '.pl-play{width:38px;height:38px;padding:0;display:flex;align-items:center;justify-content:center;background:#f0f0ef;color:#0d1117}',
    '.pl-dots{margin-left:auto;display:flex;align-items:center;gap:4px}',
    '.pl-dot{all:unset;cursor:pointer;padding:8px 2px;display:flex}',
    '.pl-dot span{width:22px;height:4px;border-radius:99px;background:#e7e5e4;position:relative;overflow:hidden;display:block}',
    '.pl-dot i{position:absolute;inset:0;background:#0d1117;transform-origin:left;transform:scaleX(0)}',
    '.pl-dot.past i,.pl-dot.now i{transform:scaleX(1)}',
    '.pl-dot.now.run i{animation:pl-fill var(--d) linear forwards}',
    '@keyframes pl-fill{from{transform:scaleX(0)}to{transform:scaleX(1)}}',
    '.pl-notes{display:grid;grid-template-columns:1fr 1fr;gap:28px;margin-top:14px;padding-top:16px;border-top:1px solid #e7e5e4}',
    '.pl-notes h4{margin:0 0 4px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#6b7280;font-weight:600}',
    '.pl-notes p{margin:0;font-size:14.5px;line-height:1.6;color:#3d4550}',
    '@media (max-width:760px){',
    ' .pl-stage{padding:16px;border-radius:20px}',
    ' .pl-row{grid-template-columns:1fr;grid-template-rows:auto 40px auto 52px auto 52px auto}',
    ' .pl-gate .h{display:none}.pl-gate .v{display:inline}',
    ' .pl-bar{flex-direction:column;gap:12px}',
    ' .pl-notes{grid-template-columns:1fr;gap:16px}',
    '}',
    '@media (prefers-reduced-motion:reduce){.pl-gate.flow line,.pl-gate.wait line,.pl-gate.wait .pl-gb,.pl-env.run .pl-st svg{animation:none}.pl-env.run::before{animation-duration:1ms}}'
  ].join('\n');

  function gate(i) {
    var mid = i === 2 ? lockSvg(false) : i === 1 ? BOLT : '';
    return '<div class="pl-gate" data-g="' + i + '"><svg class="ln" aria-hidden="true"><line class="h" x1="0" y1="50%" x2="100%" y2="50%"/><line class="v" x1="50%" y1="0" x2="50%" y2="100%"/></svg>' + (mid ? '<span class="pl-gb">' + mid + '</span>' : '') + '</div>';
  }

  function build() {
    var h = '<div class="pl-stage"><div class="pl-top"><div class="pl-status"><i></i><span></span></div><div class="pl-dots">';
    STEPS.forEach(function (x, i) { h += '<button type="button" class="pl-dot" aria-label="Step ' + (i + 1) + ' of ' + STEPS.length + '"><span><i></i></span></button>'; });
    h += '</div></div><div class="pl-row"><div class="pl-rel"><div class="pl-orb">' + PKG + '</div><small>1.4.0</small></div>';
    PHASES.forEach(function (p, i) {
      h += gate(i);
      h += '<div class="pl-ph"><div class="pl-hd"><span class="pl-n">' + (i + 1) + '</span><span class="pl-nm">' + p.name + '</span><span class="pl-rule' + (p.rule === 'Auto' ? '' : ' man') + '">' + p.rule + '</span></div><div class="pl-envs">';
      p.envs.forEach(function (e) { h += '<div class="pl-env"><span class="pl-ei">' + ENV + '</span><span class="pl-en">' + e + '</span><span class="pl-st"></span></div>'; });
      h += '</div></div>';
    });
    h += '</div></div>';
    h += '<div class="pl-bar"><div class="pl-cap" aria-live="polite"></div><div class="pl-btns"><button type="button" class="pl-btn pl-play"></button><button type="button" class="pl-btn pl-back">Back</button><button type="button" class="pl-btn pl-next">Next step</button></div></div>';
    h += '<div class="pl-notes"><div><h4>What happens</h4><p class="pl-what"></p></div><div><h4>Why it works this way</h4><p class="pl-why"></p></div></div>';
    return h;
  }

  function wire(host) {
    var q = function (s) { return host.querySelector(s); };
    var qa = function (s) { return [].slice.call(host.querySelectorAll(s)); };
    var phases = qa('.pl-ph'), gates = qa('.pl-gate'), dots = qa('.pl-dot'), playBtn = q('.pl-play');
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var playing = !reduce, visible = false, timer = null, anims = [];
    host._plCur = 0;

    function setGate(i, state) {
      var g = gates[i];
      g.className = 'pl-gate' + (state ? ' ' + state : '');
      if (i === 2) g.querySelector('.pl-gb').innerHTML = lockSvg(state === 'open');
    }
    function setPhase(i, state) { // '', 'cur', 'done'
      var el = phases[i];
      el.className = 'pl-ph' + (state ? ' ' + state : '');
      el.querySelector('.pl-n').innerHTML = state === 'done' ? CHECK : (i + 1);
      el.querySelectorAll('.pl-env').forEach(function (e) {
        e.className = 'pl-env' + (state === 'done' ? ' ok' : '');
        e.querySelector('.pl-st').innerHTML = state === 'done' ? CHECK : '';
      });
    }

    // End state of a step, with no motion.
    function render(cur) {
      var st = STEPS[cur];
      PHASES.forEach(function (p, i) { setPhase(i, i < st.done ? 'done' : ''); });
      st.gates.forEach(function (s, i) { setGate(i, s); });
      var rel = q('.pl-rel');
      rel.className = 'pl-rel' + (cur ? ' made' : '') + (cur === LAST ? ' live' : '');
      var stat = q('.pl-status');
      stat.className = 'pl-status' + (st.gates[2] === 'wait' ? ' wait' : cur ? ' go' : '');
      stat.querySelector('span').textContent = st.tag;
      q('.pl-cap').innerHTML = '<b>' + st.cap[0] + '</b><span>' + st.cap[1] + '</span>';
      q('.pl-what').textContent = st.what;
      q('.pl-why').textContent = st.why;
      q('.pl-back').disabled = !cur;
      q('.pl-next').textContent = cur === LAST ? 'Replay' : cur === 2 ? 'Request sign-off' : cur === 3 ? 'Approve' : 'Next step';
    }

    // Forward one step: send the release along the connector, then deploy the phase it reaches.
    function animate(cur) {
      var prev = STEPS[cur - 1], st = STEPS[cur];
      render(cur - 1);
      q('.pl-cap').innerHTML = '<b>' + st.cap[0] + '</b><span>' + st.cap[1] + '</span>';
      q('.pl-what').textContent = st.what;
      q('.pl-why').textContent = st.why;
      var stat = q('.pl-status');
      stat.className = 'pl-status' + (st.gates[2] === 'wait' ? ' wait' : ' go');
      stat.querySelector('span').textContent = st.tag;
      q('.pl-back').disabled = false;
      q('.pl-next').textContent = cur === LAST ? 'Replay' : cur === 2 ? 'Request sign-off' : cur === 3 ? 'Approve' : 'Next step';
      if (cur === 1) q('.pl-rel').className = 'pl-rel made';

      var g = -1;
      st.gates.forEach(function (s, i) { if (s !== prev.gates[i]) g = i; });
      if (st.gates[g] === 'wait') { setGate(g, 'wait'); return; }
      setGate(g, 'flow');
      anims.push(setTimeout(function () {
        setPhase(g, 'cur');
        var envs = [].slice.call(phases[g].querySelectorAll('.pl-env'));
        envs.forEach(function (e, k) {
          anims.push(setTimeout(function () {
            e.style.setProperty('--dd', DEPLOY + 'ms');
            e.className = 'pl-env run';
            e.querySelector('.pl-st').innerHTML = RING;
          }, k * STAGGER));
        });
        anims.push(setTimeout(function () { render(cur); }, DEPLOY + (envs.length - 1) * STAGGER + 120));
      }, TRAVEL));
    }

    function go(n) {
      anims.forEach(clearTimeout); anims = [];
      var from = host._plCur, cur = host._plCur = Math.max(0, Math.min(LAST, n));
      if (cur === from + 1 && !reduce) animate(cur); else render(cur);
    }
    function paint() {
      var cur = host._plCur;
      dots.forEach(function (d, i) {
        d.className = 'pl-dot' + (i < cur ? ' past' : '') + (i === cur ? ' now' : '');
        d.setAttribute('aria-current', i === cur ? 'step' : 'false');
      });
      if (playing && visible) { var d = dots[cur]; d.style.setProperty('--d', DUR[cur] + 'ms'); void d.offsetWidth; d.classList.add('run'); }
      playBtn.innerHTML = playing ? PAUSE : PLAY;
      playBtn.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    }
    function schedule() {
      clearTimeout(timer);
      paint();
      if (playing && visible) timer = setTimeout(function () { show(host._plCur === LAST ? 0 : host._plCur + 1); }, DUR[host._plCur]);
    }
    function show(n) { go(n); schedule(); }
    function manual(n) { playing = false; show(n); }

    q('.pl-next').addEventListener('click', function () { manual(host._plCur === LAST ? 0 : host._plCur + 1); });
    q('.pl-back').addEventListener('click', function () { manual(host._plCur - 1); });
    dots.forEach(function (d, i) { d.addEventListener('click', function () { manual(i); }); });
    playBtn.addEventListener('click', function () { playing = !playing; schedule(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; schedule(); }, { threshold: 0.45 }).observe(q('.pl-stage'));
    }
    render(0);
    schedule();
  }

  function mount() {
    var hosts = document.querySelectorAll('[data-phases-illustration]:not([data-pl-ready])');
    if (!hosts.length) return;
    if (!document.getElementById('pl-illustration-css')) {
      var st = document.createElement('style');
      st.id = 'pl-illustration-css';
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    hosts.forEach(function (h) {
      h.setAttribute('data-pl-ready', '');
      h.classList.add('pl-wrap');
      h.innerHTML = build();
      wire(h);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
