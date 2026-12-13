/* ============================================================
   Rise to Power — UI Controller
   Renders all screens and wires player actions to the systems.
   Pure vanilla DOM. Subscribes to engine events.
   ============================================================ */
(function () {
  const RTP = (window.RTP = window.RTP || {});
  const E = () => RTP.Engine;
  const fmt = (n) => RTP.Engine.fmt(n);
  const $ = (sel, root) => (root || document).querySelector(sel);
  const app = () => document.getElementById('app');
  let state = null;
  let eventQueue = [];
  let cashShown = null;
  let pendingChallenge = null;
  let pendingChaos = 'normal';

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------------------------------------------------------------------
  //  TITLE / START
  // ---------------------------------------------------------------------
  let pendingSlot = 0;

  function creatorCountries() {
    const preferred = ['United States', 'Hong Kong', 'China', 'United Kingdom'];
    const all = RTP.data.countries || [];
    const first = preferred.map((n) => all.find((c) => c.name === n)).filter(Boolean);
    const rest = all.filter((c) => preferred.indexOf(c.name) === -1).slice().sort((a, b) => a.name.localeCompare(b.name));
    return first.concat(rest);
  }

  function nameOrigins() {
    const names = RTP.data.names || {};
    const preferred = ['United States', 'Hong Kong', 'China', 'United Kingdom'];
    const keys = Object.keys(names).filter((k) => k !== 'default');
    const first = preferred.filter((n) => keys.indexOf(n) !== -1);
    const rest = keys.filter((k) => first.indexOf(k) === -1).sort((a, b) => a.localeCompare(b));
    return first.concat(rest);
  }

  function showTitle() {
    app().classList.remove('unhinged');
    const summaries = E().slotSummaries();
    const firstEmpty = summaries.findIndex((s) => s.empty);
    const challengeName = (id) => {
      const c = (RTP.Meta.CHALLENGES || []).find((x) => x.id === id);
      return c ? c.name : '';
    };
    app().innerHTML = `
      <div class="screen menu-screen" id="title">
        <div class="crown">🎲</div>
        <div class="title">LifeRoll</div>
        <div class="tagline">Five slots. Pick a life, or start a new one.</div>
        <div class="slots">
          ${summaries.map((s) => s.empty ? `
            <button class="slot-card empty" data-new="${s.i}" ${s.i === firstEmpty ? 'id="newLifeBtn"' : ''}>
              <div class="who-line">Slot ${s.i + 1}</div>
              <div class="meta">Empty · New life</div>
            </button>` : `
            <div class="slot-card">
              <div class="who-line">${s.flag || ''} ${esc(s.name)}</div>
              <div class="meta">Slot ${s.i + 1} · Age ${s.age} · ${esc(s.city || '')}${s.city ? ', ' : ''}${esc(s.country || '')}</div>
              <div class="meta">${s.alive ? 'Alive' : 'Dead'}${s.gen > 1 ? ' · Gen ' + s.gen : ''}${s.challenge ? ' · ' + esc(challengeName(s.challenge)) : ''}${s.chaos === 'unhinged' ? ' · Unhinged' : ''} · ${esc(s.currency || '')}${fmt(s.money || 0)}</div>
              <div class="slot-actions">
                <button class="btn" data-play="${s.i}">Play</button>
                <button class="btn ghost" data-del="${s.i}">Delete</button>
              </div>
            </div>`).join('')}
        </div>
        <button class="big-btn ghost" id="ribbonBtn">Ribbons</button>
        <div class="fineprint">Free to play. Based on Rise to Power (MIT).</div>
      </div>`;
    app().querySelectorAll('[data-new]').forEach((b) => (b.onclick = () => showCreator(+b.dataset.new)));
    app().querySelectorAll('[data-play]').forEach((b) => (b.onclick = () => playSlot(+b.dataset.play)));
    app().querySelectorAll('[data-del]').forEach((b) => (b.onclick = () => confirmDelete(+b.dataset.del)));
    $('#ribbonBtn').onclick = () => ribbonSheet(true);
  }

  function playSlot(i) {
    state = E().load(i);
    if (!state) return;
    RTP._state = state;
    ensureSettings();
    cashShown = null;
    if (!state.char.alive) showDeath();
    else renderGame();
  }

  function confirmDelete(i) {
    const s = E().slotSummaries()[i];
    openSheet(`
      <h2>Delete slot ${i + 1}?</h2>
      <div class="lead">${s && !s.empty ? esc(s.name) + ' will be erased from this browser.' : 'This slot is already empty.'}</div>
      <div class="btn-row"><button class="btn danger" id="delYes">Delete</button><button class="btn ghost" id="delNo">Cancel</button></div>
    `);
    $('#delYes').onclick = () => { E().setSlot(i); E().wipe(); closeSheet(); showTitle(); };
    $('#delNo').onclick = () => { closeSheet(); };
  }

  function showCreator(slotIndex) {
    pendingSlot = slotIndex;
    pendingChallenge = null;
    pendingChaos = 'normal';
    const countries = creatorCountries();
    const origins = nameOrigins();
    const challenges = [{ id: '', name: 'Just Live', blurb: 'No win condition.' }].concat(RTP.Meta.CHALLENGES);
    const statSlider = (k, label, min, max, value) => `<label class="form-lab">${label}</label><div class="stat"><div class="lab"><span id="sl_${k}">${value}</span></div><input class="god-range" type="range" min="${min}" max="${max}" value="${value}" data-stat="${k}"></div>`;
    app().innerHTML = `
      <div class="screen creator" id="setup">
        <div class="title" style="font-size:1.6rem">New Life</div>
        <div class="tagline">Slot ${slotIndex + 1}. Choose who you are and where you start.</div>
        <div class="creator-form">
          <label class="form-lab" for="cSex">Gender</label>
          <select class="field" id="cSex"><option value="male">Male</option><option value="female">Female</option></select>
          <label class="form-lab" for="cOrigin">Name origin</label>
          <select class="field" id="cOrigin">${origins.map((n) => `<option>${esc(n)}</option>`).join('')}</select>
          <label class="form-lab" for="cFirst">Name</label>
          <input class="field" id="cFirst" placeholder="First name" />
          <input class="field" id="cLast" placeholder="Last name" />
          <button class="btn ghost" id="rollName" type="button">Roll a name</button>
          <label class="form-lab" for="cCountry">Country</label>
          <select class="field" id="cCountry">${countries.map((c) => `<option value="${esc(c.name)}">${c.flag || ''} ${esc(c.name)}</option>`).join('')}</select>
          <label class="form-lab" id="placeLab" for="cPlace">State</label>
          <select class="field" id="cPlace"></select>
          <div class="section-title">Stats</div>
          ${statSlider('happiness', 'Happiness', 0, 100, 70)}
          ${statSlider('health', 'Health', 0, 100, 80)}
          ${statSlider('smarts', 'Smarts', 0, 100, 50)}
          ${statSlider('looks', 'Looks', 0, 100, 50)}
          ${statSlider('karma', 'Karma', -100, 100, 0)}
          <div class="btn-row"><button class="btn ghost" id="rollStats" type="button">Randomize stats</button></div>
          <div class="section-title">Challenge</div>
          ${challenges.map((c) => `<button class="choice ${c.id ? '' : 'on'}" data-ch="${c.id}" type="button"><span><b>${esc(c.name)}</b><div class="meta">${esc(c.blurb)}</div></span></button>`).join('')}
          <div class="btn-row" style="margin:8px 0 14px">
            <button class="btn" id="modeNormal" type="button">Normal</button>
            <button class="btn ghost" id="modeWild" type="button">Unhinged</button>
          </div>
          <button class="big-btn" id="beginLife" type="button">Begin Life</button>
          <button class="big-btn ghost" id="backTitle" type="button">Back</button>
        </div>
      </div>`;
    const fillPlaces = () => {
      const c = countries.find((x) => x.name === $('#cCountry').value) || countries[0];
      $('#placeLab').textContent = (c && c.placeLabel) || 'Place';
      const places = (c && c.cities) || [];
      $('#cPlace').innerHTML = places.map((p) => `<option>${esc(p)}</option>`).join('');
    };
    const paint = () => {
      const current = pendingChallenge || '';
      app().querySelectorAll('[data-ch]').forEach((b) => b.classList.toggle('on', b.dataset.ch === current));
      $('#modeNormal').className = 'btn' + (pendingChaos === 'normal' ? '' : ' ghost');
      $('#modeWild').className = 'btn' + (pendingChaos === 'unhinged' ? '' : ' ghost');
    };
    fillPlaces();
    $('#cCountry').onchange = fillPlaces;
    app().querySelectorAll('.god-range').forEach((r) => (r.oninput = () => { $('#sl_' + r.dataset.stat).textContent = r.value; }));
    $('#rollName').onclick = () => {
      const sex = $('#cSex').value === 'female' ? 'female' : 'male';
      const origin = $('#cOrigin').value || $('#cCountry').value;
      const pool = (RTP.data.names && (RTP.data.names[origin] || RTP.data.names.default)) || { male: ['Alex'], female: ['Sam'], last: ['Lee'] };
      const firsts = sex === 'female' ? (pool.female || pool.male) : (pool.male || pool.female);
      $('#cFirst').value = RTP.rng.pick(firsts || ['Jordan']);
      $('#cLast').value = RTP.rng.pick(pool.last || ['Smith']);
    };
    $('#rollStats').onclick = () => {
      const roll = { happiness: RTP.rng.int(35, 95), health: RTP.rng.int(40, 100), smarts: RTP.rng.int(5, 95), looks: RTP.rng.int(5, 95), karma: RTP.rng.int(-20, 20) };
      app().querySelectorAll('.god-range').forEach((r) => { r.value = roll[r.dataset.stat]; $('#sl_' + r.dataset.stat).textContent = r.value; });
    };
    app().querySelectorAll('[data-ch]').forEach((b) => (b.onclick = () => { pendingChallenge = b.dataset.ch || null; paint(); }));
    $('#modeNormal').onclick = () => { pendingChaos = 'normal'; paint(); };
    $('#modeWild').onclick = () => { pendingChaos = 'unhinged'; paint(); };
    $('#beginLife').onclick = () => {
      const stats = {};
      app().querySelectorAll('.god-range').forEach((r) => { stats[r.dataset.stat] = +r.value; });
      startNewLife({
        slot: pendingSlot,
        first: $('#cFirst').value.trim() || null,
        last: $('#cLast').value.trim() || null,
        sex: $('#cSex').value,
        nameOrigin: $('#cOrigin').value || null,
        country: $('#cCountry').value || null,
        city: $('#cPlace').value || null,
        stats: stats,
        challenge: pendingChallenge,
        chaos: pendingChaos
      });
    };
    $('#backTitle').onclick = showTitle;
  }

  function startNewLife(opts) {
    opts = opts || {};
    E().setSlot(opts.slot != null ? opts.slot : pendingSlot);
    state = E().newState(opts);
    state.settings.chaos = opts.chaos === 'unhinged' ? 'unhinged' : 'normal';
    state.settings.challenge = opts.challenge || null;
    RTP._state = state;
    E().createCharacter(state, opts);
    E().save(state);
    cashShown = null;
    renderGame();
  }

  // ---------------------------------------------------------------------
  //  MAIN GAME SCREEN
  // ---------------------------------------------------------------------
  const NAV = [
    { id: 'activities', ico: '🎯', name: 'Activities' },
    { id: 'job', ico: '💼', name: 'Job' },
    { id: 'stuff', ico: '🏠', name: 'Stuff' },
    { id: 'people', ico: '❤️', name: 'People' }
  ];

  function ensureSettings() {
    state.settings = state.settings || {};
    if (state.settings.chaos !== 'unhinged') state.settings.chaos = state.settings.chaos || 'normal';
  }

  function renderGame() {
    ensureSettings();
    app().classList.toggle('reduced', !!state.settings.reduceMotion);
    app().classList.toggle('unhinged', state.settings.chaos === 'unhinged');
    cashShown = null;
    app().innerHTML = `
      <div class="topbar">
        <div class="who">
          <div class="name">${esc(state.char.first)} ${esc(state.char.last)} <span style="font-size:0.8em">${state.char.flag}</span>
            ${state.dynasty.generation > 1 ? `<span class="gen-badge">GEN ${state.dynasty.generation}</span>` : ''}</div>
          <div class="sub" id="subline"></div>
        </div>
        <div class="networth"><div class="nv" id="nw"></div><div class="nl">Cash</div></div>
        <button class="icon-btn" id="menuBtn" aria-label="Menu">☰</button>
      </div>
      <div class="stats" id="stats"></div>
      <div class="log" id="log"></div>
      <div class="actions">
        <button class="age-btn" id="ageBtn">＋ Age</button>
        <div class="nav">
          ${NAV.map((c) => `<button class="cat" data-cat="${c.id}"><span class="ico">${c.ico}</span>${c.name}</button>`).join('')}
        </div>
      </div>`;
    $('#ageBtn').onclick = onAgeUp;
    $('#menuBtn').onclick = openMenu;
    app().querySelectorAll('.cat').forEach((b) => (b.onclick = () => openCategory(b.dataset.cat)));
    renderStats();
    renderLog(true);
  }

  // ---------------------------------------------------------------------
  //  MENU: God Mode · Time Travel · Settings
  // ---------------------------------------------------------------------
  function openMenu() {
    openSheet(`
      <h2>☰</h2>
      <div class="section-title">Tools</div>
      <button class="choice" data-m="god"><span>⚡ God Mode</span><span class="meta">edit your life</span></button>
      <button class="choice" data-m="time"><span>⏪ Go Back in Time</span><span class="meta">${E().canTimeTravel() ? E().timeline().length + ' points' : 'no history yet'}</span></button>
      <button class="choice" data-m="orient"><span>🌈 Sexual Orientation</span><span class="meta">${esc(state.char.orientation)}</span></button>
      <div class="section-title">Game</div>
      <button class="choice" data-m="chaos"><span>${state.settings.chaos === 'unhinged' ? '🌪️ Unhinged' : '🌤️ Normal'}</span><span class="meta">tap to switch</span></button>
      <button class="choice" data-m="ribbons"><span>🏅 Ribbons</span><span class="meta">${RTP.Meta.list().filter((r) => r.owned).length} earned</span></button>
      <button class="choice" data-m="slots"><span>🗂️ Save Slots</span><span class="meta">switch lives</span></button>
      <button class="choice" data-m="newlife"><span>🍼 Start a New Life</span><span class="meta">clears this slot</span></button>
    `);
    const acts = {
      god: godSheet, time: timeTravelSheet, orient: orientationSheet, newlife: confirmNewLife,
      slots: () => { E().save(state); closeSheet(); showTitle(); },
      chaos: () => setChaos(state.settings.chaos === 'unhinged' ? 'normal' : 'unhinged', openMenu),
      ribbons: () => ribbonSheet()
    };
    app().querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => acts[b.dataset.m]()));
  }

  function godSheet() {
    const ch = state.char;
    const slider = (k, label) => `<div class="god-stat"><div class="lab"><span>${label}</span><b id="gv_${k}">${ch.stats[k]}</b></div><input class="god-range" type="range" min="${k === 'karma' ? -100 : 0}" max="100" value="${ch.stats[k]}" data-stat="${k}"></div>`;
    const bar = (kind, key, label, value, tid) => `<div class="god-stat"><div class="lab"><span>${esc(label)}</span><b>${Math.round(value || 0)}</b></div><input class="god-range" type="range" min="0" max="100" value="${Math.round(value || 0)}" data-${kind}="${key}"${tid ? ` data-tid="${tid}"` : ''}></div>`;
    if (RTP.careerSystem.sync) RTP.careerSystem.sync(ch);
    let extra = '';
    if (ch.education && ch.education.inSchool) {
      extra += `<div class="section-title">School</div>` + bar('school', 'grades', 'Grades', ch.education.grades) + bar('school', 'effort', 'Performance', ch.education.effort);
      if (ch.education.popularity != null) extra += bar('school', 'popularity', 'Popularity', ch.education.popularity);
    }
    if (ch.job) {
      extra += `<div class="section-title">Job</div>` + bar('jobbar', 'performance', 'Performance', ch.job.performance);
      if (ch.job.extra && !(RTP.careerSystem.isSport && RTP.careerSystem.isSport(ch.job))) extra += bar('jobbar', 'extra', ch.job.extra.label, ch.job.extra.value);
      const pack = RTP.careerSystem.jobSport && (RTP.careerSystem.jobSport[ch.job.id] || (ch.job.category === 'Sports' ? RTP.careerSystem.jobSport.athlete : null));
      if (pack && ch.job.sportStats) extra += `<div class="section-title">Sport job</div>` + pack.map((row) => bar('jsport', row[0], row[1], ch.job.sportStats[row[0]])).join('');
    }
    if (ch.education && RTP.eduSystem.roster) {
      if (RTP.eduSystem.ensureTeam) RTP.eduSystem.ensureTeam(ch);
      RTP.eduSystem.roster(ch).forEach((t) => {
        const pack = (RTP.eduSystem.statPack && RTP.eduSystem.statPack[t.id]) || [];
        const stats = t.stats || {};
        extra += `<div class="section-title">${t.emoji} ${esc(t.name)}</div>` + pack.map((row) => bar('sport', row[0], row[1], stats[row[0]], t.id)).join('');
      });
    }
    openSheet(`
      <h2>⚡ God Mode</h2>
      ${slider('health', 'Health')}${slider('happiness', 'Happiness')}${slider('smarts', 'Smarts')}${slider('looks', 'Looks')}${slider('karma', 'Karma')}
      ${extra}
      <div class="section-title">Money</div>
      <input class="field" id="gMoney" type="number" value="${Math.round(ch.money)}" />
      <div class="btn-row"><button class="btn" data-g="setMoney">Set Cash</button><button class="btn" data-g="m1">+$1M</button><button class="btn" data-g="m10">+$10M</button></div>
      <div class="section-title">Quick Cheats</div>
      <div class="btn-row">
        <button class="btn" data-g="heal">Heal Everything</button>
        <button class="btn" data-g="clear">Clear Criminal Record</button>
        ${!ch.alive ? '<button class="btn danger" data-g="revive">Revive</button>' : ''}
      </div>
    `);
    app().querySelectorAll('.god-range').forEach((r) => (r.oninput = () => {
      const lab = r.parentElement.querySelector('b');
      if (lab) lab.textContent = r.value;
      const patch = {};
      if (r.dataset.stat) patch.stats = { [r.dataset.stat]: +r.value };
      if (r.dataset.school) patch.school = { [r.dataset.school]: +r.value };
      if (r.dataset.jobbar) patch.jobbar = { [r.dataset.jobbar]: +r.value };
      if (r.dataset.sport) { patch.sport = { [r.dataset.sport]: +r.value }; if (r.dataset.tid) patch.sportTeam = r.dataset.tid; }
      if (r.dataset.jsport) patch.jsport = { [r.dataset.jsport]: +r.value };
      E().godSet(state, patch); renderStats();
    }));
    const acts = {
      setMoney: () => E().godSet(state, { money: +$('#gMoney').value || 0 }),
      m1: () => { E().godSet(state, { addMoney: 1e6 }); },
      m10: () => { E().godSet(state, { addMoney: 1e7 }); },
      heal: () => E().godSet(state, { healAll: true }),
      clear: () => E().godSet(state, { clearRecord: true }),
      revive: () => { E().godSet(state, { revive: true }); renderGame(); }
    };
    app().querySelectorAll('[data-g]').forEach((b) => (b.onclick = () => { acts[b.dataset.g](); renderStats(); toast('Reality altered.'); if (b.dataset.g === 'revive') closeSheet(); else godSheet(); }));
  }

  function timeTravelSheet() {
    const tl = E().timeline();
    let html = `<h2>⏪ Go Back in Time</h2><div class="lead">Rewind to a younger age. Everything after that point is undone.</div>`;
    if (!tl.length) html += `<div class="lead">No past to return to yet — age up at least once first.</div>`;
    else html += tl.slice().reverse().map((t) => `<div class="list-item"><div class="li-main"><div class="li-title">Age ${t.age}</div><div class="li-sub">${esc(t.name)}${t.gen > 1 ? ' • Gen ' + t.gen : ''}</div></div><button class="btn" data-tt="${t.idx}">Rewind here</button></div>`).join('');
    openSheet(html);
    app().querySelectorAll('[data-tt]').forEach((b) => (b.onclick = () => {
      const restored = E().timeTravel(+b.dataset.tt);
      if (restored) { state = restored; RTP._state = state; closeSheet(); renderGame(); toast(`You travelled back to age ${restored.char.age}.`); }
    }));
  }

  function orientationSheet() {
    const ch = state.char;
    openSheet(`
      <h2>🌈 Sexual Orientation</h2>
      <div class="lead">Choose who you're attracted to. This sets who appears when you look for love.</div>
      ${['straight', 'gay', 'bisexual'].map((o) => `<button class="choice" data-o="${o}"><span>${o[0].toUpperCase() + o.slice(1)}</span><span class="meta">${ch.orientation === o ? '✓ current' : ''}</span></button>`).join('')}
    `);
    app().querySelectorAll('[data-o]').forEach((b) => (b.onclick = () => { E().godSet(state, { orientation: b.dataset.o }); toast(`Orientation set to ${b.dataset.o}.`); openMenu(); }));
  }

  function confirmNewLife() {
    openSheet(`<h2>🍼 New Life?</h2><div class="lead">This ends your current life and dynasty. Are you sure?</div><div class="btn-row"><button class="btn danger" id="nlYes">Yes, start over</button><button class="btn ghost" id="nlNo">Cancel</button></div>`);
    $('#nlYes').onclick = () => { E().wipe(); closeSheet(); showTitle(); };
    $('#nlNo').onclick = openMenu;
  }

  function renderStats() {
    const ch = state.char;
    const squad = (ch.education && RTP.eduSystem.roster) ? RTP.eduSystem.roster(ch) : [];
    const role = ch.job ? ((ch.job.emoji || '💼') + ' ' + ch.job.title) : (squad.length > 1 ? squad.map((t) => t.emoji).join('') : squad.length ? squad[0].emoji + ' ' + squad[0].name : (ch.education.inSchool ? '🎓 ' + ch.education.schoolType : 'Free'));
    const bits = [ch.age + ' · ' + (ch.mark ? ch.mark + ' · ' : '') + role, ch.city || ''];
    if (ch.flags && ch.flags.license) bits.push('🚗');
    if (state.settings && state.settings.chaos === 'unhinged') bits.push('🌪️');
    $('#subline').textContent = bits.join(' ');
    animateCash(ch.money, ch.currency);
    const defs = [
      { k: 'happiness', emoji: '😊' }, { k: 'health', emoji: '❤️' },
      { k: 'smarts', emoji: '🧠' }, { k: 'looks', emoji: '✨' }
    ];
    const box = $('#stats');
    if (!box.querySelector('[data-stat="happiness"]')) {
      box.innerHTML = defs.map((d) => `<div class="stat" data-stat="${d.k}"><div class="lab"><span>${d.emoji}</span><b>0</b></div><div class="bar ${d.k}"><i></i></div></div>`).join('')
        + `<div class="karma-line" id="karmaLine"></div>`;
    }
    defs.forEach((d) => {
      const v = ch.stats[d.k];
      const row = box.querySelector(`[data-stat="${d.k}"]`);
      row.classList.toggle('low', v < 25);
      row.querySelector('b').textContent = v;
      const fill = row.querySelector('i');
      requestAnimationFrame(() => { fill.style.width = v + '%'; });
    });
    const km = ch.stats.karma;
    $('#karmaLine').textContent = (km >= 0 ? '😇 ' : '😈 ') + (km > 0 ? '+' : '') + km;
  }

  function animateCash(target, currency) {
    const el = $('#nw');
    if (!el) return;
    const from = cashShown == null ? target : cashShown;
    const dest = Math.round(target);
    cashShown = dest;
    if (from === dest) { el.textContent = currency + fmt(dest); el.classList.remove('up', 'down'); return; }
    el.classList.toggle('up', dest > from);
    el.classList.toggle('down', dest < from);
    const start = performance.now();
    const dur = 420;
    const step = (now) => {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      const val = Math.round(from + (dest - from) * eased);
      if ($('#nw') !== el) return;
      el.textContent = currency + fmt(val);
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function sexLabel(sex) {
    if (sex === 'female') return 'Female';
    if (sex === 'male') return 'Male';
    return '';
  }
  function relEmoji(r) {
    const m = { mother: '👩', father: '👨', sibling: '🧒', partner: '💕', spouse: '💍', fiance: '💍', child: '👶', friend: '👋', coworker: '💼', classmate: '🎒', rival: '⚔️', ex: '💔' };
    return m[r.type] || '🙂';
  }

  function renderLog(scroll) {
    const logEl = $('#log');
    if (!logEl) return;
    logEl.innerHTML = state.char.log.map((l) => {
      const m = /^\((\d+)%\)\s*/.exec(l.text || '');
      const body = m ? l.text.slice(m[0].length) : l.text;
      const pct = l.pct ? l.pct + '%' : (m ? m[1] + '%' : '');
      return `<div class="entry ${l.type || 'event'}"><span class="age">${l.age}</span><div class="line">${esc(body)}</div>${pct ? `<span class="pct">${pct}</span>` : ''}</div>`;
    }).join('');
    if (scroll) logEl.scrollTop = logEl.scrollHeight;
  }

  function onAgeUp() {
    if (!state.char.alive) return;
    const res = E().ageUp(state);
    renderStats();
    renderLog(true);
    (res.log || []).forEach((l) => noteMoment(l.text, l.type));
    awardRibbons();
    if (eventQueue.length) { presentNextEvent(); return; }
    if (res.dead) showDeath();
  }

  // ---------------------------------------------------------------------
  //  INTERACTIVE EVENTS
  // ---------------------------------------------------------------------
  function presentNextEvent() {
    if (!eventQueue.length) { if (!state.char.alive) showDeath(); return; }
    const ev = eventQueue.shift();
    const rare = ev.rare === 'legend' ? 'legend' : ev.rare === 'rare' ? 'rare' : '';
    const tag = rare === 'legend' ? '<div class="rare-tag legend">Once in a life</div>' : rare === 'rare' ? '<div class="rare-tag">Rare</div>' : '';
    const stamp = rare === 'legend' ? 'Once in a life' : rare === 'rare' ? 'Rare' : (ev._pct ? ev._pct + '%' : '1–4');
    openSheet(`
      ${tag}
      <h2>${ev.emoji || eventIcon(ev)} ${esc(ev.title || 'This Year')}</h2>
      <div class="lead">${esc(E().resolveText(state, ev.text))}</div>
      <div id="choices"></div>
      <div class="fineprint">${stamp}</div>
    `, { dismissable: false, scenario: true, rare: rare });
    if (rare === 'legend') banner('Once in a life', 'ribbon');
    else if (rare) banner('Rare', '');
    const cbox = $('#choices');
    ev.choices.forEach((ch, i) => {
      const b = document.createElement('button');
      b.className = 'choice';
      const key = i < 4 ? `<span class="key">${i + 1}</span>` : '';
      b.innerHTML = `${key}<span>${esc(E().resolveText(state, ch.text))}</span>`;
      b.onclick = () => {
        const out = E().resolveChoice(state, ev, ch);
        renderStats(); renderLog(true);
        noteMoment(out);
        awardRibbons();
        closeSheet();
        toast(out);
        setTimeout(() => { if (eventQueue.length) presentNextEvent(); else if (!state.char.alive) showDeath(); }, 250);
      };
      cbox.appendChild(b);
    });
  }
  function eventIcon(ev) {
    const m = { crime: '🚔', love: '❤️', family: '👪', health: '🏥', money: '💰', school: '🎓', war: '⚔️' };
    return m[ev.type] || '🎲';
  }

  // ---------------------------------------------------------------------
  //  CATEGORY SHEETS
  // ---------------------------------------------------------------------
  function openCategory(cat) {
    if (!state.char.alive) return;
    const ch = state.char;
    if (ch.criminal.inPrison && cat !== 'activities') { toast('You are in prison. Open Activities.'); return; }
    ({ activities: openActivities, job: catCareer, stuff: catAssets, people: catLove })[cat]();
  }

  function actionResult(res) {
    renderStats(); renderLog(false);
    E().save(state);
    if (res && res.text) { toast(res.text); noteMoment(res.text); }
    awardRibbons();
    if (state.char && !state.char.alive) { closeSheet(); showDeath(); }
  }

  // ---- Career ----
  function catCareer() {
    const ch = state.char;
    let html = `<h2>💼 Job</h2>${schoolControlsHtml()}`;
    if (ch.job) {
      if (RTP.careerSystem.sync) RTP.careerSystem.sync(ch);
      ensureJob(ch);
      html += `<div class="list-item"><div class="li-main"><div class="li-title">${ch.job.emoji || '💼'} ${esc(ch.job.title)}</div></div><div class="li-val">${ch.currency}${fmt(ch.job.salary)}</div></div>`;
      html += meter('📊 Performance', ch.job.performance, 'happiness');
      if (ch.job.extra && !(RTP.careerSystem.isSport && RTP.careerSystem.isSport(ch.job))) html += meter((ch.job.extra.emoji || '🛠️') + ' ' + ch.job.extra.label, ch.job.extra.value, 'smarts');
      html += sportMeters(RTP.careerSystem.jobSport && (RTP.careerSystem.jobSport[ch.job.id] || (ch.job.category === 'Sports' ? RTP.careerSystem.jobSport.athlete : null)), ch.job.sportStats, 'jtrain');
      html += `<div class="tiles tiles-4">
          <button class="tile" data-a="harder"><b>💪</b><span>Grind</span></button>
          <button class="tile" data-a="raise"><b>💵</b><span>Raise</span></button>
          <button class="tile" data-a="promote"><b>📈</b><span>Promote</span></button>
          <button class="tile danger" data-a="quit"><b>🚪</b><span>Quit</span></button>
        </div>`;
      const crew = RTP.careerSystem.crew ? RTP.careerSystem.crew(state) : [];
      if (crew.length) {
        html += `<div class="section-title">Office</div>`;
        html += crew.map((c) => `<button class="choice kid" data-crew="${c.id}"><span><b>${c.emoji || '💼'} ${esc(c.name)}</b><div class="meta">${esc(sexLabel(c.sex))} · ${esc(c.role || 'Coworker')}</div><div class="meta">👀 ${c.looks} · 🧠 ${c.smarts} · 💰 ${esc(richWord(c.rich))}</div></span><span class="meta">${c.rel}</span></button>`).join('');
      }
    }
    html += `<div class="section-title">Jobs</div><div id="jobs"></div>`;
    openSheet(html);
    bindSchool(() => catCareer());
    if (ch.job) app().querySelectorAll('[data-a]').forEach((b) => (b.onclick = () => {
      const a = b.dataset.a;
      const r = a === 'harder' ? RTP.careerSystem.workHarder(state) : a === 'raise' ? RTP.careerSystem.askRaise(state) : a === 'promote' ? RTP.careerSystem.promote(state) : RTP.careerSystem.quit(state);
      actionResult(r); catCareer();
    }));
    app().querySelectorAll('[data-jtrain]').forEach((b) => (b.onclick = () => { actionResult(RTP.careerSystem.train(state, b.dataset.jtrain)); catCareer(); }));
    const jobs = RTP.careerSystem.listOpenJobs(state);
    $('#jobs').innerHTML = jobs.length ? jobs.map((j, i) => `<button class="choice" data-job="${i}"><span>${j.emoji || '💼'} ${esc(j.title)}</span><span class="meta">${ch.currency}${fmt(j.salary)}</span></button>`).join('') : `<div class="lead">Nothing open yet.</div>`;
    app().querySelectorAll('[data-job]').forEach((b) => (b.onclick = () => { const r = RTP.careerSystem.apply(state, jobs[+b.dataset.job]); actionResult(r); if (r.ok) catCareer(); }));
    app().querySelectorAll('[data-crew]').forEach((b) => (b.onclick = () => coworkerSheet(b.dataset.crew)));
  }
  function richWord(n) {
    return RTP.careerSystem.richWord ? RTP.careerSystem.richWord(n) : '';
  }
  function personMeters(r) {
    if (!r || r.looks == null) return '';
    return meter('👀 Looks', r.looks, 'looks') + meter('🧠 Smarts', r.smarts, 'smarts') + meter('💰 ' + esc(richWord(r.rich)), r.rich, 'happiness');
  }
  function coworkerSheet(id) {
    const r = state.char.relationships.find((x) => x.id === id);
    if (!r) return catCareer();
    if (RTP.careerSystem.ensureFace) RTP.careerSystem.ensureFace(r);
    const pay = r.salary ? state.char.currency + fmt(r.salary) + '/yr' : '';
    let html = `<h2>${r.emoji || '💼'} ${esc(r.name)}</h2>`;
    html += `<div class="lead">${esc(sexLabel(r.sex))} · ${esc(r.role || 'Coworker')}${pay ? ' · ' + esc(pay) : ''}</div>`;
    html += personMeters(r);
    html += meter('❤️ With you', r.rel, 'looks');
    html += `<div class="tiles"><button class="tile" data-k="spendTime"><b>☕</b><span>Chat</span></button><button class="tile" data-k="compliment"><b>💐</b><span>Compliment</span></button><button class="tile" data-k="argue"><b>😠</b><span>Argue</span></button></div>`;
    html += `<button class="btn ghost" id="backOffice">Back</button>`;
    openSheet(html);
    app().querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => { actionResult(RTP.loveSystem.interact(state, id, b.dataset.k)); coworkerSheet(id); }));
    $('#backOffice').onclick = () => catCareer();
  }

  function schoolControlsHtml() {
    const ch = state.char, ed = ch.education;
    let html = `<div class="section-title">School</div>`;
    if (ed.inSchool && RTP.eduSystem.syncSocial && ed.stage !== 'university') RTP.eduSystem.syncSocial(state);
    if (ed.inSchool) {
      if (ed.grades == null) ed.grades = Math.max(8, Math.min(96, Math.round((ch.stats.smarts || 50) * 0.65 + 15)));
      if (ed.effort == null) ed.effort = Math.max(10, Math.min(90, Math.round(40 + (ch.stats.smarts || 50) * 0.25)));
      const place = ed.schoolName || ed.schoolType;
      html += `<div class="list-item"><div class="li-main"><div class="li-title">🎓 ${esc(place)}</div></div></div>`;
      html += meter('📝 Grades', ed.grades, 'smarts');
      html += meter('📈 Performance', ed.effort, 'happiness');
      if (ed.popularity != null && ed.stage !== 'university') {
        html += meter('⭐ Popularity', ed.popularity, 'looks');
        const joined = (ed.clubs || []).map((id) => (RTP.eduSystem.clubs() || []).find((c) => c.id === id)).filter(Boolean);
        html += `<div class="lead">${esc(RTP.eduSystem.crowdName(ch))}${joined.length ? ' · ' + joined.map((c) => c.emoji + ' ' + esc(c.name)).join(' · ') : ''}</div>`;
      }
      const crush = RTP.loveSystem.crushOf && RTP.loveSystem.crushOf(ch);
      if (crush) html += `<div class="lead">💘 ${esc(crush.name)} · ${esc(sexLabel(crush.sex))}</div>`;
      html += `<div class="tiles tiles-4">`;
      html += `<button class="tile" data-s="study"><b>📚</b><span>Study</span></button>`;
      if (ed.classes && ed.classes.length) html += `<button class="tile" data-s="classes"><b>🏫</b><span>Classes</span></button>`;
      if (ed.stage !== 'university') html += `<button class="tile" data-s="social"><b>👑</b><span>Social</span></button>`;
      if (ed.stage !== 'university') html += `<button class="tile" data-s="clubs"><b>🎭</b><span>Clubs</span></button>`;
      if (ch.age >= 6 && ch.age <= 22 && ed.stage !== 'university') html += `<button class="tile" data-s="teams"><b>🏅</b><span>Teams</span></button>`;
      if (ch.age >= 12) html += `<button class="tile" data-s="dance"><b>💃</b><span>Dance</span></button>`;
      html += `<button class="tile danger" data-s="drop"><b>🏃</b><span>Drop out</span></button>`;
      html += `</div>`;
      const squad = RTP.eduSystem.roster ? RTP.eduSystem.roster(ch) : [];
      if (squad.length) html += `<div class="lead">${squad.map((t) => t.emoji + ' ' + esc(t.name) + (t.captain ? ' · Captain' : '')).join(' · ')}</div>`;
      (ed.offers || []).forEach((o, i) => {
        html += `<button class="choice" data-offer="${i}"><span>🏫 ${esc(o.name)}</span><span class="meta">${esc(o.city)}${o.scholarship ? ' · free' : o.cost ? ' · ' + ch.currency + fmt(o.cost) : ''}</span></button>`;
      });
    } else if (ch.age < 6) {
      html += `<div class="lead">Too young.</div>`;
    } else if (ed.degrees.length) {
      html += `<div class="lead">${ed.degrees.map((d) => '🎓 ' + esc(d)).join(' · ')}</div>`;
    }
    if (ch.age >= 18 && ed.degrees.includes('High School Diploma') && !(ed.inSchool && ed.stage === 'university')) {
      html += `<button class="choice" data-s="uni"><span>🎓 University</span></button>`;
    }
    return html;
  }
  function bindSchool(refresh) {
    const map = {
      study: () => RTP.eduSystem.study(state),
      drop: () => RTP.eduSystem.dropOut(state),
      uni: () => RTP.eduSystem.enrollUniversity(state, RTP.rng.pick((RTP.data.majors) || [{ field: 'Business', degree: "Bachelor's in Business" }, { field: 'Medicine', degree: 'Pre-Med Degree' }, { field: 'Law', degree: 'Pre-Law Degree' }, { field: 'Engineering', degree: "Bachelor's in Engineering" }, { field: 'Arts', degree: "Bachelor's in Arts" }])),
      classes: () => { classListSheet(); return null; },
      social: () => { socialSheet(); return null; },
      clubs: () => { clubSheet(); return null; },
      teams: () => { teamSheet(); return null; },
      dance: () => { danceSheet(); return null; }
    };
    app().querySelectorAll('[data-s]').forEach((b) => (b.onclick = () => {
      const fn = map[b.dataset.s];
      if (!fn) return;
      const r = fn();
      if (r) { actionResult(r); refresh(); }
    }));
    app().querySelectorAll('[data-offer]').forEach((b) => (b.onclick = () => offerSheet(+b.dataset.offer)));
  }
  function classListSheet() {
    const ed = state.char.education;
    const grade = RTP.eduSystem.gradeName ? RTP.eduSystem.gradeName(state.char.age) : '';
    const rooms = (ed.classes || []).slice().sort((a, b) => (b.mine - a.mine));
    let html = `<h2>🏫 Classes</h2><div class="lead">${esc(grade)} at ${esc(ed.schoolName || 'school')}. Same year. Yours is marked.</div>`;
    html += rooms.map((room, i) => {
      const idx = ed.classes.indexOf(room);
      return `<button class="choice" data-room="${idx}"><span>${room.mine ? '⭐ ' : ''}${esc(room.name)}</span><span class="meta">${room.mine ? 'Your class' : grade}</span></button>`;
    }).join('');
    html += `<button class="btn ghost" id="backSchool">Back</button>`;
    openSheet(html);
    app().querySelectorAll('[data-room]').forEach((b) => (b.onclick = () => classSheet(+b.dataset.room)));
    $('#backSchool').onclick = () => catCareer();
  }
  function classSheet(index) {
    const ed = state.char.education;
    const room = (ed.classes || [])[index];
    if (!room) return classListSheet();
    const kids = RTP.eduSystem.classmates(state.char, room.id).slice().sort((a, b) => b.pop - a.pop);
    kids.forEach((kid) => { if (RTP.careerSystem.ensureFace) RTP.careerSystem.ensureFace(kid); });
    let html = `<h2>${room.mine ? '⭐ ' : ''}${esc(room.name)}</h2><div class="lead">${room.mine ? 'Your class. ' : ''}${kids.length} kids.</div>`;
    const love = state.char.love || {};
    html += kids.map((kid) => {
      const tags = [sexLabel(kid.sex), kid.glabel || ''].filter(Boolean);
      if (kid.friend) tags.push('friend');
      if (love.crushId === kid.id) tags.push('crush');
      if (love.datingId === kid.id || kid.type === 'partner') tags.push('dating');
      if (kid.type === 'ex') tags.push('ex');
      const face = `👀 ${kid.looks} · 🧠 ${kid.smarts} · 💰 ${esc(richWord(kid.rich))}`;
      return `<button class="choice kid" data-kid="${kid.id}" data-room="${index}"><span><b>${kid.emoji || '🙂'} ${esc(kid.name)}</b><div class="meta">${esc(tags.join(' · '))}</div><div class="meta">${face}</div><div class="bar looks"><i style="width:${Math.max(0, Math.min(100, kid.rel || 0))}%"></i></div></span><span class="meta">${kid.rel}</span></button>`;
    }).join('');
    html += `<button class="btn ghost" id="backClasses">Classes</button>`;
    openSheet(html);
    app().querySelectorAll('[data-kid]').forEach((b) => (b.onclick = () => kidSheet(b.dataset.kid, +b.dataset.room)));
    $('#backClasses').onclick = classListSheet;
  }
  function kidSheet(id, roomIndex) {
    const kid = state.char.relationships.find((r) => r.id === id);
    if (!kid) return classSheet(roomIndex);
    const odds = Math.round((RTP.eduSystem.friendOdds(state, id) || 0) * 100);
    const love = state.char.love || {};
    const crushed = love.crushId === kid.id;
    const going = love.datingId === kid.id || kid.type === 'partner';
    let html = `<h2>${kid.emoji || '🙂'} ${esc(kid.name)}</h2>`;
    if (RTP.careerSystem.ensureFace) RTP.careerSystem.ensureFace(kid);
    html += `<div class="lead">${esc(sexLabel(kid.sex))}${kid.glabel ? ' · ' + esc(kid.glabel) : ''}${kid.friend ? ' · friend' : ''} · pop ${kid.pop || 0}</div>`;
    html += personMeters(kid);
    html += meter('❤️ With you', kid.rel, 'looks');
    if (crushed) html += `<div class="lead">💘 Your crush.</div>`;
    else if (going) html += `<div class="lead">💕 You are together.</div>`;
    else html += `<div class="lead">${kid.friend ? 'They already like you.' : 'Chance they want to be friends: ' + odds + '%.'}</div>`;
    html += `<div class="tiles tiles-4">`;
    html += `<button class="tile" data-with="hang"><b>🧃</b><span>Hang out</span></button>`;
    html += `<button class="tile" data-with="study"><b>📚</b><span>Study</span></button>`;
    html += `<button class="tile" data-with="gossip"><b>🗣️</b><span>Gossip</span></button>`;
    html += `<button class="tile" data-with="compliment"><b>💐</b><span>Compliment</span></button>`;
    if (!kid.friend && kid.type === 'classmate') html += `<button class="tile" data-with="friend"><b>🤝</b><span>Befriend</span></button>`;
    if (!going) html += `<button class="tile" data-love="crush"><b>💘</b><span>Crush</span></button>`;
    if (crushed && !going) html += `<button class="tile" data-love="confess"><b>😳</b><span>Confess</span></button>`;
    if (crushed) html += `<button class="tile" data-with="note"><b>📝</b><span>Note</span></button>`;
    if (love.datingId === kid.id) html += `<button class="tile danger" data-love="split"><b>💔</b><span>End it</span></button>`;
    html += `</div><button class="btn ghost" id="backClass">Back</button>`;
    openSheet(html);
    app().querySelectorAll('[data-with]').forEach((b) => (b.onclick = () => {
      actionResult(RTP.eduSystem.withKid(state, id, b.dataset.with));
      kidSheet(id, roomIndex);
    }));
    app().querySelectorAll('[data-love]').forEach((b) => (b.onclick = () => {
      const k = b.dataset.love;
      const r = k === 'crush' ? RTP.loveSystem.crushOn(state, id) : k === 'confess' ? RTP.loveSystem.confess(state, id) : RTP.loveSystem.splitSchool(state);
      actionResult(r);
      if (state.char.relationships.find((x) => x.id === id)) kidSheet(id, roomIndex);
      else classSheet(roomIndex);
    }));
    $('#backClass').onclick = () => classSheet(roomIndex);
  }
  function socialSheet() {
    const ch = state.char, ed = ch.education;
    const crowds = RTP.eduSystem.crowds ? RTP.eduSystem.crowds() : [];
    let html = `<h2>👑 Social</h2><div class="lead">Your crowd. One at a time. Clubs are separate.</div>`;
    html += `<div class="lead">You are ${esc(RTP.eduSystem.crowdName(ch))}.</div>`;
    html += crowds.map((g) => {
      const label = RTP.eduSystem.crowdLabel ? RTP.eduSystem.crowdLabel(ch, g) : g.label;
      const mine = ed.crowd === g.id;
      const need = RTP.eduSystem.crowdNeed ? RTP.eduSystem.crowdNeed(g) : '';
      return `<button class="choice" data-crowd="${g.id}"><span>${g.emoji} ${esc(label)}</span><span class="meta">${mine ? 'Your crowd' : esc(need)}</span></button>`;
    }).join('');
    html += `<button class="btn ghost" id="backSocial">Back</button>`;
    openSheet(html);
    app().querySelectorAll('[data-crowd]').forEach((b) => (b.onclick = () => {
      actionResult(RTP.eduSystem.joinCrowd(state, b.dataset.crowd));
      socialSheet();
    }));
    $('#backSocial').onclick = () => catCareer();
  }
  function clubSheet() {
    const ch = state.char, ed = ch.education;
    const clubs = RTP.eduSystem.clubs();
    ed.clubs = ed.clubs || [];
    let html = `<h2>🎭 Clubs</h2><div class="lead">After school. Two at a time. This is not your crowd.</div>`;
    html += clubs.map((c) => {
      const inIt = ed.clubs.indexOf(c.id) >= 0;
      const need = RTP.eduSystem.clubNeed(c);
      return `<button class="choice" data-club="${c.id}" data-in="${inIt ? '1' : '0'}"><span>${c.emoji} ${esc(c.name)}</span><span class="meta">${inIt ? 'In · tap to quit' : esc(need)}</span></button>`;
    }).join('');
    html += `<button class="btn ghost" id="backSchool2">Back</button>`;
    openSheet(html);
    app().querySelectorAll('[data-club]').forEach((b) => (b.onclick = () => {
      const r = b.dataset.in === '1' ? RTP.eduSystem.leaveClub(state, b.dataset.club) : RTP.eduSystem.joinClub(state, b.dataset.club);
      actionResult(r);
      clubSheet();
    }));
    $('#backSchool2').onclick = () => catCareer();
  }
  function teamSheet() {
    const ch = state.char;
    const mine = RTP.eduSystem.roster ? RTP.eduSystem.roster(ch) : [];
    const on = {};
    mine.forEach((t) => { on[t.id] = true; });
    let html = `<h2>🏅 Teams</h2>`;
    html += `<div class="lead">${mine.length}/3 teams. They can still cut you.</div>`;
    mine.forEach((t) => {
      const pack = (RTP.eduSystem.statPack && RTP.eduSystem.statPack[t.id]) || [];
      html += `<div class="list-item"><div class="li-main"><div class="li-title">${t.emoji} ${esc(t.name)}${t.captain ? ' · Captain' : ''}</div></div><button class="btn danger" data-quit="${t.id}">Quit</button></div>`;
      html += sportMeters(pack, t.stats, 'train', t.id);
    });
    if (mine.length < 3) {
      html += `<div class="section-title">Try out</div>`;
      html += `<div class="tiles">${RTP.eduSystem.teams().filter((t) => !on[t.id]).map((t) => `<button class="tile" data-team="${t.id}"><b>${t.emoji}</b><span>${esc(t.name)}<br>${esc(t.need || '')}</span></button>`).join('')}</div>`;
    }
    html += `<button class="btn ghost" id="backSchool3">Back</button>`;
    openSheet(html);
    app().querySelectorAll('[data-team]').forEach((b) => (b.onclick = () => { actionResult(RTP.eduSystem.tryOut(state, b.dataset.team)); teamSheet(); }));
    app().querySelectorAll('[data-train]').forEach((b) => (b.onclick = () => { actionResult(RTP.eduSystem.train(state, b.dataset.train, b.dataset.tid)); teamSheet(); }));
    app().querySelectorAll('[data-quit]').forEach((b) => (b.onclick = () => { actionResult(RTP.eduSystem.leaveTeam(state, b.dataset.quit)); teamSheet(); }));
    $('#backSchool3').onclick = () => catCareer();
  }
  function offerSheet(index) {
    const ed = state.char.education;
    const o = (ed.offers || [])[index];
    if (!o) return catCareer();
    const cost = o.scholarship ? 'Scholarship. No tuition.' : o.cost ? state.char.currency + fmt(o.cost) : 'No tuition.';
    openSheet(`<h2>🏫 ${esc(o.name)}</h2><div class="lead">${esc(o.city)}. ${esc(o.why || '')}</div><div class="lead">${esc(cost)} Switching schools means a new set of classes.</div><div class="btn-row"><button class="btn" id="takeOffer">Accept</button><button class="btn ghost" id="noOffer">No thanks</button></div>`);
    $('#takeOffer').onclick = () => { actionResult(RTP.eduSystem.acceptOffer(state, index)); catCareer(); };
    $('#noOffer').onclick = () => { actionResult(RTP.eduSystem.declineOffer(state, index)); catCareer(); };
  }
  function meter(label, value, kind) {
    const v = Math.max(0, Math.min(100, Math.round(value || 0)));
    return `<div class="meter"><div class="meter-lab"><span>${label}</span><b>${v}</b></div><div class="bar ${kind || 'smarts'}"><i style="width:${v}%"></i></div></div>`;
  }
  function sportMeters(pack, stats, attr, teamId) {
    if (!pack || !pack.length || !stats) return '';
    return pack.map((row) => {
      const v = Math.max(0, Math.min(100, Math.round(stats[row[0]] || 0)));
      return `<div class="meter"><div class="meter-lab"><span>${row[2] || ''} ${esc(row[1])}</span><b>${v}</b></div><div class="meter-row"><div class="bar health"><i style="width:${v}%"></i></div><button class="btn" data-${attr}="${row[0]}"${teamId ? ` data-tid="${teamId}"` : ''}>Train</button></div></div>`;
    }).join('');
  }
  function ensureJob(ch) {
    const j = ch.job;
    if (!j) return;
    if (j.performance == null) j.performance = 50;
    if (RTP.careerSystem.isSport && RTP.careerSystem.isSport(j)) return;
    if (!j.extra) j.extra = { label: 'Skill', emoji: '🛠️', value: 45 };
  }

  // ---- School (kept for direct calls) ----
  function catSchool() {
    const ch = state.char, ed = ch.education;
    let html = `<h2>🎓 Education</h2><div class="lead">${ed.inSchool ? 'Currently: ' + esc(ed.schoolType) : 'Not enrolled.'} ${ed.degrees.length ? '<br>Degrees: ' + ed.degrees.map(esc).join(', ') : ''}</div>`;
    html += `<div class="btn-row">`;
    if (ed.inSchool) html += `<button class="btn" data-a="study">Study Harder</button><button class="btn danger" data-a="drop">Drop Out</button>`;
    if (ch.age >= 18 && ed.degrees.includes('High School Diploma') && !(ed.inSchool && ed.stage === 'university')) html += `<button class="btn" data-a="uni">Enroll in University</button>`;
    html += `</div>`;
    if (!ed.inSchool && ch.age < 6) html += `<div class="lead">You're too young for school.</div>`;
    openSheet(html);
    const map = {
      study: () => RTP.eduSystem.study(state),
      drop: () => RTP.eduSystem.dropOut(state),
      uni: () => RTP.eduSystem.enrollUniversity(state, RTP.rng.pick((RTP.data.majors) || [{ field: 'Business', degree: "Bachelor's in Business" }, { field: 'Medicine', degree: 'Pre-Med Degree' }, { field: 'Law', degree: 'Pre-Law Degree' }, { field: 'Engineering', degree: "Bachelor's in Engineering" }, { field: 'Arts', degree: "Bachelor's in Arts" }]))
    };
    app().querySelectorAll('[data-a]').forEach((b) => (b.onclick = () => { const r = map[b.dataset.a](); actionResult(r); catSchool(); }));
  }

  function danceSheet() {
    const ch = state.char;
    const crush = RTP.loveSystem.crushOf(ch);
    let html = `<h2>💃 Dance</h2><div class="lead">Once a year.${crush ? ' Your crush is ' + esc(crush.name) + ' (' + esc(sexLabel(crush.sex)) + ').' : ' Pick a crush in class first if you want a date.'}</div>`;
    html += `<button class="choice" data-dance="crush"><span>Ask your crush</span></button>`;
    html += `<button class="choice" data-dance="alone"><span>Go alone</span></button>`;
    html += `<button class="choice" data-dance="skip"><span>Skip it</span></button>`;
    html += `<button class="btn ghost" id="backDance">Back</button>`;
    openSheet(html);
    app().querySelectorAll('[data-dance]').forEach((b) => (b.onclick = () => { actionResult(RTP.loveSystem.dance(state, b.dataset.dance)); catCareer(); }));
    $('#backDance').onclick = () => catCareer();
  }
  function appListSheet() {
    const ch = state.char;
    const apps = RTP.loveSystem.apps();
    let html = `<h2>📱 Apps</h2><div class="lead">One try each, each year. Who you see follows who you like.</div>`;
    html += apps.map((a) => `<button class="choice" data-app="${a.id}"><span>${a.emoji} ${esc(a.name)}</span><span class="meta">${ch.age < a.min ? a.min + '+' : a.cost ? ch.currency + a.cost : 'Free'}</span></button>`).join('');
    html += `<button class="btn ghost" id="backApps">Back</button>`;
    openSheet(html);
    app().querySelectorAll('[data-app]').forEach((b) => (b.onclick = () => appProfileSheet(b.dataset.app)));
    $('#backApps').onclick = catLove;
  }
  function appProfileSheet(appId) {
    const r = RTP.loveSystem.pullProfile(state, appId);
    if (!r.ok || !r.card) { actionResult(r); appListSheet(); return; }
    const c = r.card;
    const app = RTP.loveSystem.apps().find((a) => a.id === c.app) || { emoji: '📱', name: 'App' };
    openSheet(`<h2>${app.emoji} ${esc(c.name)}</h2><div class="lead">${esc(sexLabel(c.sex))} · Age ${c.age}</div><div class="lead">Looks ${c.looks} · Smarts ${c.smarts}</div><div class="lead">${esc(c.bio)}</div><div class="btn-row"><button class="btn" id="likeApp">Like</button><button class="btn ghost" id="passApp">Pass</button></div><button class="btn ghost" id="backProf">Apps</button>`);
    $('#likeApp').onclick = () => {
      const res = RTP.loveSystem.likeCard(state);
      actionResult(res);
      if (res.card) matchedSheet(res.card);
      else appListSheet();
    };
    $('#passApp').onclick = () => { actionResult(RTP.loveSystem.passCard(state)); appListSheet(); };
    $('#backProf').onclick = appListSheet;
  }
  function matchedSheet(card) {
    openSheet(`<h2>💚 ${esc(card.name)}</h2><div class="lead">${esc(sexLabel(card.sex))} · Age ${card.age}. They matched.</div><div class="btn-row"><button class="btn" id="askMatch">Ask them out</button><button class="btn ghost" id="leaveMatch">Leave it</button></div>`);
    $('#askMatch').onclick = () => {
      const res = RTP.loveSystem.askOut(state, card);
      RTP.loveSystem.passCard(state);
      actionResult(res);
      catLove();
    };
    $('#leaveMatch').onclick = () => { RTP.loveSystem.passCard(state); catLove(); };
  }

  // ---- Love / Relationships ----
  function catLove() {
    const ch = state.char;
    let html = `<h2>❤️ People</h2>`;
    const love = ch.love || {};
    const rels = ch.relationships.filter((r) => r.alive && (r.type !== 'classmate' || r.friend || love.crushId === r.id || love.datingId === r.id));
    const crush = RTP.loveSystem.crushOf && RTP.loveSystem.crushOf(ch);
    if (crush) html += `<div class="lead">💘 Crush: ${esc(crush.name)} · ${esc(sexLabel(crush.sex))}</div>`;
    html += `<div class="section-title">Your People</div>`;
    html += rels.length ? rels.map((r) => `<button class="choice" data-rel="${r.id}"><span>${r.emoji && (r.type === 'friend' || r.type === 'classmate') ? r.emoji : relEmoji(r)} ${esc(r.name)}</span><span class="meta">${esc(sexLabel(r.sex))}${sexLabel(r.sex) ? ' · ' : ''}${r.rel}</span></button>`).join('') : `<div class="lead">Nobody yet.</div>`;
    if (ch.education && ch.education.classes && ch.education.classes.length) html += `<div class="lead">Classmates are under Job → School → Classes. Male and female are on each name.</div>`;
    html += `<div class="tiles tiles-4" style="margin-top:8px">`;
    if (ch.age >= 5) html += `<button class="tile" data-a="meet"><b>👋</b><span>Meet</span></button>`;
    if (ch.age >= 6) html += `<button class="tile" data-a="catch"><b>💬</b><span>Catch up</span></button>`;
    if (ch.age >= 14 && !E().partner(ch)) html += `<button class="tile" data-a="date"><b>💘</b><span>Date</span></button>`;
    if (ch.age >= 16) html += `<button class="tile" data-a="apps"><b>📱</b><span>Apps</span></button>`;
    if (E().partner(ch) || love.datingId) html += `<button class="tile" data-a="night"><b>💞</b><span>Date night</span></button>`;
    if (E().partner(ch)) {
      html += `<button class="tile" data-a="propose"><b>💍</b><span>Propose</span></button><button class="tile" data-a="child"><b>👶</b><span>Baby</span></button>`;
      html += `<button class="tile danger" data-a="cheat"><b>😈</b><span>Cheat</span></button><button class="tile danger" data-a="breakup"><b>💔</b><span>Split</span></button>`;
    }
    html += `</div>`;
    openSheet(html);
    app().querySelectorAll('[data-rel]').forEach((b) => (b.onclick = () => interactSheet(b.dataset.rel)));
    const acts = {
      meet: () => { actionResult(RTP.loveSystem.meetPerson(state)); catLove(); },
      catch: () => { actionResult(RTP.eduSystem.catchUp(state)); catLove(); },
      date: () => { const r = RTP.loveSystem.findDate(state); if (r.ok) dateSheet(r.candidate); else actionResult(r); },
      apps: () => appListSheet(),
      night: () => { actionResult(RTP.loveSystem.dateNight(state)); catLove(); },
      propose: () => { actionResult(RTP.loveSystem.propose(state, E().partner(ch).id)); catLove(); },
      child: () => { actionResult(RTP.loveSystem.haveChild(state)); catLove(); },
      cheat: () => { actionResult(RTP.loveSystem.cheat(state)); catLove(); },
      breakup: () => { const p = E().partner(ch); if (p) { actionResult(RTP.loveSystem.breakUp(state, p.id)); catLove(); } }
    };
    app().querySelectorAll('[data-a]').forEach((b) => (b.onclick = acts[b.dataset.a]));
  }
  function dateSheet(cand) {
    openSheet(`<h2>💘 ${esc(cand.name)}</h2><div class="lead">${esc(sexLabel(cand.sex))} · Age ${cand.age} · Looks ${cand.looks}%. Shoot your shot?</div><div class="btn-row"><button class="btn" id="ask">Ask Them Out</button><button class="btn ghost" id="pass">Pass</button></div>`);
    $('#ask').onclick = () => { actionResult(RTP.loveSystem.askOut(state, cand)); catLove(); };
    $('#pass').onclick = catLove;
  }
  function interactSheet(relId) {
    const r = state.char.relationships.find((x) => x.id === relId);
    if (!r) return;
    const isPartner = ['partner', 'spouse', 'fiance'].includes(r.type);
    if (RTP.careerSystem.ensureFace) RTP.careerSystem.ensureFace(r);
    const pay = r.salary ? ' · ' + state.char.currency + fmt(r.salary) + '/yr' : '';
    openSheet(`<h2>${esc(r.name)}</h2><div class="lead">${esc(sexLabel(r.sex))}${sexLabel(r.sex) ? ' · ' : ''}${esc(E().labelRel(r))}${r.role ? ' · ' + esc(r.role) : ''}${esc(pay)}</div>
      ${personMeters(r)}
      ${meter('❤️ With you', r.rel, 'looks')}
      <div class="btn-row">
        <button class="btn" data-k="spendTime">Spend Time</button>
        <button class="btn" data-k="compliment">Compliment</button>
        <button class="btn" data-k="gift">Give Gift</button>
        <button class="btn danger" data-k="argue">Argue</button>
        <button class="btn danger" data-k="insult">Insult</button>
      </div>
      ${isPartner ? `<div class="section-title">Romance</div><div class="btn-row">
        <button class="btn" data-p="night">Date night</button>
        <button class="btn" data-p="post">Post them</button>
        ${r.type !== 'spouse' ? '<button class="btn" data-p="propose">Propose 💍</button>' : ''}
        <button class="btn danger" data-p="breakup">${r.type === 'spouse' ? 'Divorce' : 'Break Up'}</button>
      </div>` : ''}`);
    app().querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => { actionResult(RTP.loveSystem.interact(state, relId, b.dataset.k)); interactSheet(relId); }));
    app().querySelectorAll('[data-p]').forEach((b) => (b.onclick = () => {
      const a = b.dataset.p;
      const res = a === 'propose' ? RTP.loveSystem.propose(state, relId) : a === 'night' ? RTP.loveSystem.dateNight(state) : a === 'post' ? RTP.loveSystem.softLaunch(state) : RTP.loveSystem.breakUp(state, relId);
      actionResult(res);
      if (a === 'night' || a === 'post') interactSheet(relId);
      else catLove();
    }));
  }

  // ---- Activities: everyday, health, chance, crime, military, power ----
  const ACT_ICO = { gym: '🏋️', meditate: '🧘', library: '📚', party: '🎉', spa: '💆', surgery: '💉', martialarts: '🥋', volunteer: '🤝', doctor_visit: '🏥' };
  const ACT_SHORT = { gym: 'Gym', meditate: 'Zen', library: 'Read', party: 'Party', spa: 'Spa', surgery: 'Surgery', martialarts: 'Fight', volunteer: 'Help', doctor_visit: 'Checkup' };
  const CRIME_ICO = { pickpocket: '👛', shoplift: '🛍️', burglary: '🪟', gta: '🚗', fraud: '💳', bankrobbery: '🏦', extortion: '💰' };
  const CRIME_SHORT = { pickpocket: 'Pick', shoplift: 'Lift', burglary: 'Burgle', gta: 'GTA', fraud: 'Fraud', bankrobbery: 'Bank', extortion: 'Threat' };

  function openActivities() {
    const ch = state.char;
    const acts = RTP.activitySystem.list(state).filter((a) => a.id !== 'doctor_visit');
    let html = `<h2>🎯</h2>`;
    if (RTP.spice && RTP.spice.blurb) {
      const line = RTP.spice.blurb(ch);
      if (line) html += `<div class="lead">${esc(line)}</div>`;
    }
    if (ch.criminal.inPrison) {
      html += `<div class="lead">🔒 ${ch.criminal.served}/${ch.criminal.sentence}</div>`;
      html += `<button class="choice" data-go="escape"><span>🏃 Escape</span></button>`;
    }
    if (!ch.criminal.inPrison && RTP.spice) {
      html += `<div class="section-title">Life</div><div class="tiles">`;
      html += `<button class="tile" data-go="habits"><b>🔁</b><span>Habits</span></button>`;
      html += `<button class="tile" data-go="night"><b>🌙</b><span>Night</span></button>`;
      html += `<button class="tile" data-go="secret"><b>🤫</b><span>Secret</span></button>`;
      html += `<button class="tile" data-go="charm"><b>🍀</b><span>Charm</span></button>`;
      if (RTP.spice.owesYou(ch)) html += `<button class="tile" data-go="favor"><b>🤝</b><span>Favor</span></button>`;
      html += `</div>`;
    }
    html += `<div class="tiles">`;
    html += acts.map((a, i) => `<button class="tile" data-act="${i}"><b>${ACT_ICO[a.id] || '✨'}</b><span>${esc(ACT_SHORT[a.id] || a.name)}</span></button>`).join('');
    if (!ch.criminal.inPrison) {
      html += `<button class="tile" data-go="doctor"><b>🏥</b><span>Doctor</span></button>`;
      html += `<button class="tile" data-go="casino"><b>🎰</b><span>Casino</span></button>`;
      html += `<button class="tile" data-go="pets"><b>🐾</b><span>Pets</span></button>`;
      html += `<button class="tile" data-go="vacation"><b>✈️</b><span>Trip</span></button>`;
      if (ch.age >= 16 && !(ch.flags && ch.flags.license)) html += `<button class="tile" data-go="license"><b>🚗</b><span>License</span></button>`;
      html += `<button class="tile" data-go="military"><b>🎖️</b><span>Army</span></button>`;
      html += `<button class="tile" data-go="power"><b>👑</b><span>Power</span></button>`;
    }
    html += `</div>`;
    if (!ch.criminal.inPrison) {
      const crimes = RTP.crimeSystem.listCrimes(state);
      if (crimes.length) {
        html += `<div class="section-title">Crime · ${ch.criminal.notoriety}</div><div class="tiles">`;
        html += crimes.map((c, i) => `<button class="tile danger" data-crime="${i}"><b>${CRIME_ICO[c.id] || '🔫'}</b><span>${esc(CRIME_SHORT[c.id] || c.name)}</span></button>`).join('');
        html += `</div>`;
      }
      openSheet(html);
      app().querySelectorAll('[data-act]').forEach((b) => (b.onclick = () => { actionResult(RTP.activitySystem.doActivity(state, acts[+b.dataset.act])); openActivities(); }));
      app().querySelectorAll('[data-crime]').forEach((b) => (b.onclick = () => { actionResult(RTP.crimeSystem.commit(state, crimes[+b.dataset.crime])); if (state.char.alive) openActivities(); }));
      $('[data-go="doctor"]').onclick = doctorSheet;
      $('[data-go="casino"]').onclick = casinoSheet;
      $('[data-go="military"]').onclick = catMilitary;
      $('[data-go="power"]').onclick = catPower;
      $('[data-go="pets"]').onclick = petSheet;
      const lifeGo = { habits: habitSheet, night: nightSheet, secret: secretSheet, charm: charmSheet, favor: () => { actionResult(RTP.spice.callFavor(state)); openActivities(); } };
      Object.keys(lifeGo).forEach((k) => { const b = $('[data-go="' + k + '"]'); if (b) b.onclick = lifeGo[k]; });
      $('[data-go="vacation"]').onclick = () => { actionResult(RTP.lifeSystem.vacation(state)); openActivities(); };
      const lic = $('[data-go="license"]');
      if (lic) lic.onclick = () => { actionResult(RTP.lifeSystem.license(state)); openActivities(); };
      return;
    }
    openSheet(html);
    app().querySelectorAll('[data-act]').forEach((b) => (b.onclick = () => { actionResult(RTP.activitySystem.doActivity(state, acts[+b.dataset.act])); openActivities(); }));
    const escBtn = $('[data-go="escape"]');
    if (escBtn) escBtn.onclick = () => { actionResult(RTP.crimeSystem.escape(state)); if (state.char.alive) openActivities(); };
  }
  function habitSheet() {
    const ch = state.char;
    const mine = (ch.life && ch.life.habits) || [];
    const habits = RTP.spice.habits();
    let html = `<h2>🔁 Habits</h2><div class="lead">Two at a time. They help one thing and cost another. A strong grip is hard to quit.</div>`;
    html += habits.map((h) => {
      const have = mine.find((x) => x.id === h.id);
      return `<button class="choice" data-habit="${h.id}" data-on="${have ? '1' : '0'}"><span>${h.emoji} ${esc(h.name)}</span><span class="meta">${have ? 'Grip ' + have.grip + ' · tap to quit' : 'Pick up'}</span></button>`;
    }).join('');
    html += `<button class="btn ghost" id="backAct">Back</button>`;
    openSheet(html);
    app().querySelectorAll('[data-habit]').forEach((b) => (b.onclick = () => {
      const r = b.dataset.on === '1' ? RTP.spice.quitHabit(state, b.dataset.habit) : RTP.spice.startHabit(state, b.dataset.habit);
      actionResult(r);
      habitSheet();
    }));
    $('#backAct').onclick = openActivities;
  }
  function nightSheet() {
    const nights = RTP.spice.nights();
    let html = `<h2>🌙 Night</h2><div class="lead">Once a year. Who shows up depends on your life.</div>`;
    html += `<div class="tiles">` + nights.map((n) => `<button class="tile" data-night="${n.id}"><b>${n.emoji}</b><span>${esc(n.name)}</span></button>`).join('') + `</div>`;
    html += `<button class="btn ghost" id="backAct2">Back</button>`;
    openSheet(html);
    app().querySelectorAll('[data-night]').forEach((b) => (b.onclick = () => { actionResult(RTP.spice.goNight(state, b.dataset.night)); nightSheet(); }));
    $('#backAct2').onclick = openActivities;
  }
  function secretSheet() {
    const ch = state.char;
    const cur = ch.life && ch.life.secret;
    let html = `<h2>🤫 Secret</h2><div class="lead">${cur ? esc(cur.emoji + ' ' + cur.name) + ' · heat ' + cur.heat : 'One secret. It helps you until it leaks.'}</div>`;
    if (cur) html += `<button class="choice" id="dropSecret"><span>Let it go</span></button>`;
    else html += RTP.spice.secrets().map((s) => `<button class="choice" data-secret="${s.id}"><span>${s.emoji} ${esc(s.name)}</span></button>`).join('');
    html += `<button class="btn ghost" id="backAct3">Back</button>`;
    openSheet(html);
    app().querySelectorAll('[data-secret]').forEach((b) => (b.onclick = () => { actionResult(RTP.spice.startSecret(state, b.dataset.secret)); secretSheet(); }));
    const drop = $('#dropSecret');
    if (drop) drop.onclick = () => { actionResult(RTP.spice.dropSecret(state)); secretSheet(); };
    $('#backAct3').onclick = openActivities;
  }
  function charmSheet() {
    const ch = state.char;
    const cur = ch.life && ch.life.charm;
    let html = `<h2>🍀 Charm</h2><div class="lead">${cur ? esc(cur.emoji + ' ' + cur.name) : 'Carry one keepsake. It can save a year, or walk away.'}</div>`;
    if (cur) {
      html += `<div class="btn-row"><button class="btn" id="showCharm">Show off</button><button class="btn ghost" id="dropCharm">Drop</button></div>`;
    } else {
      html += `<div class="tiles">` + RTP.spice.charms().map((c) => `<button class="tile" data-charm="${c.id}"><b>${c.emoji}</b><span>${esc(c.name)}</span></button>`).join('') + `</div>`;
    }
    html += `<button class="btn ghost" id="backAct4">Back</button>`;
    openSheet(html);
    app().querySelectorAll('[data-charm]').forEach((b) => (b.onclick = () => { actionResult(RTP.spice.takeCharm(state, b.dataset.charm)); charmSheet(); }));
    const show = $('#showCharm');
    const drop = $('#dropCharm');
    if (show) show.onclick = () => { actionResult(RTP.spice.showCharm(state)); charmSheet(); };
    if (drop) drop.onclick = () => { actionResult(RTP.spice.dropCharm(state)); charmSheet(); };
    $('#backAct4').onclick = openActivities;
  }
  function petSheet() {
    const ch = state.char;
    ch.pets = ch.pets || [];
    let html = `<h2>🐾</h2>`;
    html += ch.pets.length ? ch.pets.map((p) => `<div class="list-item"><div class="li-main"><div class="li-title">${p.emoji} ${esc(p.name)}</div><div class="li-sub">${esc(p.label)} · ${p.age} · ${p.bond}</div></div><button class="btn" data-play="${p.id}">Play</button><button class="btn ghost" data-bye="${p.id}">Bye</button></div>`).join('') : `<div class="lead">No pets.</div>`;
    html += `<div class="section-title">Adopt</div><div class="tiles">`;
    html += RTP.petSystem.kinds().map((k) => `<button class="tile" data-pet="${k.id}"><b>${k.emoji}</b><span>${k.name}</span></button>`).join('');
    html += `</div>`;
    openSheet(html);
    app().querySelectorAll('[data-pet]').forEach((b) => (b.onclick = () => { actionResult(RTP.petSystem.adopt(state, b.dataset.pet)); petSheet(); }));
    app().querySelectorAll('[data-play]').forEach((b) => (b.onclick = () => { actionResult(RTP.petSystem.play(state, b.dataset.play)); petSheet(); }));
    app().querySelectorAll('[data-bye]').forEach((b) => (b.onclick = () => { actionResult(RTP.petSystem.rehome(state, b.dataset.bye)); petSheet(); }));
  }
  function casinoSheet() {
    const ch = state.char;
    openSheet(`<h2>🎰 Casino</h2><div class="lead">Cash: ${ch.currency}${fmt(ch.money)}. Place your bets.</div>
      <input class="field" id="bet" type="number" placeholder="Bet amount" value="${Math.max(10, Math.round(ch.money * 0.1))}" />
      <div class="btn-row">
        <button class="btn" data-g="slots">Slots</button>
        <button class="btn" data-g="blackjack">Blackjack</button>
        <button class="btn" data-g="roulette">Roulette</button>
        <button class="btn" data-g="horses">Horses</button>
      </div>`);
    app().querySelectorAll('[data-g]').forEach((b) => (b.onclick = () => { const bet = +$('#bet').value || 0; actionResult(RTP.casinoSystem.play(state, b.dataset.g, bet)); casinoSheet(); }));
  }
  function doctorSheet() {
    const ch = state.char;
    let html = `<h2>🏥 Doctor</h2>`;
    html += ch.conditions.length ? `<div class="section-title">Conditions</div>` + ch.conditions.map((c) => `<div class="list-item"><div class="li-main"><div class="li-title">${esc(c.name)}</div><div class="li-sub">${esc(c.kind)} • severity ${c.severity}</div></div><button class="btn" data-cure="${esc(c.id)}">Treat</button></div>`).join('') : `<div class="lead">You're in good health. Nothing to treat.</div>`;
    html += `<div class="btn-row" style="margin-top:10px"><button class="btn ghost" data-a="checkup">Full Checkup (${ch.currency}500)</button></div>`;
    openSheet(html);
    app().querySelectorAll('[data-cure]').forEach((b) => (b.onclick = () => {
      const cost = RTP.rng.int(500, 8000);
      if (ch.money < cost) { toast(`Treatment costs ${ch.currency}${fmt(cost)} — you can't afford it.`); return; }
      E().addMoney(state, -cost);
      if (RTP.rng.chance(0.7)) { E().applyEffect(state, { cureCondition: b.dataset.cure, health: +12 }); toast('Treatment successful!'); }
      else toast('Treatment failed. Try again later.');
      actionResult({}); doctorSheet();
    }));
    $('[data-a="checkup"]').onclick = () => { if (ch.money < 500) { toast("Can't afford it."); return; } E().addMoney(state, -500); E().applyEffect(state, { health: +5 }); actionResult({ text: 'Checkup done. Health improved.' }); doctorSheet(); };
  }

  // ---- Assets ----
  function catAssets() {
    const ch = state.char;
    let html = `<h2>🏠 Stuff</h2>`;
    html += ch.assets.length ? `<div class="section-title">Owned</div>` + ch.assets.map((a) => `<div class="list-item"><div class="li-main"><div class="li-title">${esc(a.name)}</div><div class="li-sub">${esc(a.kind)} • worth ${ch.currency}${fmt(a.value)}</div></div><button class="btn ghost" data-sell="${esc(a.id)}">Sell</button></div>`).join('') : `<div class="lead">You own nothing of value yet.</div>`;
    html += `<div class="section-title">Marketplace</div><div class="btn-row"><button class="btn" data-shop="car">🚗 Cars</button><button class="btn" data-shop="realestate">🏡 Real Estate</button><button class="btn" data-shop="possession">💎 Luxury</button></div>`;
    openSheet(html);
    app().querySelectorAll('[data-sell]').forEach((b) => (b.onclick = () => { actionResult(RTP.assetSystem.sell(state, b.dataset.sell)); catAssets(); }));
    app().querySelectorAll('[data-shop]').forEach((b) => (b.onclick = () => shopSheet(b.dataset.shop)));
  }
  function shopSheet(kind) {
    const ch = state.char;
    const items = RTP.assetSystem.listForSale(state, kind);
    openSheet(`<h2>🛒 ${kind === 'realestate' ? 'Real Estate' : kind === 'car' ? 'Cars' : 'Luxury'}</h2><div class="lead">Cash: ${ch.currency}${fmt(ch.money)}</div>` +
      (items.length ? items.map((it, i) => `<div class="list-item"><div class="li-main"><div class="li-title">${esc(it.name)}</div><div class="li-sub">${esc(it.desc || '')}</div></div><button class="btn" data-buy="${i}">${ch.currency}${fmt(it.price)}</button></div>`).join('') : `<div class="lead">Nothing for sale right now.</div>`));
    app().querySelectorAll('[data-buy]').forEach((b) => (b.onclick = () => { actionResult(RTP.assetSystem.buy(state, items[+b.dataset.buy])); }));
  }

  // ---- Crime ----
  function catCrime() {
    const ch = state.char;
    let html = `<h2>🔫 Crime</h2>`;
    if (ch.criminal.inPrison) {
      html += `<div class="lead">You're in prison. Sentence: ${ch.criminal.sentence}y, served ${ch.criminal.served}y.</div><div class="btn-row"><button class="btn danger" data-a="escape">Attempt Escape</button></div>`;
      openSheet(html);
      $('[data-a="escape"]').onclick = () => { actionResult(RTP.crimeSystem.escape(state)); catCrime(); };
      return;
    }
    html += `<div class="lead">Notoriety: ${ch.criminal.notoriety}/100 • Record: ${ch.criminal.record.length} convictions</div><div class="section-title">Jobs</div>`;
    const crimes = RTP.crimeSystem.listCrimes(state);
    html += crimes.length ? crimes.map((c, i) => `<div class="list-item"><div class="li-main"><div class="li-title">${esc(c.name)}</div><div class="li-sub">${esc(c.desc || '')}</div></div><button class="btn danger" data-crime="${i}">Do it</button></div>`).join('') : `<div class="lead">No opportunities right now.</div>`;
    openSheet(html);
    app().querySelectorAll('[data-crime]').forEach((b) => (b.onclick = () => { const r = RTP.crimeSystem.commit(state, crimes[+b.dataset.crime]); actionResult(r); catCrime(); }));
  }

  // ---- Power ----
  function catPower() {
    const ch = state.char, p = ch.power;
    let html = `<h2>👑 Rise to Power</h2>`;
    if (statecraftUnlocked()) { html += `<div class="btn-row"><button class="btn" data-a="statecraft">🌍 Command Your Nation</button></div>`; }
    // Crime org
    html += `<div class="section-title">Organized Crime</div>`;
    if (p.crime.member) html += `<div class="list-item"><div class="li-main"><div class="li-title">${esc(p.crime.rankName)} of ${esc(p.crime.org)}</div><div class="li-sub">Respect ${p.crime.respect}/100</div></div><button class="btn" data-a="rise">Rise Up</button></div>`;
    else html += `<div class="btn-row"><button class="btn" data-a="joingang">Join an Organization</button></div>`;
    // Business
    html += `<div class="section-title">Business Empire</div>`;
    if (p.business.companies.length) html += p.business.companies.map((b) => `<div class="list-item"><div class="li-main"><div class="li-title">${esc(b.name)}</div><div class="li-sub">${esc(b.industry)} • valuation ${ch.currency}${fmt(b.value)}</div></div><button class="btn" data-grow="${esc(b.id)}">Grow</button></div>`).join('');
    html += `<div class="btn-row"><button class="btn" data-a="startbiz">Start a Business</button></div>`;
    // Politics
    html += `<div class="section-title">Politics</div>`;
    if (p.politics.inOffice) {
      html += `<div class="list-item"><div class="li-main"><div class="li-title">${esc(p.politics.office)}</div><div class="li-sub">Approval ${p.politics.approval}%</div></div></div>`;
      html += `<div class="btn-row"><button class="btn" data-pa="speech">Give Speech</button><button class="btn" data-pa="bill">Pass Bill</button><button class="btn" data-pa="rally">Hold Rally</button><button class="btn" data-pa="scandal">Address Scandal</button></div>`;
    }
    html += `<div class="btn-row" id="offices"></div>`;
    // Fame
    html += `<div class="section-title">Fame</div><div class="list-item"><div class="li-main"><div class="li-title">${p.fame.title || 'Unknown'}</div><div class="li-sub">${fmt(p.fame.followers)} followers</div></div><button class="btn" data-a="viral">Post Content</button></div>`;
    openSheet(html);
    const offices = RTP.powerSystem.OFFICES.filter((o) => o.level <= (ch.power.politics.level + 1));
    $('#offices').innerHTML = offices.map((o) => `<button class="btn ghost" data-office="${o.id}">Run: ${o.name} (${ch.currency}${fmt(o.cost)})</button>`).join('');
    const acts = {
      joingang: () => RTP.powerSystem.joinGang(state),
      rise: () => RTP.powerSystem.riseRank(state),
      startbiz: () => { const n = prompt('Company name?', 'NewCo'); return RTP.powerSystem.startBusiness(state, n || 'NewCo', RTP.rng.pick(['Tech', 'Retail', 'Finance', 'Media', 'Energy', 'Real Estate'])); },
      viral: () => RTP.powerSystem.goViral(state),
      statecraft: () => { statecraftSheet(); return null; }
    };
    app().querySelectorAll('[data-a]').forEach((b) => (b.onclick = () => { const r = acts[b.dataset.a](); if (r) { actionResult(r); catPower(); } }));
    app().querySelectorAll('[data-grow]').forEach((b) => (b.onclick = () => { actionResult(RTP.powerSystem.growBusiness(state, b.dataset.grow)); catPower(); }));
    app().querySelectorAll('[data-office]').forEach((b) => (b.onclick = () => { actionResult(RTP.powerSystem.runForOffice(state, b.dataset.office)); catPower(); }));
    app().querySelectorAll('[data-pa]').forEach((b) => (b.onclick = () => { actionResult(RTP.powerSystem.politicalAction(state, b.dataset.pa)); catPower(); }));
  }
  function statecraftUnlocked() { return !!state.char.flags.headOfState; }

  // ---- Military ----
  function catMilitary() {
    const ch = state.char;
    let html = `<h2>🎖️ Military</h2>`;
    if (ch.military && ch.military.active) {
      const mil = ch.military;
      html += `<div class="list-item"><div class="li-main"><div class="li-title">${esc(mil.rankName)}</div><div class="li-sub">${RTP.militarySystem.branches().find((b) => b.id === mil.branch).name} • ${mil.missions} missions • ${mil.medals.length} medals</div></div></div>`;
      html += `<div class="section-title">Available Missions</div>`;
      const ms = RTP.militarySystem.listMissions(state);
      html += ms.map((m, i) => `<div class="list-item"><div class="li-main"><div class="li-title">${esc(m.name)}</div><div class="li-sub">Difficulty ${m.difficulty || 50} • risk ${Math.round((m.lethal || 0.1) * 100)}%</div></div><button class="btn danger" data-m="${i}">Deploy</button></div>`).join('');
      html += `<div class="btn-row" style="margin-top:10px"><button class="btn ghost" data-a="discharge">Leave Service</button></div>`;
      openSheet(html);
      app().querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => { const r = RTP.militarySystem.runMission(state, ms[+b.dataset.m]); actionResult(r); if (state.char.alive) catMilitary(); }));
      $('[data-a="discharge"]').onclick = () => { actionResult(RTP.militarySystem.discharge(state)); catMilitary(); };
    } else {
      html += `<div class="lead">Serve your country. Climb the ranks. Run missions for glory and pay.</div><div class="section-title">Enlist</div>`;
      html += RTP.militarySystem.branches().map((b) => `<div class="list-item"><div class="li-main"><div class="li-title">${b.icon} ${esc(b.name)}</div><div class="li-sub">${esc(b.desc)}</div></div><button class="btn" data-b="${b.id}">Enlist</button></div>`).join('');
      openSheet(html);
      app().querySelectorAll('[data-b]').forEach((b) => (b.onclick = () => { actionResult(RTP.militarySystem.enlist(state, b.dataset.b)); catMilitary(); }));
    }
  }

  // ---- Statecraft (head of state) ----
  function statecraftSheet() {
    const ov = RTP.statecraftSystem.overview(state);
    const me = ov.me, ch = state.char;
    let html = `<h2>🌍 Statecraft</h2><div class="lead">${esc(me.name)} ${me.flag} — you rule.</div>`;
    html += `<div>`;
    html += `<span class="pill power">Treasury ${fmt(me.treasury)}</span><span class="pill">GDP ${fmt(me.gdp)}</span><span class="pill">Military ${me.military}/100</span><span class="pill">Stability ${me.stability}%</span>`;
    if (ov.empire.conquered.length) html += `<span class="pill power">Empire: ${ov.empire.conquered.length + 1} nations</span>`;
    html += `</div>`;
    html += `<div class="btn-row" style="margin-top:12px">
        <button class="btn" data-a="taxes">Collect Taxes</button>
        <button class="btn" data-a="invest">Invest</button>
        <button class="btn" data-a="army">Build Army</button>
      </div>`;
    if (ov.wars.length) { html += `<div class="section-title">Active Wars</div>` + ov.wars.map((w) => `<div class="list-item"><div class="li-main"><div class="li-title">⚔️ ${esc(w.name)}</div><div class="li-sub">${w.momentum >= 0 ? 'Advancing' : 'Retreating'} • cost ${fmt(w.cost)}</div></div></div>`).join(''); }
    html += `<div class="section-title">The World</div><div id="nations"></div>`;
    openSheet(html);
    const acts = {
      taxes: () => RTP.statecraftSystem.collectTaxes(state),
      invest: () => { const sec = prompt('Invest in: economy, infrastructure, education, or tech?', 'economy'); const amt = Math.round(me.treasury * 0.3); return RTP.statecraftSystem.invest(state, sec || 'economy', amt); },
      army: () => RTP.statecraftSystem.buildArmy(state, Math.round(me.treasury * 0.4))
    };
    app().querySelectorAll('[data-a]').forEach((b) => (b.onclick = () => { actionResult(acts[b.dataset.a]()); statecraftSheet(); }));
    $('#nations').innerHTML = ov.others.map((n) => `<div class="list-item"><div class="li-main"><div class="li-title">${n.flag} ${esc(n.name)} ${n.ally ? '<span class="pill good">ally</span>' : ''}</div><div class="li-sub">Mil ${n.military} • Rel ${ov.relations[n.id]}%</div></div><button class="btn ghost" data-n="${esc(n.id)}">Engage</button></div>`).join('');
    app().querySelectorAll('[data-n]').forEach((b) => (b.onclick = () => nationSheet(b.dataset.n)));
  }
  function nationSheet(nid) {
    const w = state.world; const n = w.nations[nid];
    openSheet(`<h2>${n.flag} ${esc(n.name)}</h2><div class="lead">Relations ${w.relations[nid]}% • Military ${n.military}/100 • Stability ${n.stability}%</div>
      <div class="btn-row">
        <button class="btn" data-d="summit">Summit</button>
        <button class="btn" data-d="tradeDeal">Trade Deal</button>
        <button class="btn" data-d="alliance">Form Alliance 🤝</button>
        <button class="btn danger" data-d="sanction">Sanction</button>
        <button class="btn danger" data-d="war">Declare War ⚔️</button>
      </div>`);
    app().querySelectorAll('[data-d]').forEach((b) => (b.onclick = () => {
      const d = b.dataset.d;
      const r = d === 'war' ? RTP.statecraftSystem.declareWar(state, nid) : RTP.statecraftSystem.diplomacy(state, nid, d);
      actionResult(r); statecraftSheet();
    }));
  }

  function setChaos(mode, reopen) {
    ensureSettings();
    state.settings.chaos = mode === 'unhinged' ? 'unhinged' : 'normal';
    E().save(state);
    app().classList.toggle('unhinged', state.settings.chaos === 'unhinged');
    if ($('#subline')) renderStats();
    toast(state.settings.chaos === 'unhinged' ? 'Unhinged mode on. Wilder years ahead.' : 'Back to a normal life.');
    if (reopen) reopen();
  }

  function noteMoment(text, type) {
    if (!text || type === 'death') return;
    if (/said YES|You're married/i.test(text)) banner('Married', 'love');
    else if (/Promoted to/i.test(text)) banner('Promotion', 'work');
    else if (/prison|Convicted|sentenced to/i.test(text)) banner('Arrested', 'crime');
  }

  function banner(title, kind) {
    const old = $('.moment'); if (old) old.remove();
    const el = document.createElement('div');
    el.className = 'moment' + (kind ? ' ' + kind : '');
    el.textContent = title;
    app().appendChild(el);
    setTimeout(() => { if (el.parentNode) el.remove(); }, 1400);
  }

  function awardRibbons(ctx) {
    const fresh = RTP.Meta.scan(state, ctx);
    fresh.forEach((r) => banner('Ribbon: ' + r.name, 'ribbon'));
    if (fresh.length) E().save(state);
    return fresh;
  }

  function ribbonSheet() {
    const rows = RTP.Meta.list();
    openSheet(`<h2>🏅 Ribbons</h2><div class="lead">Earned across every life on this browser. ${rows.filter((r) => r.owned).length} of ${rows.length}.</div>` +
      rows.map((r) => `<div class="list-item ${r.owned ? '' : 'locked'}"><div class="li-main"><div class="li-title">${r.owned ? '🏅' : '🔒'} ${esc(r.name)}</div><div class="li-sub">${esc(r.hint)}</div></div></div>`).join(''));
  }

  // ---------------------------------------------------------------------
  //  DEATH + LEGACY
  // ---------------------------------------------------------------------
  function showDeath() {
    awardRibbons({ death: true });
    const ch = state.char;
    const canLegacy = E().canContinueLegacy(state);
    const heirs = E().children(ch).filter((c) => c.alive);
    const grade = RTP.Meta.grade(state);
    const unlocked = (ch.flags.ribbonUnlocks || []).map((id) => RTP.Meta.byId(id)).filter(Boolean);
    app().innerHTML = `
      <div class="screen death-screen">
        <div class="tombstone">🪦</div>
        <div class="title" style="font-size:1.6rem">${esc(ch.first)} ${esc(ch.last)}</div>
        <div class="tagline">${ch.birthYear}–${ch.birthYear + ch.age} • Died at ${ch.age} from ${esc(ch.causeOfDeath || 'unknown causes')}</div>
        <div class="summary">
          <div class="row"><span>Final Net Worth</span><b>${ch.currency}${fmt(E().netWorth(ch))}</b></div>
          <div class="row"><span>Top Title</span><b>${esc(E().bestTitle(ch) || 'Commoner')}</b></div>
          <div class="row"><span>Generation</span><b>${state.dynasty.generation}</b></div>
          <div class="row"><span>Dynasty Wealth (all-time)</span><b>${ch.currency}${fmt(state.dynasty.netWorthEver)}</b></div>
          <div class="row"><span>Relationships</span><b>${ch.relationships.filter((r) => r.alive).length}</b></div>
          ${grade ? `<div class="row"><span>${esc(grade.name)}</span><b class="${grade.cleared ? 'good' : 'bad'}">${grade.cleared ? 'Cleared' : 'Failed'}</b></div><div class="row"><span>${esc(grade.detail)}</span><b></b></div>` : ''}
          <div class="row"><span>Ribbons this life</span><b>${unlocked.length ? esc(unlocked.map((r) => r.name).join(', ')) : 'None'}</b></div>
        </div>
        ${canLegacy ? `<button class="big-btn" id="legacyBtn">👑 Continue as Your Heir</button>` : `<div class="tagline">No living heirs — the dynasty ends here.</div>`}
        <button class="big-btn ghost" id="newBtn">Start a New Life</button>
      </div>`;
    if (canLegacy) $('#legacyBtn').onclick = () => {
      if (heirs.length > 1) heirPicker(heirs);
      else { E().continueAsHeir(state, heirs[0].id); renderGame(); }
    };
    $('#newBtn').onclick = () => { E().wipe(); showTitle(); };
  }
  function heirPicker(heirs) {
    app().innerHTML = `<div class="screen"><div class="crown">👑</div><div class="title" style="font-size:1.5rem">Choose Your Heir</div><div class="tagline">Who continues the legacy?</div><div class="summary" id="heirs"></div></div>`;
    $('#heirs').innerHTML = heirs.map((h) => `<div class="row"><span>${esc(h.name)} (${h.age}, ${h.sex})</span><button class="btn" data-h="${h.id}">Choose</button></div>`).join('');
    app().querySelectorAll('[data-h]').forEach((b) => (b.onclick = () => { E().continueAsHeir(state, b.dataset.h); renderGame(); }));
  }

  // ---------------------------------------------------------------------
  //  SHEET / TOAST PRIMITIVES
  // ---------------------------------------------------------------------
  function openSheet(html, opts) {
    opts = opts || {};
    closeSheet();
    const ov = document.createElement('div');
    ov.className = 'overlay'; ov.id = 'overlay';
    ov.innerHTML = `<div class="sheet${opts.scenario ? ' scenario' : ''}${opts.rare ? ' ' + opts.rare : ''}"><div class="grip"></div>${html}</div>`;
    app().appendChild(ov);
    if (opts.dismissable !== false) ov.onclick = (e) => { if (e.target === ov) closeSheet(); };
  }
  function closeSheet() { const ov = $('#overlay'); if (ov) ov.remove(); }
  let toastTimer = null;
  function toast(msg) {
    if (!msg) return;
    const old = $('.toast'); if (old) old.remove();
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
    app().appendChild(t);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.remove(), 2600);
  }

  // ---------------------------------------------------------------------
  //  ENGINE EVENT SUBSCRIPTIONS
  // ---------------------------------------------------------------------
  RTP.UI = {
    boot() {
      E().on((type, payload) => {
        if (type === 'events') { eventQueue.push(...payload.events); }
      });
      document.addEventListener('keydown', (e) => {
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        const tag = e.target && e.target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        if (!/^[1-4]$/.test(e.key)) return;
        const btn = document.querySelectorAll('#choices .choice')[+e.key - 1];
        if (!btn) return;
        e.preventDefault();
        btn.click();
      });
      showTitle();
    },
    showTitle, renderGame
  };
})();
