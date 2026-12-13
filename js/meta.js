/* LifeRoll — ribbons, challenge lives, and the chaos flag.
   Ribbons persist across lives in localStorage. Challenge and chaos
   live on the save (state.settings) so a life stays in one mode. */
(function () {
  const RTP = (window.RTP = window.RTP || {});
  const RIBBON_KEY = 'lifeRoll.ribbons.v1';

  const RIBBONS = [
    { id: 'job', name: 'First Paycheck', hint: 'Get hired', test: (s) => !!s.char.job || s.char.log.some((l) => /Hired as/.test(l.text)) },
    { id: 'married', name: 'Married', hint: 'Get married', test: (s) => s.char.relationships.some((r) => r.type === 'spouse' || r.married) },
    { id: 'million', name: 'Millionaire', hint: 'Be worth $1,000,000', test: (s) => RTP.Engine.netWorth(s.char) >= 1e6 },
    { id: 'prison', name: 'Behind Bars', hint: 'Get convicted', test: (s) => s.char.criminal.inPrison || s.char.criminal.record.length > 0 },
    { id: 'president', name: 'President', hint: 'Win the presidency', test: (s) => s.char.power.politics.level >= 5 || !!s.char.flags.headOfState },
    { id: 'happy', name: 'Died Happy', hint: 'Die with happiness at 80% or more', test: (s, ctx) => !!(ctx && ctx.death) && s.char.stats.happiness >= 80 },
    { id: 'parent', name: 'Parent', hint: 'Have a child', test: (s) => s.char.relationships.some((r) => r.type === 'child') },
    { id: 'grad', name: 'Graduate', hint: 'Earn a degree', test: (s) => s.char.education.degrees.length > 0 }
  ];

  const CHALLENGES = [
    { id: 'rags', name: 'Rags to Riches', blurb: 'Born poor. Die worth $1M or more.', win: 'You climbed out.', lose: 'You never made the million.', test: (s) => RTP.Engine.netWorth(s.char) >= 1e6 },
    { id: 'clean', name: 'Stay Clean', blurb: 'Finish with no convictions.', win: 'Your record is spotless.', lose: 'You were convicted.', test: (s) => s.char.criminal.record.length === 0 },
    { id: 'happy', name: 'Die Happy', blurb: 'Die with happiness at 70% or higher.', win: 'You left smiling.', lose: 'Happiness was too low.', test: (s) => s.char.stats.happiness >= 70 },
    { id: 'power', name: 'Seize Power', blurb: 'Become President.', win: 'You ruled the nation.', lose: 'You never took the top office.', test: (s) => s.char.power.politics.level >= 5 || !!s.char.flags.headOfState }
  ];

  function loadOwned() {
    try {
      const raw = localStorage.getItem(RIBBON_KEY);
      const ids = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(ids) ? ids : []);
    } catch (e) { return new Set(); }
  }
  function saveOwned(set) {
    try { localStorage.setItem(RIBBON_KEY, JSON.stringify([...set])); } catch (e) {}
  }

  function byId(id) { return RIBBONS.find((r) => r.id === id) || null; }

  function list() {
    const owned = loadOwned();
    return RIBBONS.map((r) => ({ id: r.id, name: r.name, hint: r.hint, owned: owned.has(r.id) }));
  }

  function scan(state, ctx) {
    if (!state || !state.char) return [];
    const owned = loadOwned();
    const fresh = [];
    state.char.flags = state.char.flags || {};
    state.char.flags.ribbonUnlocks = state.char.flags.ribbonUnlocks || [];
    RIBBONS.forEach((r) => {
      if (owned.has(r.id)) return;
      if (!r.test(state, ctx || {})) return;
      owned.add(r.id);
      fresh.push(r);
      if (!state.char.flags.ribbonUnlocks.includes(r.id)) state.char.flags.ribbonUnlocks.push(r.id);
    });
    if (fresh.length) saveOwned(owned);
    return fresh;
  }

  function grade(state) {
    const id = state.settings && state.settings.challenge;
    const c = CHALLENGES.find((x) => x.id === id);
    if (!c) return null;
    const cleared = !!c.test(state);
    return { id: c.id, name: c.name, cleared, detail: cleared ? c.win : c.lose };
  }

  RTP.Meta = { RIBBONS, CHALLENGES, list, scan, grade, byId, loadOwned };
})();
