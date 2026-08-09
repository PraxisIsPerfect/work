/* ============================================================
   Piece 1: Building a Learning Engineering Function
   Vanilla JS, no dependencies, no build step.

   Everything here is an enhancement. With this file absent or
   blocked, the page renders as one continuous document with
   static diagrams and every word intact.
   ============================================================ */

(function () {
  'use strict';

  var root = document.documentElement;
  root.classList.remove('no-js');
  root.classList.add('js');

  var reduceMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ==========================================================
     1. The deck: one screen at a time
     ========================================================== */

  var deck = (function () {
    var deckEl = document.querySelector('.deck');
    if (!deckEl) return null;

    var screens = Array.prototype.slice.call(deckEl.querySelectorAll('.screen'));
    if (!screens.length) return null;

    var stepLinks = Array.prototype.slice.call(document.querySelectorAll('.step'));
    var progress  = document.querySelector('[data-progress]');
    var btnPrev   = document.getElementById('btn-prev');
    var btnNext   = document.getElementById('btn-next');
    var nextLabel = document.getElementById('btn-next-label');
    var pilotName = document.getElementById('pilot-name');
    var pilotCount= document.getElementById('pilot-count');
    var announcer = document.getElementById('announcer');

    var NAMES = screens.map(function (s) {
      var h = s.querySelector('.screen__title');
      return h ? h.textContent.trim() : 'Overview';
    });
    var LAST = screens.length - 1;
    var current = 0;
    var visited = {};   // no gating: this only records where you have been

    function indexFromHash() {
      var id = (location.hash || '').replace('#', '');
      if (!id) return 0;
      for (var i = 0; i < screens.length; i++) {
        if (screens[i].id === id) return i;
      }
      return 0;
    }

    function render(next, dir, silent) {
      deckEl.setAttribute('data-dir', dir);

      screens.forEach(function (s, i) {
        var on = i === next;
        s.classList.toggle('is-active', on);
        // Keep hidden screens out of the a11y tree and tab order.
        if (on) { s.removeAttribute('aria-hidden'); s.removeAttribute('inert'); }
        else    { s.setAttribute('aria-hidden', 'true'); s.setAttribute('inert', ''); }
      });

      visited[next] = true;

      stepLinks.forEach(function (a, i) {
        var stepNum = i + 1;
        if (stepNum === next) a.setAttribute('aria-current', 'step');
        else a.removeAttribute('aria-current');
        a.setAttribute('data-visited', String(!!visited[stepNum]));
      });

      if (progress) progress.style.width = ((next / LAST) * 100).toFixed(1) + '%';

      if (btnPrev) btnPrev.disabled = next === 0;
      if (btnNext) btnNext.disabled = next === LAST;
      if (nextLabel) {
        nextLabel.textContent = next === 0 ? 'Begin'
          : next === LAST ? 'End'
          : NAMES[next + 1];
      }
      if (pilotName) pilotName.textContent = NAMES[next];
      if (pilotCount) {
        pilotCount.textContent = next === 0 ? 'Start' : next + ' of ' + LAST;
      }

      current = next;

      if (!silent) {
        window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
        if (announcer) {
          announcer.textContent = next === 0
            ? 'Overview'
            : 'Screen ' + next + ' of ' + LAST + ': ' + NAMES[next];
        }
      }
    }

    function go(next, opts) {
      opts = opts || {};
      next = Math.max(0, Math.min(LAST, next));
      if (next === current && !opts.force) return;
      var dir = next >= current ? 'fwd' : 'back';
      render(next, dir, opts.silent);
      if (opts.hash !== false) {
        var id = screens[next].id;
        if (('#' + id) !== location.hash) {
          if (history.pushState) history.pushState(null, '', '#' + id);
          else location.hash = id;
        }
      }
    }

    /* --- wiring --- */

    if (btnNext) btnNext.addEventListener('click', function () { go(current + 1); });
    if (btnPrev) btnPrev.addEventListener('click', function () { go(current - 1); });

    document.addEventListener('click', function (e) {
      var a = e.target.closest('[data-goto]');
      if (!a) return;
      e.preventDefault();
      go(parseInt(a.getAttribute('data-goto'), 10));
    });

    document.addEventListener('keydown', function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      // Never steal arrow keys from a control that uses them.
      var t = e.target;
      if (t && t.matches && t.matches('input, textarea, select, [contenteditable], [role="tab"]')) return;

      switch (e.key) {
        case 'ArrowRight':
        case 'PageDown':  e.preventDefault(); go(current + 1); break;
        case 'ArrowLeft':
        case 'PageUp':    e.preventDefault(); go(current - 1); break;
        case 'Home':      e.preventDefault(); go(0); break;
        case 'End':       e.preventDefault(); go(LAST); break;
      }
    });

    window.addEventListener('hashchange', function () {
      go(indexFromHash(), { hash: false });
    });

    // Initial state: honour a deep link, without animating in.
    render(indexFromHash(), 'fwd', true);

    return { go: go, current: function () { return current; } };
  })();

  /* ==========================================================
     2. Screen 01: the triage interaction

     The visitor picks the request they would build first. Every
     request returns a legitimate business case, because the point
     is that they are all defensible. What is missing is criteria,
     which is what screen 02 supplies.
     ========================================================== */

  (function triage() {
    var grid = document.getElementById('req-grid');
    var pickEl = document.getElementById('triage-pick');
    var caseEl = document.getElementById('triage-case');
    if (!grid || !pickEl || !caseEl) return;

    var buttons = Array.prototype.slice.call(grid.querySelectorAll('button.req'));
    if (!buttons.length) return;

    function select(btn) {
      buttons.forEach(function (b) {
        b.setAttribute('aria-pressed', String(b === btn));
      });
      pickEl.textContent = btn.getAttribute('data-ask');
      caseEl.textContent = btn.getAttribute('data-case');
    }

    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () { select(btn); });
    });

    // Open pre-selected, like every other interaction on the page:
    // no empty state, and the panel is output only.
    select(buttons[0]);
  })();

  /* ==========================================================
     2b. Screen 01: the five-question wheel
     ========================================================== */

  var QUESTIONS = {
    '1': {
      tag: 'Priority',
      q: 'What do we build first, and on what criteria?',
      why: 'A ranking is only defensible if the criteria came from the business rather than from the training team.'
    },
    '2': {
      tag: 'Scope',
      q: 'What is ours to build, and what is not?',
      why: 'A function that will not say what it declines cannot defend what it prioritizes.'
    },
    '3': {
      tag: 'Systems',
      q: 'What should be trained at all, and what should be automated or built into the work?',
      why: 'Training is one option among several, and often the most expensive one.'
    },
    '4': {
      tag: 'Roadmap',
      q: 'What does the backlog cost us, and what will it take to clear it?',
      why: 'A queue nobody has sized is a list, and a list cannot be planned against.'
    },
    '5': {
      tag: 'Impact',
      q: 'What was the last thing we built worth?',
      why: 'A function that cannot answer this is funded as an expense forever.'
    }
  };

  (function questionWheel() {
    var wheel = document.getElementById('q-wheel');
    var panel = document.getElementById('q-panel');
    var num = document.getElementById('wheel-num');
    if (!wheel || !panel) return;

    var segs = Array.prototype.slice.call(wheel.querySelectorAll('.wheel-seg'));

    function select(seg, focus) {
      var key = seg.getAttribute('data-q');
      var data = QUESTIONS[key];
      if (!data) return;

      segs.forEach(function (s) {
        var on = s === seg;
        s.setAttribute('aria-selected', String(on));
        s.setAttribute('tabindex', on ? '0' : '-1');
      });

      if (num) num.textContent = key;
      panel.querySelector('[data-field="tag"]').textContent = data.tag;
      panel.querySelector('[data-field="q"]').textContent = data.q;
      panel.querySelector('[data-field="why"]').textContent = data.why;

      if (focus) seg.focus();
    }

    segs.forEach(function (seg) {
      var key = seg.getAttribute('data-q');
      if (QUESTIONS[key]) {
        seg.setAttribute('aria-label', QUESTIONS[key].tag + '. ' + QUESTIONS[key].q);
      }
      seg.addEventListener('click', function () { select(seg, false); });
      seg.addEventListener('mouseenter', function () { select(seg, false); });
    });

    wheel.addEventListener('keydown', function (e) {
      var i = segs.indexOf(document.activeElement);
      if (i < 0) return;
      var next = null;
      switch (e.key) {
        case 'ArrowRight':
        case 'ArrowDown': next = segs[(i + 1) % segs.length]; break;
        case 'ArrowLeft':
        case 'ArrowUp':   next = segs[(i - 1 + segs.length) % segs.length]; break;
        case 'Home':      next = segs[0]; break;
        case 'End':       next = segs[segs.length - 1]; break;
        case 'Enter':
        case ' ':         e.preventDefault(); select(segs[i], false); return;
        default: return;
      }
      e.preventDefault();
      e.stopPropagation();
      select(next, true);
    });

    select(segs[0], false);
  })();

  /* ==========================================================
     3. Diagram 1: before / after pipeline + stage rules
     ========================================================== */

  var NODES = {
    portal: {
      n: 'Web portal',
      d: 'A request form anyone in the plant could reach, with required fields enforced at entry, so a ticket could not exist without a requester, a business justification, and an affected population.'
    },
    forms: {
      n: 'SharePoint forms',
      d: 'The same intake, embedded where several departments already kept their documentation. Requesting training never meant learning a new tool first.'
    },
    buttons: {
      n: 'In-tool request buttons',
      d: 'Request actions built directly into the internal applications people used during the work day, so a gap could be reported at the moment it was noticed rather than weeks later in a meeting. This is where most real intake came from.'
    },
    ticket: {
      n: 'Ticket, created automatically',
      d: 'Every submission became a work item in Azure DevOps with no manual re-entry by anyone. Intake volume turned into data the instant it arrived, which is the precondition for everything downstream.'
    },
    dashboard: {
      n: 'Priority dashboard',
      d: 'Backlog, live queue, ranked priority list, and roadmap in one view, synced with the ticket system so it could never drift from reality. Ranking ran on the plant’s own criteria: safety exposure, production impact, regulatory obligation, and volume of affected headcount. Borrowing the business’s criteria is what let a “not yet” survive contact with the person who received it.'
    },
    digest: {
      n: 'Weekly digest',
      d: 'An automated summary of active projects and timelines to stakeholders every week. Status stopped being something people had to ask for, and the asking was most of the interruption load.'
    },
    assign: {
      n: '01 Assign',
      d: 'Each released ticket goes to a named learning engineer who project-manages it end to end: analysis, stakeholders, schedule, and handoff. I managed the portfolio rather than the projects: which engineer, which work, in what order, against what capacity. Everything after this point is the method below.'
    }
  };

  (function pipeline() {
    var svg = document.getElementById('pipeline-svg');
    var detail = document.getElementById('node-detail');
    var toggle = document.querySelector('#fig-pipeline .toggle');
    if (!svg) return;

    function setDetail(title, body) {
      if (!detail) return;
      detail.querySelector('h4').textContent = title;
      detail.querySelector('p').textContent = body;
    }
    // Panels are output only. There is no empty state and no instruction
    // inside them: the first node is selected on load, and resetting
    // returns to it. Instructions live in the .howto line above.
    var nodes = Array.prototype.slice.call(svg.querySelectorAll('.pipe-node'));

    function activate(g) {
      nodes.forEach(function (n) { n.classList.toggle('is-active', n === g); });
      var key = g.getAttribute('data-node');
      if (NODES[key]) setDetail(NODES[key].n, NODES[key].d);
    }
    function resetDetail() {
      if (nodes.length) activate(nodes[0]);
    }

    if (toggle) {
      var buttons = Array.prototype.slice.call(toggle.querySelectorAll('button'));
      toggle.addEventListener('click', function (e) {
        var btn = e.target.closest('button');
        if (!btn) return;
        var state = btn.getAttribute('data-state');
        svg.classList.toggle('show-before', state === 'before');
        buttons.forEach(function (b) {
          b.setAttribute('aria-pressed', String(b === btn));
        });
        if (state === 'before') {
          setDetail(
            'Before the operating system',
            'Requests arrived from every direction with no record, no ranking, and no shared definition of done. The work was real; the queue was not.'
          );
        } else {
          resetDetail();
        }
      });
    }

    nodes.forEach(function (g) {
      var key = g.getAttribute('data-node');
      if (NODES[key]) g.setAttribute('aria-label', NODES[key].n + '. ' + NODES[key].d);

      g.addEventListener('mouseenter', function () { activate(g); });
      g.addEventListener('focus', function () { activate(g); });
      g.addEventListener('click', function () { activate(g); });
      g.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
          e.preventDefault();
          activate(g);
        }
      });
    });

    var wrap = document.getElementById('fig-pipeline');
    if (wrap) {
      wrap.addEventListener('mouseleave', function () {
        if (!svg.classList.contains('show-before')) resetDetail();
      });
    }

    resetDetail();
  })();

  /* ==========================================================
     3c. Diagram: ADDIE timeline (screen 02)

     Analysis is disabled here: it has its own figure above.
     The review gate is not part of ADDIE and is marked as an
     insertion rather than presented as canon.
     ========================================================== */

  var ADDIE = {
    assign: {
      n: '01 Assign',
      d: 'Covered by the intake figure above.'
    },
    analyze: {
      n: '02 Analysis',
      d: 'Covered by the Six Boxes figure above.'
    },
    design: {
      n: '03 Design',
      d: 'Objectives written against the performance gap, assessment designed before content, and the structure of the pathway decided. The evaluation instrument is selected here, which is why measurement is never retrofitted later.'
    },
    develop: {
      n: '04 Develop',
      d: 'Production against the signed design, with AI-assisted drafting, narration, and visual assets. Engineers edit rather than originate, and the design document is the contract that generation is held to.'
    },
    review: {
      n: '05 Review gate',
      d: 'Not part of ADDIE, and deliberately inserted. SMEs signed off technical accuracy; I signed off instructional quality as portfolio manager. Nothing shipped without both.'
    },
    implement: {
      n: '06 Implement',
      d: 'Handoff to instructors and training coordinators with facilitation guides and standards. The team builds; delivery is governed rather than performed.'
    },
    evaluate: {
      n: '07 Evaluate',
      d: 'Kirkpatrick 1 and 2 as standard, with deeper impact evaluation on selected programs. The instrument was chosen back at design, so evaluation is execution rather than invention.'
    }
  };

  (function addieTimeline() {
    var svg = document.getElementById('addie-svg');
    var panel = document.getElementById('addie-detail');
    if (!svg || !panel) return;

    var all = Array.prototype.slice.call(svg.querySelectorAll('.tl-node'));
    var active = all.filter(function (n) {
      return n.getAttribute('aria-disabled') !== 'true';
    });

    function select(node, focus) {
      var key = node.getAttribute('data-addie');
      var data = ADDIE[key];
      if (!data) return;

      all.forEach(function (n) {
        var on = n === node;
        n.setAttribute('aria-selected', String(on));
        if (n.getAttribute('aria-disabled') !== 'true') {
          n.setAttribute('tabindex', on ? '0' : '-1');
        }
      });

      panel.querySelector('h4').textContent = data.n;
      panel.querySelector('p').textContent = data.d;
      if (focus) node.focus();
    }

    active.forEach(function (node) {
      var key = node.getAttribute('data-addie');
      if (ADDIE[key]) node.setAttribute('aria-label', ADDIE[key].n + '. ' + ADDIE[key].d);
      node.addEventListener('click', function () { select(node, false); });
      node.addEventListener('mouseenter', function () { select(node, false); });
    });

    svg.addEventListener('keydown', function (e) {
      var i = active.indexOf(document.activeElement);
      if (i < 0) return;
      var next = null;
      switch (e.key) {
        case 'ArrowRight':
        case 'ArrowDown': next = active[(i + 1) % active.length]; break;
        case 'ArrowLeft':
        case 'ArrowUp':   next = active[(i - 1 + active.length) % active.length]; break;
        case 'Home':      next = active[0]; break;
        case 'End':       next = active[active.length - 1]; break;
        case 'Enter':
        case ' ':         e.preventDefault(); select(active[i], false); return;
        default: return;
      }
      e.preventDefault();
      e.stopPropagation();
      select(next, true);
    });

    select(active[0], false);
  })();

  /* ==========================================================
     4. Diagram: allocation map (screen 02)
     ========================================================== */

  /* The Six Boxes(R) model, Carl Binder, after Gilbert's Behavior
     Engineering Model. All six are influences on performance; only
     skills and knowledge is reachable by a course. Real interventions
     configure several boxes together rather than picking one. */

  var ALLOC = {
    expectations: {
      n: 'Expectations and feedback',
      d: 'The gap: people are not certain what a good output looks like, or they learn that it was wrong long after they could have acted on it. Closing it: published standards, visible targets, and feedback close enough to the work to change the next one. Usually the cheapest box to fix and the most commonly skipped.'
    },
    tools: {
      n: 'Tools and resources',
      d: 'The gap: the work is harder than it needs to be, because information is missing, the fixture is awkward, or the system permits the wrong action. Closing it: job aids, better instrumentation, forcing functions that make the error impossible, or automating the step out entirely. This is where designing the error out and putting the answer at the point of work belong.'
    },
    consequences: {
      n: 'Consequences and incentives',
      d: 'The gap: doing it correctly costs the performer time or standing, and doing it incorrectly carries none. Closing it: align what gets recognized, measured, and escalated with the behavior the business wants. Training against a contrary incentive loses every time, which is why this box gets checked before a course is scoped.'
    },
    skills: {
      n: 'Skills and knowledge',
      d: 'The gap: the person genuinely cannot do it yet, or cannot do it fluently enough under real conditions. Closing it: instructional design, practice to fluency, and assessment against real performance. This is the only box a course can reach, and it is also among the most expensive, which is why the other five are examined first.'
    },
    selection: {
      n: 'Selection and assignment',
      d: 'The gap: the role is filled by people who were never going to be able to do it, or the task sits in the wrong role entirely. Closing it: hiring criteria, role definition, and reassignment of the work. No amount of training resolves a selection problem, and attempting it wastes the training budget and the person’s time together.'
    },
    motives: {
      n: 'Motives and preferences',
      d: 'The gap: people can do it, are supported to do it, and still choose not to. Closing it: understand what the work actually costs them and whether it fits what they value. This is usually a management conversation rather than a curriculum, and it is the box most often mistaken for a training need.'
    }
  };

  (function sixBoxes() {
    var svg = document.getElementById('alloc-svg');
    var detail = document.getElementById('alloc-detail');
    if (!svg || !detail) return;

    var cells = Array.prototype.slice.call(svg.querySelectorAll('.sb-cell'));

    function setDetail(title, body) {
      detail.querySelector('h4').textContent = title;
      detail.querySelector('p').textContent = body;
    }

    function select(cell, focus) {
      var key = cell.getAttribute('data-alloc');
      var data = ALLOC[key];
      if (!data) return;

      cells.forEach(function (c) {
        var on = c === cell;
        c.setAttribute('aria-selected', String(on));
        c.setAttribute('tabindex', on ? '0' : '-1');
      });

      setDetail(data.n, data.d);
      if (focus) cell.focus();
    }

    cells.forEach(function (cell) {
      var key = cell.getAttribute('data-alloc');
      if (ALLOC[key]) cell.setAttribute('aria-label', ALLOC[key].n + '. ' + ALLOC[key].d);
      cell.addEventListener('click', function () { select(cell, false); });
      cell.addEventListener('mouseenter', function () { select(cell, false); });
    });

    // Grid navigation: left/right within a row, up/down between rows.
    svg.addEventListener('keydown', function (e) {
      var i = cells.indexOf(document.activeElement);
      if (i < 0) return;
      var next = null;
      switch (e.key) {
        case 'ArrowRight': next = cells[(i + 1) % cells.length]; break;
        case 'ArrowLeft':  next = cells[(i - 1 + cells.length) % cells.length]; break;
        case 'ArrowDown':  next = cells[(i + 3) % cells.length]; break;
        case 'ArrowUp':    next = cells[(i + 3) % cells.length]; break;
        case 'Home':       next = cells[0]; break;
        case 'End':        next = cells[cells.length - 1]; break;
        case 'Enter':
        case ' ':          e.preventDefault(); select(cells[i], false); return;
        default: return;
      }
      e.preventDefault();
      e.stopPropagation();
      select(next, true);
    });

    select(cells[0], false);
  })();

  /* ==========================================================
     5. Diagram 2: the capacity model

        raw capacity = headcount x 2,080 x utilization
        leverage     = 0.5 + 0.5 x multiplier
                       (AI drafting speeds the draftable half of build
                        work only; review and judgment are unaffected,
                        so a 2x drafting multiplier yields 1.5x capacity)
        capacity     = raw capacity x leverage
        maintenance  = raw capacity x maintenance share
        net          = capacity - intake - maintenance
        clearance    = backlog / net       (undefined if net <= 0)

        All values illustrative.
     ========================================================== */

  (function capacityModel() {
    var form = document.getElementById('capacity-controls');
    if (!form) return;

    var GROSS_HOURS = 2080;
    var HORIZON = 8;
    var X0 = 58, X1 = 686;
    var Y0 = 210, Y1 = 30;

    var el = {
      fte:       document.getElementById('in-fte'),
      util:      document.getElementById('in-util'),
      lev:       document.getElementById('in-leverage'),
      oLev:      document.getElementById('out-leverage'),
      intake:    document.getElementById('in-intake'),
      maint:     document.getElementById('in-maint'),
      backlog:   document.getElementById('in-backlog'),
      oFte:      document.getElementById('out-fte'),
      oUtil:     document.getElementById('out-util'),
      oIntake:   document.getElementById('out-intake'),
      oMaint:    document.getElementById('out-maint'),
      oBacklog:  document.getElementById('out-backlog'),
      capacity:  document.getElementById('stat-capacity'),
      net:       document.getElementById('stat-net'),
      clear:     document.getElementById('stat-clear'),
      netWrap:   document.getElementById('stat-net-wrap'),
      clearWrap: document.getElementById('stat-clear-wrap'),
      comp:      document.getElementById('composition'),
      line:      document.getElementById('burn-line'),
      fill:      document.getElementById('burn-fill'),
      note:      document.getElementById('burn-note'),
      yTop:      document.querySelector('#y-ticks [data-y]'),
      desc:      document.querySelector('#burn-svg [data-live]')
    };

    function fmt(n) { return Math.round(n).toLocaleString('en-US'); }

    function compute() {
      var fte     = +el.fte.value;
      var util    = +el.util.value / 100;
      var lev     = +el.lev.value / 100;
      var intake  = +el.intake.value;
      var maintPc = +el.maint.value / 100;
      var backlog = +el.backlog.value;

      var raw      = fte * GROSS_HOURS * util;
      // Leverage reaches the draftable half of the work only.
      var capacity = raw * (0.5 + 0.5 * lev);
      var maint    = raw * maintPc;
      var net      = capacity - intake - maint;

      return {
        fte: fte, util: util, lev: lev, intake: intake, maintPc: maintPc,
        backlog: backlog, raw: raw, capacity: capacity, maint: maint, net: net,
        clearance: net > 0 ? backlog / net : Infinity
      };
    }

    function renderOutputs(m) {
      el.oFte.textContent     = m.fte;
      el.oUtil.textContent    = Math.round(m.util * 100) + '%';
      el.oLev.textContent     = m.lev.toFixed(1) + '×';
      el.oIntake.textContent  = fmt(m.intake) + ' h';
      el.oMaint.textContent   = Math.round(m.maintPc * 100) + '%';
      el.oBacklog.textContent = fmt(m.backlog) + ' h';

      el.capacity.textContent = fmt(m.capacity);
      el.net.textContent      = (m.net < 0 ? '−' : '') + fmt(Math.abs(m.net));

      var deficit = m.net <= 0;
      el.netWrap.classList.toggle('is-deficit', deficit);
      el.clearWrap.classList.toggle('is-deficit', deficit);

      if (deficit) {
        el.clear.textContent = '∞';
        el.clearWrap.querySelector('small').textContent = 'UNCLEARABLE';
      } else {
        el.clear.textContent = m.clearance.toFixed(1);
        el.clearWrap.querySelector('small').textContent = 'YEARS';
      }
    }

    function renderComposition(m) {
      var denom = Math.max(m.capacity, m.maint + m.intake) || 1;
      var parts = {
        maint:  (m.maint / denom) * 100,
        intake: (m.intake / denom) * 100,
        net:    m.net > 0 ? (m.net / denom) * 100 : 0,
        over:   m.net < 0 ? (-m.net / denom) * 100 : 0
      };
      Object.keys(parts).forEach(function (k) {
        var bar = el.comp.querySelector('.' + k);
        if (bar) bar.style.width = parts[k].toFixed(2) + '%';
      });
      el.comp.setAttribute('aria-label',
        'Effective annual capacity of ' + fmt(m.capacity) + ' hours: ' +
        fmt(m.maint) + ' hours to maintenance, ' +
        fmt(m.intake) + ' hours to new intake, ' +
        (m.net > 0
          ? fmt(m.net) + ' hours available for the backlog.'
          : fmt(-m.net) + ' hours short of standing still.'));
    }

    function renderChart(m) {
      var series = [];
      var step = 0.1;
      var peak = m.backlog;

      for (var t = 0; t <= HORIZON + 1e-9; t += step) {
        var v = m.backlog - m.net * t;
        if (v < 0) v = 0;
        if (v > peak) peak = v;
        series.push([t, v]);
        if (v === 0) break;
      }

      var yMax = peak * 1.06 || 1;
      var xs = function (t) { return X0 + (t / HORIZON) * (X1 - X0); };
      var ys = function (v) { return Y0 - (v / yMax) * (Y0 - Y1); };

      var pts = series.map(function (p) {
        return xs(p[0]).toFixed(1) + ',' + ys(p[1]).toFixed(1);
      });

      el.line.setAttribute('points', pts.join(' '));

      var last = series[series.length - 1];
      el.fill.setAttribute('d',
        'M' + xs(0).toFixed(1) + ',' + Y0 +
        ' L' + pts.join(' L') +
        ' L' + xs(last[0]).toFixed(1) + ',' + Y0 + ' Z');

      var deficit = m.net <= 0;
      el.line.classList.toggle('is-deficit', deficit);
      el.fill.classList.toggle('is-deficit', deficit);
      el.note.classList.toggle('is-deficit', deficit);
      el.note.textContent = deficit
        ? 'Backlog grows'
        : 'Clears in ' + m.clearance.toFixed(1) + ' yr';

      if (el.yTop) el.yTop.textContent = fmt(yMax) + ' h';

      if (el.desc) {
        el.desc.textContent = deficit
          ? 'Net progress is negative, so the backlog rises across the eight-year horizon instead of falling. Clearance time is undefined.'
          : 'Backlog falls from ' + fmt(m.backlog) + ' hours to zero in about ' +
            m.clearance.toFixed(1) + ' years.';
      }
    }

    function render() {
      var m = compute();
      renderOutputs(m);
      renderComposition(m);
      renderChart(m);
    }

    form.addEventListener('input', render);
    form.addEventListener('change', render);
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    render();
  })();

  /* ==========================================================
     4. Diagram 3: measurement architecture tabs
     ========================================================== */

  var TIERS = {
    l12: {
      title: 'Kirkpatrick 1–2 · Every course',
      what: 'Reaction and learning: whether the course landed, and whether the learner can demonstrate what it taught.',
      how: 'Standard post-course instruments and embedded assessment, collected as a default rather than commissioned per project.',
      why: 'Coverage is universal because it is cheap. Every course carries it, so no program is entirely unmeasured.'
    },
    l34: {
      title: 'Kirkpatrick 3–4 · Selected programs',
      what: 'Behavior and results: whether the work changed on the floor, and whether the operational indicator moved with it.',
      how: 'Behavior verified through manager and trainer inspection of work. Results read in operational indicators the plant already tracks, rather than instruments built for the training.',
      why: 'This tier costs real time from people whose primary job is production, so it is allocated to programs where the stakes justify the ask.'
    },
    l5: {
      title: 'Phillips L5 · A small number of cases',
      what: 'Return on investment: benefit streams converted to currency against fully loaded cost.',
      how: 'Costs loaded in full, benefits traced to named streams, and isolation of effects performed explicitly so that credit is discounted where training was one contributor among several.',
      why: 'Level 5 is Phillips’ addition rather than Kirkpatrick’s, and it is only honest where isolation can actually be performed. Claiming it everywhere is what makes L&D reporting easy to dismiss.'
    }
  };

  (function measurementTabs() {
    var list = document.getElementById('tierlist');
    var panel = document.getElementById('panel-tier');
    if (!list || !panel) return;

    var tabs = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
    var shapes = Array.prototype.slice.call(
      document.querySelectorAll('#fig-measure svg [data-tier]')
    );

    function select(tab, focus) {
      var key = tab.getAttribute('data-tier');
      var data = TIERS[key];
      if (!data) return;

      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.setAttribute('tabindex', on ? '0' : '-1');
      });

      shapes.forEach(function (g) {
        var shape = g.querySelector('.tier-shape');
        if (shape) shape.classList.toggle('is-active', g.getAttribute('data-tier') === key);
      });

      panel.setAttribute('aria-labelledby', tab.id);
      panel.querySelector('[data-field="title"]').textContent = data.title;
      panel.querySelector('[data-field="what"]').textContent = data.what;
      panel.querySelector('[data-field="how"]').textContent = data.how;
      panel.querySelector('[data-field="why"]').textContent = data.why;

      if (focus) tab.focus();
    }

    list.addEventListener('click', function (e) {
      var tab = e.target.closest('[role="tab"]');
      if (tab) select(tab, false);
    });

    list.addEventListener('keydown', function (e) {
      var i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      var next = null;
      switch (e.key) {
        case 'ArrowDown':
        case 'ArrowRight': next = tabs[(i + 1) % tabs.length]; break;
        case 'ArrowUp':
        case 'ArrowLeft':  next = tabs[(i - 1 + tabs.length) % tabs.length]; break;
        case 'Home':       next = tabs[0]; break;
        case 'End':        next = tabs[tabs.length - 1]; break;
        default: return;
      }
      e.preventDefault();
      e.stopPropagation();
      select(next, true);
    });

    shapes.forEach(function (g) {
      g.addEventListener('mouseenter', function () {
        var key = g.getAttribute('data-tier');
        var tab = tabs.filter(function (t) { return t.getAttribute('data-tier') === key; })[0];
        if (tab) select(tab, false);
      });
    });

    select(tabs[0], false);
  })();

})();
