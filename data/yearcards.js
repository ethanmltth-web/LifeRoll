/* Short choice cards so every year has a situation, not a blank age-up. */
(function () {
  const D = ((window.RTP = window.RTP || {}).data = (window.RTP.data || {}));
  const c = (text, out, extra) => Object.assign({ text: text, out: out }, extra || {});
  D.yearCards = [
    { w: 3, min: 0, max: 4, title: 'Steps', emoji: '👣', text: 'You let go of the table. {rel} is holding their breath.', choices: [
      c('Go for it', 'You took three steps and sat down like a champion.', { eff: { happiness: 4 } }),
      c('Sit back down', 'You sat back down. There is always next year.', { eff: { happiness: 1 } })
    ] },
    { w: 3, min: 0, max: 3, title: 'Nap', emoji: '😴', text: 'It is nap time. You are not tired.', choices: [
      c('Fight it', 'You fought it and lost. The nap won.', { eff: { happiness: -1, health: 2 } }),
      c('Go quietly', 'You went quietly. Everyone was grateful.', { eff: { happiness: 2, karma: 1 } })
    ] },
    { w: 3, min: 2, max: 6, title: 'Toy', emoji: '🧸', text: 'Your favorite toy is in the wash and the day is very long.', choices: [
      c('Wait', 'You waited. It came back warmer.', { eff: { happiness: 2 } }),
      c('Pick a new favorite', 'You picked a new favorite. The old one looked offended.', { eff: { happiness: 3 } })
    ] },
    { w: 3, min: 4, max: 8, title: 'Lost', emoji: '🏪', text: 'You let go of a hand in a store for one second.', choices: [
      c('Stay put', 'You stayed put. They found you by the cereal.', { eff: { karma: 1, happiness: 1 } }),
      c('Wander', 'You wandered. The loudspeaker said your name.', { eff: { happiness: -2 } })
    ] },
    { w: 3, min: 5, max: 9, title: 'Bedtime', emoji: '🌙', text: '{rel} says lights out. Your story is not finished.', choices: [
      c('Beg for one more page', 'You got one more page. Then the light really went out.', { eff: { happiness: 3, smarts: 1 } }),
      c('Hide under the blanket with a flashlight', 'The flashlight died. So did your excuse.', { eff: { happiness: 2, health: -1 } })
    ] },
    { w: 3, min: 1, max: 5, title: 'Snack', emoji: '🍪', text: 'A snack is on the counter. It is not yours.', choices: [
      c('Take it', 'You took it. Worth the look you got.', { eff: { happiness: 3, karma: -1 } }),
      c('Ask first', 'You asked. They split it with you.', { eff: { happiness: 2, karma: 1 } })
    ] },
    { w: 2, min: 3, max: 7, title: 'Friend', emoji: '🛝', text: 'A kid at the playground wants your turn on the slide.', choices: [
      c('Share', 'You shared. You both went twice.', { eff: { happiness: 3, karma: 2 } }),
      c('Refuse', 'You refused. They told a grown-up.', { eff: { happiness: -2, karma: -1 } })
    ] },
    { w: 3, min: 6, max: 10, school: true, title: 'Lunch', emoji: '🍎', text: 'Someone at your table has no lunch.', choices: [
      c('Split yours', 'You split your lunch. They saved you a seat tomorrow.', { eff: { happiness: 2, karma: 3 }, school: { effort: 2 } }),
      c('Pretend not to see', 'You looked at your tray. It sat wrong all afternoon.', { eff: { happiness: -2, karma: -2 } })
    ] },
    { w: 3, min: 6, max: 12, school: true, title: 'Homework', emoji: '📝', text: 'The homework is due and you did the last question wrong on purpose to finish.', choices: [
      c('Redo it', 'You redid it. Grades ticked up.', { eff: { smarts: 1, happiness: -1 }, school: { grades: 4, effort: 3 } }),
      c('Turn it in', 'You turned it in. The red mark was predictable.', { school: { grades: -3 } })
    ] },
    { w: 3, min: 8, max: 12, school: true, title: 'Group', emoji: '👥', text: 'Your group project partner did nothing.', choices: [
      c('Do their part', 'You did their part. The grade was yours.', { eff: { happiness: -2, karma: 1 }, school: { grades: 3, effort: 2 } }),
      c('Tell the teacher', 'You told the teacher. The group got split.', { eff: { karma: 1 }, school: { effort: 2 } }),
      c('Do nothing too', 'Nobody did it. The grade dropped.', { school: { grades: -6, effort: -4 } })
    ] },
    { w: 3, min: 11, max: 15, school: true, title: 'Note', emoji: '✉️', text: 'A note lands on your desk. The teacher is facing the board.', choices: [
      c('Read it', 'You read it. You missed the next question.', { eff: { happiness: 2 }, school: { grades: -2, effort: -2 } }),
      c('Ignore it', 'You ignored it. Performance stayed steady.', { school: { effort: 2 } }),
      c('Pass it on', 'You passed it on. It came back with your name.', { eff: { happiness: -2 }, school: { effort: -3 } })
    ] },
    { w: 3, min: 12, max: 17, school: true, title: 'Test', emoji: '📄', text: 'The person next to you angles their test toward you.', choices: [
      c('Look', 'You looked. You also got caught glancing.', { eff: { karma: -3, happiness: -2 }, school: { grades: 2, effort: -6 } }),
      c('Cover your own', 'You covered your paper. The teacher noticed.', { eff: { karma: 2 }, school: { effort: 4, grades: 1 } })
    ] },
    { w: 3, min: 13, max: 18, school: true, title: 'Party', emoji: '🎉', text: 'There is a party the night before a test.', choices: [
      c('Go for an hour', 'You went for an hour, then studied.', { eff: { happiness: 3 }, school: { grades: 1, effort: 1 } }),
      c('Stay home', 'You stayed home. The test was kinder than the stories.', { eff: { happiness: -1, smarts: 1 }, school: { grades: 5, effort: 3 } }),
      c('Stay until late', 'You stayed late. The test was a blur.', { eff: { happiness: 4, health: -2 }, school: { grades: -6, effort: -4 } })
    ] },
    { w: 3, min: 13, max: 17, title: 'Crush', emoji: '💘', text: 'Your crush sits next to you and asks what you are doing this weekend.', choices: [
      c('Tell the truth', 'You told the truth. They smiled.', { eff: { happiness: 5, looks: 1 } }),
      c('Play it cool', 'You played it cool. They talked to someone else.', { eff: { happiness: -1 } }),
      c('Panic', 'You panicked and said you had plans with a dentist.', { eff: { happiness: -2 } })
    ] },
    { w: 2, min: 11, max: 17, title: 'Rumor', emoji: '🗣️', text: 'A rumor about you is already in the group chat.', choices: [
      c('Ignore it', 'You ignored it. It died by Friday.', { eff: { happiness: -1, karma: 1 } }),
      c('Clap back', 'You clapped back. Now there are two rumors.', { eff: { happiness: -3, karma: -2 } }),
      c('Laugh at it', 'You laughed at it. People moved on.', { eff: { happiness: 2 } })
    ] },
    { w: 4, team: true, title: 'Extra reps', emoji: '🏋️', text: 'Practice is over. The gym is still open.', choices: [
      c('Stay', 'You stayed. A stat climbed.', { eff: { health: 1, happiness: -1 }, sport: 7 }),
      c('Go home', 'You went home. The stat rusted a little.', { sport: -2 })
    ] },
    { w: 3, team: true, min: 14, max: 18, title: 'Captain', emoji: '🧢', text: 'The coach asks who should start.', choices: [
      c('Name yourself', 'You named yourself. A few teammates went quiet.', { eff: { happiness: 2, karma: -1 }, sport: 3 }),
      c('Name the best player', 'You named the best player. They nodded at you.', { eff: { karma: 2, happiness: 2 }, sport: 2 })
    ] },
    { w: 3, min: 14, max: 17, title: 'Ride', emoji: '🚗', text: 'A friend offers a ride home. They just got a license.', choices: [
      c('Get in', 'You got in. The ride was fine. Your heart was not.', { eff: { happiness: 2 } }),
      c('Walk', 'You walked. It took forever and you felt smug.', { eff: { health: 1, happiness: 1 } })
    ] },
    { w: 3, min: 16, max: 22, job: true, title: 'Shift', emoji: '🕒', text: 'They want you to close tonight.', choices: [
      c('Close', 'You closed. Performance went up with the lights.', { eff: { happiness: -2, health: -1 }, job: { performance: 5, extra: 2 }, cash: [40, 120] }),
      c('Say you cannot', 'You said you could not. The next shift felt colder.', { job: { performance: -3 } })
    ] },
    { w: 3, min: 18, job: true, title: 'Credit', emoji: '📎', text: 'A coworker presents your idea as theirs.', choices: [
      c('Speak up', 'You spoke up. The room got quiet, then fair.', { eff: { happiness: 2, karma: 1 }, job: { performance: 3 } }),
      c('Let it go', 'You let it go. It sat in your chest all week.', { eff: { happiness: -3 }, job: { performance: -2 } })
    ] },
    { w: 2, min: 18, job: true, title: 'Lunch break', emoji: '🥪', text: 'Your break is ten minutes and the line is long.', choices: [
      c('Skip lunch', 'You skipped lunch. The afternoon dragged.', { eff: { health: -2, happiness: -1 }, job: { performance: 2 } }),
      c('Be late back', 'You were late back. Someone noticed.', { eff: { happiness: 1 }, job: { performance: -4 } })
    ] },
    { w: 2, min: 18, max: 40, title: 'Apartment', emoji: '🔑', text: 'A cheaper place opened up across town.', choices: [
      c('Move', 'You moved. The boxes hurt. The rent hurt less.', { eff: { happiness: 2 }, cash: [80, 400] }),
      c('Stay', 'You stayed. The couch already knows you.', { eff: { happiness: 1 } })
    ] },
    { w: 3, min: 18, max: 35, title: 'Text', emoji: '📱', text: 'An ex texts "you up" at 1 a.m.', choices: [
      c('Reply', 'You replied. It was a mistake with good lighting.', { eff: { happiness: -2 } }),
      c('Leave it', 'You left it on read. You slept.', { eff: { happiness: 2, karma: 1 } })
    ] },
    { w: 2, min: 20, max: 50, title: 'Wedding', emoji: '💒', text: '{rel} is getting married and the gift table has a suggested amount.', choices: [
      c('Bring a real gift', 'You brought a real gift. They cried, a little.', { eff: { karma: 2, happiness: 3 }, cash: [-80, -30] }),
      c('Bring a card', 'You brought a card. It was fine. It was a card.', { eff: { happiness: 1 } })
    ] },
    { w: 2, min: 21, max: 60, title: 'Doctor', emoji: '🩺', text: 'A checkup finds something small. They want you back.', choices: [
      c('Book it', 'You booked it. Health ticked up.', { eff: { health: 4, happiness: -1 }, cash: [-60, -20] }),
      c('Ignore it', 'You ignored it. It did not ignore you.', { eff: { health: -4, happiness: -2 } })
    ] },
    { w: 2, min: 18, max: 45, title: 'Gym', emoji: '💪', text: 'A friend will not stop talking about their new routine.', choices: [
      c('Join them', 'You joined them. Everything hurt. You went back.', { eff: { health: 4, happiness: 2, looks: 1 } }),
      c('Nod politely', 'You nodded. Your health stayed where it was.', { eff: { happiness: 0 } })
    ] },
    { w: 2, min: 16, max: 30, title: 'Found cash', emoji: '💵', text: 'There is cash on the sidewalk. Nobody is looking.', choices: [
      c('Pocket it', 'You pocketed it.', { eff: { karma: -2, happiness: 2 }, cash: [15, 80] }),
      c('Turn it in', 'You turned it in. The clerk looked surprised.', { eff: { karma: 4, happiness: 2 } }),
      c('Leave it', 'You left it. Someone else had a good day.', { eff: { karma: 1 } })
    ] },
    { w: 2, min: 8, max: 16, title: 'Allowance', emoji: '🪙', text: '{rel} says you can have a little money if you do a chore.', choices: [
      c('Do the chore', 'You did the chore. The money was real.', { eff: { karma: 1 }, cash: [8, 30] }),
      c('Forget', 'You forgot. So did the money.', { eff: { happiness: -1 } })
    ] },
    { w: 2, min: 25, max: 55, title: 'Parents', emoji: '☎️', text: 'Your parents call and the conversation turns into advice.', choices: [
      c('Listen', 'You listened. It was annoying and a little useful.', { eff: { happiness: 1, smarts: 1, karma: 1 } }),
      c('Cut it short', 'You cut it short. The silence after was longer.', { eff: { happiness: -2 } })
    ] },
    { w: 2, min: 30, max: 70, title: 'Reunion', emoji: '🎂', text: 'A birthday dinner. Someone asks what you do now.', choices: [
      c('Tell it straight', 'You told it straight. A cousin looked impressed.', { eff: { happiness: 3 } }),
      c('Exaggerate', 'You exaggerated. You had to keep the story going.', { eff: { happiness: 1, karma: -1 } })
    ] },
    { w: 2, min: 40, max: 80, title: 'Knee', emoji: '🦵', text: 'Your knee complains on the stairs.', choices: [
      c('Rest it', 'You rested it. The stairs were kinder tomorrow.', { eff: { health: 2, happiness: -1 } }),
      c('Push through', 'You pushed through. It complained louder.', { eff: { health: -3 } })
    ] },
    { w: 2, min: 60, title: 'Garden', emoji: '🌱', text: 'The yard is a mess and the weather is perfect.', choices: [
      c('Spend the day out there', 'You spent the day out there. Your hands hurt. You felt good.', { eff: { happiness: 4, health: 2 } }),
      c('Hire someone', 'You hired someone. The yard looks like a commercial.', { eff: { happiness: 2 }, cash: [-40, -15] })
    ] },
    { w: 2, min: 6, max: 80, title: 'Storm', emoji: '⛈️', text: 'The power goes out in {city}.', choices: [
      c('Make it a night', 'You made it a night. No phones. Better stories.', { eff: { happiness: 4 } }),
      c('Sit in the dark and wait', 'You sat in the dark. The fridge hummed its last.', { eff: { happiness: -1 } })
    ] },
    { w: 2, min: 10, max: 40, title: 'Dare', emoji: '😏', text: 'Someone dares you to do something dumb in public.', choices: [
      c('Do it', 'You did it. The video will live forever.', { eff: { happiness: 3, karma: -1, looks: -1 } }),
      c('Nope', 'You said no. Respect, somehow.', { eff: { karma: 1, happiness: 1 } })
    ] },
    { w: 2, min: 18, max: 50, title: 'Neighbor', emoji: '🚪', text: 'Your neighbor locks themselves out in the rain.', choices: [
      c('Let them wait inside', 'You let them wait inside. They brought cookies later.', { eff: { karma: 3, happiness: 3 } }),
      c('Point at the awning', 'You pointed at the awning. They remembered.', { eff: { karma: -1, happiness: -1 } })
    ] },
    { w: 3, prison: true, title: 'Yard', emoji: '⛓️', text: 'On the yard, someone offers you a deal that is obviously a setup.', choices: [
      c('Walk away', 'You walked away. Boring. Alive.', { eff: { karma: 1, happiness: -1 } }),
      c('Hear them out', 'You heard them out. Now you know too much.', { eff: { karma: -2, happiness: -2, health: -1 } })
    ] },
    { w: 2, min: 14, max: 19, school: true, title: 'Club', emoji: '📌', text: 'A club fair. One table is empty except for a very eager senior.', choices: [
      c('Sign up', 'You signed up. You are on a list now.', { eff: { happiness: 2, smarts: 1 }, school: { effort: 3 } }),
      c('Keep walking', 'You kept walking. The senior looked wounded.', { school: { effort: -1 } })
    ] },
    { w: 2, min: 16, max: 18, school: true, title: 'College fair', emoji: '🎓', text: 'A recruiter asks what you want to be.', choices: [
      c('Answer honestly', 'You answered honestly. They wrote your name down.', { eff: { happiness: 3, smarts: 1 }, school: { grades: 1, effort: 2 } }),
      c('Say you do not know', 'You said you do not know. They handed you a pen anyway.', { eff: { happiness: 1 } })
    ] }
  ];
})();
