/* ============================================================
   Rise to Power — Core Engine
   Owns: game state, the declarative EFFECT/CONDITION DSL, aging,
   money, relationships, crime/prison, legacy (generational) play,
   and save/load. All content (events, careers, etc.) is pure DATA
   that the engine interprets — see DATA_SPEC.md for the contract.
   ============================================================ */
(function () {
  const RTP = (window.RTP = window.RTP || {});
  const data = () => RTP.data || {};
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const STAT_KEYS = ['health', 'happiness', 'smarts', 'looks', 'karma'];

  // -------- listeners (UI subscribes) --------
  const listeners = [];
  function emit(type, payload) { listeners.forEach((fn) => fn(type, payload)); }

  // =====================================================================
  //  STATE
  // =====================================================================
  function blankChar() {
    return {
      first: '', last: '', sex: 'male', age: 0, alive: true, causeOfDeath: null,
      orientation: 'straight', attractedTo: ['female'],
      country: 'United States', city: '', currency: '$', flag: '🌎',
      birthYear: 2026,
      stats: { health: 80, happiness: 70, smarts: 50, looks: 50, karma: 0 },
      money: 0, salary: 0,
      job: null,                 // { id, title, company, salary, level, performance, years }
      education: { stage: 'none', gpa: 3.0, degrees: [], inSchool: false, schoolType: null, dropout: false },
      relationships: [],         // see addRelationship
      assets: [],                // { id, kind, name, value, baseValue, year, condition }
      conditions: [],            // health conditions / addictions: { id, name, kind, severity }
      criminal: { record: [], inPrison: false, sentence: 0, served: 0, notoriety: 0, escapes: 0 },
      power: {
        crime:    { member: false, org: null, rank: 0, rankName: null, respect: 0 },
        business: { companies: [], empireValue: 0 },
        politics: { inOffice: false, office: null, level: 0, approval: 50, party: null },
        fame:     { level: 0, title: null, followers: 0, scandal: 0 }
      },
      traits: [],                // personality flavor: { id, name }
      flags: {},                 // arbitrary booleans/counters set by events
      log: []                    // [{ age, text, type }]
    };
  }

  function newState(opts) {
    opts = opts || {};
    const seed = opts.seed != null ? String(opts.seed) : String(Math.floor((performance.now() % 1) * 1e9) + Date.now() % 1e9);
    RTP.rng = new RTP.RNG(seed);
    resetHistory();
    return {
      version: 1,
      seed,
      createdAt: Date.now(),
      dynasty: {
        generation: 1,
        surname: '',
        founded: null,
        netWorthEver: 0,
        members: [],          // brief records of past lives in this dynasty
        achievements: []
      },
      char: blankChar(),
      settings: { reduceMotion: false, chaos: 'normal', challenge: null }
    };
  }

  // =====================================================================
  //  CHARACTER CREATION
  // =====================================================================
  function pickCountry(rng) {
    const list = (data().countries && data().countries.length) ? data().countries : [
      { name: 'United States', currency: '$', flag: '🇺🇸', lifeExp: 79 }
    ];
    return rng.weighted(list, (c) => c.weight || 1);
  }

  function nameFor(rng, sex, country) {
    const names = data().names || {};
    const cKey = (country && names[country]) ? country : 'default';
    const pool = names[cKey] || names.default || { male: ['Alex'], female: ['Sam'], last: ['Doe'] };
    const firstPool = sex === 'female' ? (pool.female || pool.male) : (pool.male || pool.female);
    return {
      first: rng.pick(firstPool || ['Jordan']),
      last: rng.pick(pool.last || ['Smith'])
    };
  }

  function createCharacter(state, opts) {
    opts = opts || {};
    const rng = RTP.rng;
    const ch = blankChar();
    const country = opts.country
      ? (data().countries || []).find((c) => c.name === opts.country) || pickCountry(rng)
      : pickCountry(rng);
    ch.country = country.name;
    ch.currency = country.currency || '$';
    ch.flag = country.flag || '🌎';
    ch.city = opts.city || (country.cities ? rng.pick(country.cities) : '');
    ch.sex = opts.sex || (rng.chance(0.5) ? 'male' : 'female');
    // sexual orientation — drives who shows up when dating
    ch.orientation = opts.orientation || rng.weighted([{ o: 'straight', w: 80 }, { o: 'gay', w: 10 }, { o: 'bisexual', w: 10 }]).o;
    setAttraction(ch);
    const nameLand = opts.nameOrigin || ch.country;
    const generated = nameFor(rng, ch.sex, nameLand);
    ch.first = opts.first || generated.first;
    ch.last = opts.last || generated.last;
    ch.birthYear = new Date().getFullYear();

    // starting stats — randomized, unless the player set them
    ch.stats.health = clamp(Math.round(rng.normal(85, 12)), 40, 100);
    ch.stats.happiness = clamp(Math.round(rng.normal(75, 12)), 35, 100);
    ch.stats.smarts = clamp(Math.round(rng.normal(50, 20)), 5, 100);
    ch.stats.looks = clamp(Math.round(rng.normal(50, 20)), 5, 100);
    ch.stats.karma = 0;
    if (opts.stats) {
      STAT_KEYS.forEach((k) => {
        if (opts.stats[k] == null || opts.stats[k] === '') return;
        ch.stats[k] = clamp(Math.round(+opts.stats[k]), k === 'karma' ? -100 : 0, 100);
      });
    }

    // family — parents + maybe siblings
    let wealth = rng.weighted(
      [ { tier: 'poor', w: 25, money: rng.int(0, 4000) },
        { tier: 'working', w: 40, money: rng.int(4000, 30000) },
        { tier: 'middle', w: 25, money: rng.int(30000, 120000) },
        { tier: 'rich', w: 9, money: rng.int(120000, 900000) },
        { tier: 'elite', w: 1, money: rng.int(1e6, 8e6) } ]
    );
    if (state.settings && state.settings.challenge === 'rags') wealth = { tier: 'poor', money: rng.int(0, 1500) };
    ch.flags.familyWealth = wealth.tier;
    ch.money = 0; // children don't hold the family money

    const dadName = nameFor(rng, 'male', nameLand);
    const momName = nameFor(rng, 'female', nameLand);
    addRelationship(ch, { type: 'father', name: dadName.first + ' ' + ch.last, sex: 'male', age: rng.int(20, 45), rel: rng.int(55, 95) });
    addRelationship(ch, { type: 'mother', name: momName.first + ' ' + ch.last, sex: 'female', age: rng.int(18, 43), rel: rng.int(60, 98) });
    const sibs = rng.weighted([{ n: 0, w: 35 }, { n: 1, w: 35 }, { n: 2, w: 20 }, { n: 3, w: 10 }]).n;
    for (let i = 0; i < sibs; i++) {
      const sx = rng.chance(0.5) ? 'male' : 'female';
      const sn = nameFor(rng, sx, nameLand);
      addRelationship(ch, { type: 'sibling', name: sn.first + ' ' + ch.last, sex: sx, age: rng.int(0, 6) * (rng.chance(0.5) ? 1 : -1), rel: rng.int(40, 90) });
    }

    state.char = ch;
    if (!state.dynasty.surname) {
      state.dynasty.surname = ch.last;
      state.dynasty.founded = ch.birthYear;
    }
    log(state, `${ch.first} ${ch.last} was born ${genderWord(ch.sex, 'a boy', 'a girl')} in ${ch.city ? ch.city + ', ' : ''}${ch.country}. ${ch.flag}`, 'birth');
    log(state, familyIntro(state), 'family');
    emit('newlife', state);
    return state;
  }

  function familyIntro(state) {
    const tierText = {
      poor: 'into a struggling household — money is tight.',
      working: 'into a hard-working family getting by.',
      middle: 'into a comfortable middle-class home.',
      rich: 'into a wealthy family — opportunity everywhere.',
      elite: 'into an elite dynasty of staggering wealth.'
    };
    return 'Born ' + (tierText[state.char.flags.familyWealth] || 'into a family.');
  }

  // =====================================================================
  //  RELATIONSHIPS
  // =====================================================================
  let _relId = 1;
  function allocRelId(used) {
    while (used.has('r' + _relId)) _relId++;
    return 'r' + (_relId++);
  }
  function addRelationship(ch, r) {
    r = r || {};
    const used = new Set(ch.relationships.map((x) => x.id));
    const id = r.id && !used.has(r.id) ? r.id : allocRelId(used);
    const rel = Object.assign(
      { type: 'friend', name: 'Someone', sex: 'male', age: 0, rel: 50, alive: true, traits: [], met: 0 },
      r,
      { id }
    );
    ch.relationships.push(rel);
    return rel;
  }
  function relsOfType(ch, type) { return ch.relationships.filter((r) => r.type === type && r.alive); }
  function partner(ch) { return ch.relationships.find((r) => (r.type === 'partner' || r.type === 'spouse' || r.type === 'fiance') && r.alive); }
  function children(ch) { return relsOfType(ch, 'child'); }

  function changeRel(ch, target, delta) {
    // target can be a relationship id, a type, or an object
    let rels = [];
    if (typeof target === 'string') {
      rels = ch.relationships.filter((r) => r.id === target || r.type === target);
    } else if (target && target.id) {
      rels = [target];
    }
    rels.forEach((r) => { if (r.alive) r.rel = clamp(r.rel + delta, 0, 100); });
  }

  // =====================================================================
  //  EFFECT INTERPRETER  (the heart of the data-driven design)
  //  An `eff` object can contain any of these keys. See DATA_SPEC.md.
  // =====================================================================
  function applyEffect(state, eff, ctx) {
    if (!eff) return;
    const ch = state.char;
    ctx = ctx || {};

    // direct stat deltas
    STAT_KEYS.forEach((k) => {
      if (eff[k] != null) ch.stats[k] = clamp(ch.stats[k] + eff[k], k === 'karma' ? -100 : 0, k === 'karma' ? 100 : 100);
    });

    if (eff.money != null) addMoney(state, eff.money);
    if (eff.moneyMul != null) ch.money = Math.round(ch.money * eff.moneyMul);
    if (eff.salary != null) { if (ch.job) ch.job.salary = Math.max(0, ch.job.salary + eff.salary); ch.salary = ch.job ? ch.job.salary : ch.salary; }
    if (eff.salaryMul != null && ch.job) { ch.job.salary = Math.round(ch.job.salary * eff.salaryMul); ch.salary = ch.job.salary; }

    // flags
    if (eff.flag) Object.keys(eff.flag).forEach((k) => { ch.flags[k] = eff.flag[k]; });
    if (eff.flagInc) Object.keys(eff.flagInc).forEach((k) => { ch.flags[k] = (ch.flags[k] || 0) + eff.flagInc[k]; });

    // relationships
    if (eff.rel) Object.keys(eff.rel).forEach((k) => changeRel(ch, k, eff.rel[k]));
    if (eff.relAll != null) ch.relationships.forEach((r) => { if (r.alive) r.rel = clamp(r.rel + eff.relAll, 0, 100); });

    // assets
    if (eff.addAsset) addAsset(state, eff.addAsset);
    if (eff.loseAssetKind) { ch.assets = ch.assets.filter((a) => a.kind !== eff.loseAssetKind); }

    // health
    if (eff.addCondition) addCondition(state, eff.addCondition);
    if (eff.cureCondition) ch.conditions = ch.conditions.filter((c) => c.id !== eff.cureCondition && c.kind !== eff.cureCondition);

    // crime / notoriety
    if (eff.notoriety != null) ch.criminal.notoriety = clamp(ch.criminal.notoriety + eff.notoriety, 0, 100);
    if (eff.jail) sentence(state, eff.jail, eff.crimeName || ctx.crimeName || 'a crime');

    // power tracks
    if (eff.fame != null) addFame(state, eff.fame);
    if (eff.followers != null) ch.power.fame.followers = Math.max(0, ch.power.fame.followers + eff.followers);
    if (eff.respect != null) ch.power.crime.respect = clamp(ch.power.crime.respect + eff.respect, 0, 100);
    if (eff.approval != null) ch.power.politics.approval = clamp(ch.power.politics.approval + eff.approval, 0, 100);

    // traits
    if (eff.addTrait) addTrait(ch, eff.addTrait);

    // death from an event
    if (eff.die) { die(state, eff.dieCause || ctx.cause || 'misfortune'); }

    emit('state', state);
  }

  function addTrait(ch, t) {
    const id = typeof t === 'string' ? t : t.id;
    if (!ch.traits.find((x) => x.id === id)) ch.traits.push(typeof t === 'string' ? { id, name: id } : t);
  }

  // =====================================================================
  //  CONDITION EVALUATOR  (predicate over state for events/actions)
  // =====================================================================
  function meetsCond(state, cond) {
    if (!cond) return true;
    const ch = state.char;
    const a = ch.age;
    if (cond.minAge != null && a < cond.minAge) return false;
    if (cond.maxAge != null && a > cond.maxAge) return false;
    if (cond.sex && cond.sex !== ch.sex) return false;
    if (cond.hasJob && !ch.job) return false;
    if (cond.noJob && ch.job) return false;
    if (cond.inSchool && !ch.education.inSchool) return false;
    if (cond.notSchool && ch.education.inSchool) return false;
    if (cond.married && !partner(ch)) return false;
    if (cond.single && partner(ch)) return false;
    if (cond.hasKids && children(ch).length === 0) return false;
    if (cond.noKids && children(ch).length > 0) return false;
    if (cond.inPrison && !ch.criminal.inPrison) return false;
    if (cond.notPrison && ch.criminal.inPrison) return false;
    if (cond.minMoney != null && ch.money < cond.minMoney) return false;
    if (cond.maxMoney != null && ch.money > cond.maxMoney) return false;
    if (cond.country && ch.country !== cond.country) return false;
    if (cond.hasFlag && !ch.flags[cond.hasFlag]) return false;
    if (cond.notFlag && ch.flags[cond.notFlag]) return false;
    if (cond.minStat) for (const k in cond.minStat) if ((ch.stats[k] || 0) < cond.minStat[k]) return false;
    if (cond.maxStat) for (const k in cond.maxStat) if ((ch.stats[k] || 0) > cond.maxStat[k]) return false;
    if (cond.hasPartnerKind) { const p = partner(ch); if (!p || p.type !== cond.hasPartnerKind) return false; }
    if (cond.famous && ch.power.fame.level < 1) return false;
    return true;
  }

  // =====================================================================
  //  MONEY / ASSETS
  // =====================================================================
  function addMoney(state, amt) {
    state.char.money = Math.round(state.char.money + amt);
    if (state.char.money > state.dynasty.netWorthEver) {
      // track peak liquid as a rough dynasty metric (net worth recomputed elsewhere)
    }
  }
  function netWorth(ch) {
    return Math.round(ch.money + ch.assets.reduce((s, a) => s + (a.value || 0), 0) + (ch.power.business.empireValue || 0));
  }
  let _assetId = 1;
  function allocAssetId(used) {
    while (used.has('a' + _assetId)) _assetId++;
    return 'a' + (_assetId++);
  }
  function addAsset(state, a) {
    a = a || {};
    const used = new Set(state.char.assets.map((x) => x.id));
    const id = a.id && !used.has(a.id) ? a.id : allocAssetId(used);
    const asset = Object.assign(
      { kind: 'possession', name: 'Item', value: 0, baseValue: 0, year: state.char.birthYear + state.char.age, condition: 100 },
      a,
      { id }
    );
    asset.baseValue = asset.baseValue || asset.value;
    state.char.assets.push(asset);
    return asset;
  }

  // =====================================================================
  //  HEALTH
  // =====================================================================
  function addCondition(state, c) {
    const cond = typeof c === 'string' ? { id: c, name: c, kind: 'illness', severity: 1 } : Object.assign({ kind: 'illness', severity: 1 }, c);
    if (!state.char.conditions.find((x) => x.id === cond.id)) state.char.conditions.push(cond);
  }

  // =====================================================================
  //  CRIME / PRISON
  // =====================================================================
  function sentence(state, years, crimeName) {
    const ch = state.char;
    ch.criminal.inPrison = true;
    ch.criminal.sentence = years;
    ch.criminal.served = 0;
    ch.criminal.record.push({ crime: crimeName, age: ch.age, years });
    ch.criminal.notoriety = clamp(ch.criminal.notoriety + 5 + years, 0, 100);
    if (ch.job) { log(state, `Convicted of ${crimeName} — ${years} year sentence. You lost your job.`, 'crime'); ch.job = null; ch.salary = 0; }
    else log(state, `Convicted of ${crimeName} — sentenced to ${years} years.`, 'crime');
  }

  // =====================================================================
  //  POWER / FAME
  // =====================================================================
  function addFame(state, delta) {
    const f = state.char.power.fame;
    f.level = clamp((f.level || 0) + delta, 0, 100);
    const tiers = [[1, 'Up-and-comer'], [15, 'Known'], [35, 'Famous'], [60, 'Star'], [85, 'Icon']];
    let t = null;
    tiers.forEach(([thr, name]) => { if (f.level >= thr) t = name; });
    f.title = t;
  }

  // =====================================================================
  //  AGING — the core yearly tick
  // =====================================================================
  function ageUp(state) {
    const ch = state.char;
    if (!ch.alive) return { dead: true };
    snapshot(state); // capture pre-age state so the player can rewind
    ch.age += 1;
    const yearLog = [];

    // ---- prison time ----
    if (ch.criminal.inPrison) {
      ch.criminal.served += 1;
      if (RTP.crimeSystem && RTP.crimeSystem.prisonYear) RTP.crimeSystem.prisonYear(state, yearLog);
      if (ch.criminal.served >= ch.criminal.sentence) {
        ch.criminal.inPrison = false;
        yearLog.push({ text: `Released from prison after serving ${ch.criminal.served} years.`, type: 'crime' });
      }
    }

    // ---- passive stat drift ----
    driftStats(state);

    // ---- schooling auto-progress ----
    if (RTP.eduSystem && RTP.eduSystem.yearly) RTP.eduSystem.yearly(state, yearLog);
    if (RTP.petSystem && RTP.petSystem.yearly) RTP.petSystem.yearly(state, yearLog);

    // ---- job: salary income, raises, performance ----
    if (ch.job && !ch.criminal.inPrison) {
      addMoney(state, Math.round(ch.job.salary * 0.78)); // post-tax-ish take-home
      ch.job.years = (ch.job.years || 0) + 1;
      if (RTP.careerSystem && RTP.careerSystem.yearly) RTP.careerSystem.yearly(state);
    }

    // ---- politics: approval actually moves while you hold office ----
    if (ch.power.politics.inOffice) {
      const pol = ch.power.politics;
      let d = RTP.rng.normal(-1.5, 4); // incumbency erosion + noise
      if (ch.stats.happiness > 70) d += 1;
      if ((ch.power.fame.scandal || 0) > 0) d -= ch.power.fame.scandal;
      if (state.world && RTP.worldUtil) { const me = RTP.worldUtil.playerNationObj(state); if (me) d += (me.stability - 50) / 20; }
      pol.approval = clamp(pol.approval + d, 0, 100);
      if (pol.approval <= 8 && RTP.rng.chance(0.5)) {
        yearLog.push({ text: `Your approval collapsed — you were forced out of office as ${pol.office}.`, type: 'war' });
        pol.inOffice = false;
        if (ch.job && ch.job.category === 'Politics') { ch.job = null; ch.salary = 0; }
      }
    }

    // ---- relationships age & drift ----
    ch.relationships.forEach((r) => {
      if (!r.alive) return;
      r.age += 1;
      // natural drift toward neutrality, slight decay if neglected
      r.rel = clamp(r.rel - RTP.rng.int(0, 2), 0, 100);
      // elderly relatives may pass
      const mortal = r.age > 60 ? (r.age - 60) * 0.012 : 0;
      if (mortal > 0 && RTP.rng.chance(mortal)) {
        r.alive = false;
        yearLog.push({ text: `${r.name} (your ${labelRel(r)}) passed away at ${r.age}.`, type: 'death' });
        if (['mother', 'father'].includes(r.type)) maybeInherit(state, r, yearLog);
      }
    });

    // ---- asset depreciation / appreciation ----
    ch.assets.forEach((a) => {
      if (a.kind === 'car') a.value = Math.round(a.value * 0.91);
      else if (a.kind === 'realestate') a.value = Math.round(a.value * (1 + RTP.rng.normal(0.04, 0.06)));
    });

    // ---- health risk from conditions / age ----
    healthCheck(state, yearLog);

    // ---- statecraft: resolve any active wars (heads of state) ----
    if (RTP.statecraftSystem && state.world) RTP.statecraftSystem.warTick(state, yearLog);

    // ---- the year gets a mood, and someone in your life does something ----
    if (ch.alive) yearMood(state, yearLog);
    if (ch.alive) peopleYear(state, yearLog);

    // ---- percent rolls: each possible beat has its own chance this year ----
    if (ch.alive && RTP.spice && RTP.spice.yearly) RTP.spice.yearly(state, yearLog);

    if (ch.alive) rollYearChances(state, yearLog);

    // ---- random life events (each eligible event rolls its own %) ----
    if (ch.alive) runYearlyEvents(state, yearLog);

    // ---- write the year's log ----
    yearLog.forEach((l) => log(state, l.text, l.type || 'event'));

    // ---- natural death check ----
    if (ch.alive) mortalityCheck(state);

    emit('state', state);
    save(state);
    return { dead: !ch.alive, log: yearLog };
  }

  function driftStats(state) {
    const ch = state.char, rng = RTP.rng, s = ch.stats;
    // health declines slowly with age, faster when old or low-happiness
    let hd = 0;
    if (ch.age > 50) hd -= (ch.age - 50) * 0.18;
    if (ch.age > 30) hd -= 0.3;
    if (s.happiness < 30) hd -= 1.2;
    ch.conditions.forEach((c) => { hd -= (c.severity || 1) * (c.kind === 'addiction' ? 1.5 : 1.0); });
    s.health = clamp(Math.round(s.health + hd + rng.normal(0, 1)), 0, 100);
    // happiness gently regresses to ~60
    s.happiness = clamp(Math.round(s.happiness + (60 - s.happiness) * 0.06 + rng.normal(0, 2)), 0, 100);
    // looks decline slowly after 30
    if (ch.age > 28) s.looks = clamp(Math.round(s.looks - rng.f() * 0.6), 0, 100);
    // smarts grow in school years, plateau after
    if (ch.education.inSchool) s.smarts = clamp(Math.round(s.smarts + rng.f() * 1.4), 0, 100);
  }

  function healthCheck(state, yearLog) {
    const ch = state.char, rng = RTP.rng;
    if (ch.stats.health <= 0 && ch.alive) { die(state, 'poor health'); return; }
    // random new illness chance scales down with health
    const base = ch.age > 45 ? 0.05 : 0.02;
    if (rng.chance(base + (100 - ch.stats.health) / 1000)) {
      const pool = (data().health && data().health.length) ? data().health : null;
      if (pool) {
        const c = rng.weighted(pool.filter((h) => ch.age >= (h.minAge || 0)), (h) => h.weight || 1);
        if (c && !ch.conditions.find((x) => x.id === c.id)) {
          ch.conditions.push({ id: c.id, name: c.name, kind: c.kind || 'illness', severity: c.severity || 1 });
          applyEffect(state, c.onset || { health: -8, happiness: -5 });
          const shown = Math.max(1, Math.round((base + (100 - ch.stats.health) / 1000) * 100));
          yearLog.push({ text: `(${shown}%) You were diagnosed with ${c.name}.`, type: 'health' });
        }
      }
    }
  }

  function mortalityCheck(state) {
    const ch = state.char, rng = RTP.rng;
    const country = (data().countries || []).find((c) => c.name === ch.country);
    const lifeExp = (country && country.lifeExp) || 79;
    let p = 0;
    if (ch.age > lifeExp - 25) p += Math.pow((ch.age - (lifeExp - 25)) / 55, 2.6) * 0.5;
    if (ch.stats.health < 25) p += (25 - ch.stats.health) / 220;
    p += ch.conditions.reduce((s, c) => s + (c.severity || 1) * 0.004, 0);
    if (ch.age > 110) p = 1;
    if (rng.chance(clamp(p, 0, 1))) die(state, naturalCause(ch));
  }

  function naturalCause(ch) {
    if (ch.age > 85) return 'old age';
    const lethal = ch.conditions.find((c) => c.severity >= 3);
    if (lethal) return lethal.name;
    return ch.stats.health < 20 ? 'failing health' : 'natural causes';
  }

  // =====================================================================
  //  EVENTS — selection & resolution
  // =====================================================================
  function eligibleEvents(state) {
    const all = data().events || [];
    const seen = state.char.eventSeen || {};
    return all.filter((e) => {
      if (!meetsCond(state, e.cond)) return false;
      if (e.once && state.char.flags['evt_' + e.id]) return false;
      if (seen[e.id] != null && state.char.age - seen[e.id] < 16) return false;
      return true;
    });
  }

  function eventPercent(e, unhinged) {
    const w = e.weight || 1;
    let p = 0.04 + Math.min(w, 6) * 0.018;
    if (unhinged && /crime|money|fame|war|love/i.test((e.cat || '') + ' ' + (e.type || '') + ' ' + (e.id || ''))) p *= 1.75;
    return Math.min(0.48, p);
  }

  // Yearly beats come from data/beats.js. Each one has its own percent
  // and a cooldown, so the same line cannot nag every year.
  function rollYearChances(state, yearLog) {
    const ch = state.char;
    const rng = RTP.rng;
    const wild = !!(state.settings && state.settings.chaos === 'unhinged');
    const scale = wild ? 1.35 : 1;
    const cap = wild ? 3 : 2;
    ch.cooldown = ch.cooldown || {};
    const beats = (data().beats || []).filter((b) => beatOk(state, b));
    const bag = rng.shuffle ? rng.shuffle(beats.slice()) : beats.slice();
    let hits = 0;
    for (let i = 0; i < bag.length && hits < cap; i++) {
      const b = bag[i];
      const p = Math.min(0.72, (b.p || 0.08) * scale);
      if (!rng.chance(p)) continue;
      const text = fireBeat(state, b);
      if (!text) continue;
      hits += 1;
      ch.cooldown[b.id] = ch.age + (b.cool || 12);
      yearLog.push({ text: (b.emoji || '🎲') + ' ' + text, type: b.type || 'event', pct: Math.max(1, Math.round(p * 100)) });
    }
  }

  function beatOk(state, b) {
    const ch = state.char;
    if (ch.age < (b.min || 0) || ch.age > (b.max == null ? 200 : b.max)) return false;
    const cool = (ch.cooldown || {})[b.id];
    if (cool != null && ch.age < cool) return false;
    const prison = !!(ch.criminal && ch.criminal.inPrison);
    if (b.need === 'prison') return prison;
    if (prison) return false;
    if (b.need === 'school' && !(ch.education && ch.education.inSchool)) return false;
    if (b.need === 'job' && !ch.job) return false;
    if (b.need === 'team' && !schoolTeams(ch).length) return false;
    if (b.need === 'car' && !(ch.assets || []).some((a) => a.kind === 'car')) return false;
    if (b.need === 'pet' && !(ch.pets && ch.pets.length)) return false;
    if (b.need === 'partner' && !partner(ch)) return false;
    if (b.need === 'noto' && (ch.criminal.notoriety || 0) < 20) return false;
    if (b.need === 'license' && !(ch.flags && ch.flags.license)) return false;
    return true;
  }

  function fireBeat(state, b) {
    const ch = state.char;
    const rng = RTP.rng;
    const alive = (ch.relationships || []).filter((r) => r.alive);
    const rel = alive.length ? rng.pick(alive) : null;
    const pet = (ch.pets && ch.pets.length) ? rng.pick(ch.pets) : null;
    let text = b.text || '';
    text = text.replace(/\{rel\}/g, rel ? rel.name : 'someone');
    text = text.replace(/\{job\}/g, ch.job ? ch.job.title : 'work');
    const teams = schoolTeams(ch);
    text = text.replace(/\{team\}/g, teams.length ? RTP.rng.pick(teams).name : 'the team');
    text = text.replace(/\{city\}/g, ch.city || ch.country || 'town');
    text = text.replace(/\{pet\}/g, pet ? pet.name : 'your pet');
    if (b.kind === 'rel+' && rel) changeRel(ch, rel, rng.int(4, 12));
    if (b.kind === 'rel-' && rel) changeRel(ch, rel, -rng.int(4, 12));
    if ((b.kind === 'rel+' || b.kind === 'rel-') && !rel) return '';
    if (b.kind === 'cash') {
      let n = rng.int(b.lo || 20, b.hi || 200);
      if (b.spend) n = -Math.min(Math.max(0, ch.money), n);
      addMoney(state, n);
      text = text.replace(/\{cash\}/g, ch.currency + fmt(Math.abs(n)));
    }
    if (b.kind === 'bonus' && ch.job) {
      const n = Math.max(40, Math.round(ch.job.salary * rng.int(3, 8) / 100));
      addMoney(state, n);
      text = text.replace(/\{cash\}/g, ch.currency + fmt(n));
    }
    if (b.kind === 'raise' && ch.job) {
      const bump = rng.int(4, 12);
      ch.job.salary = Math.round(ch.job.salary * (1 + bump / 100));
      ch.salary = ch.job.salary;
      text = text.replace(/\{pct\}/g, String(bump));
    }
    if (b.kind === 'fired' && ch.job) {
      const title = ch.job.title;
      ch.job = null;
      ch.salary = 0;
      text = text.replace(/\{job\}/g, title);
    }
    if (b.kind === 'lotto') {
      if (rng.chance(0.1)) {
        const jack = rng.int(5000, 120000);
        addMoney(state, jack);
        text = 'Scratch card hit for ' + ch.currency + fmt(jack) + '.';
      } else {
        const cost = Math.min(Math.max(0, ch.money), rng.int(5, 30));
        addMoney(state, -cost);
        text = cost ? 'Lottery ticket. Lost ' + ch.currency + fmt(cost) + '.' : 'Wanted a ticket. Pockets empty.';
      }
    }
    if (b.kind === 'cut' && ch.criminal && ch.criminal.inPrison) {
      const cut = rng.int(1, 2);
      ch.criminal.sentence = Math.max(ch.criminal.served + 1, ch.criminal.sentence - cut);
    }
    if (b.eff) applyEffect(state, b.eff);
    return text;
  }

  function runYearlyEvents(state, yearLog) {
    // Every eligible event rolls its own percent. Narrative hits apply now.
    // Interactive hits go to the UI with the chance still attached.
    const rng = RTP.rng;
    const ch = state.char;
    const pool = eligibleEvents(state);
    const interactive = [];
    const unhinged = !!(state.settings && state.settings.chaos === 'unhinged');
    const hits = [];
    pool.forEach((e) => {
      const p = eventPercent(e, unhinged);
      if (rng.chance(p)) hits.push({ e: e, p: p });
    });
    const cap = unhinged ? 4 : 2;
    const chosen = hits.length > cap ? rng.sample(hits, cap) : hits;
    state.char.eventSeen = state.char.eventSeen || {};
    chosen.forEach((row) => {
      const e = row.e;
      const pct = Math.max(1, Math.round(row.p * 100));
      state.char.eventSeen[e.id] = state.char.age;
      if (e.once) state.char.flags['evt_' + e.id] = true;
      if (e.choices && e.choices.length) {
        interactive.push(Object.assign({}, e, { _pct: pct }));
      } else {
        if (e.eff) applyEffect(state, e.eff, { cause: e.cause });
        const line = resolveText(state, e.text);
        const icon = e.emoji ? e.emoji + ' ' : '';
        yearLog.push({ text: icon + line, type: e.type || 'event', pct: pct });
      }
    });
    const spark = pickSpark(state);
    let cards;
    if (spark && spark.rare === 'legend') cards = [spark];
    else if (spark) cards = [spark].concat(interactive).slice(0, cap);
    else cards = interactive.length ? interactive : [yearCard(state)];
    if (spark) {
      ch.cooldown = ch.cooldown || {};
      ch.flags = ch.flags || {};
      ch.cooldown['spark_' + spark.id] = ch.age + (spark.rare === 'rare' ? 14 : 6);
      if (spark.once) ch.flags['spark_' + spark.id] = true;
    }
    const spiceCard = state._spiceCard;
    state._spiceCard = null;
    if (spiceCard && !(spark && spark.rare === 'legend')) cards = [spiceCard].concat(cards).slice(0, unhinged ? 5 : 3);
    emit('events', { state, events: cards });
  }

  function yearMood(state, yearLog) {
    const ch = state.char;
    const rng = RTP.rng;
    ch._lucky = 0;
    if (ch.criminal && ch.criminal.inPrison) return;
    if (!rng.chance(0.08)) return;
    if (rng.chance(0.55)) {
      ch._lucky = 1;
      ch.stats.happiness = clamp(ch.stats.happiness + 3, 0, 100);
      yearLog.push({ text: '✨ This year feels lucky.', type: 'legacy' });
    } else {
      ch._lucky = -1;
      ch.stats.happiness = clamp(ch.stats.happiness - 2, 0, 100);
      yearLog.push({ text: '🌧️ This year feels unlucky.', type: 'event' });
    }
  }

  function peopleYear(state, yearLog) {
    const ch = state.char;
    const rng = RTP.rng;
    if (ch.criminal && ch.criminal.inPrison) return;
    const alive = (ch.relationships || []).filter((r) => r.alive);
    if (!alive.length || !rng.chance(0.62)) return;
    const r = rng.pick(alive);
    const who = r.name;
    const scenes = [
      function () { const n = rng.int(10, 90); addMoney(state, n); changeRel(ch, r, 4); return '💌 ' + who + ' sent you ' + ch.currency + fmt(n) + ' for no reason.'; },
      function () { changeRel(ch, r, -8); ch.stats.happiness = clamp(ch.stats.happiness - 2, 0, 100); return '📵 ' + who + ' is hurt you never called.'; },
      function () { changeRel(ch, r, 6); ch.stats.happiness = clamp(ch.stats.happiness + 3, 0, 100); return '📣 ' + who + ' told people you were doing great.'; },
      function () { changeRel(ch, r, 5); return '😂 You and ' + who + ' laughed until it hurt.'; },
      function () { changeRel(ch, r, -4); return '📦 ' + who + ' is moving away.'; },
      function () { changeRel(ch, r, 7); ch.stats.karma = clamp(ch.stats.karma + 1, -100, 100); return '🛟 ' + who + ' covered for you.'; },
      function () { changeRel(ch, r, 3); return '🎂 ' + who + ' remembered something small you said.'; },
      function () { changeRel(ch, r, -5); ch.stats.happiness = clamp(ch.stats.happiness - 2, 0, 100); return '🗯️ ' + who + ' brought up an old fight.'; }
    ];
    yearLog.push({ text: rng.pick(scenes)(), type: 'family' });
  }

  function sparkOk(state, s) {
    const ch = state.char;
    if (ch.age < (s.min || 0) || ch.age > (s.max == null ? 120 : s.max)) return false;
    if (s.once && ch.flags && ch.flags['spark_' + s.id]) return false;
    const cool = (ch.cooldown || {})['spark_' + s.id];
    if (cool != null && ch.age < cool) return false;
    const prison = !!(ch.criminal && ch.criminal.inPrison);
    if (s.prison) return prison;
    if (prison) return false;
    if (s.school && !(ch.education && ch.education.inSchool)) return false;
    if (s.job && !ch.job) return false;
    if (s.team && !schoolTeams(ch).length) return false;
    if (s.partner && !partner(ch)) return false;
    return true;
  }

  function pickSpark(state) {
    const rng = RTP.rng;
    const all = (data().sparks || []).filter((s) => sparkOk(state, s));
    if (!all.length) return null;
    const wild = !!(state.settings && state.settings.chaos === 'unhinged');
    const legends = all.filter((s) => s.rare === 'legend');
    const rares = all.filter((s) => s.rare === 'rare');
    const commons = all.filter((s) => !s.rare);
    let picked = null;
    if (legends.length && rng.chance(wild ? 0.1 : 0.055)) picked = rng.pick(legends);
    else if (rares.length && rng.chance(wild ? 0.34 : 0.2)) picked = rng.pick(rares);
    else if (commons.length && rng.chance(wild ? 0.72 : 0.42)) picked = rng.pick(commons);
    if (!picked) return null;
    return {
      id: picked.id, title: picked.title, emoji: picked.emoji, text: picked.text,
      type: picked.type || 'event', choices: picked.choices, rare: picked.rare, once: picked.once
    };
  }

  function maybeTwist(state) {
    const ch = state.char;
    const rng = RTP.rng;
    if (!ch.alive) return '';
    let p = 0.22;
    if (ch._lucky) p = 0.4;
    if (state.settings && state.settings.chaos === 'unhinged') p += 0.12;
    if (!rng.chance(Math.min(0.7, p))) return '';
    const good = [
      function () { const n = rng.int(25, 220); addMoney(state, n); return 'You found ' + ch.currency + fmt(n) + ' right after.'; },
      function () { ch.stats.happiness = clamp(ch.stats.happiness + 3, 0, 100); return 'You cannot stop smiling about it.'; },
      function () { addFame(state, 2); return 'Someone filmed it.'; },
      function () {
        const alive = (ch.relationships || []).filter((r) => r.alive);
        if (!alive.length) return '';
        const r = rng.pick(alive);
        changeRel(ch, r, 8);
        return r.name + ' heard and is proud.';
      }
    ];
    const bad = [
      function () { ch.stats.happiness = clamp(ch.stats.happiness - 3, 0, 100); return 'It ended up in the group chat.'; },
      function () { ch.stats.health = clamp(ch.stats.health - 2, 0, 100); return 'You tripped on the way out.'; },
      function () {
        const n = Math.min(Math.max(0, ch.money), rng.int(10, 80));
        addMoney(state, -n);
        return n ? 'It cost you an extra ' + ch.currency + fmt(n) + '.' : 'Your pockets were already empty.';
      },
      function () {
        const alive = (ch.relationships || []).filter((r) => r.alive);
        if (!alive.length) return '';
        const r = rng.pick(alive);
        changeRel(ch, r, -6);
        return r.name + ' heard and is not impressed.';
      }
    ];
    let pool = good.concat(bad);
    if (ch._lucky === 1) pool = good;
    if (ch._lucky === -1) pool = bad;
    return rng.pick(pool)() || '';
  }

  function applyCashRange(state, src, eff) {
    if (!src || !src.cash) return eff;
    const ch = state.char;
    let n = RTP.rng.int(src.cash[0], src.cash[1]);
    if (n < 0) n = -Math.min(Math.max(0, ch.money), -n);
    const next = Object.assign({}, eff || {});
    next.money = (next.money || 0) + n;
    return next;
  }

  function applyChoiceExtras(state, src) {
    if (!src) return;
    const ch = state.char;
    if (src.school && ch.education) {
      if (src.school.grades) ch.education.grades = clamp((ch.education.grades || 50) + src.school.grades, 0, 100);
      if (src.school.effort) ch.education.effort = clamp((ch.education.effort || 50) + src.school.effort, 0, 100);
    }
    if (src.job && ch.job) {
      if (src.job.performance) ch.job.performance = clamp(ch.job.performance + src.job.performance, 0, 100);
      if (src.job.extra && ch.job.extra) ch.job.extra.value = clamp(ch.job.extra.value + src.job.extra, 0, 100);
    }
    if (src.sport) bumpSport(ch, src.sport);
    if (src.mark) ch.mark = src.mark;
    if (src.rel != null) {
      const alive = (ch.relationships || []).filter((r) => r.alive);
      if (alive.length) changeRel(ch, RTP.rng.pick(alive), src.rel);
    }
  }

  function schoolTeams(ch) {
    if (RTP.eduSystem && RTP.eduSystem.roster) return RTP.eduSystem.roster(ch);
    const ed = ch && ch.education;
    if (ed && Array.isArray(ed.teams) && ed.teams.length) return ed.teams;
    if (ed && ed.team) return [ed.team];
    return [];
  }

  function bumpSport(ch, sport) {
    const bags = [];
    schoolTeams(ch).forEach((t) => { if (t.stats) bags.push(t.stats); });
    if (ch.job && ch.job.sportStats) bags.push(ch.job.sportStats);
    const bag = bags.length ? RTP.rng.pick(bags) : null;
    if (!bag) return;
    if (typeof sport === 'number') {
      const keys = Object.keys(bag);
      if (!keys.length) return;
      const k = RTP.rng.pick(keys);
      bag[k] = clamp(bag[k] + sport, 0, 100);
      return;
    }
    Object.keys(sport).forEach((k) => { if (k in bag) bag[k] = clamp(bag[k] + sport[k], 0, 100); });
  }

  // BitLife always hands you a choice when the year turns. If the deck
  // missed, build a short card from whatever this life is doing.
  function yearCard(state) {
    const ch = state.char;
    const rng = RTP.rng;
    const alive = (ch.relationships || []).filter((r) => r.alive);
    const rel = alive.length ? rng.pick(alive).name : 'someone';
    const pool = [];
    if (ch.criminal && ch.criminal.inPrison) {
      pool.push({ title: 'Inside', emoji: '🔒', type: 'crime', text: 'A year on the block. Someone wants a favor.', choices: [
        { text: 'Keep your head down', eff: { happiness: -2, karma: 1 } },
        { text: 'Do the favor', eff: { happiness: 2, karma: -3, health: -2 } },
        { text: 'Tell the guards', eff: { karma: 2, happiness: -4 } }
      ] });
    }
    if (ch.education && ch.education.inSchool) {
      const g = ch.education.grades != null ? ch.education.grades : 50;
      pool.push({ w: 5, title: 'Report Card', emoji: '🎓', type: 'school', text: 'Report card day. Grades are ' + g + '.', choices: [
        { text: 'Study tonight', out: 'You studied. Grades and performance went up.', eff: { smarts: 2, happiness: -2 }, school: { grades: 6, effort: 5 } },
        { text: 'Shrug', out: 'You shrugged. Performance slipped.', eff: { happiness: 1 }, school: { effort: -4 } },
        { text: 'Party instead', out: 'You partied. The grades felt it.', eff: { happiness: 4, karma: -1 }, school: { grades: -5, effort: -6 } }
      ] });
      pool.push({ w: 4, title: 'Class', emoji: '📚', type: 'school', text: 'The teacher calls on you and you were not listening.', choices: [
        { text: 'Guess', out: 'You guessed. It was close enough to be embarrassing.', eff: { happiness: 1 }, school: { grades: -2 } },
        { text: 'Admit it', out: 'You admitted it. The teacher nodded.', eff: { karma: 1 }, school: { effort: 3 } },
        { text: 'Make a joke', out: 'The class laughed. Your performance did not.', eff: { happiness: 2 }, school: { effort: -2 } }
      ] });
    }
    const squad = schoolTeams(ch);
    if (squad.length) {
      const t = rng.pick(squad);
      pool.push({ w: 6, title: t.name, emoji: t.emoji || '🏅', type: 'school', text: 'Game day for ' + t.name + '. The coach is staring.', choices: [
        { text: 'Play hard', out: 'You played hard. A stat went up.', eff: { happiness: 2, health: -1 }, sport: 6 },
        { text: 'Play safe', out: 'You played safe and stayed healthy.', eff: { happiness: 1 }, sport: 2 },
        { text: 'Show off', out: 'You showed off. The coach was not impressed.', eff: { happiness: 3, karma: -1 }, sport: -3 }
      ] });
    }
    if (ch.job && !(ch.criminal && ch.criminal.inPrison)) {
      pool.push({ w: 5, title: 'Review', emoji: '💼', type: 'money', text: 'Your boss pulls you aside about ' + ch.job.title + '.', choices: [
        { text: 'Take the note', out: 'You took the note. Performance went up.', eff: { happiness: -1 }, job: { performance: 4 } },
        { text: 'Argue', out: 'You argued. Performance dropped.', eff: { happiness: -3 }, job: { performance: -6 } },
        { text: 'Ask for more work', out: 'You asked for more work. Both bars moved.', eff: { happiness: -2 }, job: { performance: 6, extra: 3 } }
      ] });
    }
    const bank = (RTP.data && RTP.data.yearCards) || [];
    ch.flags = ch.flags || {};
    bank.forEach((card) => { if (yearCardFits(ch, card)) pool.push(card); });
    if (!pool.length) {
      pool.push({ w: 1, title: 'Year', emoji: '📅', type: 'event', text: rel + ' asks how the year is going.', choices: [
        { text: 'Tell the truth', out: 'You told the truth. It felt better.', eff: { happiness: 3, karma: 1 } },
        { text: 'Change the subject', out: 'You changed the subject.', eff: { happiness: 1 } },
        { text: 'Complain', out: 'You complained. The mood dropped.', eff: { happiness: -2 } }
      ] });
    }
    let pickFrom = pool.filter((c) => c.title !== ch.flags.lastCard);
    if (!pickFrom.length) pickFrom = pool;
    const card = rng.weighted(pickFrom, (c) => c.w || 1);
    ch.flags.lastCard = card.title;
    return bakeYearCard(state, card);
  }

  function yearCardFits(ch, card) {
    if (card.min != null && ch.age < card.min) return false;
    if (card.max != null && ch.age > card.max) return false;
    if (card.school && !(ch.education && ch.education.inSchool)) return false;
    if (card.job && !ch.job) return false;
    if (card.team && !schoolTeams(ch).length) return false;
    if (card.prison && !(ch.criminal && ch.criminal.inPrison)) return false;
    if (card.free && ch.criminal && ch.criminal.inPrison) return false;
    return true;
  }

  function bakeYearCard(state, card) {
    const ch = state.char;
    const rng = RTP.rng;
    const choices = (card.choices || []).map((c) => {
      const next = { text: c.text, out: c.out };
      if (c.eff) next.eff = Object.assign({}, c.eff);
      if (c.school) next.school = c.school;
      if (c.job) next.job = c.job;
      if (c.sport) next.sport = c.sport;
      if (c.outcomes) next.outcomes = c.outcomes;
      if (c.cash) {
        let n = rng.int(c.cash[0], c.cash[1]);
        if (n < 0) n = -Math.min(Math.max(0, ch.money), -n);
        next.eff = next.eff || {};
        next.eff.money = (next.eff.money || 0) + n;
      }
      return next;
    });
    return { id: 'year_' + ch.age + '_' + (card.title || 'x'), title: card.title, emoji: card.emoji, type: card.type || 'event', text: card.text, choices: choices };
  }

  // Resolve a choice the player made on an interactive event.
  function resolveChoice(state, event, choice) {
    let outcomeText = choice.out || choice.text;
    let eff = choice.eff;
    let extra = choice;
    if (choice.outcomes && choice.outcomes.length) {
      const o = RTP.rng.weighted(choice.outcomes, (x) => x.w || 1);
      eff = o.eff ? Object.assign({}, o.eff) : null;
      outcomeText = o.text || outcomeText;
      extra = o;
    }
    eff = applyCashRange(state, extra, eff);
    if (eff) applyEffect(state, eff, { cause: event.cause });
    applyChoiceExtras(state, extra);
    if (extra.spice && RTP.spice && RTP.spice.apply) {
      const line = RTP.spice.apply(state, extra.spice);
      if (line) outcomeText = line;
    }
    log(state, resolveText(state, outcomeText), event.type || 'event');
    if (state.char.alive && !(event && event.rare === 'legend')) {
      const twist = maybeTwist(state);
      if (twist) {
        log(state, '🎲 ' + resolveText(state, twist), 'event');
        outcomeText = outcomeText + ' ' + twist;
      }
    }
    save(state);
    emit('state', state);
    return outcomeText;
  }

  // Simple templating in event text: {first} {last} {country} {pronoun} etc.
  function resolveText(state, text) {
    if (!text) return '';
    const ch = state.char;
    return text
      .replace(/\{first\}/g, ch.first)
      .replace(/\{last\}/g, ch.last)
      .replace(/\{country\}/g, ch.country)
      .replace(/\{city\}/g, ch.city || ch.country)
      .replace(/\{rel\}/g, (function () {
        const alive = (ch.relationships || []).filter((r) => r.alive);
        return alive.length ? RTP.rng.pick(alive).name : 'someone';
      })())
      .replace(/\{he\}/g, genderWord(ch.sex, 'he', 'she'))
      .replace(/\{him\}/g, genderWord(ch.sex, 'him', 'her'))
      .replace(/\{his\}/g, genderWord(ch.sex, 'his', 'her'));
  }

  // =====================================================================
  //  DEATH + LEGACY (generational continuation)
  // =====================================================================
  function die(state, cause) {
    const ch = state.char;
    if (!ch.alive) return;
    ch.alive = false;
    ch.causeOfDeath = cause;
    const worth = netWorth(ch);
    state.dynasty.netWorthEver += Math.max(0, worth);
    state.dynasty.members.push({
      name: ch.first + ' ' + ch.last, age: ch.age, cause, netWorth: worth,
      generation: state.dynasty.generation, year: ch.birthYear + ch.age,
      title: bestTitle(ch)
    });
    log(state, `${ch.first} ${ch.last} died at age ${ch.age} from ${cause}. Net worth: ${ch.currency}${fmt(worth)}.`, 'death');
    if (RTP.spice && RTP.spice.onDeath) RTP.spice.onDeath(state);
    emit('death', state);
    save(state);
  }

  function bestTitle(ch) {
    if (ch.power.politics.office) return ch.power.politics.office;
    if (ch.power.crime.rankName) return ch.power.crime.rankName;
    if (ch.power.fame.title) return ch.power.fame.title;
    if (ch.job) return ch.job.title;
    return null;
  }

  // Continue the dynasty as the player's eldest living child.
  function canContinueLegacy(state) {
    return children(state.char).some((c) => c.alive);
  }

  function continueAsHeir(state, heirId) {
    const prev = state.char;
    const heirs = children(prev).filter((c) => c.alive);
    const heir = heirs.find((h) => h.id === heirId) || heirs.sort((a, b) => b.age - a.age)[0];
    if (!heir) return null;

    const inheritance = Math.round(netWorth(prev) * 0.55); // estate tax + split
    const rng = RTP.rng;
    const ch = blankChar();
    const parts = heir.name.split(' ');
    ch.first = parts[0];
    ch.last = parts.slice(1).join(' ') || prev.last;
    ch.sex = heir.sex;
    ch.age = heir.age > 0 ? heir.age : 18;
    ch.country = prev.country; ch.currency = prev.currency; ch.flag = prev.flag; ch.city = prev.city;
    ch.birthYear = (prev.birthYear + prev.age) - ch.age;
    ch.money = inheritance;
    // heirs inherit a slice of upbringing — stat bonuses from a wealthy/famous parent
    ch.stats.smarts = clamp(50 + Math.round((prev.stats.smarts - 50) * 0.3) + rng.int(-10, 15), 5, 100);
    ch.stats.looks = clamp(50 + Math.round((prev.stats.looks - 50) * 0.3) + rng.int(-10, 15), 5, 100);
    ch.stats.health = clamp(Math.round(rng.normal(85, 10)), 40, 100);
    ch.flags.familyWealth = inheritance > 1e6 ? 'elite' : inheritance > 1e5 ? 'rich' : inheritance > 2e4 ? 'middle' : 'working';
    // carry forward inherited real estate
    prev.assets.filter((a) => a.kind === 'realestate').forEach((a) => ch.assets.push(Object.assign({}, a, { id: 'a' + (_assetId++) })));

    state.dynasty.generation += 1;
    state.char = ch;
    resetHistory(); // a new generation starts its own timeline
    log(state, `— Generation ${state.dynasty.generation} —`, 'legacy');
    log(state, `${ch.first} ${ch.last} inherits ${ch.currency}${fmt(inheritance)} and the family legacy.`, 'legacy');
    emit('newlife', state);
    emit('state', state);
    save(state);
    return state;
  }

  function maybeInherit(state, deceasedRel, yearLog) {
    // a parent dying may leave a small inheritance to the player
    const amt = RTP.rng.int(0, 60000);
    if (amt > 1000) {
      addMoney(state, amt);
      yearLog.push({ text: `You inherited ${state.char.currency}${fmt(amt)} from ${deceasedRel.name}.`, type: 'money' });
    }
  }

  // =====================================================================
  //  LOG + HELPERS
  // =====================================================================
  function log(state, text, type) {
    state.char.log.push({ age: state.char.age, text, type: type || 'event' });
  }
  function genderWord(sex, m, f) { return sex === 'female' ? f : m; }
  function setAttraction(ch) {
    const opp = ch.sex === 'female' ? 'male' : 'female';
    if (ch.orientation === 'bisexual') ch.attractedTo = ['male', 'female'];
    else if (ch.orientation === 'gay') ch.attractedTo = [ch.sex];
    else { ch.orientation = ch.orientation || 'straight'; ch.attractedTo = [opp]; }
    return ch.attractedTo;
  }
  function labelRel(r) {
    const map = { father: 'father', mother: 'mother', sibling: 'sibling', partner: 'partner', spouse: 'spouse', fiance: 'fiancé', child: 'child', friend: 'friend', pet: 'pet', coworker: 'coworker', rival: 'rival' };
    return map[r.type] || r.type;
  }
  function fmt(n) {
    n = Math.round(n);
    if (Math.abs(n) >= 1e9) return (n / 1e9).toFixed(2).replace(/\.00$/, '') + 'B';
    if (Math.abs(n) >= 1e6) return (n / 1e6).toFixed(2).replace(/\.00$/, '') + 'M';
    if (Math.abs(n) >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
    return String(n);
  }

  // =====================================================================
  //  SAVE / LOAD  (localStorage)
  // =====================================================================
  const SAVE_KEY = 'riseToPower.save.v1';
  const HIST_KEY = 'riseToPower.history.v1';
  const SLOTS_KEY = 'lifeRoll.slots.v1';
  const SLOT_COUNT = 5;
  const MAX_HISTORY = 30;
  let history = []; // in-memory snapshots for the active slot
  let activeSlot = 0;
  let slots = readSlots();
  migrateLegacySave();

  function clone(o) {
    try { return structuredClone(o); } catch (e) { return JSON.parse(JSON.stringify(o)); }
  }
  function blankSlots() { return [null, null, null, null, null]; }
  function readSlots() {
    try {
      const raw = localStorage.getItem(SLOTS_KEY);
      const arr = raw ? JSON.parse(raw) : blankSlots();
      while (arr.length < SLOT_COUNT) arr.push(null);
      return arr.slice(0, SLOT_COUNT);
    } catch (e) { return blankSlots(); }
  }
  function persistSlots() {
    try { localStorage.setItem(SLOTS_KEY, JSON.stringify(slots)); }
    catch (e) {
      if (slots[activeSlot]) slots[activeSlot].history = (slots[activeSlot].history || []).slice(-5);
      try { localStorage.setItem(SLOTS_KEY, JSON.stringify(slots)); } catch (e2) {}
    }
  }
  function migrateLegacySave() {
    if (slots.some(Boolean)) return;
    try {
      const legacy = localStorage.getItem(SAVE_KEY);
      if (!legacy) return;
      let hist = [];
      try { hist = JSON.parse(localStorage.getItem(HIST_KEY) || '[]'); } catch (e) { hist = []; }
      slots[0] = { state: JSON.parse(legacy), history: hist };
      persistSlots();
    } catch (e) {}
  }
  function setSlot(i) {
    activeSlot = Math.max(0, Math.min(SLOT_COUNT - 1, i | 0));
  }
  function slotSummaries() {
    return slots.map((slot, i) => {
      if (!slot || !slot.state || !slot.state.char) return { i: i, empty: true };
      const ch = slot.state.char;
      const settings = slot.state.settings || {};
      return {
        i: i, empty: false,
        name: ch.first + ' ' + ch.last,
        age: ch.age, alive: ch.alive,
        city: ch.city, country: ch.country, flag: ch.flag,
        money: ch.money, currency: ch.currency,
        gen: slot.state.dynasty && slot.state.dynasty.generation,
        challenge: settings.challenge || null,
        chaos: settings.chaos || 'normal'
      };
    });
  }
  function save(state) {
    slots[activeSlot] = { state: clone(state), history: history };
    persistSlots();
  }
  function repairIds(state) {
    const ch = state && state.char;
    if (!ch) return;
    const seenR = new Set();
    (ch.relationships || []).forEach((r) => {
      if (!r.id || seenR.has(r.id)) r.id = allocRelId(seenR);
      seenR.add(r.id);
      const n = parseInt(String(r.id).replace(/\D/g, ''), 10);
      if (n >= _relId) _relId = n + 1;
    });
    const seenA = new Set();
    (ch.assets || []).forEach((a) => {
      if (!a.id || seenA.has(a.id)) a.id = allocAssetId(seenA);
      seenA.add(a.id);
      const n = parseInt(String(a.id).replace(/\D/g, ''), 10);
      if (n >= _assetId) _assetId = n + 1;
    });
  }

  function load(i) {
    if (i != null) setSlot(i);
    const slot = slots[activeSlot];
    if (!slot || !slot.state) return null;
    try {
      const st = clone(slot.state);
      RTP.rng = new RTP.RNG(st.seed);
      repairIds(st);
      history = slot.history ? clone(slot.history) : [];
      return st;
    } catch (e) { return null; }
  }
  function hasSave() { return !!(slots[activeSlot] && slots[activeSlot].state); }
  function wipe() { slots[activeSlot] = null; history = []; persistSlots(); }

  // ---- time travel ----
  function snapshot(state) {
    history.push(clone(state));
    if (history.length > MAX_HISTORY) history = history.slice(-MAX_HISTORY);
    if (slots[activeSlot]) { slots[activeSlot].history = history; persistSlots(); }
  }
  function resetHistory() {
    history = [];
    if (slots[activeSlot]) { slots[activeSlot].history = []; persistSlots(); }
  }
  function timeline() {
    return history.map((s, i) => ({ idx: i, age: s.char.age, name: s.char.first + ' ' + s.char.last, gen: s.dynasty.generation, alive: s.char.alive }));
  }
  function canTimeTravel() { return history.length > 0; }
  // restore to snapshot idx; discard everything after it
  function timeTravel(idx) {
    if (idx < 0 || idx >= history.length) return null;
    const restored = clone(history[idx]);
    history = history.slice(0, idx); // can't redo forward
    RTP.rng = new RTP.RNG(restored.seed + ':tt' + restored.char.age);
    save(restored);
    emit('newlife', restored);
    emit('state', restored);
    return restored;
  }

  // ---- god mode ----
  function godSet(state, patch) {
    const ch = state.char;
    if (patch.stats) for (const k in patch.stats) if (STAT_KEYS.includes(k)) ch.stats[k] = clamp(Math.round(patch.stats[k]), k === 'karma' ? -100 : 0, 100);
    if (patch.money != null) ch.money = Math.round(patch.money);
    if (patch.addMoney != null) addMoney(state, patch.addMoney);
    if (patch.orientation) { ch.orientation = patch.orientation; setAttraction(ch); }
    if (patch.first) ch.first = patch.first;
    if (patch.last) ch.last = patch.last;
    if (patch.healAll) { ch.conditions = []; ch.stats.health = 100; }
    if (patch.clearRecord) { ch.criminal.record = []; ch.criminal.inPrison = false; ch.criminal.sentence = 0; ch.criminal.notoriety = 0; }
    if (patch.revive && !ch.alive) { ch.alive = true; ch.causeOfDeath = null; ch.stats.health = Math.max(ch.stats.health, 60); }
    if (patch.school && ch.education) {
      if (patch.school.grades != null) ch.education.grades = clamp(Math.round(patch.school.grades), 0, 100);
      if (patch.school.effort != null) ch.education.effort = clamp(Math.round(patch.school.effort), 0, 100);
      if (patch.school.popularity != null) ch.education.popularity = clamp(Math.round(patch.school.popularity), 0, 100);
    }
    if (patch.jobbar && ch.job) {
      if (patch.jobbar.performance != null) ch.job.performance = clamp(Math.round(patch.jobbar.performance), 0, 100);
      if (patch.jobbar.extra != null && ch.job.extra) ch.job.extra.value = clamp(Math.round(patch.jobbar.extra), 0, 100);
    }
    if (patch.sport && ch.education) {
      const mine = schoolTeams(ch);
      const t = mine.find((x) => x.id === patch.sportTeam) || mine[0];
      if (t) {
        t.stats = t.stats || {};
        Object.keys(patch.sport).forEach((k) => { t.stats[k] = clamp(Math.round(patch.sport[k]), 0, 100); });
        if (RTP.eduSystem && RTP.eduSystem.ensureTeam) RTP.eduSystem.ensureTeam(ch);
      }
    }
    if (patch.jsport && ch.job) {
      ch.job.sportStats = ch.job.sportStats || {};
      Object.keys(patch.jsport).forEach((k) => { ch.job.sportStats[k] = clamp(Math.round(patch.jsport[k]), 0, 100); });
      if (RTP.careerSystem && RTP.careerSystem.sync) RTP.careerSystem.sync(ch);
    }
    emit('state', state); save(state);
  }

  // =====================================================================
  //  PUBLIC API
  // =====================================================================
  RTP.Engine = {
    STAT_KEYS, clamp,
    newState, createCharacter, blankChar,
    ageUp, resolveChoice, applyEffect, meetsCond, eligibleEvents,
    addRelationship, changeRel, relsOfType, partner, children,
    addMoney, addAsset, netWorth, addCondition, sentence, addFame, addTrait,
    die, canContinueLegacy, continueAsHeir, bestTitle,
    log, resolveText, fmt, labelRel, genderWord, setAttraction,
    save, load, hasSave, wipe, setSlot, slotSummaries,
    snapshot, timeline, canTimeTravel, timeTravel, resetHistory, godSet,
    on: (fn) => listeners.push(fn), emit
  };
})();
