/* Extra jobs and emoji for the board. */
(function () {
  const D = ((window.RTP = window.RTP || {}).data = (window.RTP.data || {}));
  const icon = {
    fastfood: '🍔', cashier: '🛒', barista: '☕', lifeguard: '🛟', janitor: '🧹',
    driver: '📦', construction: '🏗️', salesrep: '🤝', teacher: '🍎', nurse: '💉',
    engineer: '🛠️', swe: '💻', accountant: '📒', analyst: '📊', lawyer: '⚖️',
    doctor: '🩺', pilot: '✈️', architect: '📐', actor: '🎭', musician: '🎸',
    writer: '✍️', designer: '🎨'
  };
  (D.careers || []).forEach((c) => { if (!c.emoji) c.emoji = icon[c.id] || '💼'; });
  const j = (id, emoji, title, category, minAge, salaryMin, salaryMax, extra) => Object.assign({
    id, emoji, title, category, minAge, salaryMin, salaryMax
  }, extra || {});
  const more = [
    j('paper', '🗞️', 'Paper Route', 'Teen', 12, 4000, 8000),
    j('mower', '🌱', 'Lawn Mowing', 'Teen', 13, 5000, 10000),
    j('babysit', '🍼', 'Babysitter', 'Teen', 14, 8000, 16000),
    j('dogwalk', '🐕', 'Dog Walker', 'Teen', 13, 7000, 14000),
    j('waiter', '🍽️', 'Waiter', 'Service', 16, 18000, 36000),
    j('bartender', '🍸', 'Bartender', 'Service', 21, 24000, 48000),
    j('cook', '👨‍🍳', 'Line Cook', 'Service', 18, 22000, 40000),
    j('baker', '🥐', 'Baker', 'Service', 18, 24000, 42000),
    j('barista2', '🧋', 'Bubble Tea Maker', 'Service', 16, 17000, 28000),
    j('hotel', '🛎️', 'Hotel Clerk', 'Service', 18, 24000, 38000),
    j('flight', '🧳', 'Flight Attendant', 'Service', 21, 35000, 70000, { reqLooks: 45 }),
    j('retail', '👕', 'Retail Associate', 'Retail', 16, 18000, 30000),
    j('stocker', '📦', 'Shelf Stocker', 'Retail', 16, 18000, 28000),
    j('security', '🛡️', 'Security Guard', 'Labor', 18, 26000, 42000),
    j('warehouse', '🏭', 'Warehouse Worker', 'Labor', 18, 28000, 45000),
    j('truck', '🚛', 'Truck Driver', 'Labor', 21, 40000, 75000, { reqFlag: 'license' }),
    j('taxi', '🚕', 'Taxi Driver', 'Labor', 21, 28000, 52000, { reqFlag: 'license' }),
    j('mechanic', '🔧', 'Mechanic', 'Trades', 18, 32000, 62000),
    j('plumber', '🚰', 'Plumber', 'Trades', 18, 36000, 78000),
    j('electric', '💡', 'Electrician', 'Trades', 18, 38000, 82000),
    j('carpenter', '🪵', 'Carpenter', 'Trades', 18, 34000, 70000),
    j('welder', '🔥', 'Welder', 'Trades', 18, 36000, 72000),
    j('barber', '💈', 'Barber', 'Trades', 18, 24000, 55000),
    j('tattoo', '🖋️', 'Tattoo Artist', 'Trades', 18, 28000, 90000, { reqLooks: 35 }),
    j('florist', '💐', 'Florist', 'Retail', 18, 22000, 40000),
    j('realtor', '🏡', 'Real Estate Agent', 'Business', 21, 30000, 140000, { reqSmarts: 40 }),
    j('hr', '🗂️', 'HR Assistant', 'Business', 21, 36000, 62000, { reqDegree: "Bachelor's", reqSmarts: 40 }),
    j('market', '📣', 'Marketing Associate', 'Business', 21, 40000, 80000, { reqDegree: "Bachelor's", reqSmarts: 42 }),
    j('pm', '📌', 'Product Manager', 'Business', 24, 80000, 160000, { reqDegree: "Bachelor's", reqSmarts: 60 }),
    j('banker', '🏦', 'Bank Teller', 'Finance', 18, 28000, 45000),
    j('advisor', '💹', 'Financial Advisor', 'Finance', 23, 55000, 140000, { reqDegree: "Bachelor's", reqSmarts: 58 }),
    j('journalist', '📰', 'Journalist', 'Media', 21, 32000, 70000, { reqSmarts: 48 }),
    j('pod', '🎙️', 'Podcaster', 'Media', 18, 12000, 80000),
    j('photo', '📸', 'Photographer', 'Media', 18, 20000, 75000, { reqLooks: 30 }),
    j('model', '👠', 'Model', 'Entertainment', 16, 15000, 120000, { reqLooks: 70 }),
    j('streamer', '📡', 'Streamer', 'Entertainment', 16, 8000, 150000),
    j('youtuber', '▶️', 'Video Creator', 'Entertainment', 16, 6000, 200000),
    j('dj', '🎧', 'DJ', 'Entertainment', 18, 18000, 90000),
    j('dancer', '💃', 'Dancer', 'Entertainment', 16, 16000, 70000, { reqLooks: 50, reqHealth: 55 }),
    j('athlete', '🏅', 'Pro Athlete', 'Sports', 18, 30000, 400000, { reqHealth: 75, reqLooks: 40 }),
    j('coach', '📋', 'Sports Coach', 'Sports', 22, 32000, 90000, { reqHealth: 45 }),
    j('trainer', '🏋️', 'Personal Trainer', 'Sports', 18, 28000, 70000, { reqHealth: 60 }),
    j('ref', '🦓', 'Referee', 'Sports', 18, 20000, 55000),
    j('emt', '🚑', 'Paramedic', 'Medical', 21, 38000, 68000, { reqSmarts: 45 }),
    j('dentist', '😁', 'Dentist', 'Medical', 26, 120000, 250000, { reqDegree: 'Pre-Med', reqSmarts: 70 }),
    j('vet', '🐾', 'Veterinarian', 'Medical', 26, 80000, 160000, { reqDegree: "Bachelor's", reqSmarts: 68 }),
    j('pharm', '💊', 'Pharmacist', 'Medical', 24, 90000, 150000, { reqDegree: "Bachelor's", reqSmarts: 65 }),
    j('therapist', '🛋️', 'Therapist', 'Medical', 25, 55000, 110000, { reqDegree: "Bachelor's", reqSmarts: 55 }),
    j('scientist', '🔬', 'Research Scientist', 'Science', 24, 60000, 130000, { reqDegree: "Bachelor's", reqSmarts: 70 }),
    j('chem', '⚗️', 'Chemist', 'Science', 23, 55000, 110000, { reqDegree: "Bachelor's", reqSmarts: 66 }),
    j('astro', '🔭', 'Astronomer', 'Science', 24, 50000, 100000, { reqDegree: "Bachelor's", reqSmarts: 72 }),
    j('ranger', '🌲', 'Park Ranger', 'Outdoors', 20, 32000, 55000, { reqHealth: 50 }),
    j('farmer', '🚜', 'Farmer', 'Outdoors', 18, 20000, 70000),
    j('fisher', '🎣', 'Fisher', 'Outdoors', 18, 18000, 50000),
    j('marine', '🐠', 'Marine Biologist', 'Science', 23, 45000, 90000, { reqDegree: "Bachelor's", reqSmarts: 62 }),
    j('librarian', '📚', 'Librarian', 'Education', 22, 32000, 55000, { reqDegree: "Bachelor's" }),
    j('professor', '🎓', 'Professor', 'Education', 28, 70000, 140000, { reqDegree: "Bachelor's", reqSmarts: 75 }),
    j('principal', '🏫', 'Principal', 'Education', 30, 80000, 130000, { reqDegree: "Bachelor's", reqSmarts: 60 }),
    j('coderjr', '👨‍💻', 'Junior Developer', 'Tech', 18, 45000, 85000, { reqSmarts: 55 }),
    j('gamedev', '🕹️', 'Game Designer', 'Tech', 20, 50000, 120000, { reqSmarts: 55 }),
    j('it', '🖥️', 'IT Support', 'Tech', 18, 35000, 65000, { reqSmarts: 45 }),
    j('data', '🧮', 'Data Analyst', 'Tech', 22, 55000, 110000, { reqDegree: "Bachelor's", reqSmarts: 60 }),
    j('cop', '👮', 'Police Officer', 'Public', 21, 45000, 85000, { reqHealth: 50, reqSmarts: 40 }),
    j('fire', '🚒', 'Firefighter', 'Public', 21, 42000, 80000, { reqHealth: 65 }),
    j('postal', '📮', 'Mail Carrier', 'Public', 18, 32000, 52000),
    j('judge', '🔨', 'Judge', 'Legal', 35, 140000, 220000, { reqDegree: 'Pre-Law', reqSmarts: 75 }),
    j('translator', '🌐', 'Translator', 'Media', 20, 35000, 80000, { reqSmarts: 60 }),
    j('diplomat', '🕊️', 'Diplomat', 'Public', 28, 80000, 160000, { reqDegree: "Bachelor's", reqSmarts: 70 }),
    j('astronaut', '🧑‍🚀', 'Astronaut', 'Science', 30, 120000, 250000, { reqDegree: "Bachelor's", reqSmarts: 85, reqHealth: 70 }),
    j('chef', '🔪', 'Head Chef', 'Service', 26, 45000, 110000, { reqSmarts: 40 }),
    j('sommelier', '🍷', 'Sommelier', 'Service', 23, 40000, 90000),
    j('zookeeper', '🦁', 'Zookeeper', 'Outdoors', 20, 28000, 48000),
    j('animator', '✏️', 'Animator', 'Media', 20, 40000, 95000, { reqSmarts: 45 })
  ];
  const have = {};
  (D.careers || []).forEach((c) => { have[c.id] = true; });
  more.forEach((c) => { if (!have[c.id]) D.careers.push(c); });
  const cos = ['Night Owl Diner', 'Harbor Transit', 'Pine Street School', 'Metro Clinic', 'Blue Finch Media', 'Northwind Logistics', 'Kinoko Studio', 'Lumen Bank', 'Cedar & Co', 'Orbit Games', 'Salt & Iron', 'City of the Day', 'Paper Kite', 'Red Lantern', 'Fieldstone FC'];
  D.companies = (D.companies || []).concat(cos);
})();
