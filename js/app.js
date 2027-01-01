/* The Constellations of Islam — Interactive Scholarly Atlas Application */
(function () {
  'use strict';

  const CHAPTERS = window.CHAPTERS_DATA || {};
  function compareChrono(a, b) {
    const ya = Number.isFinite(Number(a.chrono_year)) ? Number(a.chrono_year) : 9999;
    const yb = Number.isFinite(Number(b.chrono_year)) ? Number(b.chrono_year) : 9999;
    if (ya !== yb) return ya - yb;
    return String(a.title || '').localeCompare(String(b.title || ''));
  }

  const CONTROVERSIES = (window.CONTROVERSIES_DATA || []).slice().sort(compareChrono);

  const DOMAINS = [
    'All Domains',
    'Theology & Metaphysics',
    "Qur'anic Sciences & Hadith",
    'Law, Madhhab & Applied Ethics',
    'Modernity, Hermeneutics & Reform',
    'Mysticism, Aesthetics & Culture',
    'Regional Constellations',
    "Intra-Shi'i & Sectarian Boundaries",
    'Politics, Economy & Geopolitics'
  ];

  const SPLIT_TYPES = ['All Split Types', 'Intra-tradition', 'Inter-tradition', 'Cross-school'];
  const ERAS = ['All Eras', 'Formative', 'Classical & Post-Classical', 'Early Modern', 'Modern & Contemporary'];
  const GEOGRAPHIES = [
    'All Regions',
    'Global & Transregional',
    'MENA & Levant',
    'Iran & Iraq',
    'South Asia',
    'Southeast Asia',
    'Sub-Saharan Africa',
    'Eurasia & Ottoman',
    'West & Diaspora'
  ];

  const QUICK_JUMPS = [
    { id: 'theo-2a-athari-taymiyyan', label: 'Athari vs. Taymiyyan' },
    { id: 'mod-blackamerican-islam', label: 'Blackamerican Islam' },
    { id: 'mod-islamic-secular', label: 'The Islamic Secular' },
    { id: 'mod-ghamidi', label: 'Ghamidi & Critical Traditionalism' },
    { id: 'mod-soroush-abuzayd', label: 'Soroush & Abu Zayd' },
    { id: 'mod-ramadan-kadivar', label: 'Ramadan & Kadivar' },
    { id: 'mod-post-salafism', label: 'Post-Salafism' },
    { id: 'shia-wilayat-faqih', label: 'Wilayat al-Faqih' },
    { id: 'shia-shirazi-school', label: 'Shirazi School' },
    { id: 'mod-feminism-gender', label: 'Islamic Feminism' },
    { id: 'mod-lgbtq-sexuality', label: 'LGBTQ+ & Sexuality' },
    { id: 'pol-capitalism-socialism', label: 'Capitalism & Socialism' },
    { id: 'reg-deobandi-barelvi', label: 'Deobandi vs. Barelvi' },
    { id: 'mys-wine-poetry', label: 'Wine Poetry Paradox' }
  ];

  const state = {
    activeTab: 'controversies',
    domain: 'All Domains',
    splitType: 'All Split Types',
    era: 'All Eras',
    geography: 'All Regions',
    search: '',
    selectedControversyId: CONTROVERSIES[0] ? CONTROVERSIES[0].id : null,
    selectedTriad: 'pretext',
    selectedMaxim: 'niyya',
    selectedBoundary: 'ahl-qibla',
    selectedDecision: 'icma',
    selectedSaqifah: 'sunni-shura',
    selectedShiaBranch: 'twelver'
  };

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ==================== TAB ROUTING ==================== */
  function setActiveTab(tabId, controversyId) {
    const validTabs = [
      'constellations', 'boundary', 'sources', 'arabia',
      'saqifah', 'shia', 'global', 'controversies'
    ];
    if (!validTabs.includes(tabId)) tabId = 'controversies';
    state.activeTab = tabId;

    document.querySelectorAll('.nav-tab').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tabId);
      btn.setAttribute('aria-selected', btn.dataset.tab === tabId ? 'true' : 'false');
    });

    document.querySelectorAll('.chapter-panel').forEach(panel => {
      panel.classList.toggle('active', panel.id === 'panel-' + tabId);
    });

    if (tabId === 'controversies' && controversyId) {
      openControversyById(controversyId);
    }

    const hash = tabId === 'controversies' && state.selectedControversyId
      ? `#controversies/${state.selectedControversyId}`
      : `#${tabId}`;
    if (window.location.hash !== hash) {
      history.replaceState(null, '', hash);
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openControversyById(id) {
    const match = CONTROVERSIES.find(c => c.id === id);
    if (!match) return;
    // Reset filters if hidden by current filters
    const filtered = getFilteredControversies();
    if (!filtered.some(c => c.id === id)) {
      state.domain = 'All Domains';
      state.splitType = 'All Split Types';
      state.era = 'All Eras';
      state.geography = 'All Regions';
      state.search = '';
      syncFilterControls();
    }
    state.selectedControversyId = id;
    renderControversies();
  }

  function parseInitialHash() {
    const raw = (window.location.hash || '').replace(/^#/, '');
    if (!raw) {
      setActiveTab('controversies', state.selectedControversyId);
      return;
    }
    const parts = raw.split('/');
    const tab = parts[0];
    const sub = parts[1] || null;
    setActiveTab(tab, sub);
  }

  /* ==================== CONTROVERSIES ENGINE ==================== */
  function normalizeDomain(d) {
    return String(d || '').replace(/[\u2018\u2019]/g, "'").trim();
  }

  function getFilteredControversies() {
    const q = state.search.trim().toLowerCase();
    const targetDomain = normalizeDomain(state.domain);
    return CONTROVERSIES.filter(c => {
      if (targetDomain !== 'All Domains' && normalizeDomain(c.domain) !== targetDomain) return false;
      if (state.splitType !== 'All Split Types' && c.split_type !== state.splitType) return false;
      if (state.era !== 'All Eras' && !(c.era_tags || []).includes(state.era)) return false;
      if (state.geography !== 'All Regions' && !(c.geo_tags || []).includes(state.geography)) return false;
      if (q) {
        const hay = [
          c.title, c.domain, c.split_type, c.era, c.geography, c.era_catalyst,
          c.core_question, c.summary, c.institutional_stakes, c.trajectory,
          (c.anchor_readings || []).join(' '),
          (c.poles || []).map(p => `${p.label} ${(p.figures || []).join(' ')} ${p.position}`).join(' ')
        ].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort(compareChrono);
  }

  function syncFilterControls() {
    const searchEl = document.getElementById('controversy-search');
    const splitEl = document.getElementById('filter-split');
    const eraEl = document.getElementById('filter-era');
    const geoEl = document.getElementById('filter-geo');
    if (searchEl) searchEl.value = state.search;
    if (splitEl) splitEl.value = state.splitType;
    if (eraEl) eraEl.value = state.era;
    if (geoEl) geoEl.value = state.geography;
    document.querySelectorAll('.domain-pill').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.domain === state.domain);
    });
  }

  function renderControversyFilters() {
    const quickWrap = document.getElementById('quick-jump-chips');
    if (quickWrap) {
      quickWrap.innerHTML = QUICK_JUMPS.map(q =>
        `<button class="quick-chip" data-jump="${esc(q.id)}">${esc(q.label)}</button>`
      ).join('');
      quickWrap.querySelectorAll('.quick-chip').forEach(btn => {
        btn.addEventListener('click', () => {
          openControversyById(btn.dataset.jump);
          const detail = document.getElementById('controversy-detail-pane');
          if (detail && window.innerWidth < 980) detail.scrollIntoView({ behavior: 'smooth' });
        });
      });
    }

    const domainRow = document.getElementById('domain-pills-row');
    if (domainRow) {
      domainRow.innerHTML = DOMAINS.map(d =>
        `<button class="domain-pill ${state.domain === d ? 'active' : ''}" data-domain="${esc(d)}">${esc(d)}</button>`
      ).join('');
      domainRow.querySelectorAll('.domain-pill').forEach(btn => {
        btn.addEventListener('click', () => {
          state.domain = btn.dataset.domain;
          syncFilterControls();
          renderControversies();
          const listPane = document.querySelector('.controversies-list-pane');
          if (listPane) listPane.scrollTop = 0;
        });
      });
    }

    const splitSel = document.getElementById('filter-split');
    const eraSel = document.getElementById('filter-era');
    const geoSel = document.getElementById('filter-geo');
    if (splitSel) splitSel.innerHTML = SPLIT_TYPES.map(v => `<option value="${esc(v)}">${esc(v)}</option>`).join('');
    if (eraSel) eraSel.innerHTML = ERAS.map(v => `<option value="${esc(v)}">${esc(v)}</option>`).join('');
    if (geoSel) geoSel.innerHTML = GEOGRAPHIES.map(v => `<option value="${esc(v)}">${esc(v)}</option>`).join('');

    document.getElementById('controversy-search').addEventListener('input', e => {
      state.search = e.target.value;
      renderControversies();
    });
    splitSel.addEventListener('change', e => { state.splitType = e.target.value; renderControversies(); });
    eraSel.addEventListener('change', e => { state.era = e.target.value; renderControversies(); });
    geoSel.addEventListener('change', e => { state.geography = e.target.value; renderControversies(); });

    document.getElementById('reset-filters-btn').addEventListener('click', () => {
      state.domain = 'All Domains';
      state.splitType = 'All Split Types';
      state.era = 'All Eras';
      state.geography = 'All Regions';
      state.search = '';
      syncFilterControls();
      renderControversies();
    });
  }

  function renderControversies() {
    const filtered = getFilteredControversies();
    const listWrap = document.getElementById('controversies-list');
    const statusEl = document.getElementById('list-status-bar');
    const detailWrap = document.getElementById('controversy-detail-pane');

    if (statusEl) {
      const targetDomain = normalizeDomain(state.domain);
      if (filtered.length === 0) {
        statusEl.textContent = targetDomain === 'All Domains'
          ? 'No matching debates found'
          : `No matching debates in ${state.domain}`;
      } else if (targetDomain !== 'All Domains') {
        const domainTotal = CONTROVERSIES.filter(c => normalizeDomain(c.domain) === targetDomain).length;
        statusEl.textContent = filtered.length === domainTotal
          ? `Showing ${filtered.length} debates in ${state.domain} · Chronological`
          : `Showing ${filtered.length} of ${domainTotal} debates in ${state.domain} · Chronological`;
      } else {
        statusEl.textContent = filtered.length === CONTROVERSIES.length
          ? `Showing all ${filtered.length} scholarly debates · Chronological`
          : `Showing ${filtered.length} of ${CONTROVERSIES.length} scholarly debates · Chronological`;
      }
    }

    if (filtered.length === 0) {
      listWrap.innerHTML = '<div class="empty-state">No debates match your current filters. Try clearing your search or resetting filters.</div>';
      detailWrap.innerHTML = '<div class="empty-state">Select a broader filter combination to explore the atlas.</div>';
      return;
    }

    if (!filtered.some(c => c.id === state.selectedControversyId)) {
      state.selectedControversyId = filtered[0].id;
      if (state.activeTab === 'controversies') {
        history.replaceState(null, '', `#controversies/${state.selectedControversyId}`);
      }
    }

    const activeIdx = filtered.findIndex(c => c.id === state.selectedControversyId);
    const active = filtered[activeIdx];

    listWrap.innerHTML = filtered.map(c => `
      <button class="controversy-item ${c.id === active.id ? 'active' : ''}" data-id="${esc(c.id)}">
        <div class="controversy-item-title">${esc(c.title)}</div>
        <div class="controversy-item-meta">
          ${c.chrono_label ? `<span><strong>${esc(c.chrono_label)}</strong></span><span>&middot;</span>` : ''}
          <span>${esc(c.domain)}</span>
          <span>&middot;</span>
          <span>${esc(c.split_type)}</span>
        </div>
      </button>
    `).join('');

    listWrap.querySelectorAll('.controversy-item').forEach(btn => {
      btn.addEventListener('click', () => {
        state.selectedControversyId = btn.dataset.id;
        renderControversies();
        if (state.activeTab === 'controversies') {
          history.replaceState(null, '', `#controversies/${state.selectedControversyId}`);
        }
        if (window.innerWidth < 980) {
          detailWrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });

    const polesHtml = (active.poles || []).map(p => `
      <div class="pole-card">
        <h4 class="pole-label">${esc(p.label)}</h4>
        <div class="pole-figures">${esc((p.figures || []).join(' · '))}</div>
        <p class="pole-position">${esc(p.position)}</p>
      </div>
    `).join('');

    const readingsHtml = (active.anchor_readings || []).map(r => `<li>${esc(r)}</li>`).join('');

    detailWrap.innerHTML = `
      <div class="detail-badges">
        <span class="badge-lapis">${esc(active.domain)}</span>
        <span class="badge-crimson">${esc(active.split_type)}</span>
        <span class="badge-gold">${esc(active.era)}</span>
        <span class="badge-teal">${esc(active.geography)}</span>
      </div>
      <h3 class="detail-title">${esc(active.title)}</h3>
      <div class="detail-catalyst"><strong>Historical Catalyst & Context:</strong> ${esc(active.era_catalyst)}</div>

      <div class="core-question-box">
        <div class="core-question-label">Core Epistemological or Institutional Question</div>
        <div class="core-question-text">${esc(active.core_question)}</div>
      </div>

      <p class="detail-summary">${esc(active.summary)}</p>

      <h4 class="poles-section-title">Competing Positions & Scholarly Poles</h4>
      <div class="poles-grid">${polesHtml}</div>

      <div class="stakes-grid">
        <div class="stakes-card">
          <h4>Institutional Stakes</h4>
          <p>${esc(active.institutional_stakes)}</p>
        </div>
        <div class="stakes-card">
          <h4>Historical Trajectory & Modern Afterlife</h4>
          <p>${esc(active.trajectory)}</p>
        </div>
      </div>

      <div class="readings-box">
        <h4>Anchor Secondary Literature</h4>
        <ul class="readings-list">${readingsHtml}</ul>
      </div>

      <div class="detail-footer-nav">
        <button class="jump-link-btn" id="detail-chapter-jump" data-chapter="${esc(active.linked_chapter)}">
          &rarr; ${esc(active.linked_label || 'Explore Related Chapter')}
        </button>
        <div class="pager-group">
          <button class="pager-btn" id="prev-debate-btn" ${activeIdx <= 0 ? 'disabled' : ''}>&larr; Previous</button>
          <button class="pager-btn" id="next-debate-btn" ${activeIdx >= filtered.length - 1 ? 'disabled' : ''}>Next &rarr;</button>
        </div>
      </div>
    `;

    const jumpBtn = document.getElementById('detail-chapter-jump');
    if (jumpBtn) {
      jumpBtn.addEventListener('click', () => setActiveTab(jumpBtn.dataset.chapter));
    }
    const prevBtn = document.getElementById('prev-debate-btn');
    if (prevBtn && activeIdx > 0) {
      prevBtn.addEventListener('click', () => {
        state.selectedControversyId = filtered[activeIdx - 1].id;
        renderControversies();
        detailWrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
    const nextBtn = document.getElementById('next-debate-btn');
    if (nextBtn && activeIdx < filtered.length - 1) {
      nextBtn.addEventListener('click', () => {
        state.selectedControversyId = filtered[activeIdx + 1].id;
        renderControversies();
        detailWrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }

  /* ==================== PRESERVED CHAPTER RENDERERS ==================== */
  function renderHero(chapter) {
    return `
      <div class="chapter-hero">
        <h2>${esc(chapter.title)}</h2>
        <div class="chapter-lead">${esc(chapter.subtitle)}</div>
        <div class="chapter-prose">
          ${(chapter.intro || []).map(p => `<p>${esc(p)}</p>`).join('')}
        </div>
      </div>
    `;
  }

  function renderConstellations() {
    const ch = CHAPTERS.constellations;
    const panel = document.getElementById('panel-constellations');
    const activeTriad = ch.triad.find(t => t.id === state.selectedTriad) || ch.triad[0];
    const activeMaxim = ch.maxims.find(m => m.id === state.selectedMaxim) || ch.maxims[0];

    panel.innerHTML = `
      ${renderHero(ch)}
      <h3 class="section-heading">Shahab Ahmed's Revelatory Triad</h3>
      <div class="selector-strip" id="triad-selector">
        ${ch.triad.map(t => `<button class="pill-btn ${t.id === activeTriad.id ? 'active' : ''}" data-triad="${esc(t.id)}">${esc(t.name)}</button>`).join('')}
      </div>
      <div class="feature-detail-box">
        <span class="arabic-tag">${esc(activeTriad.arabic)}</span>
        <h3>${esc(activeTriad.name)}</h3>
        <p style="font-weight:600;color:var(--accent-teal);margin-top:0;">${esc(activeTriad.tagline)}</p>
        <p>${esc(activeTriad.body)}</p>
        <div class="sub-callout"><strong>Historical Expressions:</strong> ${esc(activeTriad.examples)}</div>
      </div>

      <h3 class="section-heading">The Five Universal Legal Maxims (al-Qawa'id al-Fiqhiyya al-Kubra)</h3>
      <div class="selector-strip" id="maxim-selector">
        ${ch.maxims.map(m => `<button class="pill-btn pill-teal ${m.id === activeMaxim.id ? 'active' : ''}" data-maxim="${esc(m.id)}">${esc(m.title)}</button>`).join('')}
      </div>
      <div class="feature-detail-box" style="border-left-color:var(--accent-teal);">
        <span class="arabic-tag">${esc(activeMaxim.arabic)}</span>
        <h3>${esc(activeMaxim.title)}</h3>
        <p>${esc(activeMaxim.summary)}</p>
        <div class="grid-2" style="margin-top:1rem;">
          <div class="sub-callout" style="margin-top:0;"><strong>Classical Juristic Applications:</strong> ${esc(activeMaxim.classical_application)}</div>
          <div class="sub-callout" style="margin-top:0;"><strong>Contemporary Ethical Extensions:</strong> ${esc(activeMaxim.modern_extension)}</div>
        </div>
      </div>
    `;

    panel.querySelectorAll('[data-triad]').forEach(b => b.addEventListener('click', () => {
      state.selectedTriad = b.dataset.triad;
      renderConstellations();
    }));
    panel.querySelectorAll('[data-maxim]').forEach(b => b.addEventListener('click', () => {
      state.selectedMaxim = b.dataset.maxim;
      renderConstellations();
    }));
  }

  function renderBoundary() {
    const ch = CHAPTERS.boundary;
    const panel = document.getElementById('panel-boundary');
    const active = ch.cases.find(c => c.id === state.selectedBoundary) || ch.cases[0];

    panel.innerHTML = `
      ${renderHero(ch)}
      <h3 class="section-heading">Interactive Contested Boundary Cases</h3>
      <div class="selector-strip">
        ${ch.cases.map(c => `<button class="pill-btn pill-crimson ${c.id === active.id ? 'active' : ''}" data-boundary="${esc(c.id)}">${esc(c.title.split(':')[0])}</button>`).join('')}
      </div>
      <div class="feature-detail-box" style="border-left-color:var(--accent-crimson);">
        <div class="detail-badges">
          <span class="badge-lapis">${esc(active.category)}</span>
          <span class="badge-crimson">${esc(active.stance)}</span>
        </div>
        <h3>${esc(active.title)}</h3>
        <p>${esc(active.body)}</p>
        <button class="jump-link-btn" data-open-controversy="${esc(active.linked_controversy)}">&rarr; Read Full Debate in Controversies & Fault Lines</button>
      </div>
    `;

    panel.querySelectorAll('[data-boundary]').forEach(b => b.addEventListener('click', () => {
      state.selectedBoundary = b.dataset.boundary;
      renderBoundary();
    }));
    bindControversyJumps(panel);
  }

  function renderSources() {
    const ch = CHAPTERS.sources;
    const panel = document.getElementById('panel-sources');
    const active = ch.decision_tree.find(d => d.id === state.selectedDecision) || ch.decision_tree[0];

    panel.innerHTML = `
      ${renderHero(ch)}
      <h3 class="section-heading">Prophetic Reality Decision Tree</h3>
      <div class="selector-strip">
        ${ch.decision_tree.map(d => `<button class="pill-btn ${d.id === active.id ? 'active' : ''}" data-decision="${esc(d.id)}">${esc(d.label)}</button>`).join('')}
      </div>
      <div class="feature-detail-box">
        <div class="detail-badges">
          <span class="badge-gold">${esc(active.badge)}</span>
          <span class="badge-teal">${esc(active.verdict)}</span>
        </div>
        <h3>${esc(active.label)}</h3>
        <div class="sub-callout" style="margin-top:0.5rem;margin-bottom:1rem;"><strong>Diagnostic Premise:</strong> ${esc(active.premise)}</div>
        <p>${esc(active.body)}</p>
        <div class="sub-callout"><strong>Scholarly Critique & Limits:</strong> ${esc(active.critique)}</div>
        <button class="jump-link-btn" data-open-controversy="${esc(active.linked_controversy)}">&rarr; Explore Methodological Debate</button>
      </div>

      <h3 class="section-heading">Four Pillars of Historical Evidence</h3>
      <div class="grid-2">
        ${ch.source_pillars.map(sp => `
          <div class="card">
            <h4 style="margin:0 0 0.5rem;font-family:var(--font-serif);font-size:1.35rem;">${esc(sp.title)}</h4>
            <p style="margin:0;color:var(--ink-secondary);">${esc(sp.body)}</p>
          </div>
        `).join('')}
      </div>
    `;

    panel.querySelectorAll('[data-decision]').forEach(b => b.addEventListener('click', () => {
      state.selectedDecision = b.dataset.decision;
      renderSources();
    }));
    bindControversyJumps(panel);
  }

  function renderArabia() {
    const ch = CHAPTERS.arabia;
    const panel = document.getElementById('panel-arabia');
    panel.innerHTML = `
      ${renderHero(ch)}
      <h3 class="section-heading">Five Structural Transformations of Early Islam</h3>
      ${ch.stages.map(s => `
        <div class="timeline-stage">
          <div class="stage-phase">${esc(s.phase)}</div>
          <h3>${esc(s.title)}</h3>
          <p>${esc(s.body)}</p>
        </div>
      `).join('')}
    `;
  }

  function renderSaqifah() {
    const ch = CHAPTERS.saqifah;
    const panel = document.getElementById('panel-saqifah');
    const active = ch.saqifah_matrix.find(s => s.id === state.selectedSaqifah) || ch.saqifah_matrix[0];

    panel.innerHTML = `
      ${renderHero(ch)}
      <h3 class="section-heading">The Saqifah Interpretive Matrix</h3>
      <div class="selector-strip">
        ${ch.saqifah_matrix.map(s => `<button class="pill-btn pill-crimson ${s.id === active.id ? 'active' : ''}" data-saqifah="${esc(s.id)}">${esc(s.title.split('&')[0].trim())}</button>`).join('')}
      </div>
      <div class="feature-detail-box" style="border-left-color:var(--accent-crimson);">
        <span class="badge-crimson">${esc(active.tradition)}</span>
        <h3 style="margin-top:0.5rem;">${esc(active.title)}</h3>
        <div class="sub-callout" style="margin-top:0.5rem;margin-bottom:0.9rem;"><strong>Core Claim:</strong> ${esc(active.core_claim)}</div>
        <p>${esc(active.body)}</p>
        <div class="sub-callout"><strong>Long-Term Institutional Stakes:</strong> ${esc(active.stakes)}</div>
      </div>

      <h3 class="section-heading">The Four Classical Sunni Legal Schools (Madhhabs)</h3>
      <div class="grid-2">
        ${ch.madhhabs.map(m => `
          <div class="card">
            <span class="badge-gold">${esc(m.founder)}</span>
            <h4 style="margin:0.5rem 0 0.45rem;font-family:var(--font-serif);font-size:1.45rem;">${esc(m.name)} School</h4>
            <p style="margin:0 0 0.6rem;color:var(--ink-secondary);"><strong>Methodology:</strong> ${esc(m.method)}</p>
            <p style="margin:0;color:var(--ink-muted);font-size:0.88rem;"><strong>Historical & Modern Reach:</strong> ${esc(m.geography)}</p>
          </div>
        `).join('')}
      </div>

      <h3 class="section-heading">Sunni Theological Constellations (Kalam & Traditionalism)</h3>
      <div class="grid-3">
        ${ch.kalams.map(k => `
          <div class="card">
            <span class="badge-teal">${esc(k.founder)}</span>
            <h4 style="margin:0.5rem 0 0.45rem;font-family:var(--font-serif);font-size:1.35rem;">${esc(k.name)}</h4>
            <p style="margin:0;color:var(--ink-secondary);font-size:0.92rem;">${esc(k.summary)}</p>
          </div>
        `).join('')}
      </div>
    `;

    panel.querySelectorAll('[data-saqifah]').forEach(b => b.addEventListener('click', () => {
      state.selectedSaqifah = b.dataset.saqifah;
      renderSaqifah();
    }));
  }

  function renderShia() {
    const ch = CHAPTERS.shia;
    const panel = document.getElementById('panel-shia');
    const active = ch.branches.find(b => b.id === state.selectedShiaBranch) || ch.branches[0];

    panel.innerHTML = `
      ${renderHero(ch)}
      <h3 class="section-heading">Comparative Shi‘i Constellations Explorer</h3>
      <div class="selector-strip">
        ${ch.branches.map(b => `<button class="pill-btn pill-teal ${b.id === active.id ? 'active' : ''}" data-shia="${esc(b.id)}">${esc(b.name)}</button>`).join('')}
      </div>
      <div class="feature-detail-box" style="border-left-color:var(--accent-teal);">
        <span class="badge-teal">${esc(active.share)}</span>
        <h3 style="margin-top:0.5rem;">${esc(active.name)}</h3>
        <div class="grid-3" style="margin-top:1rem;">
          <div class="sub-callout" style="margin-top:0;"><strong>Concept of Imamate:</strong> ${esc(active.imamate)}</div>
          <div class="sub-callout" style="margin-top:0;"><strong>Law & Theology:</strong> ${esc(active.law_theology)}</div>
          <div class="sub-callout" style="margin-top:0;"><strong>Political Horizon:</strong> ${esc(active.political_horizon)}</div>
        </div>
        <button class="jump-link-btn" id="shia-controversies-jump">&rarr; Explore All Intra-Shi‘i Debates in Controversies & Fault Lines</button>
      </div>

      <h3 class="section-heading">Foundational Pillars of Shi‘i Memory & Institution-Building</h3>
      <div class="grid-2">
        ${ch.pillars.map(p => `
          <div class="card">
            <h4 style="margin:0 0 0.5rem;font-family:var(--font-serif);font-size:1.38rem;">${esc(p.title)}</h4>
            <p style="margin:0;color:var(--ink-secondary);">${esc(p.body)}</p>
          </div>
        `).join('')}
      </div>
    `;

    panel.querySelectorAll('[data-shia]').forEach(b => b.addEventListener('click', () => {
      state.selectedShiaBranch = b.dataset.shia;
      renderShia();
    }));
    const jump = document.getElementById('shia-controversies-jump');
    if (jump) {
      jump.addEventListener('click', () => {
        state.domain = "Intra-Shi'i & Sectarian Boundaries";
        state.splitType = 'All Split Types';
        state.era = 'All Eras';
        state.geography = 'All Regions';
        state.search = '';
        syncFilterControls();
        renderControversies();
        setActiveTab('controversies');
      });
    }
  }

  function renderGlobal() {
    const ch = CHAPTERS.global;
    const panel = document.getElementById('panel-global');
    panel.innerHTML = `
      ${renderHero(ch)}
      <h3 class="section-heading">Regional Islamicate Worlds</h3>
      <div class="grid-2">
        ${ch.regions.map(r => `
          <div class="card">
            <span class="badge-gold">${esc(r.scope)}</span>
            <h4 style="margin:0.55rem 0 0.5rem;font-family:var(--font-serif);font-size:1.45rem;">${esc(r.name)}</h4>
            <p style="margin:0;color:var(--ink-secondary);">${esc(r.body)}</p>
            <button class="jump-link-btn" data-open-controversy="${esc(r.linked_controversy)}">&rarr; Explore Key Regional Controversy</button>
          </div>
        `).join('')}
      </div>
    `;
    bindControversyJumps(panel);
  }

  function bindControversyJumps(container) {
    container.querySelectorAll('[data-open-controversy]').forEach(btn => {
      btn.addEventListener('click', () => {
        setActiveTab('controversies', btn.dataset.openControversy);
      });
    });
  }

  /* ==================== EXPORTS (JSON & CSV) ==================== */
  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function bindExports() {
    document.getElementById('export-json-btn').addEventListener('click', () => {
      downloadFile('constellations-of-islam-controversies.json', JSON.stringify(CONTROVERSIES, null, 2), 'application/json');
    });
    document.getElementById('export-csv-btn').addEventListener('click', () => {
      const headers = ['id', 'title', 'domain', 'split_type', 'era', 'geography', 'era_catalyst', 'core_question', 'summary', 'poles', 'institutional_stakes', 'trajectory', 'anchor_readings'];
      const escCsv = v => `"${String(v || '').replace(/"/g, '""')}"`;
      const rows = [headers.join(',')];
      CONTROVERSIES.forEach(c => {
        const poles = (c.poles || []).map(p => `${p.label} (${(p.figures || []).join(', ')}): ${p.position}`).join(' || ');
        rows.push([
          c.id, c.title, c.domain, c.split_type, c.era, c.geography,
          c.era_catalyst, c.core_question, c.summary, poles,
          c.institutional_stakes, c.trajectory, (c.anchor_readings || []).join(' ; ')
        ].map(escCsv).join(','));
      });
      downloadFile('constellations-of-islam-controversies.csv', '\uFEFF' + rows.join('\n'), 'text/csv;charset=utf-8;');
    });
  }

  /* ==================== INIT ==================== */
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.nav-tab').forEach(btn => {
      btn.addEventListener('click', () => setActiveTab(btn.dataset.tab));
    });

    renderConstellations();
    renderBoundary();
    renderSources();
    renderArabia();
    renderSaqifah();
    renderShia();
    renderGlobal();
    renderControversyFilters();
    renderControversies();
    bindExports();
    parseInitialHash();
  });
})();
