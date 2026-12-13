/* Extra short events so a year is not the same card twice. */
(function () {
  const D = ((window.RTP = window.RTP || {}).data = (window.RTP.data || {}));
  const ev = (o) => o;
  const choice = (text, eff, outcome) => outcome ? { text, outcomes: outcome } : { text, eff };
  const add = [
    ev({ id: 'fx_locker', emoji: '🔒', title: 'Locker', cat: 'school', type: 'school', weight: 4, text: 'Your locker will not open. Class starts in two minutes.', cond: { minAge: 12, maxAge: 17, inSchool: true }, choices: [
      choice('Kick it', null, [{ w: 2, text: 'It popped. So did your toe.', eff: { happiness: 1, health: -2 } }, { w: 1, text: 'A teacher saw. Detention.', eff: { happiness: -4, karma: -1 } }]),
      choice('Ask for help', { happiness: 2, karma: 1 })
    ] }),
    ev({ id: 'fx_tryout_note', emoji: '📋', title: 'Tryouts', cat: 'school', type: 'school', weight: 4, text: 'Tryouts are posted. People are already talking.', cond: { minAge: 11, maxAge: 17, inSchool: true }, choices: [
      choice('Sign up', { happiness: 2, health: 1 }),
      choice('Walk past', { happiness: -1 })
    ] }),
    ev({ id: 'fx_substitute', emoji: '🧑‍🏫', title: 'Substitute', cat: 'school', type: 'school', weight: 3, text: 'A substitute is lost. The class is not helping.', cond: { minAge: 11, maxAge: 17, inSchool: true }, choices: [
      choice('Help them', { smarts: 1, karma: 2, happiness: 2 }),
      choice('Join the chaos', { happiness: 3, karma: -2 })
    ] }),
    ev({ id: 'fx_parttime', emoji: '🕒', title: 'Hours', cat: 'work', type: 'money', weight: 4, text: 'They offer extra hours this week.', cond: { minAge: 16, hasJob: true }, choices: [
      choice('Take them', { money: 400, happiness: -2, health: -1 }),
      choice('Keep your night', { happiness: 3 })
    ] }),
    ev({ id: 'fx_rival', emoji: '😠', title: 'Rival', cat: 'work', type: 'work', weight: 3, text: 'A coworker wants the same promotion.', cond: { minAge: 20, hasJob: true }, choices: [
      choice('Outwork them', null, [{ w: 2, text: 'You edged them out.', eff: { happiness: 4, salary: 1500 } }, { w: 1, text: 'They still got it.', eff: { happiness: -4 } }]),
      choice('Wish them luck', { karma: 2, happiness: 1 })
    ] }),
    ev({ id: 'fx_stray', emoji: '🐱', title: 'Stray', cat: 'life', type: 'event', weight: 4, text: 'A stray follows you home.', cond: { minAge: 8, maxAge: 70 }, choices: [
      choice('Feed it', { happiness: 3, karma: 2, money: -15 }),
      choice('Keep walking', { happiness: -1 })
    ] }),
    ev({ id: 'fx_foundphone', emoji: '📱', title: 'Phone', cat: 'life', type: 'money', weight: 3, text: 'You find a phone on a bench in town.', cond: { minAge: 12 }, choices: [
      choice('Turn it in', { karma: 4, happiness: 2 }),
      choice('Keep it', null, [{ w: 1, text: 'It was locked. Useless, and you feel worse.', eff: { karma: -3, happiness: -2 } }, { w: 1, text: 'You sold it fast.', eff: { money: 180, karma: -6 } }])
    ] }),
    ev({ id: 'fx_audition', emoji: '🎬', title: 'Audition', cat: 'fame', type: 'fame', weight: 3, text: 'An open audition. They need someone today.', cond: { minAge: 16, maxAge: 40 }, choices: [
      choice('Go', null, [{ w: 1, text: 'You booked a tiny part.', eff: { fame: 4, happiness: 6, money: 300 } }, { w: 3, text: 'You did not book it. The story is still good.', eff: { happiness: -1 } }]),
      choice('Skip it', { happiness: 0 })
    ] }),
    ev({ id: 'fx_street', emoji: '🎸', title: 'Street', cat: 'money', type: 'money', weight: 3, text: 'The corner is empty. You could perform.', cond: { minAge: 14, maxAge: 35 }, choices: [
      choice('Play', null, [{ w: 2, text: 'A small crowd paid you.', eff: { money: 60, happiness: 4, fame: 1 } }, { w: 1, text: 'One person clapped. It was your friend.', eff: { happiness: 1 } }]),
      choice('Keep walking', { happiness: 0 })
    ] }),
    ev({ id: 'fx_double', emoji: '👯', title: 'Lookalike', cat: 'life', type: 'event', weight: 3, text: 'Someone says you look exactly like a local celebrity.', cond: { minAge: 16 }, choices: [
      choice('Lean into it', { fame: 2, happiness: 3, looks: 1 }),
      choice('Correct them', { karma: 1 })
    ] }),
    ev({ id: 'fx_landlord_noise', emoji: '🔊', title: 'Noise', cat: 'life', type: 'event', weight: 3, text: 'Upstairs is a drum kit. It is midnight.', cond: { minAge: 18 }, choices: [
      choice('Knock', null, [{ w: 2, text: 'They stopped. You both laughed.', eff: { happiness: 2, karma: 1 } }, { w: 1, text: 'They turned it up.', eff: { happiness: -4, health: -1 } }]),
      choice('Earplugs', { happiness: -1 })
    ] }),
    ev({ id: 'fx_reunion', emoji: '👋', title: 'Reunion', cat: 'love', type: 'family', weight: 3, text: 'An old friend is in town for one night.', cond: { minAge: 18, maxAge: 60 }, choices: [
      choice('Go out', { happiness: 5, money: -40 }),
      choice('Stay in', { happiness: -2 })
    ] }),
    ev({ id: 'fx_secret_admire', emoji: '💌', title: 'Note', cat: 'love', type: 'love', weight: 4, text: 'A note in your bag. No name.', cond: { minAge: 13, maxAge: 25, single: true }, choices: [
      choice('Try to find them', { happiness: 4 }),
      choice('Ignore it', { happiness: -1 })
    ] }),
    ev({ id: 'fx_baby_sit_ask', emoji: '👶', title: 'Favor', cat: 'family', type: 'family', weight: 3, text: '{rel} asks you to watch someone for the evening.', cond: { minAge: 14, maxAge: 40 }, choices: [
      choice('Yes', { happiness: 2, karma: 2, money: 50 }),
      choice('Not tonight', { happiness: 1 })
    ] }),
    ev({ id: 'fx_storm', emoji: '⛈️', title: 'Storm', cat: 'life', type: 'event', weight: 3, text: 'A storm knocks the power out.', cond: { minAge: 6 }, choices: [
      choice('Board games', { happiness: 4 }),
      choice('Scroll until the battery dies', { happiness: -1 })
    ] }),
    ev({ id: 'fx_flea', emoji: '🪙', title: 'Market', cat: 'money', type: 'money', weight: 3, text: 'A flea market. One box is priced like they do not know.', cond: { minAge: 16 }, choices: [
      choice('Buy it', null, [{ w: 1, text: 'It was worth more. You resold it.', eff: { money: 450, smarts: 1, happiness: 4 } }, { w: 2, text: 'Junk. You learned.', eff: { money: -40, smarts: 1 } }]),
      choice('Leave it', { happiness: 0 })
    ] }),
    ev({ id: 'fx_coach', emoji: '📣', title: 'Coach', cat: 'school', type: 'school', weight: 4, text: 'The coach pulls you aside after practice.', cond: { minAge: 12, maxAge: 18, inSchool: true }, choices: [
      choice('Listen', { health: 1, happiness: 2, smarts: 1 }),
      choice('Shrug it off', { happiness: -1 })
    ] }),
    ev({ id: 'fx_whistle', emoji: '😤', title: 'Call', cat: 'school', type: 'school', weight: 3, text: 'A bad call costs your team the game.', cond: { minAge: 12, maxAge: 18, inSchool: true }, choices: [
      choice('Stay quiet', { karma: 2, happiness: -1 }),
      choice('Yell at the ref', { happiness: -2, karma: -2 })
    ] }),
    ev({ id: 'fx_side', emoji: '🛵', title: 'Side gig', cat: 'money', type: 'money', weight: 3, text: 'A neighbor will pay you to fix a small mess.', cond: { minAge: 15, maxAge: 40 }, choices: [
      choice('Do it', { money: 120, happiness: -1, karma: 1 }),
      choice('You are busy', { happiness: 1 })
    ] }),
    ev({ id: 'fx_viral_kid', emoji: '📹', title: 'Camera', cat: 'fame', type: 'fame', weight: 3, text: 'Someone films you without asking.', cond: { minAge: 14 }, choices: [
      choice('Ask them to delete it', { happiness: 1, karma: 1 }),
      choice('Let it go', null, [{ w: 1, text: 'It got views. Weird, but loud.', eff: { fame: 3, happiness: 1 } }, { w: 2, text: 'It vanished. Good.', eff: { happiness: 1 } }])
    ] }),
    ev({ id: 'fx_passport', emoji: '🛂', title: 'Trip', cat: 'life', type: 'event', weight: 2, text: 'A cheap fare pops up for the weekend.', cond: { minAge: 18, minMoney: 400 }, choices: [
      choice('Book it', { money: -350, happiness: 7 }),
      choice('Stay home', { happiness: -1 })
    ] }),
    ev({ id: 'fx_mentor_kid', emoji: '🌱', title: 'Kid', cat: 'life', type: 'event', weight: 3, text: 'A younger kid asks how you got good at something.', cond: { minAge: 16 }, choices: [
      choice('Show them', { karma: 3, happiness: 3 }),
      choice('Brush them off', { karma: -1 })
    ] }),
    ev({ id: 'fx_blackout_job', emoji: '🌑', title: 'Blackout', cat: 'work', type: 'work', weight: 2, text: 'The office loses power mid-deadline.', cond: { minAge: 20, hasJob: true }, choices: [
      choice('Finish on your phone', { happiness: -2, smarts: 1 }),
      choice('Go home', { happiness: 2 })
    ] }),
    ev({ id: 'fx_recipe_fail', emoji: '🔥', title: 'Kitchen', cat: 'life', type: 'event', weight: 3, text: 'Dinner is smoke. The alarm agrees.', cond: { minAge: 14 }, choices: [
      choice('Order food', { money: -25, happiness: 2 }),
      choice('Eat it anyway', { health: -2, happiness: -1 })
    ] })
  ];
  D.events = (D.events || []).concat(add);
})();
