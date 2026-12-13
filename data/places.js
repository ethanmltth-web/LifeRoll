/* Birthplaces for the new-life screen.
   United States is states. China is provincial-level places.
   Hong Kong is its own origin, with districts. The UK lists its cities.
   Every other European country lists its main cities. */
(function () {
  const D = ((window.RTP = window.RTP || {}).data = (window.RTP.data || {}));

  const US_STATES = [
    'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut', 'Delaware',
    'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa', 'Kansas', 'Kentucky',
    'Louisiana', 'Maine', 'Maryland', 'Massachusetts', 'Michigan', 'Minnesota', 'Mississippi',
    'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire', 'New Jersey', 'New Mexico',
    'New York', 'North Carolina', 'North Dakota', 'Ohio', 'Oklahoma', 'Oregon', 'Pennsylvania',
    'Rhode Island', 'South Carolina', 'South Dakota', 'Tennessee', 'Texas', 'Utah', 'Vermont',
    'Virginia', 'Washington', 'West Virginia', 'Wisconsin', 'Wyoming', 'District of Columbia'
  ];

  const CHINA = [
    'Anhui', 'Beijing', 'Chongqing', 'Fujian', 'Gansu', 'Guangdong', 'Guangxi', 'Guizhou', 'Hainan',
    'Hebei', 'Heilongjiang', 'Henan', 'Hong Kong', 'Hubei', 'Hunan', 'Inner Mongolia', 'Jiangsu',
    'Jiangxi', 'Jilin', 'Liaoning', 'Macau', 'Ningxia', 'Qinghai', 'Shaanxi', 'Shandong', 'Shanghai',
    'Shanxi', 'Sichuan', 'Taiwan', 'Tianjin', 'Tibet', 'Xinjiang', 'Yunnan', 'Zhejiang'
  ];

  const HONG_KONG = [
    'Central', 'Admiralty', 'Wan Chai', 'Causeway Bay', 'North Point', 'The Peak', 'Aberdeen',
    'Repulse Bay', 'Stanley', 'Tsim Sha Tsui', 'Mong Kok', 'Yau Ma Tei', 'Jordan', 'Sham Shui Po',
    'Kowloon Tong', 'Kowloon City', 'Wong Tai Sin', 'Kwun Tong', 'Sha Tin', 'Tai Po', 'Sai Kung',
    'Tsuen Wan', 'Kwai Tsing', 'Tuen Mun', 'Yuen Long', 'Tin Shui Wai', 'Tung Chung', 'Discovery Bay',
    'Lantau', 'Cheung Chau', 'Lamma Island', 'Hong Kong Island', 'Kowloon', 'New Territories',
    'Central and Western', 'Eastern', 'Southern', 'Islands', 'North', 'Yau Tsim Mong'
  ];

  const UK = [
    'Aberdeen', 'Armagh', 'Bangor', 'Bath', 'Belfast', 'Birmingham', 'Bradford', 'Brighton and Hove',
    'Bristol', 'Cambridge', 'Canterbury', 'Cardiff', 'Carlisle', 'Chelmsford', 'Chester', 'Chichester',
    'Colchester', 'Coventry', 'Derby', 'Derry', 'Doncaster', 'Dundee', 'Dunfermline', 'Durham',
    'Edinburgh', 'Ely', 'Exeter', 'Glasgow', 'Gloucester', 'Hereford', 'Inverness', 'Kingston upon Hull',
    'Lancaster', 'Leeds', 'Leicester', 'Lichfield', 'Lincoln', 'Lisburn', 'Liverpool', 'London',
    'Manchester', 'Milton Keynes', 'Newcastle upon Tyne', 'Newport', 'Newry', 'Norwich', 'Nottingham',
    'Oxford', 'Perth', 'Peterborough', 'Plymouth', 'Portsmouth', 'Preston', 'Ripon', 'Salford',
    'Salisbury', 'Sheffield', 'Southampton', 'Southend-on-Sea', 'St Albans', 'St Asaph', 'St Davids',
    'Stirling', 'Stoke-on-Trent', 'Sunderland', 'Swansea', 'Truro', 'Wakefield', 'Wells', 'Westminster',
    'Winchester', 'Wolverhampton', 'Worcester', 'Wrexham', 'York'
  ];

  const EUROPE = [
    { name: 'Albania', flag: '🇦🇱', currency: 'L', lifeExp: 77, cities: ['Tirana', 'Durrës', 'Vlorë', 'Shkodër', 'Elbasan'] },
    { name: 'Andorra', flag: '🇦🇩', currency: '€', lifeExp: 83, cities: ['Andorra la Vella', 'Escaldes-Engordany', 'Encamp'] },
    { name: 'Austria', flag: '🇦🇹', currency: '€', lifeExp: 82, cities: ['Vienna', 'Graz', 'Linz', 'Salzburg', 'Innsbruck', 'Klagenfurt'] },
    { name: 'Belarus', flag: '🇧🇾', currency: 'Br', lifeExp: 73, cities: ['Minsk', 'Gomel', 'Mogilev', 'Vitebsk', 'Grodno', 'Brest'] },
    { name: 'Belgium', flag: '🇧🇪', currency: '€', lifeExp: 82, cities: ['Brussels', 'Antwerp', 'Ghent', 'Charleroi', 'Liège', 'Bruges', 'Namur'] },
    { name: 'Bosnia and Herzegovina', flag: '🇧🇦', currency: 'KM', lifeExp: 76, cities: ['Sarajevo', 'Banja Luka', 'Tuzla', 'Zenica', 'Mostar'] },
    { name: 'Bulgaria', flag: '🇧🇬', currency: 'лв', lifeExp: 75, cities: ['Sofia', 'Plovdiv', 'Varna', 'Burgas', 'Ruse', 'Stara Zagora'] },
    { name: 'Croatia', flag: '🇭🇷', currency: '€', lifeExp: 78, cities: ['Zagreb', 'Split', 'Rijeka', 'Osijek', 'Zadar', 'Dubrovnik'] },
    { name: 'Cyprus', flag: '🇨🇾', currency: '€', lifeExp: 81, cities: ['Nicosia', 'Limassol', 'Larnaca', 'Paphos', 'Famagusta'] },
    { name: 'Czechia', flag: '🇨🇿', currency: 'Kč', lifeExp: 79, cities: ['Prague', 'Brno', 'Ostrava', 'Plzeň', 'Liberec', 'Olomouc'] },
    { name: 'Denmark', flag: '🇩🇰', currency: 'kr', lifeExp: 81, cities: ['Copenhagen', 'Aarhus', 'Odense', 'Aalborg', 'Esbjerg'] },
    { name: 'Estonia', flag: '🇪🇪', currency: '€', lifeExp: 78, cities: ['Tallinn', 'Tartu', 'Narva', 'Pärnu'] },
    { name: 'Finland', flag: '🇫🇮', currency: '€', lifeExp: 82, cities: ['Helsinki', 'Espoo', 'Tampere', 'Vantaa', 'Oulu', 'Turku'] },
    { name: 'France', flag: '🇫🇷', currency: '€', lifeExp: 82, cities: ['Paris', 'Marseille', 'Lyon', 'Toulouse', 'Nice', 'Nantes', 'Strasbourg', 'Montpellier', 'Bordeaux', 'Lille', 'Rennes'] },
    { name: 'Germany', flag: '🇩🇪', currency: '€', lifeExp: 81, cities: ['Berlin', 'Hamburg', 'Munich', 'Cologne', 'Frankfurt', 'Stuttgart', 'Düsseldorf', 'Leipzig', 'Dortmund', 'Essen', 'Bremen', 'Dresden', 'Hanover', 'Nuremberg'] },
    { name: 'Greece', flag: '🇬🇷', currency: '€', lifeExp: 81, cities: ['Athens', 'Thessaloniki', 'Patras', 'Heraklion', 'Larissa', 'Volos'] },
    { name: 'Hungary', flag: '🇭🇺', currency: 'Ft', lifeExp: 76, cities: ['Budapest', 'Debrecen', 'Szeged', 'Miskolc', 'Pécs', 'Győr'] },
    { name: 'Iceland', flag: '🇮🇸', currency: 'kr', lifeExp: 83, cities: ['Reykjavík', 'Kópavogur', 'Hafnarfjörður', 'Akureyri'] },
    { name: 'Ireland', flag: '🇮🇪', currency: '€', lifeExp: 82, cities: ['Dublin', 'Cork', 'Limerick', 'Galway', 'Waterford', 'Drogheda'] },
    { name: 'Italy', flag: '🇮🇹', currency: '€', lifeExp: 83, cities: ['Rome', 'Milan', 'Naples', 'Turin', 'Palermo', 'Genoa', 'Bologna', 'Florence', 'Bari', 'Catania', 'Venice', 'Verona'] },
    { name: 'Kosovo', flag: '🇽🇰', currency: '€', lifeExp: 77, cities: ['Pristina', 'Prizren', 'Peja', 'Gjakova', 'Ferizaj'] },
    { name: 'Latvia', flag: '🇱🇻', currency: '€', lifeExp: 75, cities: ['Riga', 'Daugavpils', 'Liepāja', 'Jelgava'] },
    { name: 'Liechtenstein', flag: '🇱🇮', currency: 'Fr', lifeExp: 83, cities: ['Vaduz', 'Schaan', 'Balzers'] },
    { name: 'Lithuania', flag: '🇱🇹', currency: '€', lifeExp: 76, cities: ['Vilnius', 'Kaunas', 'Klaipėda', 'Šiauliai'] },
    { name: 'Luxembourg', flag: '🇱🇺', currency: '€', lifeExp: 82, cities: ['Luxembourg City', 'Esch-sur-Alzette', 'Differdange'] },
    { name: 'Malta', flag: '🇲🇹', currency: '€', lifeExp: 83, cities: ['Valletta', 'Birkirkara', 'Sliema', 'St Julian’s'] },
    { name: 'Moldova', flag: '🇲🇩', currency: 'L', lifeExp: 71, cities: ['Chișinău', 'Tiraspol', 'Bălți', 'Bender'] },
    { name: 'Monaco', flag: '🇲🇨', currency: '€', lifeExp: 86, cities: ['Monaco', 'Monte Carlo', 'La Condamine'] },
    { name: 'Montenegro', flag: '🇲🇪', currency: '€', lifeExp: 76, cities: ['Podgorica', 'Nikšić', 'Herceg Novi', 'Budva'] },
    { name: 'Netherlands', flag: '🇳🇱', currency: '€', lifeExp: 82, cities: ['Amsterdam', 'Rotterdam', 'The Hague', 'Utrecht', 'Eindhoven', 'Groningen', 'Tilburg', 'Almere'] },
    { name: 'North Macedonia', flag: '🇲🇰', currency: 'den', lifeExp: 76, cities: ['Skopje', 'Bitola', 'Kumanovo', 'Prilep', 'Ohrid'] },
    { name: 'Norway', flag: '🇳🇴', currency: 'kr', lifeExp: 83, cities: ['Oslo', 'Bergen', 'Trondheim', 'Stavanger', 'Drammen'] },
    { name: 'Poland', flag: '🇵🇱', currency: 'zł', lifeExp: 78, cities: ['Warsaw', 'Kraków', 'Łódź', 'Wrocław', 'Poznań', 'Gdańsk', 'Szczecin', 'Bydgoszcz', 'Lublin'] },
    { name: 'Portugal', flag: '🇵🇹', currency: '€', lifeExp: 81, cities: ['Lisbon', 'Porto', 'Braga', 'Coimbra', 'Funchal', 'Faro', 'Setúbal'] },
    { name: 'Romania', flag: '🇷🇴', currency: 'lei', lifeExp: 75, cities: ['Bucharest', 'Cluj-Napoca', 'Timișoara', 'Iași', 'Constanța', 'Craiova', 'Brașov'] },
    { name: 'Russia', flag: '🇷🇺', currency: '₽', lifeExp: 73, cities: ['Moscow', 'Saint Petersburg', 'Kazan', 'Nizhny Novgorod', 'Samara', 'Rostov-on-Don', 'Krasnodar', 'Voronezh'] },
    { name: 'San Marino', flag: '🇸🇲', currency: '€', lifeExp: 84, cities: ['San Marino', 'Serravalle', 'Borgo Maggiore'] },
    { name: 'Serbia', flag: '🇷🇸', currency: 'din', lifeExp: 75, cities: ['Belgrade', 'Novi Sad', 'Niš', 'Kragujevac', 'Subotica'] },
    { name: 'Slovakia', flag: '🇸🇰', currency: '€', lifeExp: 77, cities: ['Bratislava', 'Košice', 'Prešov', 'Žilina', 'Nitra'] },
    { name: 'Slovenia', flag: '🇸🇮', currency: '€', lifeExp: 81, cities: ['Ljubljana', 'Maribor', 'Celje', 'Koper'] },
    { name: 'Spain', flag: '🇪🇸', currency: '€', lifeExp: 83, cities: ['Madrid', 'Barcelona', 'Valencia', 'Seville', 'Zaragoza', 'Málaga', 'Murcia', 'Palma', 'Bilbao', 'Alicante'] },
    { name: 'Sweden', flag: '🇸🇪', currency: 'kr', lifeExp: 83, cities: ['Stockholm', 'Gothenburg', 'Malmö', 'Uppsala', 'Västerås', 'Örebro', 'Linköping'] },
    { name: 'Switzerland', flag: '🇨🇭', currency: 'Fr', lifeExp: 84, cities: ['Zurich', 'Geneva', 'Basel', 'Lausanne', 'Bern', 'Winterthur', 'Lucerne'] },
    { name: 'Ukraine', flag: '🇺🇦', currency: '₴', lifeExp: 73, cities: ['Kyiv', 'Kharkiv', 'Odesa', 'Dnipro', 'Lviv', 'Zaporizhzhia'] },
    { name: 'Vatican City', flag: '🇻🇦', currency: '€', lifeExp: 84, cities: ['Vatican City'] }
  ];

  function upsert(entry) {
    const list = D.countries || (D.countries = []);
    const i = list.findIndex((c) => c.name === entry.name);
    if (i >= 0) {
      list[i].cities = entry.cities;
      list[i].placeLabel = entry.placeLabel;
      if (entry.flag) list[i].flag = entry.flag;
      if (entry.currency) list[i].currency = entry.currency;
    } else {
      list.push(Object.assign({ weight: 1, lifeExp: 78 }, entry));
    }
  }

  upsert({ name: 'United States', flag: '🇺🇸', currency: '$', lifeExp: 79, weight: 8, placeLabel: 'State', cities: US_STATES });
  upsert({ name: 'China', flag: '🇨🇳', currency: '¥', lifeExp: 78, weight: 8, placeLabel: 'Place', cities: CHINA });
  upsert({ name: 'Hong Kong', flag: '🇭🇰', currency: 'HK$', lifeExp: 85, weight: 3, placeLabel: 'Place', cities: HONG_KONG });
  upsert({ name: 'United Kingdom', flag: '🇬🇧', currency: '£', lifeExp: 81, weight: 5, placeLabel: 'City', cities: UK });
  EUROPE.forEach((c) => upsert(Object.assign({ placeLabel: 'City', weight: 1 }, c)));
})();
