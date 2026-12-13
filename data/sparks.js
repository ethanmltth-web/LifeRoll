/* Special moments. Legends are once each. Rares sting or shine. Commons can still swing. */
(function () {
  const D = ((window.RTP = window.RTP || {}).data = (window.RTP.data || {}));
  const o = (w, text, extra) => Object.assign({ w: w, text: text }, extra || {});
  D.sparks = [
    { id: 'will', once: true, rare: 'legend', min: 18, max: 75, emoji: '📜', title: 'The Will', text: 'A lawyer calls about {rel}. There is a will, and your name is in it.', choices: [
      { text: 'Hear it', outcomes: [
        o(1, 'A fortune. You had to sit down.', { cash: [25000, 120000], eff: { happiness: 8 }, mark: '💰 Heir' }),
        o(3, 'A real sum, and a letter in their handwriting.', { cash: [1500, 8000], eff: { happiness: 4 } }),
        o(2, 'They left you a plant and a sentence that stings.', { eff: { happiness: -2, karma: 2 } })
      ] },
      { text: 'Tell them to give it away', outcomes: [
        o(1, 'They did. A stranger will remember your name.', { eff: { karma: 8, happiness: 3 }, mark: '🕊️ Giver' }),
        o(1, 'Your family is furious. The plant is still yours.', { eff: { happiness: -4, karma: 3 } })
      ] }
    ] },
    { id: 'clip', once: true, rare: 'legend', min: 13, max: 40, emoji: '📹', title: 'The Clip', text: 'Someone filmed you in {city}. The clip is already moving.', choices: [
      { text: 'Lean in', outcomes: [
        o(1, 'It blew up. Strangers know your face.', { eff: { fame: 18, followers: 80000, happiness: 8, looks: 2 }, mark: '🌟 Viral' }),
        o(2, 'A few thousand people watched. Then it died.', { eff: { fame: 4, happiness: 3 } }),
        o(2, 'The comments were cruel. You turned the phone over.', { eff: { happiness: -6, fame: 2 } })
      ] },
      { text: 'Beg them to delete it', outcomes: [
        o(2, 'They deleted it. You slept.', { eff: { happiness: 2, karma: 1 } }),
        o(1, 'Too late. A copy is already out.', { eff: { happiness: -4, fame: 6 } })
      ] }
    ] },
    { id: 'scout', once: true, rare: 'legend', min: 16, max: 34, emoji: '📞', title: 'The Call', text: 'An unknown number. They say they can change what you do for a living.', choices: [
      { text: 'Take the meeting', outcomes: [
        o(1, 'They were real. A door opened.', { eff: { happiness: 8, fame: 8, money: 2000 }, mark: '🚪 In' }),
        o(2, 'It was a long lunch and a maybe.', { eff: { happiness: 2, smarts: 1 } }),
        o(2, 'It was a scam with nice shoes.', { cash: [-400, -40], eff: { happiness: -4 } })
      ] },
      { text: 'Hang up', out: 'You hung up. The number did not call back.', eff: { happiness: -1 } }
    ] },
    { id: 'almost', once: true, rare: 'legend', min: 8, max: 80, emoji: '💥', title: 'That Close', text: 'A second the other way and this year does not get a next one.', choices: [
      { text: 'Freeze', outcomes: [
        o(3, 'You froze, and that saved you. Your hands will not stop shaking.', { eff: { health: -6, happiness: -2, karma: 1 }, mark: '🍀 Lucky' }),
        o(1, 'You froze too long. You woke up sore and famous for a day.', { eff: { health: -14, happiness: -4, fame: 3 } })
      ] },
      { text: 'Move', outcomes: [
        o(2, 'You moved. The thing missed you by a breath.', { eff: { health: -3, happiness: 4 }, mark: '🍀 Lucky' }),
        o(1, 'You moved the wrong way. A scar, and a story.', { eff: { health: -12, looks: -2, happiness: -3 } })
      ] }
    ] },
    { id: 'ticket', once: true, rare: 'legend', min: 18, max: 80, emoji: '🎟️', title: 'The Ticket', text: 'You bought one ticket in {city}. The numbers are on the screen.', choices: [
      { text: 'Look', outcomes: [
        o(1, 'Every number. You made a sound you have never made.', { cash: [40000, 250000], eff: { happiness: 10 }, mark: '🤑 Jackpot' }),
        o(2, 'A small prize. Enough for a loud dinner.', { cash: [200, 2000], eff: { happiness: 5 } }),
        o(4, 'Nothing. You laughed so you would not swear.', { eff: { happiness: -1 } })
      ] },
      { text: 'Throw it away unopened', outcomes: [
        o(4, 'You threw it away. Peace, and a tiny itch.', { eff: { happiness: 1 } }),
        o(1, 'You fished it out of the trash. Small prize. Huge relief.', { cash: [100, 800], eff: { happiness: 4 } })
      ] }
    ] },
    { id: 'key', once: true, rare: 'legend', min: 20, max: 70, emoji: '🔑', title: 'The Key', text: 'A key in a coat you forgot. A tag says a unit number in {city}.', choices: [
      { text: 'Go look', outcomes: [
        o(1, 'Crates of things people pay for. You sold one.', { cash: [4000, 30000], eff: { happiness: 6, smarts: 1 }, mark: '🔑 Finder' }),
        o(2, 'Old photos of strangers. You locked it again.', { eff: { happiness: 1, karma: 1 } }),
        o(1, 'The unit was empty and the lock was new. Someone beat you there.', { eff: { happiness: -2 } })
      ] },
      { text: 'Turn the key in', out: 'You turned it in. They looked at you like you were from a movie.', eff: { karma: 4, happiness: 2 } }
    ] },
    { id: 'gifted', once: true, rare: 'legend', min: 7, max: 16, school: true, emoji: '🌟', title: 'They Noticed', text: 'A teacher stops you after class. They say you are not like the others, and they mean it.', choices: [
      { text: 'Believe them', outcomes: [
        o(2, 'You believed them. The work got sharper.', { eff: { smarts: 6, happiness: 4 }, school: { grades: 8, effort: 6 }, mark: '🌟 Gifted' }),
        o(1, 'You believed them too hard and burned out by winter.', { eff: { smarts: 2, happiness: -3 }, school: { grades: 2, effort: -4 } })
      ] },
      { text: 'Shrug', out: 'You shrugged. They still wrote your name on a list.', eff: { smarts: 2 }, school: { grades: 2 } }
    ] },
    { id: 'stage', once: true, rare: 'legend', min: 15, max: 45, emoji: '🎤', title: 'One Song', text: 'The mic is on. The room in {city} is waiting to decide who you are.', choices: [
      { text: 'Sing', outcomes: [
        o(1, 'The room stood up. Someone asked for your name.', { eff: { fame: 12, happiness: 8, looks: 1 }, mark: '🎤 Voice' }),
        o(2, 'It was good. Not a legend. A good night.', { eff: { happiness: 4, fame: 2 } }),
        o(1, 'Your voice cracked on the high note. The room was kind, which was worse.', { eff: { happiness: -4 } })
      ] },
      { text: 'Hand it back', out: 'You handed it back. The next person was incredible.', eff: { happiness: -1 } }
    ] },

    { id: 'buzzer', rare: 'rare', team: true, min: 11, max: 22, emoji: '⏱️', title: 'Last Second', text: 'Tied game. The play is yours.', choices: [
      { text: 'Take it', outcomes: [
        o(2, 'It dropped. The gym came apart.', { eff: { happiness: 8 }, sport: 8, mark: '🏆 Clutch' }),
        o(2, 'It rimmed out. Nobody spoke on the bus.', { eff: { happiness: -5 }, sport: 1 }),
        o(1, 'You got fouled and missed the shots. Brutal.', { eff: { happiness: -4 }, sport: -2 })
      ] },
      { text: 'Give it up', outcomes: [
        o(2, 'They scored. You made the right play.', { eff: { happiness: 5, karma: 2 }, sport: 4 }),
        o(1, 'They missed. Every eye found you.', { eff: { happiness: -3 } })
      ] }
    ] },
    { id: 'ring', rare: 'rare', min: 12, max: 80, emoji: '💍', title: 'The Ring', text: 'A ring in the grass in {city}. It looks expensive, or like it wants to.', choices: [
      { text: 'Sell it', outcomes: [
        o(1, 'The buyer did not blink.', { cash: [800, 6000], eff: { happiness: 4, karma: -3 } }),
        o(2, 'It was costume. You got lunch money.', { cash: [15, 60], eff: { happiness: 1 } })
      ] },
      { text: 'Try to find the owner', outcomes: [
        o(2, 'They cried. They paid you anyway.', { cash: [40, 300], eff: { karma: 6, happiness: 5 } }),
        o(1, 'Nobody claimed it. You still feel it in your pocket.', { eff: { karma: 2, happiness: 1 } })
      ] }
    ] },
    { id: 'dare', rare: 'rare', min: 13, max: 30, emoji: '😏', title: 'The Dare', text: 'The dare is dumb, public, and everyone is watching.', choices: [
      { text: 'Do it', outcomes: [
        o(2, 'You did it. The story will outlive the bruise.', { eff: { happiness: 4, fame: 2, health: -2 } }),
        o(1, 'You did it and a security guard joined the story.', { eff: { happiness: -3, karma: -2, health: -1 } }),
        o(1, 'You did it so well a stranger asked to hire you.', { cash: [50, 400], eff: { happiness: 6, fame: 2 } })
      ] },
      { text: 'Walk', out: 'You walked. Someone else did it worse.', eff: { karma: 1, happiness: 1 } }
    ] },
    { id: 'offer', rare: 'rare', job: true, min: 18, max: 60, emoji: '🤝', title: 'Side Door', text: 'Your boss offers a messy opportunity. More money. More eyes.', choices: [
      { text: 'Take it', outcomes: [
        o(2, 'It paid. Your name is on the good slide now.', { cash: [500, 4000], job: { performance: 8, extra: 4 }, eff: { happiness: 3 } }),
        o(1, 'It blew up. You spent the month cleaning it up.', { job: { performance: -8 }, eff: { happiness: -4 } })
      ] },
      { text: 'Stay in your lane', out: 'You stayed in your lane. The lane is calm.', job: { performance: 2 }, eff: { happiness: 1 } }
    ] },
    { id: 'radio', rare: 'rare', min: 14, max: 50, emoji: '📻', title: 'Caller Nine', text: 'A contest on the radio. They need caller nine from {city}.', choices: [
      { text: 'Call', outcomes: [
        o(1, 'You were caller nine. The prize is ridiculous.', { cash: [800, 5000], eff: { happiness: 8 }, mark: '📻 Caller 9' }),
        o(3, 'Busy signal. You tried twice.', { eff: { happiness: -1 } })
      ] },
      { text: 'Let it ring', out: 'You let it ring. Someone else is caller nine.', eff: { happiness: 0 } }
    ] },
    { id: 'dogtag', rare: 'rare', min: 10, max: 70, emoji: '🐕', title: 'Lost Dog', text: 'A dog with a collar finds you. The tag has a reward.', choices: [
      { text: 'Walk it home', outcomes: [
        o(2, 'The owner hugged you and paid the reward.', { cash: [40, 250], eff: { karma: 4, happiness: 5 } }),
        o(1, 'The owner was crying too hard to find their wallet. You did not mind.', { eff: { karma: 5, happiness: 4 } })
      ] },
      { text: 'Keep walking', out: 'You kept walking. The dog watched you go.', eff: { happiness: -2, karma: -2 } }
    ] },
    { id: 'examday', rare: 'rare', school: true, min: 14, max: 22, emoji: '📄', title: 'The One Question', text: 'One question will decide the grade. You know it, or you do not.', choices: [
      { text: 'Trust yourself', outcomes: [
        o(2, 'You knew it. The grade jumped.', { school: { grades: 10, effort: 4 }, eff: { happiness: 5, smarts: 2 } }),
        o(1, 'You knew a different question. The grade fell.', { school: { grades: -8 }, eff: { happiness: -4 } })
      ] },
      { text: 'Leave it blank', out: 'You left it blank. Honest, and expensive.', school: { grades: -4, effort: 2 }, eff: { karma: 1 } }
    ] },
    { id: 'text', rare: 'rare', min: 15, max: 45, emoji: '💬', title: 'Unknown', text: 'A text from a number you do not know: "Do not trust them today."', choices: [
      { text: 'Listen', outcomes: [
        o(2, 'You skipped the thing. Later you heard it went badly.', { eff: { happiness: 3, smarts: 1, karma: 1 } }),
        o(1, 'You hid all day. Nothing happened. You feel silly.', { eff: { happiness: -2 } })
      ] },
      { text: 'Ignore it', outcomes: [
        o(1, 'You ignored it and had a great day. Ghosts are bad at advice.', { eff: { happiness: 3 } }),
        o(1, 'You ignored it. The day went sideways.', { eff: { happiness: -4, health: -1 } })
      ] }
    ] },

    { id: 'vendor', min: 6, max: 80, emoji: '🥤', title: 'The Machine', text: 'The machine in {city} takes your money and then thinks about it.', choices: [
      { text: 'Hit it', outcomes: [
        o(2, 'Two drinks fell out. You looked around and kept both.', { eff: { happiness: 3 }, cash: [0, 0] }),
        o(1, 'An alarm chirped. You walked away thirsty.', { eff: { happiness: -2 } }),
        o(1, 'A third drink, and a coupon for something better.', { cash: [10, 40], eff: { happiness: 4 } })
      ] },
      { text: 'Walk away', out: 'You walked away. Someone else hit it and cheered.', eff: { happiness: -1 } }
    ] },
    { id: 'wrong', min: 14, max: 70, emoji: '☎️', title: 'Wrong Number', text: 'A stranger calls you by the wrong name and starts confessing.', choices: [
      { text: 'Play along', outcomes: [
        o(1, 'They offered you a job that was meant for the other person. You might take it.', { eff: { happiness: 3, smarts: 1 }, cash: [0, 200] }),
        o(2, 'They realized. You both laughed for a minute.', { eff: { happiness: 3 } }),
        o(1, 'They were angry. You should not have done that.', { eff: { happiness: -2, karma: -2 } })
      ] },
      { text: 'Correct them', out: 'You corrected them. They thanked you and hung up fast.', eff: { karma: 1 } }
    ] },
    { id: 'dessert', min: 8, max: 80, emoji: '🍰', title: 'On the House', text: 'The server says the dessert is free if you can say why you deserve it.', choices: [
      { text: 'Tell a true story', outcomes: [
        o(2, 'They cried a little and brought two.', { eff: { happiness: 5, karma: 1 } }),
        o(1, 'They nodded and still charged you.', { cash: [-25, -8], eff: { happiness: -1 } })
      ] },
      { text: 'Make one up', outcomes: [
        o(1, 'They believed you. It tasted like a lie, which is sweet.', { eff: { happiness: 3, karma: -1 } }),
        o(1, 'They did not. The table next to you heard.', { eff: { happiness: -3, karma: -1 } })
      ] }
    ] },
    { id: 'elevator', min: 18, max: 65, emoji: '🛗', title: 'Twelve Seconds', text: 'The elevator sticks. The other person is important, or pretending.', choices: [
      { text: 'Talk', outcomes: [
        o(1, 'They handed you a card. It is a real one.', { eff: { happiness: 5, fame: 2, smarts: 1 }, cash: [0, 300] }),
        o(2, 'Nice small talk. The doors opened. That was all.', { eff: { happiness: 2 } }),
        o(1, 'You talked too much. They stared at the floor numbers.', { eff: { happiness: -2 } })
      ] },
      { text: 'Stay quiet', out: 'You stayed quiet. The doors opened. Nothing moved.', eff: { happiness: 0 } }
    ] },
    { id: 'kidq', min: 16, max: 70, emoji: '🧒', title: 'The Question', text: 'A kid asks you what you are for. They are waiting.', choices: [
      { text: 'Answer honestly', outcomes: [
        o(2, 'They nodded like you passed a test.', { eff: { happiness: 4, karma: 1 } }),
        o(1, 'You did not have an answer. They shrugged, which hurt.', { eff: { happiness: -2, smarts: 1 } })
      ] },
      { text: 'Make a joke', outcomes: [
        o(2, 'They laughed and told their friend.', { eff: { happiness: 3 } }),
        o(1, 'They did not laugh. You felt a hundred years old.', { eff: { happiness: -2 } })
      ] }
    ] },
    { id: 'spill', min: 16, max: 60, emoji: '☕', title: 'Spill', text: 'You spill a drink on a stranger in {city}.', choices: [
      { text: 'Apologize and pay', outcomes: [
        o(2, 'They waved it off and you talked for an hour.', { eff: { happiness: 4, karma: 2 } }),
        o(1, 'They took the money and a photo of your face.', { cash: [-30, -8], eff: { happiness: -3 } })
      ] },
      { text: 'Pretend it was not you', outcomes: [
        o(1, 'You got away. It sat badly all day.', { eff: { karma: -2, happiness: -1 } }),
        o(1, 'They followed you half a block.', { eff: { happiness: -4, karma: -1 } })
      ] }
    ] },
    { id: 'photo', min: 10, max: 80, emoji: '🖼️', title: 'Old Photo', text: '{rel} finds a photo of you that you have never seen.', choices: [
      { text: 'Look', outcomes: [
        o(2, 'You look happy in it. You keep it.', { eff: { happiness: 4 }, rel: 5 }),
        o(1, 'You look like you were about to cry. You did not know.', { eff: { happiness: -2, smarts: 1 }, rel: 2 })
      ] },
      { text: 'Tell them to put it away', out: 'They put it away. The mood went with it.', eff: { happiness: -1 }, rel: -3 }
    ] },
    { id: 'ride', min: 16, max: 45, emoji: '🚌', title: 'Last Seat', text: 'One seat left. The person in the aisle is either kind or chaos.', choices: [
      { text: 'Sit', outcomes: [
        o(2, 'They told you a story you will repeat for years.', { eff: { happiness: 4, smarts: 1 } }),
        o(1, 'They talked the whole way and never breathed.', { eff: { happiness: -2 } }),
        o(1, 'They were quiet, then paid your fare.', { cash: [5, 30], eff: { happiness: 3, karma: 1 } })
      ] },
      { text: 'Wait for the next one', out: 'You waited. The next one was empty and boring.', eff: { happiness: 1 } }
    ] },
    { id: 'dream', min: 8, max: 80, emoji: '💭', title: 'The Dream', text: 'You dream the whole next day before it happens.', choices: [
      { text: 'Follow it', outcomes: [
        o(1, 'A piece of it came true. You stopped walking.', { eff: { happiness: 5, smarts: 1 }, cash: [0, 150] }),
        o(2, 'Nothing matched. Dreams are liars with good lighting.', { eff: { happiness: 1 } })
      ] },
      { text: 'Do the opposite', outcomes: [
        o(2, 'The opposite was better. You felt clever.', { eff: { happiness: 3, smarts: 1 } }),
        o(1, 'The opposite was the bad part. You walked into it anyway.', { eff: { happiness: -3 } })
      ] }
    ] },
    { id: 'shift', min: 16, max: 65, job: true, emoji: '🌙', title: 'Double', text: 'They ask you to stay. The night shift pays, and it takes.', choices: [
      { text: 'Stay', outcomes: [
        o(2, 'You stayed. The extra pay hit before the tired did.', { cash: [80, 400], job: { performance: 4 }, eff: { happiness: -1, health: -1 } }),
        o(1, 'You stayed and snapped at a customer. Not worth it.', { job: { performance: -5 }, eff: { happiness: -3 } })
      ] },
      { text: 'Go home', out: 'You went home. The couch was the right salary.', eff: { happiness: 3, health: 1 }, job: { performance: -1 } }
    ] },
    { id: 'practice', min: 11, max: 22, team: true, emoji: '🏟️', title: 'After Dark', text: 'The lights are still on. Nobody would know if you stayed.', choices: [
      { text: 'Stay', outcomes: [
        o(2, 'You stayed. Something clicked.', { sport: 7, eff: { happiness: 2, health: 1 } }),
        o(1, 'You stayed and rolled an ankle.', { sport: 2, eff: { health: -4, happiness: -2 } })
      ] },
      { text: 'Leave', out: 'You left. The lights hummed behind you.', sport: -1, eff: { happiness: 1 } }
    ] }
  ];
})();
