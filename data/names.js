/* Names by country (falls back to `default`). Each entry: { male:[], female:[], last:[] } */
(function () {
  const D = ((window.RTP = window.RTP || {}).data = (window.RTP.data || {}));
  D.names = {
    default: {
      male: ['Alex', 'Jordan', 'Sam', 'Chris', 'Jamie', 'Taylor', 'Morgan', 'Casey'],
      female: ['Alex', 'Jordan', 'Sam', 'Riley', 'Jamie', 'Taylor', 'Morgan', 'Casey'],
      last: ['Smith', 'Johnson', 'Lee', 'Brown', 'Garcia', 'Khan', 'Müller', 'Rossi']
    },
    'United States': {
      male: ['James', 'Michael', 'Robert', 'David', 'William', 'Daniel', 'Joseph', 'Anthony', 'Marcus', 'Tyler'],
      female: ['Mary', 'Jennifer', 'Linda', 'Patricia', 'Elizabeth', 'Jessica', 'Ashley', 'Amanda', 'Olivia', 'Sophia'],
      last: ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Miller', 'Davis', 'Wilson', 'Anderson', 'Thomas']
    },
    'United Kingdom': {
      male: ['Oliver', 'Harry', 'George', 'Jack', 'Charlie', 'Oscar', 'William', 'Thomas'],
      female: ['Olivia', 'Amelia', 'Isla', 'Emily', 'Poppy', 'Ava', 'Grace', 'Sophie'],
      last: ['Smith', 'Jones', 'Taylor', 'Brown', 'Williams', 'Wilson', 'Evans', 'Walsh']
    },
    Japan: {
      male: ['Haruto', 'Yuto', 'Sota', 'Yuki', 'Hayato', 'Ren', 'Kaito', 'Riku'],
      female: ['Yui', 'Aoi', 'Hina', 'Sakura', 'Mei', 'Akari', 'Rin', 'Yuna'],
      last: ['Sato', 'Suzuki', 'Takahashi', 'Tanaka', 'Watanabe', 'Ito', 'Yamamoto', 'Nakamura']
    },
    India: {
      male: ['Aarav', 'Vivaan', 'Aditya', 'Arjun', 'Reyansh', 'Ishaan', 'Kabir', 'Rohan'],
      female: ['Saanvi', 'Aanya', 'Aadhya', 'Diya', 'Anaya', 'Pari', 'Myra', 'Riya'],
      last: ['Sharma', 'Verma', 'Patel', 'Gupta', 'Singh', 'Kumar', 'Reddy', 'Khan']
    },
    Nigeria: {
      male: ['Chidi', 'Emeka', 'Tunde', 'Ade', 'Obi', 'Femi', 'Ifeanyi', 'Kunle'],
      female: ['Amara', 'Ngozi', 'Chioma', 'Folake', 'Yetunde', 'Ada', 'Zainab', 'Ife'],
      last: ['Okafor', 'Adeyemi', 'Okonkwo', 'Balogun', 'Eze', 'Abubakar', 'Ogunyemi', 'Nwosu']
    },
    Brazil: {
      male: ['Miguel', 'Arthur', 'Heitor', 'Gabriel', 'Bernardo', 'Davi', 'Lucas', 'Rafael'],
      female: ['Alice', 'Sophia', 'Helena', 'Valentina', 'Laura', 'Isabella', 'Manuela', 'Júlia'],
      last: ['Silva', 'Santos', 'Oliveira', 'Souza', 'Lima', 'Pereira', 'Costa', 'Almeida']
    },
    China: {
      male: ['Wei', 'Ming', 'Jun', 'Hao', 'Lei', 'Tao', 'Feng', 'Jie', 'Yong', 'Qiang'],
      female: ['Yan', 'Fang', 'Xia', 'Jing', 'Na', 'Min', 'Ying', 'Hong', 'Mei', 'Li'],
      last: ['Wang', 'Li', 'Zhang', 'Liu', 'Chen', 'Yang', 'Huang', 'Zhao', 'Wu', 'Zhou']
    },
    'Hong Kong': {
      male: ['Wing', 'Ho', 'Ming', 'Ka-ho', 'Jason', 'Ryan', 'Chun', 'Lok'],
      female: ['Wing', 'Yan', 'Hoi', 'Ka-yan', 'Chloe', 'Emily', 'Sze', 'Man'],
      last: ['Chan', 'Wong', 'Cheung', 'Lam', 'Leung', 'Ng', 'Ho', 'Lau']
    },
    France: {
      male: ['Louis', 'Gabriel', 'Raphaël', 'Jules', 'Adam', 'Lucas', 'Hugo', 'Arthur'],
      female: ['Jade', 'Louise', 'Emma', 'Alice', 'Chloé', 'Léa', 'Manon', 'Camille'],
      last: ['Martin', 'Bernard', 'Dubois', 'Thomas', 'Robert', 'Petit', 'Moreau', 'Laurent']
    },
    Germany: {
      male: ['Leon', 'Paul', 'Finn', 'Noah', 'Ben', 'Elias', 'Luis', 'Jonas'],
      female: ['Emilia', 'Mia', 'Sophia', 'Emma', 'Hannah', 'Lina', 'Ella', 'Marie'],
      last: ['Müller', 'Schmidt', 'Schneider', 'Fischer', 'Weber', 'Meyer', 'Wagner', 'Becker']
    },
    Italy: {
      male: ['Leonardo', 'Francesco', 'Alessandro', 'Lorenzo', 'Mattia', 'Andrea', 'Gabriele', 'Riccardo'],
      female: ['Sofia', 'Giulia', 'Aurora', 'Alice', 'Ginevra', 'Emma', 'Giorgia', 'Beatrice'],
      last: ['Rossi', 'Russo', 'Ferrari', 'Esposito', 'Bianchi', 'Romano', 'Colombo', 'Ricci']
    },
    Spain: {
      male: ['Hugo', 'Martín', 'Lucas', 'Mateo', 'Leo', 'Daniel', 'Alejandro', 'Pablo'],
      female: ['Lucía', 'Sofía', 'Martina', 'María', 'Julia', 'Paula', 'Valeria', 'Emma'],
      last: ['García', 'Rodríguez', 'González', 'Fernández', 'López', 'Martínez', 'Sánchez', 'Pérez']
    },
    Ireland: {
      male: ['Jack', 'James', 'Noah', 'Conor', 'Seán', 'Oisín', 'Cillian', 'Patrick'],
      female: ['Grace', 'Fiadh', 'Emily', 'Sophie', 'Aoife', 'Molly', 'Emma', 'Niamh'],
      last: ['Murphy', 'Kelly', 'O’Brien', 'Walsh', 'Byrne', 'Ryan', 'O’Connor', 'Doyle']
    },
    Netherlands: {
      male: ['Noah', 'Liam', 'Lucas', 'Daan', 'Sem', 'Finn', 'Levi', 'Milan'],
      female: ['Emma', 'Julia', 'Mila', 'Sophie', 'Tess', 'Sara', 'Anna', 'Eva'],
      last: ['de Jong', 'Jansen', 'de Vries', 'van den Berg', 'Bakker', 'Visser', 'Smit', 'Meijer']
    },
    Poland: {
      male: ['Antoni', 'Jan', 'Aleksander', 'Franciszek', 'Nikodem', 'Jakub', 'Leon', 'Michał'],
      female: ['Zuzanna', 'Julia', 'Maja', 'Hanna', 'Laura', 'Oliwia', 'Alicja', 'Pola'],
      last: ['Nowak', 'Kowalski', 'Wiśniewski', 'Wójcik', 'Kowalczyk', 'Kamiński', 'Lewandowski', 'Zieliński']
    },
    Sweden: {
      male: ['William', 'Liam', 'Noah', 'Hugo', 'Lucas', 'Oliver', 'Elias', 'Oscar'],
      female: ['Elsa', 'Alice', 'Maja', 'Astrid', 'Wilma', 'Freja', 'Olivia', 'Alma'],
      last: ['Andersson', 'Johansson', 'Karlsson', 'Nilsson', 'Eriksson', 'Larsson', 'Olsson', 'Persson']
    },
    Portugal: {
      male: ['Francisco', 'Afonso', 'João', 'Tomás', 'Duarte', 'Martim', 'Santiago', 'Rodrigo'],
      female: ['Maria', 'Leonor', 'Matilde', 'Beatriz', 'Carolina', 'Alice', 'Mariana', 'Ana'],
      last: ['Silva', 'Santos', 'Ferreira', 'Pereira', 'Oliveira', 'Costa', 'Rodrigues', 'Martins']
    },
    Greece: {
      male: ['Georgios', 'Dimitrios', 'Konstantinos', 'Ioannis', 'Nikolaos', 'Alexandros', 'Christos', 'Panagiotis'],
      female: ['Maria', 'Eleni', 'Aikaterini', 'Vasiliki', 'Sofia', 'Angeliki', 'Georgia', 'Dimitra'],
      last: ['Papadopoulos', 'Vlachos', 'Angelopoulos', 'Nikolaidis', 'Georgiou', 'Pappas', 'Papadakis', 'Oikonomou']
    },
    Russia: {
      male: ['Alexander', 'Dmitry', 'Maxim', 'Ivan', 'Artem', 'Mikhail', 'Daniel', 'Kirill'],
      female: ['Sofia', 'Anastasia', 'Maria', 'Anna', 'Victoria', 'Alisa', 'Polina', 'Elena'],
      last: ['Ivanov', 'Smirnov', 'Kuznetsov', 'Popov', 'Sokolov', 'Lebedev', 'Kozlov', 'Novikov']
    },
    Ukraine: {
      male: ['Oleksandr', 'Dmytro', 'Maksym', 'Ivan', 'Artem', 'Mykhailo', 'Andrii', 'Bohdan'],
      female: ['Anna', 'Sofiia', 'Maria', 'Viktoriia', 'Anastasiia', 'Veronika', 'Solomiia', 'Yana'],
      last: ['Shevchenko', 'Melnyk', 'Kovalenko', 'Bondarenko', 'Boyko', 'Tkachenko', 'Kravchenko', 'Koval']
    }
  };
})();
