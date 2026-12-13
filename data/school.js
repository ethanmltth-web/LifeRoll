/* Clubs and real schools kids can actually be offered. */
(function () {
  const D = ((window.RTP = window.RTP || {}).data = (window.RTP.data || {}));
  D.clubs = [
    { id: 'art', name: 'Art', emoji: '🎨', stat: 'happiness', pop: 1 },
    { id: 'choir', name: 'Choir', emoji: '🎶', stat: 'happiness', pop: 2 },
    { id: 'games', name: 'Gaming', emoji: '🎮', stat: 'happiness', pop: 1 },
    { id: 'cook', name: 'Cooking', emoji: '🍳', stat: 'happiness', pop: 1 },
    { id: 'green', name: 'Green Club', emoji: '🌱', stat: 'karma', pop: 1 },
    { id: 'books', name: 'Book Club', emoji: '📚', stat: 'smarts', pop: 1, need: { smarts: 35 } },
    { id: 'chess', name: 'Chess', emoji: '♟️', stat: 'smarts', pop: 1, need: { smarts: 42 } },
    { id: 'lang', name: 'Language', emoji: '🗣️', stat: 'smarts', pop: 1, need: { smarts: 40 } },
    { id: 'paper', name: 'School Paper', emoji: '📰', stat: 'smarts', pop: 2, need: { smarts: 48 } },
    { id: 'science', name: 'Science', emoji: '🔬', stat: 'smarts', pop: 1, need: { smarts: 55 } },
    { id: 'robot', name: 'Robotics', emoji: '🤖', stat: 'smarts', pop: 1, need: { smarts: 62 } },
    { id: 'math', name: 'Mathletes', emoji: '➗', stat: 'smarts', pop: 1, need: { smarts: 68 } },
    { id: 'drama', name: 'Drama', emoji: '🎭', stat: 'looks', pop: 3, need: { looks: 38 } },
    { id: 'dance', name: 'Dance', emoji: '💃', stat: 'looks', pop: 3, need: { looks: 42 } },
    { id: 'photo', name: 'Photo', emoji: '📸', stat: 'looks', pop: 2, need: { looks: 32 } },
    { id: 'yearbook', name: 'Yearbook', emoji: '📷', stat: 'happiness', pop: 3, need: { pop: 30 } },
    { id: 'council', name: 'Student Council', emoji: '🗳️', stat: 'smarts', pop: 4, need: { pop: 45 } },
    { id: 'inner', name: 'Inner Circle', emoji: '✨', stat: 'looks', pop: 5, need: { pop: 70 } },
    { id: 'court', name: 'Queen Bee Court', emoji: '👑', stat: 'looks', pop: 6, need: { pop: 82, looks: 55 } },
    { id: 'invest', name: 'Investing', emoji: '📈', stat: 'smarts', pop: 1, need: { smarts: 50, minAge: 14 } },
    { id: 'volunteer', name: 'Volunteers', emoji: '🤝', stat: 'karma', pop: 2, need: { karma: 5 } }
  ];
  const offer = (name, city, need, extra) => Object.assign({ name: name, city: city, need: need }, extra || {});
  D.realSchools = {
    'United States': [
      offer('Stuyvesant High School', 'New York', { grades: 82 }, { perk: 'smarts' }),
      offer('Bronx High School of Science', 'New York', { grades: 80 }, { perk: 'smarts' }),
      offer('Thomas Jefferson High School', 'Alexandria', { grades: 86, smarts: 70 }, { perk: 'smarts' }),
      offer('Boston Latin School', 'Boston', { grades: 76 }, { perk: 'smarts' }),
      offer('Lowell High School', 'San Francisco', { grades: 74 }, { perk: 'smarts' }),
      offer('Palo Alto High School', 'Palo Alto', { grades: 72 }, { perk: 'smarts' }),
      offer('New Trier High School', 'Winnetka', { grades: 64, pop: 40 }, { perk: 'pop' }),
      offer('Beverly Hills High School', 'Beverly Hills', { pop: 68, looks: 55 }, { perk: 'pop' }),
      offer('LaGuardia High School', 'New York', { looks: 62, pop: 45 }, { perk: 'pop' }),
      offer('IMG Academy', 'Bradenton', { sport: 70 }, { perk: 'sport', cost: 4000 }),
      offer('Phillips Exeter Academy', 'Exeter', { grades: 75, pop: 40 }, { perk: 'both', cost: 7000 }),
      offer('Phillips Academy Andover', 'Andover', { grades: 74, smarts: 60 }, { perk: 'smarts', cost: 6500 })
    ],
    'Hong Kong': [
      offer("Queen's College", 'Hong Kong', { grades: 76 }, { perk: 'smarts' }),
      offer("Diocesan Boys' School", 'Kowloon', { grades: 72 }, { perk: 'smarts' }),
      offer('Diocesan Girls\' School', 'Kowloon', { grades: 74 }, { perk: 'smarts' }),
      offer('La Salle College', 'Kowloon', { grades: 73 }, { perk: 'smarts' }),
      offer("St. Paul's Co-educational College", 'Central', { grades: 80, pop: 40 }, { perk: 'both' }),
      offer('Wah Yan College', 'Hong Kong', { grades: 70 }, { perk: 'smarts' })
    ],
    'United Kingdom': [
      offer('Eton College', 'Windsor', { grades: 72, pop: 50 }, { perk: 'both', cost: 8000 }),
      offer('Harrow School', 'London', { grades: 70, pop: 48 }, { perk: 'pop', cost: 7000 }),
      offer('Westminster School', 'London', { grades: 82 }, { perk: 'smarts', cost: 6000 }),
      offer("St Paul's School", 'London', { grades: 78 }, { perk: 'smarts', cost: 5500 }),
      offer('Wycombe Abbey', 'High Wycombe', { grades: 76, looks: 40 }, { perk: 'both', cost: 6000 })
    ],
    China: [
      offer('Beijing No. 4 High School', 'Beijing', { grades: 84 }, { perk: 'smarts' }),
      offer('Shanghai High School', 'Shanghai', { grades: 82 }, { perk: 'smarts' }),
      offer('The High School Affiliated to Renmin University', 'Beijing', { grades: 86 }, { perk: 'smarts' }),
      offer('Shenzhen High School', 'Shenzhen', { grades: 78 }, { perk: 'smarts' })
    ],
    World: [
      offer('United World College', 'a campus far away', { grades: 70, pop: 35 }, { perk: 'both', cost: 3000 }),
      offer('International Academy', 'a capital city', { grades: 68 }, { perk: 'smarts', cost: 2000 }),
      offer('Le Rosey', 'Rolle', { pop: 75, looks: 50 }, { perk: 'pop', cost: 9000 })
    ]
  };
})();
