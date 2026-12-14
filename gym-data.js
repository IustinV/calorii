// Exerciții pe grupe musculare și programe de antrenament.

export const MUSCLES = [
  { id: 'chest', name: 'Piept' },
  { id: 'back', name: 'Spate' },
  { id: 'shoulders', name: 'Umeri' },
  { id: 'biceps', name: 'Biceps' },
  { id: 'triceps', name: 'Triceps' },
  { id: 'legs', name: 'Picioare' },
  { id: 'abs', name: 'Abdomen' },
];

// unit: 'reps' (repetări) sau 'sec' (secunde); bw: exercițiu cu greutatea corpului (kg = greutate adăugată)
// rest: pauza recomandată între serii (secunde)
const E = (id, group, name, en, equip, rest, tips, extra = {}) => ({ id, group, name, en, equip, rest, tips, unit: 'reps', bw: false, ...extra });

export const EXERCISES = [
  // ---- Piept
  E('bench', 'chest', 'Împins cu bara la piept', 'barbell bench press', 'Bară, bancă', 150, [
    'Omoplații strânși și trași în jos, ușoară arcuire a spatelui.',
    'Coboară bara controlat până atinge pieptul la nivelul sfârcurilor.',
    'Coatele la ~45–70° față de corp, nu perpendicular pe trunchi.',
  ], { also: 'triceps, umeri' }),
  E('incline-db', 'chest', 'Împins înclinat cu gantere', 'incline dumbbell press', 'Gantere, bancă înclinată', 120, [
    'Banca la 30–45°; un unghi mai mare lucrează mai mult umerii.',
    'Coboară ganterele lateral de piept, cu antebrațele verticale.',
    'Împinge în sus și ușor spre interior, fără să lovești ganterele.',
  ], { also: 'umeri, triceps' }),
  E('db-press', 'chest', 'Împins cu gantere pe bancă orizontală', 'dumbbell bench press', 'Gantere, bancă', 120, [
    'Amplitudine mai mare decât la bară: coboară până simți întinderea pieptului.',
    'Încheieturile drepte, deasupra coatelor.',
  ], { also: 'triceps, umeri' }),
  E('db-fly', 'chest', 'Fluturări cu gantere', 'dumbbell fly', 'Gantere, bancă', 90, [
    'Coatele ușor îndoite și fixe pe toată mișcarea.',
    'Deschide brațele până simți întinderea, apoi „îmbrățișează” un copac.',
    'Greutate moderată – nu e un exercițiu de forță.',
  ]),
  E('cable-cross', 'chest', 'Crossover la cabluri', 'cable crossover', 'Aparat cu cabluri', 90, [
    'Un pas în față, trunchiul ușor aplecat.',
    'Adu mânerele împreună în fața pieptului și strânge 1 secundă.',
  ]),
  E('pec-deck', 'chest', 'Fluturări la aparat (pec deck)', 'pec deck machine', 'Aparat', 90, [
    'Reglează scaunul astfel încât mânerele să fie la nivelul pieptului.',
    'Revino încet, fără să lași greutățile să se atingă.',
  ]),
  E('chest-dips', 'chest', 'Flotări la paralele (pentru piept)', 'chest dips', 'Paralele', 120, [
    'Aplecă trunchiul în față și ține coatele ușor depărtate.',
    'Coboară până când brațul ajunge paralel cu solul.',
    'Când devin ușoare, adaugă greutate cu o centură.',
  ], { bw: true, also: 'triceps, umeri' }),
  E('pushups', 'chest', 'Flotări', 'push up', 'Greutatea corpului', 60, [
    'Corpul drept ca o scândură – abdomen și fesieri încordați.',
    'Pieptul coboară aproape de sol, coatele la ~45°.',
  ], { bw: true, also: 'triceps, umeri' }),

  // ---- Spate
  E('deadlift', 'back', 'Îndreptări (deadlift)', 'deadlift', 'Bară', 180, [
    'Bara lipită de tibie, spatele neutru (nu rotunjit), pieptul sus.',
    'Împinge podeaua cu picioarele; bara urcă pe lângă picioare.',
    'Sus: blochează din șold, fără să te lași pe spate.',
  ], { also: 'picioare, fesieri' }),
  E('pullups', 'back', 'Tracțiuni la bară', 'pull up', 'Bară fixă', 120, [
    'Priză puțin mai largă decât umerii.',
    'Începe mișcarea coborând omoplații, apoi trage pieptul spre bară.',
    'Dacă nu poți încă, folosește bandă elastică sau aparatul asistat.',
  ], { bw: true, also: 'biceps' }),
  E('lat-pulldown', 'back', 'Tracțiuni la helcometru', 'lat pulldown', 'Aparat cu cablu', 90, [
    'Trage bara spre partea de sus a pieptului, nu după cap.',
    'Gândește-te să tragi cu coatele în jos, nu cu mâinile.',
  ], { also: 'biceps' }),
  E('bb-row', 'back', 'Ramat cu bara', 'barbell row', 'Bară', 120, [
    'Trunchiul aplecat la ~45°, spatele drept, genunchii ușor îndoiți.',
    'Trage bara spre buric și strânge omoplații.',
  ], { also: 'biceps, umeri spate' }),
  E('db-row', 'back', 'Ramat cu gantera, un braț', 'one arm dumbbell row', 'Ganteră, bancă', 90, [
    'Sprijin cu un genunchi și o mână pe bancă, spatele paralel cu solul.',
    'Trage gantera spre șold, cu cotul pe lângă corp.',
  ], { also: 'biceps' }),
  E('cable-row', 'back', 'Ramat la cablu, șezând', 'seated cable row', 'Aparat cu cablu', 90, [
    'Pieptul sus, nu te legăna cu trunchiul.',
    'Trage mânerul spre abdomen și strânge omoplații.',
  ], { also: 'biceps' }),
  E('tbar-row', 'back', 'Ramat T-bar', 't bar row', 'Bară T / aparat', 120, [
    'Spatele drept, pieptul sus.',
    'Trage spre piept, cu coatele pe lângă corp.',
  ]),
  E('hyperext', 'back', 'Hiperextensii', 'back extension', 'Bancă de hiperextensii', 60, [
    'Coboară controlat, apoi urcă până când corpul e în linie dreaptă.',
    'Nu arcui excesiv spatele sus.',
  ], { bw: true, also: 'fesieri' }),

  // ---- Umeri
  E('ohp', 'shoulders', 'Împins deasupra capului cu bara', 'overhead press', 'Bară', 150, [
    'Din picioare, fesierii și abdomenul încordați.',
    'Bara pleacă de la clavicule și urcă pe lângă față; capul trece „prin fereastră”.',
  ], { also: 'triceps' }),
  E('db-shoulder', 'shoulders', 'Împins cu gantere din șezut', 'seated dumbbell shoulder press', 'Gantere, bancă', 120, [
    'Spătarul vertical sau aproape vertical.',
    'Coboară ganterele până la nivelul urechilor.',
  ], { also: 'triceps' }),
  E('lateral', 'shoulders', 'Ridicări laterale cu gantere', 'dumbbell lateral raise', 'Gantere', 60, [
    'Ridică până la nivelul umerilor, cu coatele ușor îndoite.',
    'Fără avânt; greutate mică, execuție curată.',
  ]),
  E('front-raise', 'shoulders', 'Ridicări frontale', 'dumbbell front raise', 'Gantere / disc', 60, [
    'Ridică până la nivelul ochilor, fără să balansezi trunchiul.',
  ]),
  E('rear-delt', 'shoulders', 'Fluturări inverse (umăr spate)', 'rear delt fly', 'Gantere / aparat', 60, [
    'Trunchiul aplecat, deschide brațele lateral.',
    'Gândește-te să împingi mâinile în lateral, nu să strângi omoplații.',
  ]),
  E('face-pull', 'shoulders', 'Face pull la cablu', 'face pull', 'Aparat cu cablu, frânghie', 60, [
    'Cablul la nivelul feței; trage frânghia spre frunte desfăcând capetele.',
    'Foarte bun pentru sănătatea umerilor.',
  ]),

  // ---- Biceps
  E('bb-curl', 'biceps', 'Flexii cu bara', 'barbell curl', 'Bară dreaptă / EZ', 90, [
    'Coatele fixe pe lângă corp.',
    'Fără legănat din spate; coboară controlat.',
  ]),
  E('db-curl', 'biceps', 'Flexii cu gantere, alternativ', 'alternating dumbbell curl', 'Gantere', 60, [
    'Rotește palma în sus pe măsură ce ridici (supinație).',
    'Strânge 1 secundă sus.',
  ]),
  E('hammer', 'biceps', 'Flexii ciocan', 'hammer curl', 'Gantere', 60, [
    'Palmele față în față pe toată mișcarea.',
    'Lucrează și antebrațul.',
  ]),
  E('preacher', 'biceps', 'Flexii la pupitru (Scott)', 'preacher curl', 'Bară EZ / aparat', 60, [
    'Brațul sprijinit complet pe pupitru.',
    'Nu bloca brusc coatele jos.',
  ]),
  E('cable-curl', 'biceps', 'Flexii la cablu', 'cable curl', 'Aparat cu cablu', 60, [
    'Tensiune constantă pe toată mișcarea; coatele fixe.',
  ]),
  E('incline-curl', 'biceps', 'Flexii pe bancă înclinată', 'incline dumbbell curl', 'Gantere, bancă înclinată', 60, [
    'Banca la ~45°, brațele atârnă în spatele corpului – întindere mare.',
  ]),

  // ---- Triceps
  E('cgbp', 'triceps', 'Împins cu priză îngustă', 'close grip bench press', 'Bară, bancă', 120, [
    'Mâinile la lățimea umerilor (nu mai apropiate).',
    'Coatele pe lângă corp.',
  ], { also: 'piept' }),
  E('pushdown', 'triceps', 'Extensii la cablu (pushdown)', 'triceps pushdown', 'Aparat cu cablu', 60, [
    'Coatele lipite de corp, doar antebrațul se mișcă.',
    'Întinde complet brațele jos.',
  ]),
  E('skullcrusher', 'triceps', 'Extensii culcat cu bara EZ', 'skull crusher', 'Bară EZ, bancă', 90, [
    'Coboară bara spre frunte sau ușor în spatele capului.',
    'Brațele rămân aproape verticale.',
  ]),
  E('overhead-ext', 'triceps', 'Extensii deasupra capului cu gantera', 'overhead dumbbell triceps extension', 'Ganteră', 60, [
    'Coatele îndreptate în sus, apropiate de cap.',
    'Coboară gantera în spatele capului cât de mult poți controlat.',
  ]),
  E('dips', 'triceps', 'Flotări la paralele (pentru triceps)', 'triceps dips', 'Paralele', 90, [
    'Trunchiul vertical, coatele spre spate.',
  ], { bw: true, also: 'piept' }),
  E('kickback', 'triceps', 'Kickback cu gantera', 'dumbbell kickback', 'Ganteră', 60, [
    'Brațul paralel cu solul, întinde antebrațul până la capăt.',
  ]),

  // ---- Picioare
  E('squat', 'legs', 'Genuflexiuni cu bara', 'barbell back squat', 'Bară, rack', 180, [
    'Picioarele la lățimea umerilor, vârfurile ușor spre exterior.',
    'Coboară cu șoldurile în spate și în jos, genunchii în direcția vârfurilor.',
    'Spatele neutru; coboară cel puțin până la paralel.',
  ], { also: 'fesieri' }),
  E('goblet', 'legs', 'Genuflexiuni goblet', 'goblet squat', 'Ganteră / kettlebell', 90, [
    'Ține gantera la piept; trunchiul rămâne drept.',
    'Ideal pentru a învăța genuflexiunea.',
  ]),
  E('leg-press', 'legs', 'Presă pentru picioare', 'leg press', 'Aparat', 120, [
    'Spatele și fundul lipite de spătar pe toată mișcarea.',
    'Nu bloca genunchii sus.',
  ]),
  E('rdl', 'legs', 'Îndreptări românești', 'romanian deadlift', 'Bară / gantere', 120, [
    'Genunchii ușor îndoiți și fixi; împinge șoldurile în spate.',
    'Coboară bara pe lângă coapse până simți întinderea femuralilor.',
  ], { also: 'femurali, fesieri' }),
  E('lunges', 'legs', 'Fandări cu gantere', 'dumbbell lunges', 'Gantere', 90, [
    'Pas lung; genunchiul din spate coboară aproape de sol.',
    'Trunchiul drept. Seriile se notează pe un picior.',
  ]),
  E('bulgarian', 'legs', 'Genuflexiuni bulgărești', 'bulgarian split squat', 'Gantere, bancă', 90, [
    'Piciorul din spate sprijinit pe bancă.',
    'Coboară vertical; greutatea pe piciorul din față.',
  ]),
  E('leg-ext', 'legs', 'Extensii la aparat (cvadriceps)', 'leg extension', 'Aparat', 60, [
    'Strânge 1 secundă sus, coboară lent.',
  ]),
  E('leg-curl', 'legs', 'Flexii la aparat (femurali)', 'lying leg curl', 'Aparat', 60, [
    'Șoldurile lipite de bancă; mișcare controlată.',
  ]),
  E('hip-thrust', 'legs', 'Hip thrust', 'barbell hip thrust', 'Bară, bancă', 90, [
    'Omoplații pe bancă, bara pe șold (cu protecție).',
    'Sus: corpul în linie dreaptă, strânge fesierii.',
  ], { also: 'fesieri' }),
  E('calf', 'legs', 'Ridicări pe vârfuri (gambe)', 'standing calf raise', 'Aparat / treaptă', 60, [
    'Amplitudine completă: coboară călcâiul sub treaptă, urcă pe vârfuri.',
    'Pauză scurtă sus.',
  ]),

  // ---- Abdomen
  E('plank', 'abs', 'Planșă', 'plank', 'Greutatea corpului', 60, [
    'Corpul drept de la cap la călcâie; nu lăsa șoldurile să cadă.',
    'Abdomenul și fesierii încordați. Seriile se notează în secunde.',
  ], { bw: true, unit: 'sec' }),
  E('crunch', 'abs', 'Abdomene (crunch)', 'crunch', 'Saltea', 45, [
    'Ridică doar umerii de pe sol; nu trage de gât.',
  ], { bw: true }),
  E('leg-raise', 'abs', 'Ridicări de picioare la bară', 'hanging leg raise', 'Bară fixă', 60, [
    'Fără legănat; ridică picioarele cu bazinul ușor rotit în față.',
    'Variantă mai ușoară: genunchii la piept.',
  ], { bw: true }),
  E('cable-crunch', 'abs', 'Abdomene la cablu', 'cable crunch', 'Aparat cu cablu, frânghie', 60, [
    'În genunchi, rulează trunchiul în jos din abdomen, nu din șold.',
  ]),
  E('russian-twist', 'abs', 'Russian twist', 'russian twist', 'Disc / ganteră', 45, [
    'Trunchiul înclinat spre spate, rotește din talie dintr-o parte în alta.',
  ], { bw: true }),
];

// [exercițiu, serii, repetări]
export const PROGRAMS = [
  {
    id: 'fullbody', name: 'Full Body – începători', level: 'Începător', perWeek: '3 zile / săptămână',
    desc: 'Tot corpul la fiecare antrenament, alternând ziua A cu ziua B (ex. luni A, miercuri B, vineri A). Ideal pentru început sau revenire.',
    days: [
      { id: 'A', name: 'Ziua A', items: [['squat', 3, '8–10'], ['bench', 3, '8–10'], ['bb-row', 3, '8–10'], ['ohp', 2, '10'], ['db-curl', 2, '12'], ['plank', 3, '30–45 s']] },
      { id: 'B', name: 'Ziua B', items: [['rdl', 3, '8–10'], ['incline-db', 3, '10'], ['lat-pulldown', 3, '10'], ['lunges', 2, '10 / picior'], ['pushdown', 2, '12'], ['leg-raise', 3, '10–12']] },
    ],
  },
  {
    id: 'split5', name: 'Split pe grupe musculare', level: 'Intermediar', perWeek: '5 zile / săptămână',
    desc: 'Fiecare zi e dedicată unei grupe: piept, spate, picioare, umeri + abdomen, brațe (biceps + triceps).',
    days: [
      { id: 'chest', name: 'Piept', items: [['bench', 4, '6–8'], ['incline-db', 3, '8–10'], ['db-fly', 3, '12'], ['chest-dips', 3, '8–12'], ['cable-cross', 3, '12–15']] },
      { id: 'back', name: 'Spate', items: [['pullups', 4, '6–10'], ['bb-row', 4, '8'], ['lat-pulldown', 3, '10–12'], ['db-row', 3, '10'], ['hyperext', 3, '12–15']] },
      { id: 'legs', name: 'Picioare', items: [['squat', 4, '6–8'], ['leg-press', 3, '10–12'], ['rdl', 3, '8–10'], ['leg-ext', 3, '12–15'], ['leg-curl', 3, '12'], ['calf', 4, '15']] },
      { id: 'shoulders', name: 'Umeri + Abdomen', items: [['ohp', 4, '6–8'], ['lateral', 4, '12–15'], ['rear-delt', 3, '15'], ['face-pull', 3, '15'], ['leg-raise', 3, '12'], ['plank', 3, '45 s']] },
      { id: 'arms', name: 'Brațe (biceps + triceps)', items: [['bb-curl', 3, '8–10'], ['cgbp', 3, '8'], ['incline-curl', 3, '10–12'], ['skullcrusher', 3, '10'], ['hammer', 3, '12'], ['pushdown', 3, '12–15']] },
    ],
  },
  {
    id: 'ppl', name: 'Push / Pull / Legs', level: 'Intermediar', perWeek: '3 sau 6 zile / săptămână',
    desc: 'Împins (piept, umeri, triceps), tras (spate, biceps), picioare. Rulezi ciclul o dată sau de două ori pe săptămână.',
    days: [
      { id: 'push', name: 'Push – piept, umeri, triceps', items: [['bench', 4, '6–8'], ['incline-db', 3, '8–10'], ['ohp', 3, '8–10'], ['lateral', 3, '12–15'], ['pushdown', 3, '10–12'], ['overhead-ext', 2, '12']] },
      { id: 'pull', name: 'Pull – spate, biceps', items: [['deadlift', 3, '5'], ['pullups', 3, '6–10'], ['bb-row', 3, '8–10'], ['face-pull', 3, '15'], ['bb-curl', 3, '10'], ['hammer', 2, '12']] },
      { id: 'legs', name: 'Legs – picioare, abdomen', items: [['squat', 4, '6–8'], ['rdl', 3, '8–10'], ['leg-press', 3, '10–12'], ['leg-curl', 3, '12'], ['calf', 4, '12–15'], ['cable-crunch', 3, '12']] },
    ],
  },
  {
    id: 'upperlower', name: 'Upper / Lower', level: 'Începător–intermediar', perWeek: '4 zile / săptămână',
    desc: 'Partea de sus și partea de jos a corpului, de două ori pe săptămână fiecare (ex. luni, marți, joi, vineri).',
    days: [
      { id: 'upA', name: 'Upper A', items: [['bench', 4, '6–8'], ['bb-row', 4, '6–8'], ['ohp', 3, '8–10'], ['lat-pulldown', 3, '10'], ['db-curl', 2, '12'], ['pushdown', 2, '12']] },
      { id: 'loA', name: 'Lower A', items: [['squat', 4, '6–8'], ['rdl', 3, '8–10'], ['leg-press', 3, '10–12'], ['leg-curl', 3, '12'], ['calf', 4, '12–15']] },
      { id: 'upB', name: 'Upper B', items: [['incline-db', 3, '8–10'], ['pullups', 3, '6–10'], ['db-shoulder', 3, '10'], ['cable-row', 3, '10–12'], ['hammer', 3, '12'], ['overhead-ext', 3, '12']] },
      { id: 'loB', name: 'Lower B', items: [['deadlift', 3, '5'], ['bulgarian', 3, '10 / picior'], ['leg-ext', 3, '12–15'], ['hip-thrust', 3, '10'], ['plank', 3, '45 s']] },
    ],
  },
];
