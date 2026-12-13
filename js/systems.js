/* ============================================================
   Rise to Power — Interactive Systems
   The engine handles the passive yearly tick; this file handles
   ACTIVE player actions taken from menus: school, careers, crime,
   relationships, assets, casino, health, and the power tracks.
   Each action returns { ok, text, ... } and applies effects.
   ============================================================ */
(function () {
  const RTP = (window.RTP = window.RTP || {});
  const E = () => RTP.Engine;
  const data = () => RTP.data || {};
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const rng = () => RTP.rng;
  const fmt = (n) => RTP.Engine.fmt(n);

  // ---------------------------------------------------------------------
  //  EDUCATION
  // ---------------------------------------------------------------------
  const SCHOOL_STAGES = [
    { id: 'elementary', name: 'Elementary School', start: 6, end: 10 },
    { id: 'middle', name: 'Middle School', start: 11, end: 13 },
    { id: 'high', name: 'High School', start: 14, end: 17 }
  ];
  const eduSystem = {
    yearly(state, yearLog) {
      const ch = state.char, ed = ch.education;
      if (ed.inSchool) {
        ensureSchoolBars(ch);
        ed.grades = clamp(ed.grades + rng().int(-5, 3) + (ed.effort >= 65 ? 2 : -1), 0, 100);
        ed.effort = clamp(ed.effort + rng().int(-6, 2), 0, 100);
      }
      // auto-enroll & graduate through K-12
      const stage = SCHOOL_STAGES.find((s) => ch.age >= s.start && ch.age <= s.end);
      if (stage && !ed.dropout) {
        if (ed.stage !== stage.id) { ed.stage = stage.id; ed.inSchool = true; ed.schoolType = stage.name; ensureSchoolBars(ch); }
        ensureSchoolWorld(state);
        socialYear(state, yearLog);
        teamYear(state, yearLog);
        if (ch.age === stage.end) {
          // graduation
          yearLog.push({ text: `🎓 Graduated ${stage.name}.`, type: 'school' });
          if (stage.id === 'high') {
            ed.degrees.push('High School Diploma');
            ed.inSchool = false; ed.stage = 'graduated_hs';
          }
        }
      } else if (ed.stage !== 'university' && roster(ch).length) {
        teamYear(state, yearLog);
      }
      // university auto-progress
      if (ed.stage === 'university') {
        if (ed.inSchool && (!ed.classes || !ed.classes.length || !classmatesOf(ch).length)) buildUniClass(state);
        teamYear(state, yearLog);
        ed._uniYears = (ed._uniYears || 0) + 1;
        if (ed._uniYears >= (ed._uniLength || 4)) {
          ed.degrees.push(ed._uniDegree || "Bachelor's Degree");
          E().applyEffect(state, { smarts: +6, happiness: +4 });
          yearLog.push({ text: `🎓 Graduated university with a ${ed._uniDegree || "Bachelor's Degree"}.`, type: 'school' });
          ed.inSchool = false; ed.stage = 'graduated_uni'; ed._uniYears = 0;
        }
      }
      loveYear(state, yearLog);
    },
    teams() { return TEAMS; },
    tryOut(state, id) {
      const ch = state.char, ed = ch.education;
      const team = TEAMS.find((t) => t.id === id);
      if (!team) return { ok: false, text: 'That team is gone.' };
      if (ch.age < 6 || ch.age > 22) return { ok: false, text: 'Wrong age for school teams.' };
      if (!ed.inSchool) return { ok: false, text: 'You are not in school.' };
      const mine = roster(ch);
      if (mine.some((t) => t.id === id)) return { ok: false, text: 'You are already on ' + team.name + '.' };
      if (mine.length >= 3) return { ok: false, text: 'Three teams is the max. Quit one first.' };
      const stat = Math.round(ch.stats[team.stat] || 0);
      const need = team.need || 'Athleticism';
      const score = stat + rng().int(-16, 14);
      if (score < 48) return { ok: false, text: team.emoji + ' Cut from ' + team.name + '. They wanted ' + need + ' (' + stat + ').' };
      const spot = { id: team.id, name: team.name, emoji: team.emoji, stat: team.stat, skill: 40, years: 0, captain: false, stats: {}, trained: {} };
      fillSport(spot, SPORT_STATS[team.id], clamp(Math.round(stat * 0.45), 20, 70));
      spot.skill = sportAvg(spot.stats);
      mine.push(spot);
      ed.team = mine[0];
      return { ok: true, text: team.emoji + ' You made ' + team.name + '. ' + (team.need || 'Athleticism') + ' ' + stat + '. (' + mine.length + '/3)' };
    },
    train(state, key, teamId) {
      const ch = state.char;
      const mine = roster(ch);
      const t = mine.find((x) => x.id === teamId) || mine[0];
      if (!t) return { ok: false, text: 'You are not on a team.' };
      ensureTeamStats(ch);
      const pack = SPORT_STATS[t.id] || [];
      if (!pack.some((row) => row[0] === key)) return { ok: false, text: 'That stat is not on this team.' };
      t.trained = t.trained || {};
      if (t.trained[key] === ch.age) return { ok: false, text: 'Already trained that this year.' };
      t.trained[key] = ch.age;
      t.stats[key] = clamp((t.stats[key] || 0) + rng().int(4, 9), 0, 100);
      t.skill = sportAvg(t.stats);
      E().applyEffect(state, { happiness: -1, health: 1 });
      const label = (pack.find((row) => row[0] === key) || [])[1] || key;
      return { ok: true, text: t.emoji + ' ' + label + ' is now ' + t.stats[key] + '.' };
    },
    practice(state) {
      return { ok: false, text: 'Tap a stat and train it.' };
    },
    leaveTeam(state, id) {
      const ed = state.char.education;
      const mine = roster(state.char);
      const i = id ? mine.findIndex((t) => t.id === id) : 0;
      if (i < 0 || !mine.length) return { ok: false, text: 'You are not on that team.' };
      const t = mine[i];
      mine.splice(i, 1);
      ed.team = mine[0] || null;
      return { ok: true, text: 'You quit ' + t.emoji + ' ' + t.name + '.' };
    },
    enrollUniversity(state, major) {
      const ch = state.char, ed = ch.education;
      if (ch.age < 18) return { ok: false, text: 'You must finish high school first.' };
      if (ed.inSchool && ed.stage === 'university') return { ok: false, text: 'You are already in university.' };
      if (!ed.degrees.includes('High School Diploma')) return { ok: false, text: 'You need a high school diploma.' };
      const cost = rng().int(8000, 40000);
      ed.stage = 'university'; ed.inSchool = true; ed.schoolType = 'University';
      ed.schoolName = (ch.city || ch.country || 'City') + ' University';
      ed._uniYears = 0; ed._uniLength = 4;
      ed._uniDegree = (major && major.degree) || "Bachelor's Degree";
      ed._uniField = (major && major.field) || 'General Studies';
      E().addMoney(state, -cost);
      retireClassmates(ch);
      const L = ch.love;
      if (L && L.crushId && !(ch.relationships || []).some((r) => r.id === L.crushId && r.alive)) L.crushId = null;
      buildUniClass(state);
      return { ok: true, text: `Enrolled in university (${ed._uniField}). Tuition: ${ch.currency}${fmt(cost)}/yr.` };
    },
    study(state) {
      const ch = state.char, ed = ch.education;
      if (!ed.inSchool) return { ok: false, text: 'You are not in school.' };
      ensureSchoolBars(ch);
      const g = rng().int(4, 8);
      const p = rng().int(3, 7);
      ed.grades = clamp(ed.grades + g, 0, 100);
      ed.effort = clamp(ed.effort + p, 0, 100);
      E().applyEffect(state, { smarts: rng().int(1, 3), happiness: -1 });
      return { ok: true, text: '📚 Grades ' + ed.grades + ' · Performance ' + ed.effort + '.' };
    },
    dropOut(state) {
      const ed = state.char.education;
      if (!ed.inSchool) return { ok: false, text: 'You are not in school.' };
      ed.inSchool = false; ed.dropout = true; ed.stage = 'dropout';
      E().applyEffect(state, { smarts: -3, happiness: +2 });
      return { ok: true, text: 'You dropped out of school.' };
    },
    syncSocial(state) { ensureSchoolWorld(state); return state.char.education; },
    crowdName(ch) { return crowdName(ch); },
    clubs() { return (data().clubs) || []; },
    classmates(ch, classId) { return classmatesOf(ch, classId); },
    friendOdds(state, id) { return friendChance(state, classmatesOf(state.char).find((r) => r.id === id)); },
    joinClub(state, id) { return joinClub(state, id); },
    leaveClub(state, id) { return leaveClub(state, id); },
    withKid(state, id, act) { return withKid(state, id, act); },
    acceptOffer(state, index) { return acceptOffer(state, index); },
    declineOffer(state, index) { return declineOffer(state, index); },
    catchUp(state) { return catchUpAll(state); }
  };

  // ---------------------------------------------------------------------
  //  CAREERS
  // ---------------------------------------------------------------------
  const careerSystem = {
    listOpenJobs(state) {
      const ch = state.char;
      const jobs = (data().careers || []).filter((j) => {
        if (ch.age < (j.minAge || 18)) return false;
        if (j.reqDegree && !ch.education.degrees.some((d) => d.includes(j.reqDegree))) return false;
        if (j.reqSmarts && ch.stats.smarts < j.reqSmarts) return false;
        if (j.reqLooks && ch.stats.looks < j.reqLooks) return false;
        if (j.reqHealth && ch.stats.health < j.reqHealth) return false;
        if (j.reqFlag && !(ch.flags && ch.flags[j.reqFlag])) return false;
        return true;
      });
      return rng().sample(jobs, Math.min(10, jobs.length)).map((j) => ({
        id: j.id, title: j.title, emoji: j.emoji || '💼', company: companyName(j), category: j.category,
        salary: jobSalary(j), reqDegree: j.reqDegree, _base: j
      }));
    },
    apply(state, jobOffer) {
      const ch = state.char;
      const base = jobOffer._base || (data().careers || []).find((c) => c.id === jobOffer.id);
      if (!base) return { ok: false, text: 'That job is no longer available.' };
      // interview success scales with smarts/looks vs requirement
      const need = (base.reqSmarts || 30);
      const score = ch.stats.smarts * 0.6 + ch.stats.looks * 0.2 + rng().int(0, 40);
      if (score < need) return { ok: false, text: `You interviewed for ${base.title} but didn't get an offer.` };
      ch.job = { id: base.id, title: base.title, emoji: base.emoji || '💼', company: jobOffer.company || companyName(base), category: base.category, salary: jobOffer.salary || jobSalary(base), level: 1, performance: rng().int(35, 60), years: 0 };
      ensureJobBars(ch);
      if (isSportJob(ch.job)) fillJobSport(ch.job, clamp(Math.round(ch.stats.health * 0.4 + 15), 20, 70));
      ch.salary = ch.job.salary;
      buildCrew(state);
      return { ok: true, text: `Hired as ${base.title} at ${ch.job.company} for ${ch.currency}${fmt(ch.job.salary)}/yr!` };
    },
    yearly(state) {
      const ch = state.char, j = ch.job;
      if (!j || ch.criminal.inPrison) return;
      ensureJobBars(ch);
      j.performance = clamp(j.performance + rng().int(-4, 2), 0, 100);
      if (j.extra && !isSportJob(j)) j.extra.value = clamp(j.extra.value + rng().int(-3, 2), 0, 100);
      if (j.sportStats) Object.keys(j.sportStats).forEach((k) => { j.sportStats[k] = clamp(j.sportStats[k] + rng().int(-2, 1), 0, 100); });
      buildCrew(state);
      coworkersOf(ch).forEach((c) => {
        if (c.salary) {
          c.salary = Math.round(c.salary * (1 + rng().int(-1, 3) / 100));
          c.rich = richFromPay(c.salary);
        }
        if (c.role === 'Boss') {
          const d = j.performance >= 70 ? rng().int(1, 3) : j.performance < 40 ? -rng().int(1, 4) : rng().int(-1, 1);
          c.rel = clamp(c.rel + d, 0, 100);
        }
      });
    },
    train(state, key) {
      const ch = state.char, j = ch.job;
      if (!j || !isSportJob(j)) return { ok: false, text: 'This job has no sport stats.' };
      fillJobSport(j, j.performance || 40);
      const pack = jobSportPack(j);
      if (!pack.some((row) => row[0] === key)) return { ok: false, text: 'Not a stat on this job.' };
      j.trained = j.trained || {};
      if (j.trained[key] === ch.age) return { ok: false, text: 'Already trained that this year.' };
      j.trained[key] = ch.age;
      j.sportStats[key] = clamp(j.sportStats[key] + rng().int(4, 9), 0, 100);
      j.performance = clamp(j.performance + 1, 0, 100);
      E().applyEffect(state, { happiness: -1, health: 1 });
      const label = (pack.find((row) => row[0] === key) || [])[1] || key;
      return { ok: true, text: (j.emoji || '🏅') + ' ' + label + ' is now ' + j.sportStats[key] + '.' };
    },
    workHarder(state) {
      const j = state.char.job;
      if (!j) return { ok: false, text: 'You are unemployed.' };
      ensureJobBars(state.char);
      j.performance = clamp(j.performance + rng().int(4, 9), 0, 100);
      if (j.extra && !isSportJob(j)) j.extra.value = clamp(j.extra.value + rng().int(2, 6), 0, 100);
      E().applyEffect(state, { happiness: -2, health: -1 });
      return { ok: true, text: 'Performance ' + j.performance + '.' };
    },
    askRaise(state) {
      const j = state.char.job;
      if (!j) return { ok: false, text: 'You are unemployed.' };
      if (j.performance > 60 && rng().chance(0.55 + j.performance / 300)) {
        const pct = rng().int(5, 18);
        j.salary = Math.round(j.salary * (1 + pct / 100)); state.char.salary = j.salary;
        return { ok: true, text: `Raise approved! +${pct}% → ${state.char.currency}${fmt(j.salary)}/yr.` };
      }
      E().applyEffect(state, { happiness: -3 });
      return { ok: false, text: 'Your raise request was denied.' };
    },
    promote(state) {
      const j = state.char.job;
      if (!j) return { ok: false, text: 'You are unemployed.' };
      if (j.performance >= 65 && rng().chance(0.4 + j.performance / 250)) {
        j.level += 1; j.salary = Math.round(j.salary * 1.25); j.performance = 50; state.char.salary = j.salary;
        j.title = j.title.replace(/^(Senior |Lead |Junior )/, '');
        const prefix = j.level >= 4 ? 'Director of ' : j.level >= 3 ? 'Lead ' : 'Senior ';
        j.title = prefix + j.title;
        return { ok: true, text: `Promoted to ${j.title}! Salary ${state.char.currency}${fmt(j.salary)}/yr.` };
      }
      return { ok: false, text: 'You were passed over for promotion.' };
    },
    quit(state) {
      if (!state.char.job) return { ok: false, text: 'You are unemployed.' };
      const t = state.char.job.title;
      retireCrew(state.char);
      state.char.job = null; state.char.salary = 0;
      return { ok: true, text: `You quit your job as ${t}.` };
    },
    crew(state) { return buildCrew(state); },
    ensureFace: ensureFace,
    richWord: richWord
  };
  function faceFor(groupId) {
    const g = groupId || 'regular';
    let looks = rng().int(28, 78);
    let smarts = rng().int(28, 78);
    let rich = rng().int(12, 78);
    if (g === 'queen' || g === 'popular') { looks = rng().int(70, 98); rich = rng().int(48, 96); }
    else if (g === 'brain') { smarts = rng().int(74, 99); looks = rng().int(22, 68); }
    else if (g === 'jock') { looks = rng().int(48, 90); smarts = rng().int(24, 66); }
    else if (g === 'quiet') { looks = rng().int(18, 60); smarts = rng().int(42, 86); rich = rng().int(8, 55); }
    else if (g === 'bully') { looks = rng().int(22, 68); smarts = rng().int(16, 52); rich = rng().int(8, 48); }
    return { looks: looks, smarts: smarts, rich: rich };
  }
  function richWord(n) {
    n = n || 0;
    if (n < 20) return 'Broke';
    if (n < 40) return 'Getting by';
    if (n < 60) return 'Comfortable';
    if (n < 80) return 'Rich';
    return 'Loaded';
  }
  function richFromPay(salary) {
    return clamp(Math.round(Math.log(Math.max(1000, salary)) / Math.log(10) * 22 - 48), 4, 99);
  }
  function ensureFace(r) {
    if (!r) return r;
    const tracked = r.type === 'classmate' || r.type === 'coworker' || r.type === 'partner' || r.type === 'ex' || r.group || r.role;
    if (!tracked) return r;
    if (r.looks == null || r.smarts == null || r.rich == null) {
      const face = faceFor(r.group || (r.role === 'Boss' ? 'popular' : 'regular'));
      if (r.looks == null) r.looks = face.looks;
      if (r.smarts == null) r.smarts = face.smarts;
      if (r.rich == null) r.rich = r.salary ? richFromPay(r.salary) : face.rich;
    }
    return r;
  }
  function coworkersOf(ch) {
    const j = ch.job;
    if (!j) return [];
    const tag = (j.company || '') + '|' + (j.id || '');
    return (ch.relationships || []).filter((r) => r.alive && r.type === 'coworker' && r.crew === tag);
  }
  function retireCrew(ch) {
    ch.relationships = (ch.relationships || []).filter((r) => {
      if (r.type !== 'coworker') return true;
      if ((r.rel || 0) >= 55) { r.type = 'friend'; return true; }
      return false;
    });
    ch.jobCrew = '';
  }
  function buildCrew(state) {
    const ch = state.char, j = ch.job;
    if (!j) return [];
    const tag = (j.company || '') + '|' + (j.id || '');
    const have = coworkersOf(ch);
    if (have.length) { ch.jobCrew = tag; have.forEach(ensureFace); return have; }
    retireCrew(ch);
    const used = new Set((ch.relationships || []).map((r) => r.name));
    const roles = [
      { role: 'Boss', boss: true },
      { role: 'Coworker' },
      { role: 'Coworker' },
      { role: 'Coworker' },
      { role: 'New hire' }
    ];
    roles.forEach((role) => {
      const who = personName(ch, used);
      const face = faceFor(role.boss ? 'popular' : 'regular');
      if (role.boss) { face.smarts = rng().int(58, 94); face.rich = rng().int(62, 96); }
      const pay = Math.round((j.salary || 20000) * (role.boss ? (1.35 + rng().f() * 0.85) : (0.55 + rng().f() * 0.75)));
      E().addRelationship(ch, {
        type: 'coworker', name: who.name, sex: who.sex,
        age: clamp(ch.age + rng().int(role.boss ? 6 : -4, role.boss ? 20 : 14), 16, 68),
        rel: rng().int(role.boss ? 22 : 18, role.boss ? 52 : 62),
        looks: face.looks, smarts: face.smarts, rich: richFromPay(Math.max(1000, pay)),
        salary: Math.max(1000, pay), role: role.role, crew: tag, emoji: role.boss ? '🧑‍💼' : '💼'
      });
    });
    ch.jobCrew = tag;
    return coworkersOf(ch);
  }
  function jobSalary(j) {
    const lo = j.salaryMin || 20000, hi = j.salaryMax || lo * 1.6;
    return Math.round(rng().int(lo, hi) / 500) * 500;
  }
  function companyName(j) {
    const cos = (data().companies && data().companies.length) ? data().companies : ['Globex', 'Initech', 'Acme', 'Hooli', 'Vandelay', 'Stark Inc', 'Wayne Co', 'Soylent', 'Umbrella'];
    return rng().pick(cos) + (j.companySuffix || '');
  }

  // ---------------------------------------------------------------------
  //  CRIME / PRISON
  // ---------------------------------------------------------------------
  const crimeSystem = {
    listCrimes(state) {
      return (data().crimes || []).filter((c) => state.char.age >= (c.minAge || 12) && (!c.cond || E().meetsCond(state, c.cond)));
    },
    commit(state, crime) {
      const ch = state.char;
      const base = (data().crimes || []).find((c) => c.id === crime.id) || crime;
      const skill = (ch.stats.smarts * 0.4 + ch.power.crime.respect * 0.3 + rng().int(0, 50));
      const success = skill > (base.difficulty || 40);
      if (success) {
        const loot = rng().int(base.lootMin || 50, base.lootMax || 500);
        E().applyEffect(state, { money: loot, karma: base.karma != null ? base.karma : -6, notoriety: base.noto || 3, happiness: +2 });
        return { ok: true, success: true, text: `${base.name}: success! You got away with ${ch.currency}${fmt(loot)}.` };
      } else {
        // caught?
        if (rng().chance(base.catchChance || 0.45)) {
          const yrs = rng().int(base.minSentence || 1, base.maxSentence || 5);
          E().sentence(state, yrs, base.name);
          return { ok: true, success: false, jailed: true, text: `${base.name}: caught! Sentenced to ${yrs} years.` };
        }
        E().applyEffect(state, { karma: -3, happiness: -4 });
        return { ok: true, success: false, jailed: false, text: `${base.name} failed, but you escaped.` };
      }
    },
    prisonYear(state, yearLog) {
      const ch = state.char;
      // small chance of parole, riot, or extended sentence
      const r = rng().f();
      if (r < 0.06) { ch.criminal.sentence = Math.max(ch.criminal.served, ch.criminal.sentence - 1); yearLog.push({ text: 'Good behavior shaved a year off your sentence.', type: 'crime' }); }
      else if (r < 0.12) { E().applyEffect(state, { health: -10, notoriety: +4 }); yearLog.push({ text: 'A prison riot broke out. You got hurt.', type: 'crime' }); }
    },
    escape(state) {
      const ch = state.char;
      if (!ch.criminal.inPrison) return { ok: false, text: 'You are not in prison.' };
      if (rng().chance(0.25 + ch.stats.smarts / 400)) {
        ch.criminal.inPrison = false; ch.criminal.escapes += 1; ch.criminal.notoriety = clamp(ch.criminal.notoriety + 15, 0, 100);
        return { ok: true, text: 'You escaped from prison! You are now a fugitive.' };
      }
      ch.criminal.sentence += rng().int(1, 4);
      E().applyEffect(state, { health: -8 });
      return { ok: false, text: 'Your escape failed. Years were added to your sentence.' };
    }
  };

  // ---------------------------------------------------------------------
  //  RELATIONSHIPS
  // ---------------------------------------------------------------------
  const loveSystem = {
    findDate(state) {
      const ch = state.char;
      if (ch.age < 14) return { ok: false, text: 'You are too young to date.' };
      if (E().partner(ch)) return { ok: false, text: 'You are already in a relationship. Break up first.' };
      const prefs = (ch.attractedTo && ch.attractedTo.length) ? ch.attractedTo : ['male', 'female'];
      const sx = rng().pick(prefs);
      const nm = (data().names && (data().names[ch.country] || data().names.default)) || { male: ['Alex'], female: ['Sam'], last: ['Lee'] };
      const first = rng().pick(sx === 'female' ? nm.female : nm.male);
      const cand = { id: '_cand', name: first + ' ' + rng().pick(nm.last), sex: sx, age: clamp(ch.age + rng().int(-4, 4), 16, 90), looks: rng().int(20, 95), rel: rng().int(20, 60) };
      return { ok: true, candidate: cand, text: `You met ${cand.name} (${cand.age}).` };
    },
    meetPerson(state) {
      const ch = state.char;
      const sx = rng().chance(0.5) ? 'male' : 'female';
      const nm = (data().names && (data().names[ch.country] || data().names.default)) || { male: ['Alex'], female: ['Sam'], last: ['Lee'] };
      const first = rng().pick(sx === 'female' ? nm.female : nm.male);
      const friend = E().addRelationship(ch, { type: 'friend', name: first + ' ' + rng().pick(nm.last), sex: sx, age: clamp(ch.age + rng().int(-6, 6), 1, 95), rel: rng().int(30, 65), met: ch.age });
      E().applyEffect(state, { happiness: 3 });
      return { ok: true, text: `You met ${friend.name} and made a new friend.`, friend };
    },
    breakUp(state, relId) {
      const ch = state.char;
      const r = (relId && ch.relationships.find((x) => x.id === relId)) || E().partner(ch);
      if (!r || !['partner', 'spouse', 'fiance'].includes(r.type)) return { ok: false, text: 'You have no partner to break up with.' };
      if (r.type === 'spouse') {
        const split = Math.round(Math.max(0, ch.money) * 0.4);
        E().addMoney(state, -split);
        r.type = 'ex'; r.rel = clamp(r.rel - 40, 0, 100);
        E().applyEffect(state, { happiness: -12 });
        return { ok: true, text: `You divorced ${r.name}. The settlement cost you ${ch.currency}${fmt(split)}.` };
      }
      r.type = 'ex'; r.rel = clamp(r.rel - 25, 0, 100);
      E().applyEffect(state, { happiness: -6 });
      return { ok: true, text: `You broke up with ${r.name}.` };
    },
    cheat(state) {
      const ch = state.char;
      const p = E().partner(ch);
      if (!p) return { ok: false, text: 'You have no partner to cheat on.' };
      const caught = rng().chance(Math.max(0.12, 0.5 - ch.stats.smarts / 400));
      if (caught) {
        E().changeRel(ch, p, -rng().int(30, 60));
        E().applyEffect(state, { happiness: -10, karma: -8 });
        if (rng().chance(0.5)) { p.type = 'ex'; return { ok: true, caught: true, text: `You cheated on ${p.name} — and got caught. They left you.` }; }
        return { ok: true, caught: true, text: `You cheated on ${p.name} and got caught. The relationship is badly damaged.` };
      }
      ch.flags.cheater = (ch.flags.cheater || 0) + 1;
      E().applyEffect(state, { happiness: 4, karma: -6 });
      return { ok: true, caught: false, text: `You cheated on ${p.name}. Nobody found out... this time.` };
    },
    askOut(state, cand) {
      const ch = state.char;
      const chance = 0.3 + ch.stats.looks / 250 + (cand.looks < ch.stats.looks ? 0.15 : -0.05);
      if (rng().chance(chance)) {
        const p = E().addRelationship(ch, { type: 'partner', name: cand.name, sex: cand.sex, age: cand.age, rel: rng().int(45, 70), met: ch.age });
        return { ok: true, text: `${cand.name} said yes! You're now dating.`, rel: p };
      }
      E().applyEffect(state, { happiness: -4 });
      return { ok: false, text: `${cand.name} turned you down.` };
    },
    interact(state, relId, kind) {
      const ch = state.char;
      const r = ch.relationships.find((x) => x.id === relId);
      if (!r || !r.alive) return { ok: false, text: 'They are not available.' };
      const moves = {
        compliment: { d: rng().int(3, 8), t: `You complimented ${r.name}.` },
        gift: { d: rng().int(5, 14), money: -rng().int(20, 400), t: `You gave ${r.name} a gift.` },
        argue: { d: -rng().int(6, 15), t: `You argued with ${r.name}.` },
        spendTime: { d: rng().int(4, 10), happy: +3, t: `You spent quality time with ${r.name}.` },
        insult: { d: -rng().int(10, 22), t: `You insulted ${r.name}.` }
      };
      const m = moves[kind] || moves.compliment;
      E().changeRel(ch, r, m.d);
      if (m.money) E().addMoney(state, m.money);
      if (m.happy) E().applyEffect(state, { happiness: m.happy });
      return { ok: true, text: m.t + ` (${m.d >= 0 ? '+' : ''}${m.d} relationship)` };
    },
    propose(state, relId) {
      const ch = state.char;
      const r = ch.relationships.find((x) => x.id === relId) || E().partner(ch);
      if (!r) return { ok: false, text: 'You have no partner.' };
      if (r.rel < 55) return { ok: false, text: `${r.name} said no. Build the relationship more.` };
      const cost = rng().int(2000, 30000);
      if (ch.money < cost) return { ok: false, text: `You can't afford a ring (${ch.currency}${fmt(cost)}).` };
      E().addMoney(state, -cost);
      r.type = 'spouse'; r.rel = clamp(r.rel + 10, 0, 100); r.married = ch.age;
      E().applyEffect(state, { happiness: +12 });
      return { ok: true, text: `${r.name} said YES! You're married. 💍` };
    },
    haveChild(state) {
      const ch = state.char;
      const p = E().partner(ch);
      if (ch.age < 16) return { ok: false, text: 'You are too young.' };
      if (!p) return { ok: false, text: 'You need a partner to have a child the normal way.' };
      const sx = rng().chance(0.5) ? 'male' : 'female';
      const nm = (data().names && (data().names[ch.country] || data().names.default)) || { male: ['Alex'], female: ['Sam'] };
      const first = rng().pick(sx === 'female' ? nm.female : nm.male);
      const kid = E().addRelationship(ch, { type: 'child', name: first + ' ' + ch.last, sex: sx, age: 0, rel: rng().int(70, 95), met: ch.age });
      E().applyEffect(state, { happiness: +10 });
      return { ok: true, text: `You had a baby, ${kid.name}! 👶`, child: kid };
    }
  };

  const DATE_APPS = [
    { id: 'spark', name: 'Spark', emoji: '🔥', min: 16, cost: 0, stat: 'looks', blurb: 'Faces first.' },
    { id: 'study', name: 'StudyDate', emoji: '📚', min: 16, cost: 0, stat: 'smarts', blurb: 'Brains first.' },
    { id: 'lush', name: 'Lush', emoji: '💸', min: 18, cost: 25, stat: 'looks', blurb: 'Pays to play.' },
    { id: 'kindred', name: 'Kindred', emoji: '🤝', min: 18, cost: 0, stat: 'karma', blurb: 'Kind people.' },
    { id: 'night', name: 'AfterDark', emoji: '🌙', min: 18, cost: 15, stat: 'looks', blurb: 'No strings.' }
  ];
  const APP_BIOS = {
    spark: ['Likes dogs and bad movies.', 'Will cancel plans to stay in.', 'Looking for someone who texts back.', 'Posts too many food pictures.'],
    study: ['Will trade notes for coffee.', 'Up late for no good reason.', 'Knows every quiet corner.', 'Has a favorite library table.'],
    lush: ['Has a favorite restaurant and a worse one.', 'Travels when the money hits.', 'Judges shoes. Sorry.', 'Always knows a place.'],
    kindred: ['Volunteers on weekends.', 'Remembers the small stuff.', 'Slow replies, real ones.', 'Brings soup when you are sick.'],
    night: ['Not looking for a label.', 'Out if the music is good.', 'Gone by morning.', 'Does not do breakfast.']
  };

  function sexWord(sex) {
    if (sex === 'female') return 'Female';
    if (sex === 'male') return 'Male';
    return '';
  }
  function loveBag(ch) {
    if (!ch.love) ch.love = {};
    return ch.love;
  }
  function attractionOf(sex) {
    const roll = rng().f();
    if (roll < 0.08) return [sex];
    if (roll < 0.18) return ['male', 'female'];
    return [sex === 'female' ? 'male' : 'female'];
  }
  function theirType(kid) {
    if (kid.into && kid.into.length) return kid.into;
    const n = String(kid.id || kid.name || 'x').split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    const sex = kid.sex === 'female' ? 'female' : 'male';
    const roll = n % 100;
    if (roll < 8) kid.into = [sex];
    else if (roll < 18) kid.into = ['male', 'female'];
    else kid.into = [sex === 'female' ? 'male' : 'female'];
    return kid.into;
  }
  function findLove(ch, id) {
    return (ch.relationships || []).find((r) => r.id === id && r.alive) || null;
  }
  function crushOf(ch) {
    const id = ch.love && ch.love.crushId;
    return id ? findLove(ch, id) : null;
  }
  function inSchoolNow(ch) {
    return !!(ch.education && ch.education.inSchool && !ch.education.dropout);
  }
  function buildUniClass(state) {
    const ch = state.char, ed = ch.education;
    const used = new Set((ch.relationships || []).map((r) => r.name));
    const room = { id: 'uni-' + (ed._uniField || 'gen'), name: (ed._uniField || 'Seminar') + ' seminar', mine: true };
    ed.classes = [room];
    ed.classKey = 'university|' + room.id;
    if (!ed.schoolName) ed.schoolName = (ch.city || 'City') + ' University';
    for (let n = 0; n < 8; n++) {
      const group = pickGroup(false);
      const who = personName(ch, used);
      const pop = rng().int(group.pop[0], group.pop[1]);
      const face = faceFor(group.id);
      E().addRelationship(ch, {
        type: 'classmate', name: who.name, sex: who.sex, age: clamp(ch.age + rng().int(-2, 4), 18, 40),
        rel: rng().int(8, 36), classId: room.id, group: group.id, glabel: group.label, emoji: group.emoji,
        pop: pop, likes: rng().pick(['smarts', 'looks', 'health', 'karma']), friend: false, into: attractionOf(who.sex),
        looks: face.looks, smarts: face.smarts, rich: face.rich
      });
    }
  }
  function crushOn(state, id) {
    const ch = state.char;
    if (!inSchoolNow(ch)) return { ok: false, text: 'You can only have a crush while you are in school.' };
    const kid = classmatesOf(ch).find((r) => r.id === id);
    if (!kid) return { ok: false, text: 'They are not in your school.' };
    const L = loveBag(ch);
    if (L.crushId === id) return { ok: false, text: kid.name + ' is already your crush.' };
    const prev = crushOf(ch);
    L.crushId = id;
    L.crushAge = ch.age;
    E().applyEffect(state, { happiness: 2 });
    const tail = prev && prev.id !== id ? ' You stopped crushing on ' + prev.name + '.' : '';
    return { ok: true, text: '💘 ' + kid.name + ' (' + sexWord(kid.sex) + ') is your crush.' + tail };
  }
  function dropCrush(state) {
    const ch = state.char;
    const L = loveBag(ch);
    const kid = crushOf(ch);
    if (!L.crushId) return { ok: false, text: 'You do not have a crush.' };
    L.crushId = null;
    return { ok: true, text: 'You let the crush on ' + (kid ? kid.name : 'them') + ' go.' };
  }
  function confess(state, id) {
    const ch = state.char, ed = ch.education;
    if (!inSchoolNow(ch)) return { ok: false, text: 'You are not in school.' };
    const L = loveBag(ch);
    const kid = classmatesOf(ch).find((r) => r.id === id);
    if (!kid) return { ok: false, text: 'They are not in your school.' };
    if (L.crushId !== id) return { ok: false, text: 'Make them your crush first.' };
    if (kid.type === 'partner' || L.datingId === id) return { ok: false, text: 'You are already with ' + kid.name + '.' };
    if (E().partner(ch)) return { ok: false, text: 'Break up first. ' + kid.name + ' can tell you are taken.' };
    if (L.datingId && L.datingId !== id) return { ok: false, text: 'You are already going with someone. End that first.' };
    if (L.confessAge === ch.age) return { ok: false, text: 'You already confessed this year.' };
    L.confessAge = ch.age;
    const into = theirType(kid);
    if (into.indexOf(ch.sex === 'female' ? 'female' : 'male') < 0) {
      kid.rel = clamp(kid.rel - 4, 0, 100);
      E().applyEffect(state, { happiness: -5 });
      return { ok: false, text: kid.name + ' is not into ' + sexWord(ch.sex).toLowerCase() + 's.' };
    }
    let p = 0.2 + (kid.rel || 0) / 220 + (ch.stats.looks || 0) / 280;
    if (kid.friend) p += 0.12;
    if ((ed.popularity || 0) >= 60) p += 0.1;
    if (ch.age < 11) p += 0.08;
    if ((L.crushAge || ch.age) <= ch.age - 2) p += 0.08;
    p = clamp(p, 0.06, 0.84);
    if (!rng().chance(p)) {
      kid.rel = clamp(kid.rel - 6, 0, 100);
      E().applyEffect(state, { happiness: -4 });
      if ((ed.popularity || 0) < 42 && rng().chance(0.4)) {
        ed.popularity = clamp((ed.popularity || 0) - 4, 0, 100);
        return { ok: false, text: '😳 ' + kid.name + ' said no. The class heard.' };
      }
      return { ok: false, text: '😳 ' + kid.name + ' said no.' };
    }
    kid.rel = clamp(kid.rel + 18, 0, 100);
    kid.friend = true;
    if (ch.age >= 14) {
      kid.type = 'partner';
      kid.met = kid.met || ch.age;
      L.datingId = null;
      E().applyEffect(state, { happiness: 10 });
      return { ok: true, text: '💕 ' + kid.name + ' (' + sexWord(kid.sex) + ') said yes. You are dating.' };
    }
    L.datingId = kid.id;
    E().applyEffect(state, { happiness: 8 });
    return { ok: true, text: '💕 ' + kid.name + ' (' + sexWord(kid.sex) + ') likes you back. You are going together.' };
  }
  function splitSchool(state) {
    const ch = state.char;
    const L = loveBag(ch);
    const kid = L.datingId ? findLove(ch, L.datingId) : null;
    if (!kid) return { ok: false, text: 'You are not going with anyone at school.' };
    L.datingId = null;
    if (L.crushId === kid.id) L.crushId = null;
    kid.rel = clamp(kid.rel - 12, 0, 100);
    E().applyEffect(state, { happiness: -4 });
    return { ok: true, text: 'You stopped going with ' + kid.name + '.' };
  }
  function dance(state, mode) {
    const ch = state.char, ed = ch.education;
    if (!inSchoolNow(ch)) return { ok: false, text: 'There is no school dance.' };
    if (ch.age < 12) return { ok: false, text: 'The dance is for older grades.' };
    const L = loveBag(ch);
    if (L.danceAge === ch.age) return { ok: false, text: 'The dance already happened this year.' };
    if (mode !== 'skip' && mode !== 'alone' && !crushOf(ch)) return { ok: false, text: 'Pick a crush before you ask someone.' };
    L.danceAge = ch.age;
    if (mode === 'skip') {
      E().applyEffect(state, { happiness: -2 });
      return { ok: true, text: '💃 You skipped the dance.' };
    }
    if (mode === 'alone') {
      ed.popularity = clamp((ed.popularity || 0) - 1, 0, 100);
      E().applyEffect(state, { happiness: 1 });
      return { ok: true, text: '💃 You went alone. The punch was fine.' };
    }
    const kid = crushOf(ch);
    let p = 0.28 + (kid.rel || 0) / 200 + (ch.stats.looks || 0) / 300;
    if (kid.friend || L.datingId === kid.id || kid.type === 'partner') p += 0.25;
    if (!rng().chance(clamp(p, 0.08, 0.9))) {
      E().applyEffect(state, { happiness: -5 });
      return { ok: false, text: '💃 ' + kid.name + ' already has plans. You went home.' };
    }
    kid.rel = clamp(kid.rel + rng().int(6, 12), 0, 100);
    ed.popularity = clamp((ed.popularity || 0) + 3, 0, 100);
    E().applyEffect(state, { happiness: 8 });
    return { ok: true, text: '💃 You and ' + kid.name + ' (' + sexWord(kid.sex) + ') danced.' };
  }
  function matchChance(ch, card, app) {
    const mine = app.stat === 'karma' ? ((ch.stats.karma || 0) + 100) / 2 : (ch.stats[app.stat] || 50);
    const theirs = app.stat === 'karma' ? ((card.karma || 0) + 100) / 2 : (card[app.stat] || 50);
    let p = 0.22 + mine / 260 + (mine + 8 >= theirs ? 0.16 : -0.06);
    if (app.id === 'night') p += 0.12;
    if (app.id === 'kindred') p -= 0.04;
    return clamp(p, 0.08, 0.82);
  }
  function pullProfile(state, appId) {
    const ch = state.char;
    const app = DATE_APPS.find((a) => a.id === appId);
    if (!app) return { ok: false, text: 'That app is gone.' };
    if (ch.age < app.min) return { ok: false, text: app.name + ' is for age ' + app.min + '+.' };
    const L = loveBag(ch);
    L.apps = L.apps || {};
    if (L.card && L.card.app === app.id) return { ok: true, card: L.card, text: 'Still on your screen.' };
    if (L.apps[app.id] === ch.age) return { ok: false, text: 'You already used ' + app.name + ' this year.' };
    if (ch.money < app.cost) return { ok: false, text: app.name + ' costs ' + ch.currency + app.cost + '.' };
    if (app.cost) E().addMoney(state, -app.cost);
    L.apps[app.id] = ch.age;
    const prefs = (ch.attractedTo && ch.attractedTo.length) ? ch.attractedTo : ['male', 'female'];
    const sx = rng().pick(prefs);
    const nm = (data().names && (data().names[ch.country] || data().names.default)) || { male: ['Alex'], female: ['Sam'], last: ['Lee'] };
    const first = rng().pick(sx === 'female' ? nm.female : nm.male);
    const card = {
      app: app.id,
      name: first + ' ' + rng().pick(nm.last),
      sex: sx,
      age: clamp(ch.age + rng().int(-3, 6), app.min, 90),
      looks: rng().int(25, 96),
      smarts: rng().int(25, 96),
      karma: rng().int(-20, 40),
      bio: rng().pick(APP_BIOS[app.id] || APP_BIOS.spark)
    };
    L.card = card;
    return { ok: true, card: card, text: app.emoji + ' ' + card.name + ' is on ' + app.name + '.' };
  }
  function likeCard(state) {
    const ch = state.char;
    const L = loveBag(ch);
    const card = L.card;
    if (!card) return { ok: false, text: 'Nobody is on screen.' };
    if (card.liked) return { ok: true, matched: !!card.matched, card: card.matched ? card : null, hooked: card.hooked, taken: card.taken, text: card.likedText || ('You already liked ' + card.name + '.') };
    const app = DATE_APPS.find((a) => a.id === card.app) || DATE_APPS[0];
    card.liked = true;
    if (!rng().chance(matchChance(ch, card, app))) {
      card.matched = false;
      card.likedText = card.name + ' did not match.';
      L.card = null;
      E().applyEffect(state, { happiness: -1 });
      return { ok: false, matched: false, text: card.likedText };
    }
    if (app.id === 'night') {
      const p = E().partner(ch);
      if (p && rng().chance(0.45)) {
        E().changeRel(ch, p, -rng().int(12, 24));
        E().applyEffect(state, { karma: -6, happiness: -6 });
        return { ok: true, matched: true, text: '🌙 ' + card.name + ' was a secret until ' + p.name + ' found out.' };
      }
      E().applyEffect(state, { happiness: 5, karma: -4 });
      return { ok: true, matched: true, hooked: true, text: '🌙 You met ' + card.name + ' (' + sexWord(card.sex) + '). No strings.' };
    }
    if (E().partner(ch)) return { ok: true, matched: true, taken: true, text: card.name + ' matched, then saw you were taken.' };
    card.matched = true;
    card.likedText = '💚 ' + card.name + ' (' + sexWord(card.sex) + ') matched.';
    L.card = card;
    return { ok: true, matched: true, card: card, text: card.likedText };
  }
  function passCard(state) {
    const L = loveBag(state.char);
    const name = L.card ? L.card.name : '';
    L.card = null;
    return { ok: true, text: name ? 'You passed on ' + name + '.' : 'Passed.' };
  }
  function dateNight(state) {
    const ch = state.char;
    const L = loveBag(ch);
    const p = E().partner(ch) || (L.datingId ? findLove(ch, L.datingId) : null);
    if (!p) return { ok: false, text: 'You have nobody to take out.' };
    if (L.dateAge === ch.age) return { ok: false, text: 'You already went out together this year.' };
    const young = ch.age < 18;
    const cost = young ? rng().int(8, 24) : rng().int(30, 120);
    if (ch.money < cost) return { ok: false, text: 'A date costs about ' + ch.currency + fmt(cost) + '.' };
    L.dateAge = ch.age;
    E().addMoney(state, -cost);
    const spot = rng().pick(young ? ['the mall', 'a movie', 'ice cream', 'the arcade'] : ['dinner', 'a show', 'a long walk', 'somewhere quiet']);
    if (rng().chance(0.15)) {
      p.rel = clamp(p.rel - rng().int(4, 10), 0, 100);
      E().applyEffect(state, { happiness: -3 });
      return { ok: true, text: '💔 ' + spot + ' went badly with ' + p.name + '.' };
    }
    p.rel = clamp(p.rel + rng().int(4, 10), 0, 100);
    E().applyEffect(state, { happiness: young ? 4 : 6 });
    return { ok: true, text: '💞 ' + spot + ' with ' + p.name + '. ' + ch.currency + fmt(cost) + '.' };
  }
  function softLaunch(state) {
    const ch = state.char;
    const L = loveBag(ch);
    const p = E().partner(ch);
    if (!p) return { ok: false, text: 'You are not dating anyone.' };
    if (L.postAge === ch.age) return { ok: false, text: 'You already posted about them this year.' };
    L.postAge = ch.age;
    if (rng().chance(0.55)) {
      p.rel = clamp(p.rel + 6, 0, 100);
      E().applyEffect(state, { happiness: 3, looks: 1 });
      return { ok: true, text: '📸 You posted ' + p.name + '. They liked it.' };
    }
    p.rel = clamp(p.rel - 8, 0, 100);
    E().applyEffect(state, { happiness: -3 });
    return { ok: true, text: '📸 You posted ' + p.name + '. They were not ready.' };
  }
  function loveYear(state, yearLog) {
    const ch = state.char;
    if (!ch || !ch.alive) return;
    const L = ch.love;
    if (!L) return;
    const school = inSchoolNow(ch);
    if (!school) {
      if (L.crushId) {
        yearLog.push({ text: '💘 School is over. The crush fades.', type: 'love' });
        L.crushId = null;
      }
      if (L.datingId) {
        const kid = findLove(ch, L.datingId);
        L.datingId = null;
        if (kid) kid.rel = clamp(kid.rel - 6, 0, 100);
        yearLog.push({ text: '💔 School ended, and so did going together' + (kid ? ' with ' + kid.name : '') + '.', type: 'love' });
      }
    } else if (L.crushId) {
      const kid = classmatesOf(ch).find((r) => r.id === L.crushId) || findLove(ch, L.crushId);
      if (!kid) {
        yearLog.push({ text: '💘 Your crush is not around anymore.', type: 'love' });
        L.crushId = null;
      } else if (kid.type !== 'partner' && L.datingId !== kid.id && rng().chance(0.16)) {
        if (rng().chance(0.45)) {
          yearLog.push({ text: '💔 ' + kid.name + ' is going with someone else.', type: 'love' });
          L.crushId = null;
          ch.stats.happiness = clamp(ch.stats.happiness - 6, 0, 100);
        } else {
          kid.rel = clamp(kid.rel + 2, 0, 100);
          yearLog.push({ text: '💘 ' + kid.name + ' (' + sexWord(kid.sex) + ') caught you looking.', type: 'love' });
        }
      }
    }
    if (L.datingId && school) {
      const kid = findLove(ch, L.datingId);
      if (!kid) L.datingId = null;
    }
    const ex = (ch.relationships || []).find((r) => r.alive && r.type === 'ex');
    if (ex && rng().chance(0.12)) {
      if (rng().chance(0.5)) {
        ex.rel = clamp(ex.rel + 3, 0, 100);
        yearLog.push({ text: '📱 ' + ex.name + ' texted. It was almost nice.', type: 'love' });
      } else {
        ch.stats.happiness = clamp(ch.stats.happiness - 2, 0, 100);
        yearLog.push({ text: '📱 ' + ex.name + ' texted something you did not need.', type: 'love' });
      }
    }
  }
  loveSystem.apps = () => DATE_APPS;
  loveSystem.crushOn = crushOn;
  loveSystem.dropCrush = dropCrush;
  loveSystem.confess = confess;
  loveSystem.splitSchool = splitSchool;
  loveSystem.dance = dance;
  loveSystem.pullProfile = pullProfile;
  loveSystem.likeCard = likeCard;
  loveSystem.passCard = passCard;
  loveSystem.dateNight = dateNight;
  loveSystem.softLaunch = softLaunch;
  loveSystem.yearly = loveYear;
  loveSystem.crushOf = crushOf;
  loveSystem.sexWord = sexWord;

  // ---------------------------------------------------------------------
  //  ASSETS + CASINO
  // ---------------------------------------------------------------------
  const assetSystem = {
    listForSale(state, kind) {
      const pool = (data().assets || []).filter((a) => a.kind === kind && state.char.age >= (a.minAge || 16));
      return rng().sample(pool, Math.min(6, pool.length)).map((a) => ({ ...a, price: Math.round(a.price * (0.9 + rng().f() * 0.3)) }));
    },
    buy(state, item) {
      const ch = state.char;
      if (ch.money < item.price) return { ok: false, text: `You can't afford ${item.name} (${ch.currency}${fmt(item.price)}).` };
      E().addMoney(state, -item.price);
      E().addAsset(state, { kind: item.kind, name: item.name, value: item.price, baseValue: item.price });
      E().applyEffect(state, { happiness: +Math.min(12, 3 + item.price / 50000) });
      return { ok: true, text: `You bought ${item.name} for ${ch.currency}${fmt(item.price)}.` };
    },
    sell(state, assetId) {
      const ch = state.char;
      const i = ch.assets.findIndex((a) => a.id === assetId);
      if (i < 0) return { ok: false, text: 'Asset not found.' };
      const a = ch.assets[i];
      E().addMoney(state, a.value);
      ch.assets.splice(i, 1);
      return { ok: true, text: `Sold ${a.name} for ${ch.currency}${fmt(a.value)}.` };
    }
  };
  const casinoSystem = {
    play(state, game, bet) {
      const ch = state.char;
      bet = Math.max(1, Math.round(bet));
      if (ch.money < bet) return { ok: false, text: "You don't have enough to bet that." };
      const odds = { slots: { p: 0.32, mul: 2.6 }, blackjack: { p: 0.47, mul: 2 }, roulette: { p: 0.45, mul: 2.1 }, horses: { p: 0.28, mul: 4 } };
      const g = odds[game] || odds.slots;
      if (rng().chance(g.p)) {
        const win = Math.round(bet * g.mul) - bet;
        E().addMoney(state, win);
        E().applyEffect(state, { happiness: +5 });
        return { ok: true, won: true, text: `${game}: you WON ${ch.currency}${fmt(win)}!` };
      }
      E().addMoney(state, -bet);
      E().applyEffect(state, { happiness: -4 });
      return { ok: true, won: false, text: `${game}: you lost ${ch.currency}${fmt(bet)}.` };
    }
  };

  // ---------------------------------------------------------------------
  //  ACTIVITIES (Mind & Body, Doctor, etc.)
  // ---------------------------------------------------------------------
  const activitySystem = {
    list(state) {
      return (data().activities || []).filter((a) => state.char.age >= (a.minAge || 0) && (!a.cond || E().meetsCond(state, a.cond)));
    },
    doActivity(state, act) {
      const base = (data().activities || []).find((a) => a.id === act.id) || act;
      const ch = state.char;
      if (base.cost && ch.money < base.cost) return { ok: false, text: `You can't afford ${base.name}.` };
      if (base.cost) E().addMoney(state, -base.cost);
      let eff = base.eff || {};
      if (base.outcomes) { const o = rng().weighted(base.outcomes, (x) => x.w || 1); eff = o.eff || {}; return finishActivity(state, base, eff, o.text); }
      return finishActivity(state, base, eff, base.resultText);
    }
  };
  function finishActivity(state, base, eff, text) {
    E().applyEffect(state, eff);
    return { ok: true, text: text || `You did: ${base.name}.` };
  }

  // ---------------------------------------------------------------------
  //  POWER TRACKS — the "Rise to Power" spine
  // ---------------------------------------------------------------------
  const CRIME_RANKS = ['Associate', 'Soldier', 'Capo', 'Underboss', 'Boss', 'Kingpin'];
  const OFFICES = [
    { id: 'council', name: 'City Council', level: 1, cost: 5000, salary: 40000 },
    { id: 'mayor', name: 'Mayor', level: 2, cost: 50000, salary: 90000 },
    { id: 'governor', name: 'Governor', level: 3, cost: 500000, salary: 150000 },
    { id: 'senator', name: 'Senator', level: 4, cost: 2000000, salary: 200000 },
    { id: 'president', name: 'President', level: 5, cost: 20000000, salary: 400000 }
  ];
  const powerSystem = {
    OFFICES, CRIME_RANKS,
    joinGang(state) {
      const ch = state.char;
      if (ch.power.crime.member) return { ok: false, text: 'You are already in an organization.' };
      if (ch.age < 16) return { ok: false, text: 'Too young for that life.' };
      const orgs = (data().orgs && data().orgs.length) ? data().orgs : [{ name: 'The Syndicate' }, { name: 'Los Muertos' }, { name: 'The Firm' }];
      const org = rng().pick(orgs);
      ch.power.crime.member = true; ch.power.crime.org = org.name; ch.power.crime.rank = 0; ch.power.crime.rankName = CRIME_RANKS[0];
      E().applyEffect(state, { karma: -10, notoriety: +8 });
      return { ok: true, text: `You joined ${org.name} as an ${CRIME_RANKS[0]}.` };
    },
    riseRank(state) {
      const ch = state.char, c = ch.power.crime;
      if (!c.member) return { ok: false, text: 'You are not in an organization.' };
      if (c.rank >= CRIME_RANKS.length - 1) return { ok: false, text: 'You already rule the organization.' };
      const need = (c.rank + 1) * 20;
      if (c.respect >= need && rng().chance(0.5)) {
        c.rank += 1; c.rankName = CRIME_RANKS[c.rank]; c.respect = clamp(c.respect - need / 2, 0, 100);
        E().applyEffect(state, { notoriety: +6, money: c.rank * 25000 });
        return { ok: true, text: `You rose to ${c.rankName} of ${c.org}!` };
      }
      return { ok: false, text: `Not enough respect to rise (need ${need}). Do more jobs for the family.` };
    },
    startBusiness(state, name, industry) {
      const ch = state.char;
      const cost = rng().int(10000, 80000);
      if (ch.money < cost) return { ok: false, text: `You need ${ch.currency}${fmt(cost)} of capital to start a business.` };
      E().addMoney(state, -cost);
      const biz = { id: 'b' + Date.now() % 1e6, name: name || 'NewCo', industry: industry || 'Retail', value: cost, revenue: 0, founded: ch.age };
      ch.power.business.companies.push(biz);
      recomputeEmpire(ch);
      return { ok: true, text: `You founded ${biz.name} (${biz.industry}).`, business: biz };
    },
    growBusiness(state, bizId) {
      const ch = state.char;
      const biz = ch.power.business.companies.find((b) => b.id === bizId) || ch.power.business.companies[0];
      if (!biz) return { ok: false, text: 'You have no business.' };
      const growth = rng().normal(0.18, 0.4); // can lose money
      biz.value = Math.max(0, Math.round(biz.value * (1 + growth)));
      const profit = Math.round(biz.value * 0.12 * (rng().f() - 0.3));
      E().addMoney(state, profit);
      recomputeEmpire(ch);
      if (biz.value <= 0) { ch.power.business.companies = ch.power.business.companies.filter((b) => b.id !== biz.id); return { ok: true, text: `${biz.name} went bankrupt.` }; }
      return { ok: true, text: `${biz.name} ${profit >= 0 ? 'profited' : 'lost'} ${ch.currency}${fmt(Math.abs(profit))}. Valuation: ${ch.currency}${fmt(biz.value)}.` };
    },
    runForOffice(state, officeId) {
      const ch = state.char, pol = ch.power.politics;
      const office = OFFICES.find((o) => o.id === officeId);
      if (!office) return { ok: false, text: 'Unknown office.' };
      if (office.level > 1 && pol.level < office.level - 1) return { ok: false, text: `You must hold a lower office first.` };
      if (ch.money < office.cost) return { ok: false, text: `Campaign costs ${ch.currency}${fmt(office.cost)}.` };
      E().addMoney(state, -office.cost);
      const win = clamp(0.5 + (ch.stats.looks - 50) / 200 + pol.approval / 200 - ch.criminal.notoriety / 150, 0.05, 0.95);
      if (rng().chance(win)) {
        pol.inOffice = true; pol.office = office.name; pol.level = office.level;
        ch.job = { id: 'office_' + office.id, title: office.name, company: 'Government', category: 'Politics', salary: office.salary, level: office.level, performance: 50, years: 0 };
        ch.salary = office.salary;
        let extra = '';
        if (office.id === 'president') {
          ch.flags.headOfState = true;
          if (RTP.statecraftSystem) RTP.statecraftSystem.overview(state); // init world model
          extra = ' You now command the nation — statecraft, armies, and war are yours.';
        }
        return { ok: true, won: true, text: `You WON the election! You are now ${office.name}.` + extra };
      }
      E().applyEffect(state, { happiness: -8 });
      return { ok: true, won: false, text: `You lost the race for ${office.name}.` };
    },
    politicalAction(state, kind) {
      const ch = state.char, pol = ch.power.politics;
      if (!pol.inOffice) return { ok: false, text: 'You must hold office to do that.' };
      if (kind === 'speech') {
        const d = rng().int(-3, 10); pol.approval = clamp(pol.approval + d, 0, 100);
        return { ok: true, text: d >= 0 ? `Your speech inspired the public. Approval +${d} (now ${pol.approval}%).` : `Your speech fell flat. Approval ${d} (now ${pol.approval}%).` };
      }
      if (kind === 'bill') {
        const d = rng().int(2, 12); pol.approval = clamp(pol.approval + d, 0, 100);
        if (state.world && RTP.worldUtil) { const me = RTP.worldUtil.playerNationObj(state); if (me) me.treasury = Math.max(0, me.treasury - me.gdp * 0.005); }
        E().applyEffect(state, { karma: 2 });
        return { ok: true, text: `You passed popular legislation. Approval +${d} (now ${pol.approval}%).` };
      }
      if (kind === 'rally') {
        const cost = rng().int(1000, 20000);
        if (ch.money < cost) return { ok: false, text: `A rally costs ${ch.currency}${fmt(cost)}.` };
        E().addMoney(state, -cost);
        const d = rng().int(-2, 14); pol.approval = clamp(pol.approval + d, 0, 100);
        return { ok: true, text: `You held a rally (${ch.currency}${fmt(cost)}). Approval ${d >= 0 ? '+' : ''}${d} (now ${pol.approval}%).` };
      }
      if (kind === 'scandal') {
        if (rng().chance(0.5)) { ch.power.fame.scandal = Math.max(0, (ch.power.fame.scandal || 0) - 1); return { ok: true, text: 'You buried the scandal. Crisis averted.' }; }
        pol.approval = clamp(pol.approval - rng().int(5, 15), 0, 100);
        return { ok: true, text: `The scandal blew up in your face. Approval now ${pol.approval}%.` };
      }
      return { ok: false, text: 'Unknown action.' };
    },
    goViral(state) {
      const ch = state.char;
      const hit = rng().chance(0.25 + ch.stats.looks / 300);
      if (hit) {
        const f = rng().int(1000, 500000);
        ch.power.fame.followers += f;
        E().addFame(state, rng().int(3, 12));
        E().applyEffect(state, { happiness: +6, money: Math.round(f * 0.02) });
        return { ok: true, text: `Your post went viral! +${fmt(f)} followers.` };
      }
      return { ok: false, text: 'Your post flopped. Nobody cared.' };
    }
  };
  function recomputeEmpire(ch) { ch.power.business.empireValue = ch.power.business.companies.reduce((s, b) => s + b.value, 0); }

  function ensureSchoolBars(ch) {
    const ed = ch.education;
    if (!ed) return;
    if (ed.grades == null) ed.grades = clamp(Math.round((ch.stats.smarts || 50) * 0.65 + 15), 8, 96);
    if (ed.effort == null) ed.effort = clamp(Math.round(40 + (ch.stats.smarts || 50) * 0.25), 10, 90);
  }
  function sportAvg(stats) {
    const vals = Object.keys(stats || {}).map((k) => stats[k]);
    if (!vals.length) return 40;
    return Math.round(vals.reduce((s, n) => s + n, 0) / vals.length);
  }
  function fillSport(holder, pack, base) {
    holder.stats = holder.stats || {};
    (pack || []).forEach((row) => {
      if (holder.stats[row[0]] == null) holder.stats[row[0]] = clamp(base + rng().int(-8, 10), 5, 90);
    });
  }
  function roster(ch) {
    const ed = ch && ch.education;
    if (!ed) return [];
    if (!Array.isArray(ed.teams)) ed.teams = (ed.team && ed.team.id) ? [ed.team] : [];
    ed.team = ed.teams[0] || null;
    return ed.teams;
  }
  function bestTeamSkill(ch) {
    return roster(ch).reduce((m, t) => Math.max(m, t.skill || 0), 0);
  }
  function ensureTeamStats(ch) {
    roster(ch).forEach((t) => {
      fillSport(t, SPORT_STATS[t.id] || SPORT_STATS.soccer, t.skill || 40);
      t.skill = sportAvg(t.stats);
    });
  }
  const JOB_EXTRA = {
    Service: ['Customers', '🙂'], Retail: ['Sales', '🛒'], Labor: ['Stamina', '💪'], Trades: ['Craft', '🔧'],
    Business: ['Reputation', '🤝'], Finance: ['Accuracy', '📊'], Medical: ['Skill', '🩺'], Tech: ['Skill', '💻'],
    Science: ['Research', '🔬'], Education: ['Teaching', '🍎'], Entertainment: ['Popularity', '⭐'], Media: ['Reach', '📣'],
    Legal: ['Skill', '⚖️'], Public: ['Respect', '🏛️'], Outdoors: ['Stamina', '🌲'], Teen: ['Hustle', '🕒'],
    Aviation: ['Focus', '✈️'], Design: ['Taste', '🎨'], Engineering: ['Skill', '🛠️'], Sports: ['Fitness', '🏅']
  };
  const SPORT_STATS = {
    soccer: [['pace', 'Pace', '🏃'], ['shot', 'Shooting', '🎯'], ['pass', 'Passing', '👟'], ['def', 'Defense', '🛡️'], ['stam', 'Stamina', '💨'], ['drib', 'Dribbling', '🪄'], ['vis', 'Vision', '👀']],
    basketball: [['shot', 'Shooting', '🎯'], ['handle', 'Handles', '🏀'], ['def', 'Defense', '🛡️'], ['ath', 'Athleticism', '🤸'], ['iq', 'IQ', '🧠'], ['reb', 'Rebounding', '🙌'], ['ft', 'Free Throws', '🎯']],
    swim: [['speed', 'Speed', '⚡'], ['end', 'Endurance', '🫁'], ['tech', 'Technique', '🏊'], ['start', 'Starts', '🚀'], ['turn', 'Turns', '↩️'], ['kick', 'Kick', '🦵'], ['breath', 'Breath', '😮‍💨']],
    track: [['speed', 'Speed', '⚡'], ['end', 'Endurance', '🫁'], ['form', 'Form', '🏃'], ['start', 'Starts', '🚀'], ['kick', 'Kick', '🔥'], ['hurdle', 'Hurdles', '🧱'], ['pace', 'Pace', '⏱️']],
    baseball: [['hit', 'Hitting', '⚾'], ['field', 'Fielding', '🧤'], ['arm', 'Arm', '💪'], ['speed', 'Speed', '⚡'], ['eye', 'Eye', '👁️'], ['power', 'Power', '💥'], ['steal', 'Stealing', '🏃']],
    volleyball: [['hit', 'Hitting', '🏐'], ['serve', 'Serve', '🎾'], ['block', 'Blocking', '🧱'], ['pass', 'Passing', '🙌'], ['jump', 'Jump', '🤸'], ['dig', 'Digs', '🧤'], ['set', 'Setting', '👐']],
    tennis: [['serve', 'Serve', '🎾'], ['fore', 'Forehand', '👉'], ['back', 'Backhand', '👈'], ['speed', 'Speed', '⚡'], ['focus', 'Focus', '🎯'], ['volley', 'Volley', '🏓'], ['feet', 'Footwork', '👟']],
    hockey: [['skate', 'Skating', '⛸️'], ['shot', 'Shooting', '🏒'], ['check', 'Checking', '💥'], ['pass', 'Passing', '🎯'], ['stam', 'Stamina', '💨'], ['stick', 'Stick', '🏒'], ['grit', 'Grit', '🪨']],
    band: [['rhythm', 'Rhythm', '🥁'], ['tone', 'Tone', '🎺'], ['read', 'Reading', '🎼'], ['stage', 'Stage', '🌟'], ['ear', 'Ear', '👂'], ['solo', 'Solo', '🎷'], ['blend', 'Blend', '🎶']],
    debate: [['arg', 'Argument', '🗣️'], ['rebut', 'Rebuttal', '⚡'], ['calm', 'Composure', '😌'], ['facts', 'Research', '📚'], ['voice', 'Voice', '🎤'], ['speed', 'Speed', '⏱️'], ['wit', 'Wit', '😏']],
    cheer: [['tumble', 'Tumbling', '🤸'], ['stunt', 'Stunts', '🙌'], ['dance', 'Dance', '💃'], ['voice', 'Voice', '📣'], ['synch', 'Sync', '✨'], ['spirit', 'Spirit', '🔥'], ['flex', 'Flexibility', '🧘']],
    esports: [['aim', 'Aim', '🎯'], ['strat', 'Strategy', '♟️'], ['react', 'Reaction', '⚡'], ['team', 'Teamwork', '🤝'], ['clutch', 'Clutch', '💎'], ['macro', 'Macro', '🗺️'], ['comms', 'Comms', '🎧']]
  };
  const JOB_SPORT = {
    athlete: [['pace', 'Pace', '🏃'], ['power', 'Power', '💥'], ['skill', 'Skill', '🎯'], ['stam', 'Stamina', '💨'], ['clutch', 'Clutch', '💎'], ['media', 'Media', '📸']],
    coach: [['tactics', 'Tactics', '📋'], ['motivate', 'Motivation', '📣'], ['fit', 'Fitness', '💪'], ['recruit', 'Recruiting', '👀'], ['adjust', 'Adjustments', '🧠']],
    trainer: [['program', 'Programming', '📝'], ['motivate', 'Motivation', '📣'], ['form', 'Form', '🏋️'], ['food', 'Nutrition', '🥗'], ['energy', 'Energy', '⚡']],
    ref: [['judge', 'Judgment', '⚖️'], ['fit', 'Fitness', '🏃'], ['calm', 'Composure', '😌'], ['whistle', 'Whistle', '📣'], ['eyes', 'Eyes', '👁️']],
    dancer: [['rhythm', 'Rhythm', '🥁'], ['flex', 'Flexibility', '🤸'], ['perform', 'Performance', '🌟'], ['stam', 'Stamina', '💨'], ['style', 'Style', '💃']]
  };
  function isSportJob(job) { return !!(job && (job.category === 'Sports' || JOB_SPORT[job.id])); }
  function jobSportPack(job) { return JOB_SPORT[job.id] || JOB_SPORT.athlete; }
  function fillJobSport(job, base) {
    const pack = jobSportPack(job);
    job.sportStats = job.sportStats || {};
    pack.forEach((row) => { if (job.sportStats[row[0]] == null) job.sportStats[row[0]] = clamp(base + rng().int(-8, 10), 5, 90); });
  }
  function ensureJobBars(ch) {
    const j = ch.job;
    if (!j) return;
    if (j.performance == null) j.performance = 50;
    if (isSportJob(j)) { fillJobSport(j, j.performance); return; }
    const spec = JOB_EXTRA[j.category] || ['Skill', '🛠️'];
    if (!j.extra || j.extra.label !== spec[0]) j.extra = { label: spec[0], emoji: spec[1], value: j.extra && j.extra.value != null ? j.extra.value : rng().int(30, 55) };
  }

  const GROUPS = [
    { id: 'queen', label: 'Queen bee', emoji: '👑', w: 1, pop: [82, 98], bar: 66, need: { looks: 62, pop: 70 } },
    { id: 'popular', label: 'Popular', emoji: '✨', w: 3, pop: [66, 88], bar: 54, need: { looks: 48, pop: 52 } },
    { id: 'jock', label: 'Jock', emoji: '🏅', w: 3, pop: [48, 78], bar: 54, need: { health: 58 } },
    { id: 'brain', label: 'Brain', emoji: '🧠', w: 3, pop: [28, 58], bar: 56, need: { smarts: 62 } },
    { id: 'quiet', label: 'Quiet', emoji: '🤫', w: 4, pop: [8, 36], need: {} },
    { id: 'bully', label: 'Bully', emoji: '😈', w: 2, pop: [40, 72], bar: 16, need: { mean: 1 } },
    { id: 'regular', label: 'Regular', emoji: '🙂', w: 6, pop: [22, 55], need: {} }
  ];

  function groupById(id) { return GROUPS.find((g) => g.id === id); }
  function crowdLabel(ch, g) {
    if (!g) return 'Regular';
    if (g.id === 'queen' && ch.sex !== 'female') return 'Top of the school';
    return g.label;
  }
  function ensureCrowd(ch) {
    const ed = ch && ch.education;
    if (!ed) return;
    if (ed.crowd && groupById(ed.crowd)) return;
    const p = ed.popularity || 0;
    if (p >= 88 && ch.sex === 'female') ed.crowd = 'queen';
    else if (p >= 70) ed.crowd = 'popular';
    else if (p < 18) ed.crowd = 'quiet';
    else ed.crowd = 'regular';
  }
  function crowdName(ch) {
    ensureCrowd(ch);
    const g = groupById(ch.education && ch.education.crowd) || groupById('regular');
    return g.emoji + ' ' + crowdLabel(ch, g);
  }
  function crowdNeedText(g) {
    if (!g || g.id === 'regular' || g.id === 'quiet') return 'Anyone can hang here';
    if (g.id === 'bully') return 'Low karma';
    const n = g.need || {};
    const bits = [];
    if (n.looks) bits.push('looks ' + n.looks);
    if (n.pop) bits.push('pop ' + n.pop);
    if (n.health) bits.push('athleticism ' + n.health);
    if (n.smarts) bits.push('smarts ' + n.smarts);
    return bits.join(' · ');
  }
  function crowdRoll(ch, g) {
    const ed = ch.education || {};
    const n = g.need || {};
    if (g.id === 'bully') return (28 - ch.stats.karma) + rng().int(-8, 10);
    const parts = [];
    if (n.looks) parts.push(ch.stats.looks || 0);
    if (n.pop) parts.push(ed.popularity || 0);
    if (n.health) parts.push((ch.stats.health || 0) + (roster(ch).some((t) => t.stat === 'health') ? 8 : 0));
    if (n.smarts) parts.push(Math.round((ch.stats.smarts || 0) * 0.7 + (ed.grades || 50) * 0.3));
    const base = parts.length ? parts.reduce((a, b) => a + b, 0) / parts.length : 40;
    return base + rng().int(-12, 10);
  }
  function crowdFits(ch, g) {
    if (!g || g.id === 'regular' || g.id === 'quiet') return true;
    const ed = ch.education || {};
    const n = g.need || {};
    if (g.id === 'bully') return ch.stats.karma <= 30;
    if (n.looks && ch.stats.looks < n.looks - 18) return false;
    if (n.pop && (ed.popularity || 0) < n.pop - 18) return false;
    if (n.health && ch.stats.health < n.health - 18) return false;
    if (n.smarts && ch.stats.smarts < n.smarts - 18) return false;
    return true;
  }
  function joinCrowd(state, id) {
    const ch = state.char, ed = ch.education;
    if (!ed || !ed.inSchool) return { ok: false, text: 'You are not in school.' };
    ensureCrowd(ch);
    const g = groupById(id);
    if (!g) return { ok: false, text: 'That crowd is gone.' };
    const label = crowdLabel(ch, g);
    if (ed.crowd === id) return { ok: false, text: 'You already hang with ' + label + '.' };
    if (g.id !== 'regular' && g.id !== 'quiet' && crowdRoll(ch, g) < (g.bar || 56)) {
      return { ok: false, text: g.emoji + ' ' + label + ' shut you out. They wanted ' + crowdNeedText(g) + '.' };
    }
    ed.crowd = g.id;
    if (g.id === 'queen') ed.popularity = clamp((ed.popularity || 0) + 6, 0, 100);
    else if (g.id === 'popular') ed.popularity = clamp((ed.popularity || 0) + 4, 0, 100);
    else if (g.id === 'quiet') ed.popularity = clamp((ed.popularity || 0) - 4, 0, 100);
    return { ok: true, text: g.emoji + ' Your crowd is now ' + label + '.' };
  }
  function classmatesOf(ch, classId) {
    const rooms = (ch.education && ch.education.classes) || [];
    const ids = classId ? [classId] : rooms.map((c) => c.id);
    return (ch.relationships || []).filter((r) => {
      if (!r.alive || !r.classId) return false;
      if (ids.length && ids.indexOf(r.classId) < 0) return false;
      if (classId && r.classId !== classId) return false;
      return r.type === 'classmate' || r.type === 'partner' || r.type === 'ex';
    });
  }
  function clubById(id) { return ((data().clubs) || []).find((c) => c.id === id); }
  function localSchoolName(ch, stage) {
    const place = ch.city || ch.country || 'Town';
    const kind = stage === 'elementary' ? 'Elementary' : stage === 'middle' ? 'Middle School' : 'High School';
    return place + ' ' + kind;
  }
  function gradeName(age) { return 'Grade ' + Math.max(1, age - 5); }
  function personName(ch, used, forceSex) {
    const names = data().names || {};
    const pool = names[ch.country] || names.default || { male: ['Alex'], female: ['Sam'], last: ['Lee'] };
    let sex = forceSex || (rng().chance(0.5) ? 'male' : 'female');
    let name = 'Kid';
    for (let n = 0; n < 8; n++) {
      const firsts = sex === 'female' ? (pool.female || pool.male) : (pool.male || pool.female);
      name = rng().pick(firsts || ['Jordan']) + ' ' + rng().pick(pool.last || ['Lee']);
      if (!used.has(name)) break;
      sex = rng().chance(0.5) ? 'male' : 'female';
    }
    used.add(name);
    return { sex: sex, name: name };
  }
  function pickGroup(allowQueen) {
    const bag = GROUPS.filter((g) => allowQueen || g.id !== 'queen');
    return rng().weighted(bag, (g) => g.w);
  }
  function retireClassmates(ch) {
    const old = classmatesOf(ch);
    if (!old.length) return 0;
    let kept = 0;
    ch.relationships = ch.relationships.filter((r) => {
      if (r.type !== 'classmate') return true;
      if (r.friend || r.rel >= 60) { r.type = 'friend'; kept++; return true; }
      return false;
    });
    return kept;
  }
  function buildClasses(state) {
    const ch = state.char, ed = ch.education;
    const letters = ['A', 'B', 'C', 'D'];
    const mine = rng().int(0, letters.length - 1);
    const used = new Set();
    ed.classes = letters.map((letter, i) => ({ id: (ed.stage || 's') + letter + (ed.schoolName || ''), name: 'Class ' + letter, mine: i === mine }));
    const your = ed.classes[mine];
    let queenLeft = true;
    ed.classes.forEach((room) => {
      const count = 8;
      let bullies = 0;
      for (let n = 0; n < count; n++) {
        const forceQueen = queenLeft && room === your && n === 0;
        let group = forceQueen ? GROUPS[0] : pickGroup(queenLeft && room === your);
        if (group.id === 'bully' && bullies >= 1) group = GROUPS.find((g) => g.id === 'regular');
        if (group.id === 'bully') bullies++;
        if (group.id === 'queen') queenLeft = false;
        const who = personName(ch, used, group.id === 'queen' ? 'female' : null);
        const pop = rng().int(group.pop[0], group.pop[1]);
        const likes = rng().pick(['smarts', 'looks', 'health', 'karma']);
        const face = faceFor(group.id);
        const kid = E().addRelationship(ch, {
          type: 'classmate', name: who.name, sex: who.sex, age: ch.age + rng().int(-1, 1),
          rel: rng().int(8, 36), classId: room.id, group: group.id, glabel: group.label, emoji: group.emoji,
          pop: pop, likes: likes, friend: false, into: attractionOf(who.sex),
          looks: face.looks, smarts: face.smarts, rich: face.rich
        });
        kid.age = Math.max(5, kid.age);
      }
    });
    const queen = classmatesOf(ch).find((r) => r.group === 'queen');
    return queen ? queen.name : '';
  }
  function schoolPool(country) {
    const all = (data().realSchools) || {};
    return (all[country] || []).concat(all.World || []);
  }
  function offerFits(ch, school) {
    const ed = ch.education;
    const n = school.need || {};
    if (n.grades && (ed.grades || 0) < n.grades - 12) return false;
    if (n.pop && (ed.popularity || 0) < n.pop - 12) return false;
    if (n.looks && ch.stats.looks < n.looks - 10) return false;
    if (n.smarts && ch.stats.smarts < n.smarts - 10) return false;
    if (n.sport && bestTeamSkill(ch) < n.sport - 8) return false;
    return true;
  }
  function offerWhy(ch, school) {
    const n = school.need || {};
    if (n.sport) return 'A coach liked your tape.';
    if (n.pop && n.looks) return 'They heard who runs your hallway.';
    if (n.pop) return 'Your name got around.';
    if ((ch.education.grades || 0) >= (n.grades || 70)) return 'Your grades got their attention.';
    return 'They are willing to take a chance.';
  }
  function rollOffers(state) {
    const ch = state.char, ed = ch.education;
    ed.offerAge = ch.age;
    const pool = schoolPool(ch.country).filter((s) => s.name !== ed.schoolName && offerFits(ch, s));
    if (!pool.length) { ed.offers = []; return; }
    const picked = rng().sample(pool, Math.min(pool.length, rng().chance(0.45) ? 2 : 1));
    ed.offers = picked.map((s) => {
      const scholarship = (ed.grades || 0) >= 85 || (ed.popularity || 0) >= 82 || bestTeamSkill(ch) >= 78;
      return {
        name: s.name, city: s.city, perk: s.perk || 'smarts', cost: scholarship ? 0 : (s.cost || 0),
        scholarship: !!(s.cost && scholarship), why: offerWhy(ch, s)
      };
    });
  }
  function ensureSchoolWorld(state) {
    const ch = state.char, ed = ch.education;
    if (!ed || !ed.inSchool || ch.age < 6 || ed.dropout) return;
    if (ed.stage !== 'elementary' && ed.stage !== 'middle' && ed.stage !== 'high') return;
    ensureSchoolBars(ch);
    if (!ed.schoolName || ed.socialStage !== ed.stage) {
      if (ed.socialStage && ed.socialStage !== ed.stage) ed.schoolName = '';
      ed.socialStage = ed.stage;
    }
    if (!ed.schoolName) ed.schoolName = localSchoolName(ch, ed.stage);
    if (ed.popularity == null) ed.popularity = clamp(Math.round((ch.stats.looks || 50) * 0.45 + (ch.stats.happiness || 50) * 0.2), 8, 82);
    if (ed.clubs) ed.clubs = ed.clubs.filter((id) => clubById(id));
    const key = ed.stage + '|' + ed.schoolName;
    if (ed.classKey !== key || !ed.classes || !ed.classes.length || !classmatesOf(ch).length) {
      const kept = retireClassmates(ch);
      if (roster(ch).length && ed._teamSchool && ed._teamSchool !== ed.schoolName) { ed.teams = []; ed.team = null; }
      ed._teamSchool = ed.schoolName;
      ed.classKey = key;
      ed.clubs = [];
      ed.crowd = null;
      const queen = buildClasses(state);
      ed.queen = queen;
      if (kept) { /* friends from the last school stay in People */ }
    }
    ensureCrowd(ch);
    if (ed.stage === 'high' && ch.age >= 14 && ch.age <= 16 && ed.offerAge !== ch.age && !(ch.criminal && ch.criminal.inPrison)) rollOffers(state);
  }
  function socialYear(state, yearLog) {
    const ch = state.char, ed = ch.education;
    if (!ed || !ed.inSchool || !ed.classes) return;
    let d = rng().int(-4, 2);
    if (ch.stats.looks >= 70) d += 2;
    if (roster(ch).length) d += 2;
    d += Math.min(3, (ed.clubs || []).length);
    const pals = classmatesOf(ch).filter((r) => r.friend && r.pop >= 70);
    d += Math.min(3, pals.length);
    ed.popularity = clamp((ed.popularity || 30) + d, 0, 100);
    ed.clubs = (ed.clubs || []).filter((id) => clubById(id));
    ed.clubs.forEach((id) => {
      const c = clubById(id);
      if (!c) return;
      if (c.stat === 'karma') ch.stats.karma = clamp(ch.stats.karma + 1, -100, 100);
      else if (c.stat && ch.stats[c.stat] != null) ch.stats[c.stat] = clamp(ch.stats[c.stat] + 1, 0, 100);
    });
    ensureCrowd(ch);
    const mine = groupById(ed.crowd);
    if (mine && !crowdFits(ch, mine) && rng().chance(0.45)) {
      yearLog.push({ text: mine.emoji + ' ' + crowdLabel(ch, mine) + ' dropped you. You are regular now.', type: 'school' });
      ed.crowd = 'regular';
    } else if (mine && mine.id === 'brain') {
      ed.grades = clamp((ed.grades || 50) + 1, 0, 100);
    } else if (mine && mine.id === 'jock') {
      ed.popularity = clamp(ed.popularity + (roster(ch).length ? 2 : -1), 0, 100);
    } else if (mine && (mine.id === 'queen' || mine.id === 'popular') && ch.stats.looks >= 60) {
      ed.popularity = clamp(ed.popularity + 2, 0, 100);
    } else if (mine && mine.id === 'quiet') {
      ch.stats.happiness = clamp(ch.stats.happiness + 1, 0, 100);
    } else if (mine && mine.id === 'bully') {
      ch.stats.karma = clamp(ch.stats.karma - 1, -100, 100);
    }
    const kids = classmatesOf(ch);
    const queen = kids.find((r) => r.group === 'queen');
    const bully = kids.find((r) => r.group === 'bully');
    if (queen && rng().chance(0.28)) {
      if (ed.popularity >= 62 || queen.friend) {
        queen.rel = clamp(queen.rel + rng().int(2, 6), 0, 100);
        ed.popularity = clamp(ed.popularity + 3, 0, 100);
        yearLog.push({ text: '👑 ' + queen.name + ' saved you a seat. People noticed.', type: 'school' });
      } else {
        ed.popularity = clamp(ed.popularity - 3, 0, 100);
        yearLog.push({ text: '👑 ' + queen.name + ' looked through you like you were glass.', type: 'school' });
      }
    } else if (bully && rng().chance(0.22)) {
      if (ed.popularity >= 55) {
        bully.rel = clamp(bully.rel - 4, 0, 100);
        yearLog.push({ text: '😈 ' + bully.name + ' backed off. Being known helps.', type: 'school' });
      } else {
        E().applyEffect(state, { happiness: -4 });
        ed.popularity = clamp(ed.popularity - 2, 0, 100);
        yearLog.push({ text: '😈 ' + bully.name + ' made the class laugh at you.', type: 'school' });
      }
    } else if (rng().chance(0.2) && kids.length) {
      const kid = rng().pick(kids);
      kid.rel = clamp(kid.rel + rng().int(1, 4), 0, 100);
      yearLog.push({ text: (kid.emoji || '🙂') + ' ' + kid.name + ' (' + kid.glabel + ') talked to you at lunch.', type: 'school' });
    }
    if (ed.offers && ed.offers.length) yearLog.push({ text: '🏫 ' + ed.offers[0].name + ' sent an offer.', type: 'school' });
  }
  function clubNeedText(c) {
    const n = c.need || {};
    const bits = [];
    if (n.pop) bits.push('pop ' + n.pop);
    if (n.looks) bits.push('looks ' + n.looks);
    if (n.smarts) bits.push('smarts ' + n.smarts);
    if (n.karma) bits.push('karma ' + n.karma);
    if (n.minAge) bits.push('age ' + n.minAge);
    return bits.length ? bits.join(' · ') : 'Open';
  }
  function clubOk(ch, c) {
    const n = c.need || {};
    const ed = ch.education;
    if (n.minAge && ch.age < n.minAge) return false;
    if (n.pop && (ed.popularity || 0) < n.pop) return false;
    if (n.looks && ch.stats.looks < n.looks) return false;
    if (n.smarts && ch.stats.smarts < n.smarts) return false;
    if (n.karma != null && ch.stats.karma < n.karma) return false;
    return true;
  }
  function joinClub(state, id) {
    const ch = state.char, ed = ch.education;
    if (!ed.inSchool) return { ok: false, text: 'You are not in school.' };
    const c = clubById(id);
    if (!c) return { ok: false, text: 'That club is gone.' };
    ed.clubs = ed.clubs || [];
    if (ed.clubs.indexOf(id) >= 0) return { ok: false, text: 'You are already in ' + c.name + '.' };
    if (ed.clubs.length >= 2) return { ok: false, text: 'Two clubs is the limit. Quit one first.' };
    if (!clubOk(ch, c)) return { ok: false, text: c.emoji + ' ' + c.name + ' said no. They want ' + clubNeedText(c) + '.' };
    ed.clubs.push(id);
    ed.popularity = clamp((ed.popularity || 30) + (c.pop || 1), 0, 100);
    return { ok: true, text: c.emoji + ' You joined ' + c.name + '.' };
  }
  function leaveClub(state, id) {
    const ed = state.char.education;
    const c = clubById(id);
    ed.clubs = (ed.clubs || []).filter((x) => x !== id);
    return { ok: true, text: 'You left ' + (c ? c.name : 'the club') + '.' };
  }
  function friendChance(state, kid) {
    if (!kid) return 0;
    const ch = state.char;
    const pop = (ch.education && ch.education.popularity) || 0;
    let p = 0.08 + pop / 150 + (kid.rel || 0) / 350;
    if (kid.friend) return 1;
    if (kid.group === 'queen') p -= 0.28;
    else if (kid.group === 'popular') p -= 0.12;
    else if (kid.group === 'bully') p -= 0.06;
    else if (kid.group === 'quiet' || kid.group === 'brain') p += 0.16;
    if (kid.likes && ch.stats[kid.likes] >= 65) p += 0.14;
    if (kid.group === 'queen' && pop >= 80) p += 0.35;
    if (kid.group && ch.education && kid.group === ch.education.crowd) p += 0.2;
    if (kid.group === 'popular' && pop >= 60) p += 0.2;
    return clamp(p, 0.04, 0.94);
  }
  function didAlready(kid, act, age) {
    kid.did = kid.did || {};
    if (kid.did[act] === age) return true;
    kid.did[act] = age;
    return false;
  }
  function withKid(state, id, act) {
    const ch = state.char, ed = ch.education;
    const kid = (ch.relationships || []).find((r) => r.id === id && r.alive && r.classId && (r.type === 'classmate' || r.type === 'partner' || r.type === 'ex'));
    if (!kid) return { ok: false, text: 'They are not in your grade anymore.' };
    if (!ed.inSchool) return { ok: false, text: 'You are not in school.' };
    if (act === 'friend' && kid.friend) return { ok: false, text: kid.name + ' is already your friend.' };
    if (act === 'note' && (!(ch.love && ch.love.crushId) || ch.love.crushId !== kid.id)) return { ok: false, text: 'Pass notes to your crush.' };
    if (didAlready(kid, act, ch.age)) return { ok: false, text: 'You already did that with ' + kid.name + ' this year.' };
    const chance = friendChance(state, kid);
    if (act === 'friend') {
      if (!rng().chance(chance)) {
        ed.popularity = clamp((ed.popularity || 0) - 2, 0, 100);
        kid.rel = clamp(kid.rel - 4, 0, 100);
        return { ok: false, text: kid.emoji + ' ' + kid.name + ' does not want to be friends.' };
      }
      kid.friend = true;
      kid.rel = clamp(kid.rel + rng().int(14, 24), 0, 100);
      const bump = kid.group === 'queen' ? 10 : kid.group === 'popular' ? 6 : 3;
      ed.popularity = clamp((ed.popularity || 0) + bump, 0, 100);
      return { ok: true, text: kid.emoji + ' ' + kid.name + ' is your friend now.' };
    }
    if (act === 'hang' || act === 'study') {
      const easy = kid.friend || act === 'study';
      if (!easy && !rng().chance(clamp(chance + 0.12, 0.05, 0.95))) {
        kid.rel = clamp(kid.rel - 2, 0, 100);
        return { ok: false, text: kid.name + ' said they were busy. They were not.' };
      }
      if (act === 'hang') {
        kid.rel = clamp(kid.rel + rng().int(4, 9), 0, 100);
        ed.popularity = clamp((ed.popularity || 0) + (kid.pop >= 70 ? 3 : 1), 0, 100);
        E().applyEffect(state, { happiness: 2 });
        return { ok: true, text: kid.emoji + ' You hung out with ' + kid.name + '.' };
      }
      const g = kid.group === 'brain' ? rng().int(4, 8) : rng().int(1, 4);
      ed.grades = clamp((ed.grades || 50) + g, 0, 100);
      kid.rel = clamp(kid.rel + rng().int(3, 7), 0, 100);
      E().applyEffect(state, { smarts: 1 });
      return { ok: true, text: '📚 Studied with ' + kid.name + '. Grades ' + ed.grades + '.' };
    }
    if (act === 'gossip') {
      if (!rng().chance(clamp(chance + 0.05, 0.08, 0.9))) {
        ed.popularity = clamp((ed.popularity || 0) - 5, 0, 100);
        return { ok: false, text: 'The gossip got back to ' + kid.name + '. You look worse.' };
      }
      const others = classmatesOf(ch).filter((r) => r.id !== kid.id);
      if (others.length) {
        const target = rng().pick(others);
        target.rel = clamp(target.rel - rng().int(3, 8), 0, 100);
      }
      kid.rel = clamp(kid.rel + rng().int(2, 6), 0, 100);
      ed.popularity = clamp((ed.popularity || 0) + 4, 0, 100);
      E().applyEffect(state, { karma: -2, happiness: 1 });
      return { ok: true, text: '🗣️ You and ' + kid.name + ' talked about everyone else.' };
    }
    if (act === 'compliment') {
      const extra = kid.likes && ch.stats[kid.likes] >= 60 ? 4 : 0;
      kid.rel = clamp(kid.rel + rng().int(3, 6) + extra, 0, 100);
      if (kid.group === 'queen' || kid.group === 'popular') ed.popularity = clamp((ed.popularity || 0) + 2, 0, 100);
      return { ok: true, text: kid.emoji + ' ' + kid.name + ' took the compliment.' };
    }
    if (act === 'note') {
      const L = loveBag(ch);
      if (!L.crushId || L.crushId !== kid.id) return { ok: false, text: 'Pass notes to your crush.' };
      if (rng().chance(0.22)) {
        ed.grades = clamp((ed.grades || 50) - rng().int(2, 5), 0, 100);
        return { ok: false, text: '📝 A teacher took the note. Grades ' + ed.grades + '.' };
      }
      kid.rel = clamp(kid.rel + rng().int(3, 8), 0, 100);
      E().applyEffect(state, { happiness: 2 });
      return { ok: true, text: '📝 ' + kid.name + ' read the note and smiled.' };
    }
    return { ok: false, text: 'Nothing happened.' };
  }
  function acceptOffer(state, index) {
    const ch = state.char, ed = ch.education;
    const offer = (ed.offers || [])[index];
    if (!offer) return { ok: false, text: 'That offer expired.' };
    if (offer.cost && ch.money < offer.cost) return { ok: false, text: offer.name + ' costs ' + ch.currency + fmt(offer.cost) + '.' };
    if (offer.cost) E().addMoney(state, -offer.cost);
    const kept = retireClassmates(ch);
    ed.schoolName = offer.name;
    ed.schoolType = offer.name;
    ed.classKey = '';
    ed.classes = [];
    ed.offers = [];
    ed.teams = [];
    ed.team = null;
    ensureSchoolWorld(state);
    if (offer.perk === 'pop' || offer.perk === 'both') ed.popularity = clamp((ed.popularity || 40) + 8, 0, 100);
    if (offer.perk === 'smarts' || offer.perk === 'both') {
      ch.stats.smarts = clamp(ch.stats.smarts + 4, 0, 100);
      ed.grades = clamp((ed.grades || 50) + 4, 0, 100);
    }
    if (offer.perk === 'sport') ch.stats.health = clamp(ch.stats.health + 4, 0, 100);
    const tail = kept ? ' ' + kept + ' old friends stayed in your life.' : '';
    return { ok: true, text: '🏫 You now go to ' + offer.name + ' in ' + offer.city + '.' + tail };
  }
  function declineOffer(state, index) {
    const ed = state.char.education;
    const offer = (ed.offers || [])[index];
    if (!offer) return { ok: false, text: 'That offer is gone.' };
    ed.offers = ed.offers.filter((_, i) => i !== index);
    return { ok: true, text: 'You turned down ' + offer.name + '.' };
  }
  function catchUpAll(state) {
    const ch = state.char;
    if (ch.flags.catchAge === ch.age) return { ok: false, text: 'You already caught up with everyone this year.' };
    ch.flags.catchAge = ch.age;
    const ed = ch.education || {};
    let yes = 0, no = 0;
    let snub = '';
    (ch.relationships || []).forEach((r) => {
      if (!r.alive) return;
      const family = ['mother', 'father', 'sibling', 'child', 'partner', 'spouse', 'fiance'].indexOf(r.type) >= 0;
      if (family) { r.rel = clamp(r.rel + rng().int(2, 5), 0, 100); yes++; return; }
      const pop = ed.popularity || Math.round((ch.stats.looks || 40) * 0.4);
      const p = clamp(0.18 + pop / 160 + (r.rel || 0) / 280 + (r.friend ? 0.25 : 0), 0.06, 0.92);
      if (rng().chance(p)) { r.rel = clamp(r.rel + rng().int(3, 7), 0, 100); yes++; }
      else {
        no++;
        if (r.type === 'classmate') r.rel = clamp(r.rel - 1, 0, 100);
        if (!snub) snub = (r.emoji ? r.emoji + ' ' : '') + r.name;
      }
    });
    const tail = snub ? ' ' + snub + ' ignored you.' : '';
    return { ok: true, text: 'Caught up with ' + yes + '. ' + no + ' were not interested.' + tail };
  }
  eduSystem.clubNeed = clubNeedText;
  eduSystem.crowds = () => GROUPS;
  eduSystem.crowdNeed = crowdNeedText;
  eduSystem.crowdLabel = crowdLabel;
  eduSystem.joinCrowd = joinCrowd;
  eduSystem.clubOk = (ch, id) => { const c = clubById(id); return c ? clubOk(ch, c) : false; };
  eduSystem.gradeName = gradeName;

  const TEAMS = [
    { id: 'soccer', name: 'Soccer', emoji: '⚽', stat: 'health', need: 'Athleticism' },
    { id: 'basketball', name: 'Basketball', emoji: '🏀', stat: 'health', need: 'Athleticism' },
    { id: 'swim', name: 'Swim', emoji: '🏊', stat: 'health', need: 'Endurance' },
    { id: 'track', name: 'Track', emoji: '🏃', stat: 'health', need: 'Speed' },
    { id: 'baseball', name: 'Baseball', emoji: '⚾', stat: 'health', need: 'Athleticism' },
    { id: 'volleyball', name: 'Volleyball', emoji: '🏐', stat: 'health', need: 'Athleticism' },
    { id: 'tennis', name: 'Tennis', emoji: '🎾', stat: 'health', need: 'Footwork' },
    { id: 'hockey', name: 'Hockey', emoji: '🏒', stat: 'health', need: 'Athleticism' },
    { id: 'band', name: 'Band', emoji: '🎺', stat: 'smarts', need: 'Music' },
    { id: 'debate', name: 'Debate', emoji: '🎤', stat: 'smarts', need: 'Smarts' },
    { id: 'cheer', name: 'Cheer', emoji: '📣', stat: 'looks', need: 'Looks' },
    { id: 'esports', name: 'Esports', emoji: '🎮', stat: 'smarts', need: 'Reflexes' }
  ];

  function teamYear(state, yearLog) {
    const ch = state.char, ed = ch.education;
    const mine = roster(ch);
    if (!ed || !mine.length) return;
    const inRange = ed.inSchool && ch.age >= 6 && ch.age <= 22 && !ch.criminal.inPrison;
    if (!inRange) {
      mine.forEach((t) => yearLog.push({ text: t.emoji + ' You left ' + t.name + '.', type: 'school' }));
      ed.teams = [];
      ed.team = null;
      return;
    }
    ensureTeamStats(ch);
    mine.forEach((t) => {
      t.years = (t.years || 0) + 1;
      Object.keys(t.stats).forEach((k) => {
        const trained = t.trained && t.trained[k] === ch.age;
        t.stats[k] = clamp(t.stats[k] + (trained ? 0 : rng().int(-2, 1)), 0, 100);
      });
      t.skill = sportAvg(t.stats);
      if (rng().chance(0.07)) {
        E().applyEffect(state, { health: -8, happiness: -4 });
        yearLog.push({ text: t.emoji + ' Injury in ' + t.name + '. You sat out.', type: 'health' });
        return;
      }
      const roll = t.skill + rng().int(0, 36);
      if (roll > 92) {
        t.captain = true;
        const bump = { happiness: 6 };
        bump[t.stat] = 2;
        E().applyEffect(state, bump);
        yearLog.push({ text: t.emoji + ' MVP. You are captain of ' + t.name + '.', type: 'school' });
      } else if (roll > 58) {
        E().applyEffect(state, { happiness: 3 });
        yearLog.push({ text: t.emoji + ' ' + t.name + ' won.', type: 'school' });
      } else {
        E().applyEffect(state, { happiness: -2 });
        yearLog.push({ text: t.emoji + ' ' + t.name + ' lost.', type: 'school' });
      }
    });
    if (ch.age >= 17 && ch.age <= 18 && bestTeamSkill(ch) >= 72 && rng().chance(0.4) && !ch.flags.scholarship) {
      ch.flags.scholarship = true;
      const grant = rng().int(4000, 20000);
      E().addMoney(state, grant);
      yearLog.push({ text: '🎓 A scholarship offer: ' + ch.currency + fmt(grant) + '.', type: 'school' });
    }
  }

  const PETS = [
    { id: 'dog', emoji: '🐶', name: 'Dog', cost: 350, upkeep: 180, minAge: 6, maxAge: 14 },
    { id: 'cat', emoji: '🐱', name: 'Cat', cost: 220, upkeep: 110, minAge: 6, maxAge: 16 },
    { id: 'bird', emoji: '🐦', name: 'Bird', cost: 70, upkeep: 30, minAge: 6, maxAge: 12 },
    { id: 'fish', emoji: '🐟', name: 'Fish', cost: 25, upkeep: 12, minAge: 5, maxAge: 6 },
    { id: 'rabbit', emoji: '🐰', name: 'Rabbit', cost: 90, upkeep: 40, minAge: 6, maxAge: 9 },
    { id: 'horse', emoji: '🐴', name: 'Horse', cost: 3500, upkeep: 900, minAge: 16, maxAge: 28 }
  ];
  const PET_NAMES = ['Milo', 'Luna', 'Coco', 'Bear', 'Nori', 'Pip', 'Mochi', 'Bean', 'Kiki', 'Otis'];

  const petSystem = {
    kinds() { return PETS; },
    adopt(state, kindId) {
      const ch = state.char;
      ch.pets = ch.pets || [];
      if (ch.pets.length >= 3) return { ok: false, text: 'Three pets is the limit.' };
      const k = PETS.find((p) => p.id === kindId);
      if (!k) return { ok: false, text: 'No such pet.' };
      if (ch.age < k.minAge) return { ok: false, text: 'Too young for a ' + k.name.toLowerCase() + '.' };
      if (ch.money < k.cost) return { ok: false, text: 'You need ' + ch.currency + fmt(k.cost) + '.' };
      E().addMoney(state, -k.cost);
      const pet = { id: 'pet' + (++petSystem._n), kind: k.id, emoji: k.emoji, label: k.name, name: rng().pick(PET_NAMES), age: rng().int(0, 2), bond: 45, upkeep: k.upkeep, maxAge: k.maxAge };
      ch.pets.push(pet);
      E().applyEffect(state, { happiness: 6 });
      return { ok: true, text: k.emoji + ' ' + pet.name + ' is yours.' };
    },
    play(state, id) {
      const ch = state.char;
      const pet = (ch.pets || []).find((p) => p.id === id);
      if (!pet) return { ok: false, text: 'That pet is gone.' };
      if (pet.played === ch.age) return { ok: false, text: 'You already played with ' + pet.name + ' this year.' };
      pet.played = ch.age;
      pet.bond = clamp(pet.bond + rng().int(4, 10), 0, 100);
      E().applyEffect(state, { happiness: 3 });
      return { ok: true, text: pet.emoji + ' ' + pet.name + ' is happy. Bond ' + pet.bond + '.' };
    },
    rehome(state, id) {
      const ch = state.char;
      const pet = (ch.pets || []).find((p) => p.id === id);
      if (!pet) return { ok: false, text: 'That pet is gone.' };
      ch.pets = ch.pets.filter((p) => p.id !== id);
      E().applyEffect(state, { happiness: -6 });
      return { ok: true, text: 'You rehomed ' + pet.name + '.' };
    },
    yearly(state, yearLog) {
      const ch = state.char;
      if (!ch.pets || !ch.pets.length || ch.criminal.inPrison) return;
      const keep = [];
      ch.pets.forEach((pet) => {
        pet.age += 1;
        const bill = Math.min(Math.max(0, ch.money), pet.upkeep || 0);
        E().addMoney(state, -bill);
        pet.bond = clamp((pet.bond || 40) + rng().int(-4, 6), 0, 100);
        const old = pet.age > (pet.maxAge || 12) - 2;
        if (old && rng().chance(0.35 + (pet.age - pet.maxAge) * 0.08)) {
          yearLog.push({ text: pet.emoji + ' ' + pet.name + ' passed away at ' + pet.age + '.', type: 'death' });
          E().applyEffect(state, { happiness: -12 });
        } else {
          keep.push(pet);
          if (rng().chance(0.15)) yearLog.push({ text: pet.emoji + ' ' + pet.name + ' had a good year.', type: 'event' });
        }
      });
      ch.pets = keep;
    },
    _n: 1
  };

  const lifeSystem = {
    license(state) {
      const ch = state.char;
      if (ch.age < 16) return { ok: false, text: 'You can test at 16.' };
      if (ch.flags.license) return { ok: false, text: 'You already have a license.' };
      const fee = 60;
      if (ch.money < fee) return { ok: false, text: 'The test costs ' + ch.currency + fmt(fee) + '.' };
      E().addMoney(state, -fee);
      const pass = ch.stats.smarts * 0.6 + rng().int(0, 40) >= 55;
      if (!pass) return { ok: false, text: '🚗 You failed. Try again next year.' };
      ch.flags.license = true;
      E().applyEffect(state, { happiness: 4 });
      return { ok: true, text: '🚗 License. You can drive.' };
    },
    vacation(state) {
      const ch = state.char;
      if (ch.age < 8) return { ok: false, text: 'Too young to plan a trip.' };
      const cost = ch.age < 18 ? rng().int(80, 250) : rng().int(400, 2200);
      if (ch.money < cost) return { ok: false, text: 'A trip costs about ' + ch.currency + fmt(cost) + '.' };
      E().addMoney(state, -cost);
      const spots = ['the coast', 'a city you cannot pronounce', 'the mountains', 'a tiny island', 'your own couch, but fancier'];
      const where = rng().pick(spots);
      if (rng().chance(0.12)) {
        E().applyEffect(state, { happiness: -3, health: -2 });
        return { ok: true, text: '✈️ ' + where + '. You got sick and came home early.' };
      }
      E().applyEffect(state, { happiness: rng().int(5, 10), health: 1 });
      return { ok: true, text: '✈️ Trip to ' + where + '. Worth the ' + ch.currency + fmt(cost) + '.' };
    }
  };

  // expose
  eduSystem.statPack = SPORT_STATS;
  eduSystem.ensureTeam = ensureTeamStats;
  eduSystem.roster = roster;
  careerSystem.jobSport = JOB_SPORT;
  careerSystem.isSport = isSportJob;
  careerSystem.sync = ensureJobBars;
  RTP.eduSystem = eduSystem;
  RTP.careerSystem = careerSystem;
  RTP.crimeSystem = crimeSystem;
  RTP.loveSystem = loveSystem;
  RTP.assetSystem = assetSystem;
  RTP.casinoSystem = casinoSystem;
  RTP.activitySystem = activitySystem;
  RTP.powerSystem = powerSystem;
  RTP.petSystem = petSystem;
  RTP.lifeSystem = lifeSystem;
})();
