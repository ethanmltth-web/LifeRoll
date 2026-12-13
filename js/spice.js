/* LifeRoll — ten living systems.
   Habits, a rival, a secret, a keepsake, a promise, a rumor,
   a night out, a dream, birthdays, and favors.
   Passive bits tick every year. One of them can also stop the year
   with a real choice. */
(function () {
  const RTP = (window.RTP = window.RTP || {});
  const E = () => RTP.Engine;
  const rng = () => RTP.rng;
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

  const HABITS = [
    { id: 'gym', name: 'Gym', emoji: '🏋️', up: { health: 2, looks: 1 }, down: { happiness: -1 } },
    { id: 'books', name: 'Books', emoji: '📚', up: { smarts: 2 }, down: { happiness: -1 } },
    { id: 'night', name: 'Night owl', emoji: '🌙', up: { happiness: 2 }, down: { health: -2 } },
    { id: 'gossip', name: 'Gossip', emoji: '🗣️', up: { happiness: 2 }, down: { karma: -2 } },
    { id: 'hustle', name: 'Hustle', emoji: '💸', up: { money: 50 }, down: { health: -1 } },
    { id: 'kind', name: 'Kindness', emoji: '🤝', up: { karma: 2, happiness: 1 }, down: { money: 20 } }
  ];
  const SECRETS = [
    { id: 'crush', name: 'Hidden crush', emoji: '💌', perk: { happiness: 1 } },
    { id: 'cash', name: 'Hidden cash', emoji: '💵', perk: { money: 30 } },
    { id: 'lie', name: 'A fake story', emoji: '🎭', perk: { looks: 1 } },
    { id: 'talent', name: 'A quiet talent', emoji: '🎸', perk: { smarts: 1 } }
  ];
  const CHARMS = [
    { id: 'coin', name: 'Lucky coin', emoji: '🪙' },
    { id: 'jacket', name: 'Old jacket', emoji: '🧥' },
    { id: 'guitar', name: 'Beaten guitar', emoji: '🎸' },
    { id: 'letter', name: 'A letter', emoji: '✉️' },
    { id: 'watch', name: 'Cracked watch', emoji: '⌚' }
  ];
  const DREAMS = [
    { id: 'rich', name: 'Get rich', emoji: '💰' },
    { id: 'famous', name: 'Be famous', emoji: '🌟' },
    { id: 'family', name: 'Have a family', emoji: '🏡' },
    { id: 'free', name: 'Be free', emoji: '🕊️' },
    { id: 'feared', name: 'Be feared', emoji: '😈' }
  ];
  const NIGHTS = [
    { id: 'park', name: 'Park', emoji: '🌳', min: 6, cost: 0 },
    { id: 'diner', name: 'Diner', emoji: '🍔', min: 8, cost: 25 },
    { id: 'arcade', name: 'Arcade', emoji: '🕹️', min: 8, cost: 20 },
    { id: 'roof', name: 'Rooftop', emoji: '🌃', min: 16, cost: 40 },
    { id: 'club', name: 'Club', emoji: '🪩', min: 18, cost: 60 }
  ];
  const RUMORS = [
    'you cried in public',
    'you are secretly rich',
    'you cheated',
    'you are dating two people',
    'you are broke',
    'you talk to yourself'
  ];
  const PROMISES = [
    { id: 'kind', text: 'stay kind' },
    { id: 'health', text: 'take care of yourself' },
    { id: 'money', text: 'hold onto some money' }
  ];

  function bag(ch) {
    if (!ch.life) ch.life = {};
    const L = ch.life;
    L.habits = L.habits || [];
    L.favors = L.favors || [];
    return L;
  }
  function byId(list, id) { return list.find((x) => x.id === id); }
  function personName(ch) {
    const names = (RTP.data && RTP.data.names) || {};
    const pool = names[ch.country] || names.default || { male: ['Alex'], female: ['Sam'], last: ['Lee'] };
    const sex = rng().chance(0.5) ? 'male' : 'female';
    const firsts = sex === 'female' ? (pool.female || pool.male) : (pool.male || pool.female);
    return { sex: sex, name: rng().pick(firsts || ['Jordan']) + ' ' + rng().pick(pool.last || ['Lee']) };
  }
  function someone(ch) {
    const alive = (ch.relationships || []).filter((r) => r.alive && r.type !== 'classmate');
    return alive.length ? rng().pick(alive) : null;
  }
  function palsOf(ch) {
    return (ch.relationships || []).filter((r) => r.alive && (r.friend || r.type === 'friend' || r.type === 'partner' || r.type === 'spouse' || r.type === 'sibling' || r.rel >= 55));
  }
  function choice(text, out, eff, spice) {
    const c = { text: text, out: out };
    if (eff) c.eff = eff;
    if (spice) c.spice = spice;
    return c;
  }
  function card(id, emoji, title, text, choices) {
    return { id: 'spice_' + id + '_' + (RTP._spiceN = (RTP._spiceN || 0) + 1), emoji: emoji, title: title, text: text, type: 'event', choices: choices };
  }

  function tickHabits(state, yearLog) {
    const ch = state.char;
    const L = bag(ch);
    let logged = false;
    L.habits.forEach((h) => {
      const spec = byId(HABITS, h.id);
      if (!spec) return;
      h.years = (h.years || 0) + 1;
      h.grip = clamp((h.grip || 10) + rng().int(4, 9), 0, 100);
      const eff = Object.assign({}, spec.up);
      Object.keys(spec.down || {}).forEach((k) => {
        if (k === 'money') return;
        eff[k] = (eff[k] || 0) + spec.down[k];
      });
      E().applyEffect(state, eff);
      if (spec.up.money) E().addMoney(state, spec.up.money + rng().int(0, 20));
      if (spec.down.money) E().addMoney(state, -Math.min(Math.max(0, ch.money), spec.down.money));
      if (!logged && rng().chance(0.7)) {
        logged = true;
        yearLog.push({ text: spec.emoji + ' ' + spec.name + ' still has you. Grip ' + h.grip + '.', type: 'event' });
      }
    });
  }

  function tickRumor(state, yearLog) {
    const ch = state.char;
    const L = bag(ch);
    if (!L.rumor) return;
    L.rumor.years -= 1;
    ch.stats.happiness = clamp(ch.stats.happiness - 2, 0, 100);
    if (L.rumor.years <= 0) {
      yearLog.push({ text: '🗯️ People got bored of the rumor that ' + L.rumor.text + '.', type: 'event' });
      L.rumor = null;
    }
  }

  function tickSecret(state) {
    const L = bag(state.char);
    const s = L.secret;
    if (!s) return;
    const spec = byId(SECRETS, s.id);
    s.heat = clamp((s.heat || 8) + rng().int(6, 12), 0, 100);
    if (spec && spec.perk) E().applyEffect(state, spec.perk);
  }

  function tickDream(state, yearLog) {
    const ch = state.char;
    const d = bag(ch).dream;
    if (!d) return;
    let gain = 0;
    if (d.id === 'rich' && (ch.money > 8000 || (ch.job && ch.job.salary > 35000))) gain = 5;
    if (d.id === 'famous' && (((ch.power.fame && ch.power.fame.level) || 0) > 0 || (ch.education && (ch.education.popularity || 0) > 65))) gain = 5;
    if (d.id === 'family' && (E().partner(ch) || (E().children(ch) || []).length)) gain = 6;
    if (d.id === 'free' && !ch.job && !(ch.criminal && ch.criminal.inPrison) && ch.stats.happiness >= 55) gain = 4;
    if (d.id === 'feared' && ((ch.criminal && ch.criminal.notoriety > 15) || ch.stats.karma < -8)) gain = 5;
    if (!gain) return;
    const before = d.progress || 0;
    d.progress = clamp(before + gain, 0, 100);
    if (before < 80 && d.progress >= 80) yearLog.push({ text: '🌟 Your dream, ' + d.name + ', is close.', type: 'legacy' });
  }

  function tickRival(state) {
    const ch = state.char;
    const L = bag(ch);
    if (ch.age >= 10 && !L.rival) {
      const who = personName(ch);
      const rel = E().addRelationship(ch, { type: 'rival', name: who.name, sex: who.sex, age: Math.max(8, ch.age - rng().int(0, 2)), rel: 25 });
      L.rival = { id: rel.id, name: rel.name, score: 1 };
    }
    if (!L.rival) return;
    const rel = (ch.relationships || []).find((r) => r.id === L.rival.id && r.alive);
    if (!rel) { L.rival = null; return; }
    const you = (ch.stats.smarts + ch.stats.looks) / 2 + (ch.job ? 10 : 0);
    L.rival.score = clamp((L.rival.score || 0) + (you >= 62 ? -1 : 1), -8, 8);
  }

  function promiseKept(ch, p) {
    if (!p) return false;
    if (p.id === 'kind') return ch.stats.karma >= (p.karma || 0);
    if (p.id === 'health') return ch.stats.health >= (p.health || 0) - 2;
    if (p.id === 'money') return ch.money >= Math.round((p.money || 0) * 0.8);
    return false;
  }

  function dreamCard(state) {
    const ch = state.char;
    return card('dream', '🌟', 'A dream', 'Someone asks what you actually want from this life.', DREAMS.map((d) => choice(d.emoji + ' ' + d.name, 'You chose: ' + d.name + '.', null, { dream: d.id })));
  }
  function birthdayCard(state) {
    const ch = state.char;
    return card('bday', '🎂', 'Birthday', 'You turn ' + ch.age + '.', [
      choice('Throw a party', 'You tried to throw a party.', null, { birthday: 'party' }),
      choice('Keep it quiet', 'A quiet birthday.', { happiness: 2 }),
      choice('Skip it', 'You skipped your birthday.', { happiness: -3, karma: -1 })
    ]);
  }
  function rivalCard(state) {
    const ch = state.char;
    const r = bag(ch).rival;
    const ahead = (r.score || 0) > 0;
    const line = ahead ? r.name + ' is ahead of you again.' : 'You are ahead of ' + r.name + '. They hate it.';
    return card('rival', '⚔️', 'Rival', line, [
      choice('Clap back', 'You clapped back.', { happiness: -1 }, { rival: 'clap' }),
      choice('Ignore them', 'You let it go.', { happiness: 1 }, { rival: 'ignore' }),
      choice('Call a truce', 'You offered a truce.', { happiness: 2 }, { rival: 'truce' })
    ]);
  }
  function rumorCard(state) {
    const ch = state.char;
    const text = rng().pick(RUMORS);
    bag(ch)._rumorDraft = text;
    return card('rumor', '🗯️', 'Rumor', 'A rumor starts: ' + text + '.', [
      choice('Deny it', 'You denied it.', { happiness: -2 }, { rumor: 'deny' }),
      choice('Own it', 'You owned it.', { happiness: 2, karma: 1 }, { rumor: 'own' }),
      choice('Spread a worse one', 'You threw a worse rumor.', { karma: -3 }, { rumor: 'spread' })
    ]);
  }
  function promiseAskCard(state) {
    const who = someone(state.char);
    if (!who) return null;
    const p = rng().pick(PROMISES);
    bag(state.char)._promiseDraft = { id: p.id, text: p.text, whoId: who.id, who: who.name };
    return card('promise', '🤞', 'Promise', who.name + ' asks you to promise you will ' + p.text + '.', [
      choice('Promise', 'You promised ' + who.name + '.', null, { promise: 'make' }),
      choice('Dodge it', 'You dodged the promise.', null, { promise: 'dodge' })
    ]);
  }
  function promiseDueCard(state) {
    const p = bag(state.char).promise;
    return card('promisedue', '🤞', 'Your word', 'You promised ' + p.who + ' you would ' + p.text + '.', [
      choice('Say you kept it', 'You talked about the promise.', null, { promise: 'keep' }),
      choice('Admit you broke it', 'You admitted it.', { karma: 1, happiness: -2 }, { promise: 'break' })
    ]);
  }
  function leakCard(state) {
    const s = bag(state.char).secret;
    const spec = byId(SECRETS, s.id) || SECRETS[0];
    return card('leak', spec.emoji, 'Secret', 'People are close to finding out: ' + spec.name + '.', [
      choice('Confess', 'You confessed.', { karma: 2, happiness: -2 }, { secret: 'confess' }),
      choice('Deny it', 'You denied the secret.', null, { secret: 'deny' }),
      choice('Lean into it', 'You stopped hiding.', { happiness: 3 }, { secret: 'lean' })
    ]);
  }
  function charmCard(state) {
    const c = bag(state.char).charm;
    return card('charm', c.emoji, c.name, 'Your ' + c.name.toLowerCase() + ' almost walks out of your life.', [
      choice('Chase it', 'You chased it down.', { health: -1 }, { charm: 'keep' }),
      choice('Let it go', 'You let it go.', { happiness: -2 }, { charm: 'drop' })
    ]);
  }
  function favorCard(state) {
    const ch = state.char;
    const L = bag(ch);
    const owed = (L.favors || []).find((f) => f.dir === 'you');
    if (owed && rng().chance(0.65)) {
      L._favorId = owed.id;
      return card('favor', '🤝', 'Favor', owed.name + ' wants the favor you owe.', [
        choice('Pay them back', 'You paid the favor.', null, { favor: 'pay' }),
        choice('Ghost them', 'You ghosted them.', { karma: -2, happiness: -1 }, { favor: 'ghost' })
      ]);
    }
    const who = someone(ch);
    if (!who) return null;
    L._favorWho = who.id;
    return card('favor2', '🤝', 'Favor', who.name + ' can cover for you. It will not be free.', [
      choice('Let them', 'You let them cover for you.', { happiness: 2 }, { favor: 'owe' }),
      choice('Cover for them instead', 'You covered for them.', { karma: 1 }, { favor: 'earn' }),
      choice('No thanks', 'You stayed out of it.', null)
    ]);
  }
  function secretOfferCard(state) {
    const s = rng().pick(SECRETS);
    bag(state.char)._secretDraft = s.id;
    return card('secretoffer', s.emoji, 'A secret', 'You could keep something to yourself: ' + s.name + '.', [
      choice('Keep it', 'You kept it quiet.', null, { secret: 'start' }),
      choice('Let it go', 'You did not start a secret.', { karma: 1 })
    ]);
  }
  function charmFindCard(state) {
    const c = rng().pick(CHARMS);
    bag(state.char)._charmDraft = c.id;
    return card('charmfind', c.emoji, 'Found', 'You find ' + c.name.toLowerCase() + '.', [
      choice('Keep it', 'You kept it.', { happiness: 1 }, { charm: 'take' }),
      choice('Leave it', 'You left it.', null)
    ]);
  }

  function milestone(age) { return age === 8 || age === 16 || age === 18 || age === 21 || age === 30 || age === 50; }

  function pickCard(state) {
    const ch = state.char;
    const L = bag(ch);
    const tries = [];
    if (L.promise && ch.age >= L.promise.due) tries.push(() => promiseDueCard(state));
    if (L.secret && L.secret.heat >= 58) tries.push(() => leakCard(state));
    if ((ch.age === 8 || ch.age === 16 || ch.age === 25) && (!L.dream || (L.dream.setAge || 0) < ch.age)) tries.push(() => dreamCard(state));
    if (ch.age >= 1 && (milestone(ch.age) || rng().chance(0.12))) tries.push(() => birthdayCard(state));
    if (L.rival && rng().chance(0.32)) tries.push(() => rivalCard(state));
    if (!L.rumor && ch.age >= 8 && rng().chance(0.16)) tries.push(() => rumorCard(state));
    if (!L.promise && ch.age >= 10 && rng().chance(0.16)) tries.push(() => promiseAskCard(state));
    if (L.charm && rng().chance(0.12)) tries.push(() => charmCard(state));
    if (ch.age >= 8 && rng().chance(0.18)) tries.push(() => favorCard(state));
    if (!L.secret && ch.age >= 13 && rng().chance(0.1)) tries.push(() => secretOfferCard(state));
    if (!L.charm && ch.age >= 7 && rng().chance(0.1)) tries.push(() => charmFindCard(state));
    for (let i = 0; i < tries.length; i++) {
      const next = tries[i]();
      if (next) return next;
    }
    return null;
  }

  function yearly(state, yearLog) {
    const ch = state.char;
    state._spiceCard = null;
    if (!ch || !ch.alive) return;
    tickHabits(state, yearLog);
    if (ch.criminal && ch.criminal.inPrison) return;
    tickRumor(state, yearLog);
    tickSecret(state);
    tickDream(state, yearLog);
    tickRival(state);
    const next = pickCard(state);
    if (next) state._spiceCard = next;
  }

  function apply(state, spice) {
    const ch = state.char;
    const L = bag(ch);
    if (!spice) return null;
    if (spice.dream) {
      const d = byId(DREAMS, spice.dream);
      if (d) L.dream = { id: d.id, name: d.name, emoji: d.emoji, progress: L.dream && L.dream.id === d.id ? L.dream.progress : 0, setAge: ch.age };
      return d ? d.emoji + ' Your dream is to ' + d.name.toLowerCase() + '.' : null;
    }
    if (spice.birthday === 'party') {
      const n = palsOf(ch).length;
      const cost = Math.min(Math.max(0, ch.money), n ? 25 + n * 15 : 10);
      if (cost) E().addMoney(state, -cost);
      const happy = n ? 4 + Math.min(6, n) : 1;
      ch.stats.happiness = clamp(ch.stats.happiness + happy, 0, 100);
      if (!n) return '🎂 Nobody came. You ate the cake alone.';
      return '🎂 ' + n + ' people came.' + (cost ? ' It cost ' + ch.currency + E().fmt(cost) + '.' : '');
    }
    if (spice.rival && L.rival) {
      const rel = (ch.relationships || []).find((r) => r.id === L.rival.id);
      if (spice.rival === 'clap') {
        L.rival.score = clamp((L.rival.score || 0) - 2, -8, 8);
        return '⚔️ You got in ' + L.rival.name + "'s face. Score " + L.rival.score + '.';
      }
      if (spice.rival === 'ignore') {
        L.rival.score = clamp((L.rival.score || 0) + 1, -8, 8);
        return '⚔️ You ignored ' + L.rival.name + '. They pulled further ' + ((L.rival.score || 0) > 0 ? 'ahead' : 'behind') + '.';
      }
      L.rival.score = clamp(Math.round((L.rival.score || 0) / 2), -8, 8);
      if (rel) rel.rel = clamp(rel.rel + 12, 0, 100);
      if ((L.rival.score || 0) <= 0 && rel && rng().chance(0.45)) {
        rel.type = 'friend';
        const name = L.rival.name;
        L.rival = null;
        return '🤝 ' + name + ' is not your rival anymore.';
      }
      return '🤝 You and ' + L.rival.name + ' called a truce.';
    }
    if (spice.rumor) {
      if (spice.rumor === 'own') { L.rumor = null; return '🗯️ You owned the rumor. It lost its teeth.'; }
      if (spice.rumor === 'spread') {
        L.rumor = { text: 'you started a worse rumor', years: 2 };
        return '🗯️ You spread something worse. It can still swing back.';
      }
      L.rumor = { text: L._rumorDraft || 'something about you', years: rng().int(1, 3) };
      return '🗯️ You denied it. People will chew on it for a bit.';
    }
    if (spice.promise === 'make' && L._promiseDraft) {
      const d = L._promiseDraft;
      L.promise = { id: d.id, text: d.text, who: d.who, whoId: d.whoId, due: ch.age + rng().int(2, 4), karma: ch.stats.karma, health: ch.stats.health, money: ch.money };
      const who = (ch.relationships || []).find((r) => r.id === d.whoId);
      if (who) who.rel = clamp(who.rel + 6, 0, 100);
      return '🤞 You promised ' + d.who + ' you would ' + d.text + '.';
    }
    if (spice.promise === 'dodge' && L._promiseDraft) {
      const who = (ch.relationships || []).find((r) => r.id === L._promiseDraft.whoId);
      if (who) who.rel = clamp(who.rel - 8, 0, 100);
      return '🤞 ' + L._promiseDraft.who + ' noticed you dodge.';
    }
    if (spice.promise === 'keep' && L.promise) {
      const ok = promiseKept(ch, L.promise);
      const who = (ch.relationships || []).find((r) => r.id === L.promise.whoId);
      const name = L.promise.who;
      L.promise = null;
      if (ok) {
        if (who) who.rel = clamp(who.rel + 10, 0, 100);
        ch.stats.karma = clamp(ch.stats.karma + 2, -100, 100);
        return '🤞 You kept your word to ' + name + '.';
      }
      if (who) who.rel = clamp(who.rel - 12, 0, 100);
      ch.stats.happiness = clamp(ch.stats.happiness - 3, 0, 100);
      return '🤞 ' + name + ' already knew you had not kept it.';
    }
    if (spice.promise === 'break' && L.promise) {
      const who = (ch.relationships || []).find((r) => r.id === L.promise.whoId);
      const name = L.promise.who;
      if (who) who.rel = clamp(who.rel - 6, 0, 100);
      L.promise = null;
      return '🤞 You told ' + name + ' the truth. It still hurt.';
    }
    if (spice.secret === 'start') {
      const spec = byId(SECRETS, L._secretDraft || 'talent');
      if (spec) L.secret = { id: spec.id, name: spec.name, emoji: spec.emoji, heat: 12 };
      return spec ? spec.emoji + ' You are hiding: ' + spec.name + '.' : null;
    }
    if (spice.secret === 'confess' || spice.secret === 'lean') {
      const name = L.secret ? L.secret.name : 'it';
      L.secret = null;
      return spice.secret === 'lean' ? 'You let ' + name + ' into the open.' : 'You confessed ' + name + '.';
    }
    if (spice.secret === 'deny' && L.secret) {
      if (rng().chance(0.5)) {
        L.secret.heat = 20;
        return 'The secret slipped back into the dark.';
      }
      const name = L.secret.name;
      L.secret = null;
      ch.stats.happiness = clamp(ch.stats.happiness - 6, 0, 100);
      ch.stats.karma = clamp(ch.stats.karma - 1, -100, 100);
      return name + ' blew up anyway.';
    }
    if (spice.charm === 'take') {
      const spec = byId(CHARMS, L._charmDraft || 'coin');
      if (spec) L.charm = { id: spec.id, name: spec.name, emoji: spec.emoji, shown: -1 };
      return spec ? spec.emoji + ' You kept the ' + spec.name.toLowerCase() + '.' : null;
    }
    if (spice.charm === 'drop') { L.charm = null; return 'You let the keepsake go.'; }
    if (spice.charm === 'keep' && L.charm) return L.charm.emoji + ' You still have the ' + L.charm.name.toLowerCase() + '.';
    if (spice.favor === 'owe' && L._favorWho) {
      const who = (ch.relationships || []).find((r) => r.id === L._favorWho);
      if (who) L.favors.push({ id: who.id, name: who.name, dir: 'you' });
      return who ? '🤝 You owe ' + who.name + ' now.' : null;
    }
    if (spice.favor === 'earn' && L._favorWho) {
      const who = (ch.relationships || []).find((r) => r.id === L._favorWho);
      if (who) {
        who.rel = clamp(who.rel + 6, 0, 100);
        L.favors.push({ id: who.id, name: who.name, dir: 'them' });
      }
      return who ? '🤝 ' + who.name + ' owes you.' : null;
    }
    if (spice.favor === 'pay' || spice.favor === 'ghost') {
      const i = L.favors.findIndex((f) => f.dir === 'you' && (!L._favorId || f.id === L._favorId));
      const f = i >= 0 ? L.favors[i] : null;
      if (i >= 0) L.favors.splice(i, 1);
      if (spice.favor === 'pay') {
        const pay = Math.min(Math.max(0, ch.money), rng().int(20, 80));
        if (pay) E().addMoney(state, -pay);
        if (f) {
          const who = (ch.relationships || []).find((r) => r.id === f.id);
          if (who) who.rel = clamp(who.rel + 8, 0, 100);
        }
        return '🤝 You paid ' + (f ? f.name : 'them') + ' back.';
      }
      if (f) {
        const who = (ch.relationships || []).find((r) => r.id === f.id);
        if (who) who.rel = clamp(who.rel - 14, 0, 100);
      }
      return '🤝 You ghosted ' + (f ? f.name : 'them') + '. They will remember.';
    }
    return null;
  }

  function blurb(ch) {
    const L = bag(ch);
    const bits = [];
    if (L.dream) bits.push(L.dream.emoji + ' ' + L.dream.name + ' ' + L.dream.progress);
    if (L.rival) bits.push('⚔️ ' + L.rival.name.split(' ')[0] + ' ' + L.rival.score);
    if (L.habits.length) bits.push(L.habits.map((h) => (byId(HABITS, h.id) || {}).emoji || '🔁').join(''));
    if (L.secret) bits.push(L.secret.emoji + ' ' + L.secret.name);
    if (L.charm) bits.push(L.charm.emoji + ' ' + L.charm.name);
    if (L.rumor) bits.push('🗯️ Rumor');
    if (L.promise) bits.push('🤞 Promise');
    return bits.join(' ');
  }

  function startHabit(state, id) {
    const ch = state.char;
    const L = bag(ch);
    const spec = byId(HABITS, id);
    if (!spec) return { ok: false, text: 'That habit is gone.' };
    if (ch.age < 8) return { ok: false, text: 'Too young for that habit.' };
    if (L.habits.some((h) => h.id === id)) return { ok: false, text: 'You already have ' + spec.name + '.' };
    if (L.habits.length >= 2) return { ok: false, text: 'Two habits is the max. Quit one.' };
    L.habits.push({ id: spec.id, grip: 12, years: 0 });
    return { ok: true, text: spec.emoji + ' You picked up ' + spec.name + '.' };
  }
  function quitHabit(state, id) {
    const L = bag(state.char);
    const i = L.habits.findIndex((h) => h.id === id);
    if (i < 0) return { ok: false, text: 'You do not have that habit.' };
    const h = L.habits[i];
    const spec = byId(HABITS, id) || { name: id, emoji: '🔁' };
    if (h.grip >= 65 && rng().chance(0.55)) {
      h.grip = clamp(h.grip - 6, 0, 100);
      return { ok: false, text: spec.emoji + ' You tried to quit ' + spec.name + '. It won. Grip ' + h.grip + '.' };
    }
    L.habits.splice(i, 1);
    return { ok: true, text: spec.emoji + ' You dropped ' + spec.name + '.' };
  }
  function goNight(state, id) {
    const ch = state.char;
    const L = bag(ch);
    const spot = byId(NIGHTS, id);
    if (!spot) return { ok: false, text: 'That spot is closed.' };
    if (ch.age < spot.min) return { ok: false, text: 'Too young for the ' + spot.name.toLowerCase() + '.' };
    if (L.nightAge === ch.age) return { ok: false, text: 'You already went out this year.' };
    if (ch.money < spot.cost) return { ok: false, text: 'The ' + spot.name.toLowerCase() + ' costs ' + ch.currency + spot.cost + '.' };
    L.nightAge = ch.age;
    if (spot.cost) E().addMoney(state, -spot.cost);
    if (spot.id === 'club' && ch.stats.looks < 38) {
      ch.stats.happiness = clamp(ch.stats.happiness - 3, 0, 100);
      return { ok: false, text: spot.emoji + ' The club turned you away.' };
    }
    let happy = spot.id === 'park' ? 3 : spot.id === 'club' ? 7 : 4;
    if (spot.id === 'arcade') ch.stats.smarts = clamp(ch.stats.smarts + 1, 0, 100);
    if (spot.id === 'roof' && L.dream) L.dream.progress = clamp((L.dream.progress || 0) + 4, 0, 100);
    ch.stats.happiness = clamp(ch.stats.happiness + happy, 0, 100);
    let extra = '';
    if (rng().chance(spot.id === 'park' || spot.id === 'club' ? 0.35 : 0.15)) {
      const who = personName(ch);
      E().addRelationship(ch, { type: 'friend', name: who.name, sex: who.sex, age: ch.age + rng().int(-3, 5), rel: rng().int(25, 45) });
      extra = ' You met ' + who.name + '.';
    } else if (palsOf(ch).length && rng().chance(0.4)) {
      const pal = rng().pick(palsOf(ch));
      pal.rel = clamp(pal.rel + rng().int(3, 8), 0, 100);
      extra = ' ' + pal.name + ' came with you.';
    }
    return { ok: true, text: spot.emoji + ' Night at the ' + spot.name.toLowerCase() + '.' + extra };
  }
  function startSecret(state, id) {
    const ch = state.char;
    const L = bag(ch);
    const spec = byId(SECRETS, id);
    if (!spec) return { ok: false, text: 'That secret is gone.' };
    if (ch.age < 10) return { ok: false, text: 'Too young to keep that.' };
    if (L.secret) return { ok: false, text: 'You are already hiding ' + L.secret.name + '.' };
    L.secret = { id: spec.id, name: spec.name, emoji: spec.emoji, heat: 10 };
    return { ok: true, text: spec.emoji + ' You are hiding: ' + spec.name + '.' };
  }
  function dropSecret(state) {
    const L = bag(state.char);
    if (!L.secret) return { ok: false, text: 'You have no secret.' };
    const name = L.secret.name;
    L.secret = null;
    return { ok: true, text: 'You let go of ' + name + '.' };
  }
  function takeCharm(state, id) {
    const ch = state.char;
    const L = bag(ch);
    const spec = byId(CHARMS, id);
    if (!spec) return { ok: false, text: 'That keepsake is gone.' };
    if (L.charm) return { ok: false, text: 'You already carry ' + L.charm.name + '. Drop it first.' };
    L.charm = { id: spec.id, name: spec.name, emoji: spec.emoji, shown: -1 };
    return { ok: true, text: spec.emoji + ' You carry the ' + spec.name.toLowerCase() + '.' };
  }
  function dropCharm(state) {
    const L = bag(state.char);
    if (!L.charm) return { ok: false, text: 'You are not carrying anything.' };
    const name = L.charm.name;
    L.charm = null;
    return { ok: true, text: 'You dropped the ' + name.toLowerCase() + '.' };
  }
  function showCharm(state) {
    const ch = state.char;
    const L = bag(ch);
    if (!L.charm) return { ok: false, text: 'Nothing to show.' };
    if (L.charm.shown === ch.age) return { ok: false, text: 'You already showed it off this year.' };
    L.charm.shown = ch.age;
    ch.stats.happiness = clamp(ch.stats.happiness + 2, 0, 100);
    ch.stats.looks = clamp(ch.stats.looks + 1, 0, 100);
    if (L.charm.id === 'coin' && rng().chance(0.5)) {
      const n = rng().int(10, 60);
      E().addMoney(state, n);
      return { ok: true, text: L.charm.emoji + ' The coin paid you ' + ch.currency + n + '.' };
    }
    return { ok: true, text: L.charm.emoji + ' You showed off the ' + L.charm.name.toLowerCase() + '.' };
  }
  function callFavor(state) {
    const ch = state.char;
    const L = bag(ch);
    const i = (L.favors || []).findIndex((f) => f.dir === 'them');
    if (i < 0) return { ok: false, text: 'Nobody owes you.' };
    const f = L.favors[i];
    L.favors.splice(i, 1);
    if (L.rumor && rng().chance(0.6)) {
      L.rumor = null;
      return { ok: true, text: '🤝 ' + f.name + ' killed the rumor for you.' };
    }
    const n = rng().int(30, 120);
    E().addMoney(state, n);
    ch.stats.happiness = clamp(ch.stats.happiness + 2, 0, 100);
    return { ok: true, text: '🤝 ' + f.name + ' came through with ' + ch.currency + n + '.' };
  }

  function onDeath(state) {
    const d = state.char.life && state.char.life.dream;
    if (!d) return;
    const line = d.progress >= 80 ? 'You nearly lived the dream: ' + d.name + '.' : 'You chased a dream: ' + d.name + '.';
    E().log(state, '🌟 ' + line, 'legacy');
  }

  RTP.spice = {
    yearly: yearly,
    apply: apply,
    blurb: blurb,
    onDeath: onDeath,
    habits: () => HABITS,
    secrets: () => SECRETS,
    charms: () => CHARMS,
    nights: () => NIGHTS,
    startHabit: startHabit,
    quitHabit: quitHabit,
    goNight: goNight,
    startSecret: startSecret,
    dropSecret: dropSecret,
    takeCharm: takeCharm,
    dropCharm: dropCharm,
    showCharm: showCharm,
    callFavor: callFavor,
    owesYou: (ch) => (bag(ch).favors || []).some((f) => f.dir === 'them')
  };
})();
