"use strict";
// Livsmedel och tolkning av fritext som "1 dl mjölk, 2 ägg och 150 g kyckling".
// Värden per 100 g. Enhetsvikter i gram: dl, st, msk, tsk, skiva, portion, bit, burk, glas, skopa, nave, pase.
// Ungefärliga värden för vanliga livsmedel i Sverige.

// En grupp kryddor med samma värden, men var och en med sitt eget namn
function spices(names, v) { return names.map(n => ({ n: [n], ...v })); }
const FOODS = [
  // Mejeri
  { n: ["lättmjölk"], kcal: 37, p: 3.5, dl: 100, glas: 200 },
  { n: ["standardmjölk", "helmjölk"], kcal: 60, p: 3.4, dl: 100, glas: 200 },
  { n: ["mjölk", "mellanmjölk"], kcal: 46, p: 3.5, dl: 100, glas: 200 },
  { n: ["havredryck", "havremjölk"], kcal: 45, p: 1, dl: 100, glas: 200 },
  { n: ["filmjölk", "fil"], kcal: 46, p: 3.5, dl: 100 },
  { n: ["grekisk yoghurt", "turkisk yoghurt"], kcal: 115, p: 4.5, dl: 100 },
  { n: ["yoghurt"], kcal: 60, p: 3.5, dl: 100 },
  { n: ["kvarg"], kcal: 62, p: 11, dl: 100, st: 250 },
  { n: ["keso", "cottage cheese"], kcal: 95, p: 12, dl: 100, st: 250 },
  { n: ["ost", "hårdost", "prästost", "herrgårdsost"], kcal: 350, p: 27, skiva: 10 },
  { n: ["fetaost", "feta"], kcal: 260, p: 17, dl: 50 },
  { n: ["mozzarella"], kcal: 250, p: 18, st: 125 },
  { n: ["smör", "bregott", "margarin"], kcal: 720, p: 0.5, msk: 13, tsk: 5 },
  { n: ["vispgrädde", "grädde"], kcal: 340, p: 2, dl: 100, msk: 15 },
  { n: ["matlagningsgrädde"], kcal: 150, p: 3, dl: 100, msk: 15 },
  { n: ["crème fraiche", "creme fraiche"], kcal: 330, p: 2.3, dl: 100, msk: 15 },
  { n: ["gräddfil"], kcal: 135, p: 2.7, dl: 100, msk: 15 },
  { n: ["ägg", "frukostägg"], kcal: 140, p: 12.5, st: 55 },

  // Spannmål och bröd
  { n: ["havregryn"], kcal: 370, p: 13, dl: 35 },
  { n: ["gröt", "havregrynsgröt"], kcal: 70, p: 2.5, dl: 100, portion: 250 },
  { n: ["müsli", "musli"], kcal: 380, p: 9, dl: 45 },
  { n: ["granola"], kcal: 460, p: 9, dl: 40 },
  { n: ["cornflakes", "flingor"], kcal: 380, p: 7, dl: 12 },
  { n: ["knäckebröd", "knäcke", "wasa"], kcal: 350, p: 10, st: 12, skiva: 12 },
  { n: ["fralla", "frallor", "småfranska"], kcal: 270, p: 9, st: 60 },
  { n: ["rostbröd", "toast"], kcal: 260, p: 8, skiva: 25, st: 25 },
  { n: ["bröd", "limpa", "brödskiva"], kcal: 250, p: 8, skiva: 35, st: 35 },
  // En smörgås med smör och pålägg (ost eller skinka), inte bara brödet
  { n: ["smörgås", "macka", "mackor", "smörgåsar", "ostsmörgås", "ostmacka"], kcal: 250, p: 11, st: 60 },
  { n: ["tortilla", "tortillabröd", "wrap"], kcal: 300, p: 8, st: 40 },
  { n: ["pannkaka", "pannkakor"], kcal: 190, p: 7, st: 60 },
  { n: ["okokt pasta", "pasta okokt", "lasagneplattor", "lasagneplatta"], kcal: 360, p: 12, dl: 45, portion: 80 },
  { n: ["pasta", "spaghetti", "makaroner"], kcal: 150, p: 5.5, dl: 50, portion: 220 },
  { n: ["okokt ris", "ris okokt"], kcal: 350, p: 7, dl: 85, portion: 70 },
  { n: ["ris", "jasminris", "basmatiris"], kcal: 130, p: 2.7, dl: 80, portion: 200 },
  { n: ["bulgur"], kcal: 110, p: 3.5, dl: 70, portion: 200 },
  { n: ["couscous"], kcal: 115, p: 4, dl: 70, portion: 200 },
  { n: ["quinoa"], kcal: 120, p: 4.4, dl: 75, portion: 200 },
  { n: ["sötpotatis"], kcal: 86, p: 1.6, st: 150 },
  { n: ["potatismos"], kcal: 100, p: 2, dl: 100, portion: 200 },
  { n: ["pommes", "pommes frites"], kcal: 300, p: 3.5, portion: 150, dl: 40 },
  { n: ["potatis"], kcal: 80, p: 2, st: 90, dl: 70 },

  // Kött, fisk, protein
  { n: ["kycklingfilé", "kycklingbröst", "kyckling"], kcal: 110, p: 23, st: 150, portion: 150 },
  { n: ["kycklinglår"], kcal: 170, p: 19, st: 100 },
  { n: ["kalkon"], kcal: 105, p: 22, portion: 150, skiva: 10 },
  { n: ["nötfärs", "köttfärs"], kcal: 175, p: 20, portion: 150, dl: 70 },
  { n: ["blandfärs"], kcal: 230, p: 18, portion: 150, dl: 70 },
  { n: ["fläskfilé"], kcal: 115, p: 21, portion: 150 },
  { n: ["fläskkotlett", "kotlett"], kcal: 200, p: 20, st: 150 },
  { n: ["entrecote", "biff", "oxfilé"], kcal: 200, p: 22, st: 200, portion: 200 },
  { n: ["köttbullar", "köttbulle"], kcal: 230, p: 14, st: 15, portion: 150 },
  { n: ["bacon"], kcal: 450, p: 12, skiva: 15 },
  { n: ["falukorv", "korv", "grillkorv", "prinskorv"], kcal: 230, p: 10, st: 60, skiva: 30 },
  { n: ["skinka", "kokt skinka"], kcal: 110, p: 18, skiva: 10 },
  { n: ["lax"], kcal: 200, p: 20, portion: 125, st: 125 },
  { n: ["torsk", "sej", "vit fisk"], kcal: 75, p: 17, portion: 125, st: 125 },
  { n: ["tonfisk"], kcal: 105, p: 24, burk: 120 },
  { n: ["räkor"], kcal: 70, p: 16, dl: 60, portion: 100 },
  { n: ["tofu"], kcal: 120, p: 12, portion: 150 },
  { n: ["bönor", "kidneybönor", "svarta bönor"], kcal: 120, p: 8, dl: 70, burk: 230 },
  { n: ["linser"], kcal: 115, p: 9, dl: 80 },
  { n: ["kikärtor"], kcal: 140, p: 8, dl: 70, burk: 230 },
  { n: ["proteinpulver", "proteinpulvret"], kcal: 380, p: 75, skopa: 30, msk: 10 },
  { n: ["proteinshake", "proteindrink"], kcal: 50, p: 10, st: 240, burk: 250, glas: 250 },
  { n: ["proteinbar", "proteinbar"], kcal: 360, p: 33, st: 60 },

  // Frukt och grönt
  { n: ["banan", "bananer"], kcal: 90, p: 1.1, st: 120 },
  { n: ["äpple", "äpplen"], kcal: 52, p: 0.3, st: 150 },
  { n: ["päron"], kcal: 57, p: 0.4, st: 160 },
  { n: ["apelsin", "apelsiner"], kcal: 47, p: 0.9, st: 150 },
  { n: ["clementin", "mandarin"], kcal: 47, p: 0.8, st: 70 },
  { n: ["vindruvor", "druvor"], kcal: 70, p: 0.6, dl: 65 },
  { n: ["blåbär", "hallon", "bär"], kcal: 50, p: 0.8, dl: 60 },
  { n: ["jordgubbar"], kcal: 33, p: 0.7, dl: 60 },
  { n: ["russin"], kcal: 300, p: 3, msk: 10, dl: 60 },
  { n: ["avokado"], kcal: 160, p: 2, st: 140 },
  { n: ["tomat", "tomater"], kcal: 18, p: 0.9, st: 100, dl: 60 },
  { n: ["gurka"], kcal: 12, p: 0.6, st: 300, skiva: 7 },
  { n: ["paprika"], kcal: 30, p: 1, st: 150 },
  { n: ["morot", "morötter"], kcal: 40, p: 0.9, st: 70 },
  { n: ["broccoli"], kcal: 34, p: 3, dl: 35, portion: 100 },
  { n: ["sallad", "isbergssallad", "rucola"], kcal: 18, p: 1.8, dl: 15, portion: 50 },
  { n: ["spenat", "babyspenat"], kcal: 23, p: 2.9, dl: 15, portion: 50 },
  { n: ["lök", "gul lök"], kcal: 40, p: 1, st: 100 },
  { n: ["majs"], kcal: 90, p: 3, dl: 65, burk: 150 },
  { n: ["ärtor", "gröna ärtor"], kcal: 80, p: 5, dl: 65 },
  { n: ["grönsaker", "wokgrönsaker"], kcal: 35, p: 2, dl: 40, portion: 150 },

  // Mer kött och fågel (rå vikt)
  { n: ["ryggbiff", "rostbiff", "fransyska", "innanlår"], kcal: 130, p: 22, portion: 150, st: 150, skiva: 15 },
  { n: ["högrev", "grytbitar", "nötkött", "kalvkött", "kalv"], kcal: 160, p: 20, portion: 150 },
  { n: ["fläskkarré", "karré"], kcal: 200, p: 19, portion: 150, skiva: 100 },
  { n: ["fläsksida", "sidfläsk", "stekfläsk", "fläsk", "stekt fläsk"], kcal: 450, p: 14, skiva: 40 },
  { n: ["pulled pork"], kcal: 200, p: 22, portion: 150 },
  { n: ["lammkött", "lammfärs", "lammstek", "lamm"], kcal: 230, p: 18, portion: 150 },
  { n: ["viltfärs", "älgfärs", "älgkött", "hjortkött", "vilt"], kcal: 120, p: 22, portion: 150 },
  { n: ["kycklingfärs", "kalkonfärs"], kcal: 130, p: 20, portion: 150, dl: 70 },
  { n: ["helstekt kyckling", "grillad kyckling", "grillkyckling"], kcal: 190, p: 26, portion: 200 },
  { n: ["kycklingvingar", "kycklingvinge"], kcal: 220, p: 18, st: 40, portion: 250 },
  { n: ["kycklingnuggets", "nuggets"], kcal: 270, p: 15, st: 18, portion: 150 },
  { n: ["leverpastej"], kcal: 260, p: 11, msk: 15, skiva: 15 },
  { n: ["salami"], kcal: 450, p: 22, skiva: 5 },
  { n: ["chorizo"], kcal: 400, p: 22, st: 70, skiva: 5 },
  { n: ["hamburgare kött", "burgare kött", "hamburgerkött"], kcal: 250, p: 18, st: 150 },

  // Mer fisk och skaldjur
  { n: ["makrill i tomatsås", "makrill"], kcal: 260, p: 19, portion: 125, burk: 125 },
  { n: ["sill", "inlagd sill", "matjessill"], kcal: 200, p: 9, portion: 100, bit: 20 },
  { n: ["kolja", "rödspätta", "gädda", "abborre", "gös"], kcal: 80, p: 18, portion: 125, st: 125 },
  { n: ["regnbåge", "röding"], kcal: 160, p: 20, portion: 125, st: 125 },
  { n: ["kräftor", "hummer", "krabba"], kcal: 85, p: 18, portion: 150, st: 30 },
  { n: ["musslor", "blåmusslor"], kcal: 85, p: 12, portion: 150 },
  { n: ["surimi", "crabsticks"], kcal: 95, p: 8, st: 17 },
  { n: ["fiskbullar"], kcal: 70, p: 6, burk: 375, st: 25 },
  { n: ["kaviar", "kalles"], kcal: 450, p: 10, msk: 15, tsk: 5 },
  { n: ["skagenröra"], kcal: 250, p: 10, msk: 20, portion: 80 },

  // Mer mejeri och ägg
  { n: ["halloumi"], kcal: 320, p: 22, skiva: 30, st: 200, portion: 100 },
  { n: ["parmesan", "parmesanost"], kcal: 400, p: 33, msk: 6, tsk: 2 },
  { n: ["brie", "camembert", "mögelost"], kcal: 330, p: 20, bit: 30 },
  { n: ["färskost", "philadelphia", "cream cheese", "mascarpone"], kcal: 260, p: 6, msk: 15, tsk: 5 },
  { n: ["ricotta"], kcal: 140, p: 11, dl: 100, msk: 15 },
  { n: ["riven ost", "pizzaost"], kcal: 330, p: 25, dl: 35, nave: 30 },
  { n: ["skyr", "ab-fil", "a-fil"], kcal: 60, p: 10, dl: 100, st: 150 },
  { n: ["vaniljyoghurt", "fruktyoghurt", "smaksatt yoghurt"], kcal: 85, p: 3.5, dl: 100, st: 150 },
  { n: ["äggvita", "äggvitor"], kcal: 48, p: 11, st: 33 },
  { n: ["kokt ägg"], kcal: 155, p: 12.5, st: 55 },
  { n: ["chokladmjölk", "o'boy", "oboy", "pucko"], kcal: 70, p: 3.4, dl: 100, glas: 200, st: 250 },

  // Mer spannmål, bröd och potatis
  { n: ["fullkornsris", "råris"], kcal: 125, p: 2.7, dl: 80, portion: 200 },
  { n: ["fullkornspasta"], kcal: 140, p: 6, dl: 50, portion: 220 },
  { n: ["linspasta", "bönpasta"], kcal: 150, p: 11, dl: 50, portion: 220 },
  { n: ["nudlar kokta", "äggnudlar", "risnudlar"], kcal: 140, p: 4, portion: 200 },
  { n: ["snabbnudlar"], kcal: 450, p: 9, pase: 85, st: 85 },
  { n: ["gnocchi"], kcal: 150, p: 3.5, portion: 250 },
  { n: ["klyftpotatis", "ugnspotatis", "rostad potatis"], kcal: 130, p: 2.2, portion: 200 },
  { n: ["potatisgratäng", "gratäng"], kcal: 140, p: 4, portion: 250 },
  { n: ["pitabröd", "pita"], kcal: 270, p: 9, st: 60 },
  { n: ["naanbröd", "naan"], kcal: 300, p: 9, st: 90 },
  { n: ["bagel"], kcal: 260, p: 10, st: 90 },
  { n: ["croissant"], kcal: 410, p: 8, st: 60 },
  { n: ["skorpor", "skorpa"], kcal: 410, p: 11, st: 12 },
  { n: ["riskakor", "riskaka"], kcal: 390, p: 8, st: 8 },
  { n: ["polarbröd", "tunnbröd"], kcal: 290, p: 8, st: 40 },
  { n: ["havrefras", "frukostflingor"], kcal: 370, p: 10, dl: 15 },
  { n: ["chiapudding"], kcal: 130, p: 5, portion: 200 },
  { n: ["overnight oats"], kcal: 150, p: 7, portion: 250 },

  // Mer frukt och grönt
  { n: ["mango"], kcal: 60, p: 0.8, st: 300, dl: 70 },
  { n: ["ananas"], kcal: 50, p: 0.5, dl: 70, skiva: 80 },
  { n: ["kiwi"], kcal: 61, p: 1.1, st: 75 },
  { n: ["melon", "vattenmelon", "honungsmelon"], kcal: 34, p: 0.7, bit: 150, skiva: 150 },
  { n: ["persika", "nektarin", "plommon"], kcal: 40, p: 0.9, st: 120 },
  { n: ["dadlar", "dadel"], kcal: 280, p: 2.5, st: 8 },
  { n: ["torkade aprikoser", "torkad frukt", "torkade fikon", "torkad fikon"], kcal: 250, p: 3, st: 8, nave: 30 },
  { n: ["fikon", "färska fikon"], kcal: 74, p: 0.8, st: 50 },
  { n: ["granatäpple"], kcal: 80, p: 1.7, st: 250 },
  { n: ["körsbär", "lingon", "tranbär"], kcal: 55, p: 0.8, dl: 60 },
  { n: ["fruktsallad", "fruktbitar"], kcal: 55, p: 0.7, dl: 70, portion: 200 },
  { n: ["zucchini", "squash"], kcal: 17, p: 1.2, st: 250 },
  { n: ["aubergine"], kcal: 25, p: 1, st: 300 },
  { n: ["blomkål", "blomkålsris"], kcal: 25, p: 2, dl: 35, portion: 150 },
  { n: ["champinjoner", "svamp", "kantareller"], kcal: 22, p: 3, dl: 30, st: 15 },
  { n: ["sparris"], kcal: 20, p: 2.2, st: 20, portion: 100 },
  { n: ["sockerärtor", "haricots verts", "bönor gröna"], kcal: 35, p: 2.5, dl: 30, portion: 100 },
  { n: ["vitkål", "kål", "grönkål", "brysselkål"], kcal: 30, p: 2, dl: 30, portion: 100 },
  { n: ["rödbetor", "rödbeta"], kcal: 43, p: 1.6, st: 80, skiva: 10 },
  { n: ["rödlök", "purjolök"], kcal: 40, p: 1.2, st: 80, klyfta: 4 },
  { n: ["vitlök"], kcal: 130, p: 6, klyfta: 4, st: 40, def: "klyfta" },
  { n: ["rucola", "babyspenat", "isbergssallad"], kcal: 20, p: 2, dl: 10, portion: 40 },
  { n: ["oliver"], kcal: 140, p: 1, st: 4, msk: 10 },
  { n: ["edamame", "sojabönor"], kcal: 120, p: 11, dl: 60, portion: 100 },
  { n: ["salladsmix", "grönsallad"], kcal: 25, p: 1.5, portion: 150 },

  // Nötter, frön och pålägg
  { n: ["valnötter", "hasselnötter", "pekannötter", "pistagenötter", "pistage"], kcal: 650, p: 16, dl: 45, nave: 30 },
  { n: ["pumpafrön", "solrosfrön", "frön"], kcal: 570, p: 27, msk: 10, dl: 55 },
  { n: ["chiafrön", "linfrön"], kcal: 490, p: 17, msk: 12, tsk: 4 },
  { n: ["kokos", "kokosflingor", "riven kokos"], kcal: 650, p: 6, msk: 6, dl: 35 },
  { n: ["kokosmjölk"], kcal: 180, p: 1.6, dl: 100, burk: 400 },
  { n: ["mandelsmör", "cashewsmör", "nötsmör"], kcal: 620, p: 21, msk: 16, tsk: 6 },
  { n: ["nutella", "chokladkräm"], kcal: 540, p: 6, msk: 18, tsk: 7 },
  { n: ["hummus"], kcal: 250, p: 8, msk: 20, dl: 100 },
  { n: ["guacamole"], kcal: 150, p: 2, msk: 20, dl: 100 },
  { n: ["tzatziki"], kcal: 90, p: 5, msk: 20, dl: 100 },
  { n: ["bearnaisesås", "bearnaise", "hollandaise"], kcal: 600, p: 1, msk: 15, dl: 100 },
  { n: ["vitlökssås", "kebabsås", "dressing"], kcal: 350, p: 1.5, msk: 15, dl: 100 },
  { n: ["brunsås", "sås"], kcal: 100, p: 2, dl: 100, msk: 15 },
  { n: ["gräddsås"], kcal: 200, p: 2.5, dl: 100, msk: 15 },
  { n: ["salsa", "tacosås"], kcal: 35, p: 1.3, msk: 15, dl: 100 },
  { n: ["tomatsås"], kcal: 70, p: 1.5, msk: 15, dl: 100 },
  { n: ["krossade tomater", "passerade tomater", "tomatpuré krossad"], kcal: 24, p: 1.2, dl: 100, burk: 400 },
  { n: ["sojasås", "soja"], kcal: 55, p: 8, msk: 15, tsk: 5 },
  { n: ["sweet chili", "bbq-sås", "bbqsås"], kcal: 200, p: 0.5, msk: 15 },
  { n: ["chilisås"], kcal: 90, p: 1.5, msk: 15 },
  { n: ["senap"], kcal: 250, p: 2, msk: 15, tsk: 5 },
  { n: ["remoulad", "remouladsås"], kcal: 650, p: 1, msk: 15, tsk: 5 },
  { n: ["lingonsylt"], kcal: 120, p: 0.2, msk: 15, dl: 100 },
  { n: ["äppelmos"], kcal: 80, p: 0.3, msk: 15, dl: 100 },

  // Snacks, sött och drycker
  { n: ["popcorn"], kcal: 480, p: 9, dl: 7, pase: 90 },
  { n: ["ostbågar", "cheez doodles"], kcal: 530, p: 7, pase: 160, nave: 25 },
  { n: ["kex", "digestive", "mariekex", "ballerina", "chokladkex"], kcal: 480, p: 6, st: 15 },
  { n: ["dammsugare", "kaka", "kakor", "bakelse"], kcal: 430, p: 5, st: 50 },
  { n: ["cheesecake", "äppelpaj", "paj"], kcal: 320, p: 5, bit: 120 },
  { n: ["gelégodis", "smågodis"], kcal: 340, p: 4, pase: 200, nave: 40, st: 5 },
  { n: ["chokladbit", "chokladkaka", "marabou", "snickers", "kexchoklad"], kcal: 520, p: 7, st: 50, bit: 10 },
  { n: ["energidryck", "red bull", "monster"], kcal: 45, p: 0, burk: 250, st: 250, dl: 100 },
  { n: ["sportdryck", "powerade", "gatorade"], kcal: 25, p: 0, st: 500, dl: 100 },
  { n: ["festis", "saft"], kcal: 40, p: 0, dl: 100, glas: 200, st: 200 },
  { n: ["cider", "drink", "alkoläsk"], kcal: 60, p: 0, burk: 330, st: 330, glas: 250 },
  { n: ["sprit", "vodka", "whisky", "shot"], kcal: 220, p: 0, st: 40 },
  { n: ["varm choklad"], kcal: 75, p: 3, kopp: 250, st: 250 },
  { n: ["milkshake"], kcal: 110, p: 3.5, st: 400, glas: 300 },

  // Maträtter (en portion är en vanlig tallrik)
  { n: ["kebabtallrik"], kcal: 180, p: 10, portion: 600, st: 600 },
  { n: ["kebab i bröd", "kebabrulle", "kebab"], kcal: 230, p: 11, st: 350, portion: 350 },
  { n: ["falafeltallrik"], kcal: 190, p: 6, portion: 550, st: 550 },
  { n: ["falafel"], kcal: 250, p: 8, st: 25, portion: 250 },
  { n: ["big mac", "cheeseburgare", "hamburgermeny"], kcal: 260, p: 12, st: 220 },
  { n: ["tacos", "taco"], kcal: 200, p: 9, st: 120, portion: 400 },
  { n: ["burrito"], kcal: 200, p: 9, st: 350 },
  { n: ["sushi"], kcal: 150, p: 6, bit: 30, st: 30, portion: 350 },
  { n: ["pad thai"], kcal: 180, p: 8, portion: 400, st: 400 },
  { n: ["wok", "nudelwok"], kcal: 150, p: 7, portion: 400, st: 400 },
  { n: ["spaghetti bolognese", "pasta bolognese", "bolognese"], kcal: 150, p: 7, portion: 450, st: 450 },
  { n: ["carbonara", "pasta carbonara", "spaghetti carbonara"], kcal: 210, p: 9, portion: 400, st: 400 },
  { n: ["laxpasta"], kcal: 170, p: 9, portion: 400, st: 400 },
  { n: ["pastasallad"], kcal: 160, p: 6, portion: 350, st: 350 },
  { n: ["lasagne", "lasagnette"], kcal: 160, p: 9, portion: 350, st: 350 },
  { n: ["köttbullar med potatis", "köttbullar och potatis", "köttbullar med mos"], kcal: 150, p: 7, portion: 450, st: 450 },
  { n: ["köttfärssås"], kcal: 150, p: 12, portion: 200, dl: 100 },
  { n: ["korv stroganoff", "biff stroganoff", "stroganoff"], kcal: 150, p: 7, portion: 450, st: 450 },
  { n: ["ramen"], kcal: 90, p: 5, portion: 550, st: 550 },
  { n: ["pyttipanna"], kcal: 140, p: 6, portion: 400, st: 400 },
  { n: ["korv med bröd", "hot dog", "varmkorv"], kcal: 250, p: 9, st: 130 },
  { n: ["korv med mos"], kcal: 160, p: 5, portion: 400, st: 400 },
  { n: ["kycklinggryta", "kyckling curry", "kycklingcurry"], kcal: 130, p: 11, portion: 400, st: 400 },
  { n: ["chili con carne", "chili"], kcal: 120, p: 9, portion: 400, st: 400 },
  { n: ["gulaschsoppa", "köttsoppa"], kcal: 70, p: 5, portion: 400, dl: 100 },
  { n: ["ärtsoppa"], kcal: 90, p: 6, portion: 400, dl: 100 },
  { n: ["tomatsoppa", "grönsakssoppa", "soppa"], kcal: 50, p: 1.5, portion: 350, dl: 100 },
  { n: ["omelett"], kcal: 155, p: 11, st: 150, portion: 150 },
  { n: ["äggröra"], kcal: 170, p: 11, portion: 150, dl: 70 },
  { n: ["våffla", "våfflor"], kcal: 300, p: 6, st: 60 },
  { n: ["caesarsallad"], kcal: 140, p: 9, portion: 350, st: 350 },
  { n: ["kycklingsallad"], kcal: 110, p: 12, portion: 350, st: 350 },
  { n: ["poké bowl", "poke bowl", "pokébowl", "poké", "poke"], kcal: 140, p: 8, portion: 450, st: 450 },
  { n: ["smoothie"], kcal: 70, p: 2, glas: 300, st: 300, dl: 100 },
  { n: ["risotto"], kcal: 140, p: 4, portion: 400, st: 400 },
  { n: ["fish and chips"], kcal: 230, p: 10, portion: 450, st: 450 },
  { n: ["fiskpinnar"], kcal: 200, p: 12, st: 25, portion: 150 },
  { n: ["fläskpannkaka"], kcal: 190, p: 9, portion: 250, bit: 250 },
  { n: ["kåldolmar"], kcal: 140, p: 7, st: 70, portion: 350 },
  { n: ["raggmunk", "raggmunkar"], kcal: 200, p: 5, st: 100 },
  { n: ["kycklingwrap", "wrap med kyckling"], kcal: 200, p: 12, st: 250 },
  { n: ["panini"], kcal: 250, p: 12, st: 200 },
  { n: ["räksmörgås"], kcal: 200, p: 9, st: 250 },
  { n: ["baguette"], kcal: 250, p: 10, st: 250 },
  { n: ["varm macka", "ostmacka"], kcal: 260, p: 11, st: 120 },
  { n: ["semla"], kcal: 300, p: 6, st: 150 },
  { n: ["muffins", "muffin"], kcal: 400, p: 5, st: 80 },
  { n: ["kladdkaka"], kcal: 400, p: 5, bit: 80, st: 80 },
  { n: ["tårta", "prinsesstårta"], kcal: 250, p: 4, bit: 120, st: 120 },
  { n: ["chokladboll", "chokladbollar"], kcal: 450, p: 5, st: 40 },
  { n: ["proteinpudding"], kcal: 70, p: 10, st: 200 },
  { n: ["energibar", "müslibar"], kcal: 400, p: 8, st: 40 },

  // Fett, sött, övrigt
  { n: ["olivolja", "rapsolja", "olja"], kcal: 900, p: 0, msk: 10, tsk: 4 },
  { n: ["jordnötssmör"], kcal: 600, p: 25, msk: 16, tsk: 6 },
  { n: ["mandlar", "mandel", "nötter"], kcal: 600, p: 20, dl: 60, nave: 30 },
  { n: ["cashewnötter", "cashew"], kcal: 580, p: 18, dl: 60, nave: 30 },
  { n: ["jordnötter"], kcal: 590, p: 26, dl: 60, nave: 30 },
  { n: ["mörk choklad"], kcal: 550, p: 7, bit: 10, st: 100 },
  { n: ["choklad", "mjölkchoklad"], kcal: 540, p: 7, bit: 10, st: 100 },
  { n: ["godis", "lösgodis"], kcal: 380, p: 2, pase: 200, nave: 40 },
  { n: ["chips"], kcal: 540, p: 6, pase: 175, dl: 10, nave: 25 },
  { n: ["glass"], kcal: 200, p: 3.5, dl: 50, st: 70 },
  { n: ["kanelbulle", "bulle"], kcal: 350, p: 7, st: 80 },
  { n: ["pizza"], kcal: 250, p: 11, st: 350, bit: 45 },
  { n: ["hamburgare", "burgare", "cheeseburgare", "cheeseburger"], kcal: 250, p: 13, st: 220 },
  { n: ["socker"], kcal: 400, p: 0, tsk: 4, msk: 12 },
  { n: ["honung"], kcal: 320, p: 0.3, tsk: 7, msk: 21 },
  { n: ["sylt"], kcal: 200, p: 0.4, msk: 15, tsk: 5 },
  { n: ["ketchup"], kcal: 100, p: 1, msk: 15 },
  { n: ["majonnäs", "majonäs"], kcal: 700, p: 1, msk: 15, tsk: 5 },
  { n: ["pesto"], kcal: 450, p: 5, msk: 15 },
  { n: ["läsk", "cola", "coca-cola", "coca cola"], kcal: 42, p: 0, dl: 100, burk: 330, glas: 200, st: 330 },
  { n: ["cola zero", "pepsi max", "coca-cola zero", "light läsk", "sockerfri läsk", "zero"], kcal: 0.4, p: 0, dl: 100, burk: 330, glas: 200, st: 330 },
  { n: ["apelsinjuice", "juice"], kcal: 45, p: 0.5, dl: 100, glas: 200 },
  { n: ["öl"], kcal: 43, p: 0.4, dl: 100, burk: 330, st: 330, glas: 400 },
  { n: ["vin", "rödvin", "vitt vin"], kcal: 80, p: 0, dl: 100, glas: 150 },
  { n: ["latte", "caffe latte", "lattemacchiato"], kcal: 50, p: 3.3, st: 250, kopp: 250 },
  { n: ["cappuccino"], kcal: 45, p: 3, st: 180, kopp: 180 },
  { n: ["kaffe", "te"], kcal: 1, p: 0.1, kopp: 150, st: 150 },
  // Kryddor och buljong: små mängder. Utan mängd räknas en tesked (salt och peppar en krydda).
  // Varje krydda heter sitt eget namn; värdena delas inom gruppen.
  ...spices(["salt", "havssalt", "flingsalt", "örtsalt"], { def: "krm", kcal: 0, p: 0, fat: 0, fib: 0, tsk: 6, msk: 18, krm: 1 }),
  ...spices(["svartpeppar", "vitpeppar", "citronpeppar", "rosépeppar"], { def: "krm", kcal: 250, p: 10, fat: 3, fib: 25, tsk: 2, msk: 6, krm: 0.5 }),
  { n: ["peppar"], label: "Svartpeppar", def: "krm", kcal: 250, p: 10, fat: 3, fib: 25, tsk: 2, msk: 6, krm: 0.5 },
  ...spices(["kryddor", "kryddblandning", "örtkryddor", "allkrydda", "italiensk salladskrydda"], { def: "tsk", kcal: 270, p: 10, fat: 6, fib: 30, tsk: 2, msk: 6, krm: 0.5 }),
  { n: ["krydda"], label: "Kryddor", def: "tsk", kcal: 270, p: 10, fat: 6, fib: 30, tsk: 2, msk: 6, krm: 0.5 },
  ...spices(["paprikapulver", "rökt paprikapulver"], { def: "tsk", kcal: 280, p: 14, fat: 13, fib: 35, tsk: 2, msk: 6, krm: 0.5 }),
  ...spices(["chilipulver", "chiliflakes", "cayennepeppar"], { def: "krm", kcal: 280, p: 13, fat: 14, fib: 35, tsk: 2, msk: 6, krm: 0.5 }),
  ...spices(["curry", "garam masala", "gurkmeja"], { def: "tsk", kcal: 320, p: 13, fat: 14, fib: 40, tsk: 2, msk: 6, krm: 0.5 }),
  ...spices(["oregano", "basilika torkad", "timjan", "rosmarin", "dragon", "persilja torkad", "dill torkad"], { def: "tsk", kcal: 260, p: 9, fat: 4, fib: 40, tsk: 1, msk: 3, krm: 0.3 }),
  ...spices(["vitlökspulver", "lökpulver"], { def: "tsk", kcal: 335, p: 15, fat: 1, fib: 10, tsk: 3, msk: 9, krm: 0.7 }),
  ...spices(["ingefära malen", "kardemumma", "muskot", "spiskummin", "koriander malen", "nejlika", "kanel"], { def: "tsk", kcal: 300, p: 8, fat: 8, fib: 30, tsk: 2, msk: 6, krm: 0.5 }),
  ...spices(["tacokrydda", "grillkrydda", "kycklingkrydda", "fiskkrydda"], { def: "tsk", kcal: 280, p: 8, fat: 5, fib: 15, tsk: 3, msk: 9, krm: 0.7 }),
  { n: ["buljongtärning", "buljong tärning", "fond"], label: "Buljongtärning", def: "st", kcal: 250, p: 8, fat: 18, fib: 0, st: 10, tsk: 4, msk: 12, portion: 10 },
  ...spices(["buljong", "hönsbuljong", "köttbuljong", "grönsaksbuljong", "fiskbuljong"], { kcal: 5, p: 0.5, fat: 0.2, fib: 0, dl: 100, portion: 250 }),  // Maträtter från hela världen och svensk husmanskost (ungefärliga värden per 100 g)
  { n: ["currywurst"], label: "Currywurst", kcal: 230, p: 10, st: 200 },
  { n: ["tonfisksallad"], label: "Tonfisksallad", kcal: 150, p: 12, portion: 250 },
  { n: ["haggis"], label: "Haggis", kcal: 250, p: 11, portion: 200 },
  { n: ["shepherd's pie", "shepherds pie", "cottage pie"], label: "Shepherd's pie", kcal: 120, p: 7, portion: 400, st: 400 },
  { n: ["full english breakfast", "full english", "engelsk frukost"], label: "Engelsk frukost", kcal: 190, p: 10, portion: 450, st: 450 },
  { n: ["bangers and mash"], label: "Bangers and mash", kcal: 160, p: 6, portion: 450, st: 450 },
  { n: ["yorkshire pudding"], label: "Yorkshire pudding", kcal: 210, p: 7, st: 60 },
  { n: ["irish stew", "irländsk gryta"], label: "Irish stew", kcal: 100, p: 8, portion: 400 },
  { n: ["cornish pasty", "pasty"], label: "Cornish pasty", kcal: 270, p: 7, st: 250 },
  { n: ["fish and chips"], label: "Fish and chips", kcal: 230, p: 10, portion: 450, st: 450 },
  { n: ["club sandwich"], label: "Club sandwich", kcal: 230, p: 13, st: 300 },
  { n: ["blt", "blt-macka"], label: "BLT", kcal: 250, p: 10, st: 200 },
  { n: ["tapas"], label: "Tapas", kcal: 200, p: 8, portion: 300 },
  { n: ["gazpacho"], label: "Gazpacho", kcal: 40, p: 1, portion: 300, dl: 100 },
  { n: ["churros"], label: "Churros", kcal: 400, p: 5, st: 25, portion: 100 },
  { n: ["patatas bravas"], label: "Patatas bravas", kcal: 160, p: 2, portion: 250 },
  { n: ["souvlaki"], label: "Souvlaki", kcal: 190, p: 20, portion: 250, st: 125 },
  { n: ["gyros"], label: "Gyros", kcal: 220, p: 15, portion: 350, st: 350 },
  { n: ["spanakopita"], label: "Spanakopita", kcal: 280, p: 9, portion: 200, bit: 100 },
  { n: ["grekisk sallad", "horiatiki"], label: "Grekisk sallad", kcal: 110, p: 4, portion: 300 },
  { n: ["calzone"], label: "Calzone", kcal: 250, p: 11, st: 400 },
  { n: ["bruschetta"], label: "Bruschetta", kcal: 200, p: 6, st: 40, portion: 120 },
  { n: ["minestrone", "minestronesoppa"], label: "Minestrone", kcal: 50, p: 2, portion: 350, dl: 100 },
  { n: ["ossobuco"], label: "Ossobuco", kcal: 140, p: 16, portion: 400 },
  { n: ["coq au vin"], label: "Coq au vin", kcal: 120, p: 13, portion: 400 },
  { n: ["boeuf bourguignon", "bourguignon"], label: "Boeuf bourguignon", kcal: 130, p: 13, portion: 400 },
  { n: ["ratatouille"], label: "Ratatouille", kcal: 60, p: 1.5, portion: 300 },
  { n: ["quiche lorraine", "quiche", "paj med skinka"], label: "Quiche", kcal: 300, p: 11, bit: 150, portion: 150 },
  { n: ["croque monsieur"], label: "Croque monsieur", kcal: 280, p: 14, st: 200 },
  { n: ["crème brûlée", "creme brulee"], label: "Crème brûlée", kcal: 300, p: 4, st: 120 },
  { n: ["bouillabaisse"], label: "Bouillabaisse", kcal: 80, p: 9, portion: 400 },
  { n: ["wienerschnitzel", "schnitzel", "pannerad schnitzel"], label: "Schnitzel", kcal: 230, p: 18, st: 200, portion: 200 },
  { n: ["bratwurst"], label: "Bratwurst", kcal: 300, p: 13, st: 100 },
  { n: ["sauerkraut", "surkål"], label: "Surkål", kcal: 20, p: 1, portion: 100 },
  { n: ["pretzel", "kringla"], label: "Pretzel", kcal: 340, p: 9, st: 100 },
  { n: ["gulasch", "gulaschgryta"], label: "Gulasch", kcal: 110, p: 11, portion: 400 },
  { n: ["pierogi"], label: "Pierogi", kcal: 210, p: 7, portion: 250, st: 30 },
  { n: ["blinier", "blini"], label: "Blinier", kcal: 230, p: 6, st: 40 },
  { n: ["pelmeni"], label: "Pelmeni", kcal: 230, p: 10, portion: 250 },
  { n: ["enchiladas", "enchilada"], label: "Enchiladas", kcal: 170, p: 9, portion: 350, st: 175 },
  { n: ["quesadilla"], label: "Quesadilla", kcal: 270, p: 12, st: 250 },
  { n: ["nachos"], label: "Nachos", kcal: 300, p: 10, portion: 250 },
  { n: ["fajitas", "fajita"], label: "Fajitas", kcal: 160, p: 11, portion: 350, st: 175 },
  { n: ["mac and cheese", "mac n cheese"], label: "Mac and cheese", kcal: 170, p: 7, portion: 300 },
  { n: ["bbq ribs", "revben"], label: "Revbensspjäll", kcal: 280, p: 18, portion: 300 },
  { n: ["clam chowder"], label: "Clam chowder", kcal: 90, p: 4, portion: 350, dl: 100 },
  { n: ["pancakes", "amerikanska pannkakor"], label: "Amerikanska pannkakor", kcal: 230, p: 6, st: 50, portion: 150 },
  { n: ["wrap", "kycklingwrap"], label: "Wrap", kcal: 200, p: 10, st: 300 },
  { n: ["buddha bowl", "bowl"], label: "Buddha bowl", kcal: 130, p: 5, portion: 450, st: 450 },
  { n: ["gyoza"], label: "Gyoza", kcal: 200, p: 8, st: 25, portion: 150 },
  { n: ["katsu", "tonkatsu", "chicken katsu"], label: "Katsu", kcal: 230, p: 15, portion: 350 },
  { n: ["onigiri"], label: "Onigiri", kcal: 170, p: 4, st: 110 },
  { n: ["tempura"], label: "Tempura", kcal: 230, p: 8, portion: 200 },
  { n: ["teriyaki", "kyckling teriyaki", "teriyakikyckling"], label: "Kyckling teriyaki", kcal: 160, p: 15, portion: 350 },
  { n: ["misosoppa", "miso soppa"], label: "Misosoppa", kcal: 25, p: 2, portion: 250, dl: 100 },
  { n: ["tom yum", "tom yam"], label: "Tom yum", kcal: 40, p: 4, portion: 400, dl: 100 },
  { n: ["massaman", "massaman curry"], label: "Massaman curry", kcal: 150, p: 10, portion: 400 },
  { n: ["grön curry", "green curry", "röd curry", "red curry", "thaicurry", "kycklingcurry", "curry med kyckling"], label: "Thaicurry", kcal: 140, p: 10, portion: 400 },
  { n: ["pho"], label: "Pho", kcal: 60, p: 5, portion: 600 },
  { n: ["banh mi"], label: "Banh mi", kcal: 230, p: 11, st: 250 },
  { n: ["vårrullar", "vårrulle", "springrolls"], label: "Vårrullar", kcal: 220, p: 6, st: 70, portion: 210 },
  { n: ["kung pao", "kung pao kyckling"], label: "Kung pao", kcal: 150, p: 12, portion: 350 },
  { n: ["sötsur kyckling", "sötsur sås med kyckling"], label: "Sötsur kyckling", kcal: 180, p: 10, portion: 400 },
  { n: ["friterat ris", "stekt ris", "nasi goreng"], label: "Stekt ris", kcal: 170, p: 5, portion: 350 },
  { n: ["dumplings", "dumpling", "dim sum"], label: "Dumplings", kcal: 220, p: 8, st: 25, portion: 200 },
  { n: ["butter chicken", "murgh makhani"], label: "Butter chicken", kcal: 150, p: 12, portion: 400 },
  { n: ["dal", "dahl", "linsgryta"], label: "Dal", kcal: 110, p: 6, portion: 300 },
  { n: ["samosa"], label: "Samosa", kcal: 260, p: 6, st: 90 },
  { n: ["korma", "kycklingkorma"], label: "Korma", kcal: 160, p: 11, portion: 400 },
  { n: ["shawarma"], label: "Shawarma", kcal: 210, p: 14, st: 350, portion: 350 },
  { n: ["tabbouleh"], label: "Tabbouleh", kcal: 120, p: 3, portion: 200 },
  { n: ["tagine"], label: "Tagine", kcal: 110, p: 9, portion: 400 },
  { n: ["stekt strömming", "strömming"], label: "Stekt strömming", kcal: 230, p: 15, portion: 200 },
  { n: ["kalops"], label: "Kalops", kcal: 120, p: 12, portion: 400 },
  { n: ["dillkött"], label: "Dillkött", kcal: 110, p: 12, portion: 400 },
  { n: ["flygande jacob", "flygande jakob"], label: "Flygande Jacob", kcal: 180, p: 13, portion: 400 },
  { n: ["skomakarlåda"], label: "Skomakarlåda", kcal: 150, p: 12, portion: 400 },
  { n: ["oxjärpar", "järpar"], label: "Oxjärpar", kcal: 230, p: 15, st: 70, portion: 210 },
  { n: ["isterband"], label: "Isterband", kcal: 280, p: 12, st: 120 },
  { n: ["gravlax", "gravad lax"], label: "Gravad lax", kcal: 160, p: 20, portion: 100, skiva: 15 },
  { n: ["palt"], label: "Palt", kcal: 150, p: 4, st: 125 },
  { n: ["biff à la lindström", "biff a la lindström", "lindströmsbiff"], label: "Biff à la Lindström", kcal: 220, p: 14, st: 150 },
  { n: ["prinsesstårta"], label: "Prinsesstårta", kcal: 280, p: 4, bit: 100, st: 100 },
  { n: ["äppelpaj"], label: "Äppelpaj", kcal: 250, p: 3, bit: 150, portion: 150 },
  { n: ["svampsoppa", "champinjonsoppa"], label: "Svampsoppa", kcal: 70, p: 2, portion: 300, dl: 100 },
  { n: ["toast skagen", "skagenröra"], label: "Toast skagen", kcal: 220, p: 9, st: 200 },
  { n: ["lövbiff"], label: "Lövbiff", kcal: 140, p: 22, portion: 150 },
  // Fler rätter: pizzor, husmanskost, fika, sallader, snabbmat och Asien (ungefärliga värden per 100 g)
  { n: ["margherita", "pizza margherita"], label: "Pizza margherita", kcal: 250, p: 11, st: 380, bit: 48 },
  { n: ["vesuvio", "pizza vesuvio"], label: "Pizza vesuvio", kcal: 245, p: 12, st: 380, bit: 48 },
  { n: ["capricciosa", "pizza capricciosa"], label: "Pizza capricciosa", kcal: 240, p: 11, st: 400, bit: 50 },
  { n: ["hawaii", "pizza hawaii"], label: "Pizza hawaii", kcal: 235, p: 11, st: 400, bit: 50 },
  { n: ["quattro stagioni", "pizza quattro stagioni"], label: "Pizza quattro stagioni", kcal: 240, p: 11, st: 400, bit: 50 },
  { n: ["kebabpizza", "pizza med kebab"], label: "Kebabpizza", kcal: 270, p: 12, st: 450, bit: 56 },
  { n: ["fläsk med löksås", "stekt fläsk med löksås"], label: "Fläsk med löksås", kcal: 230, p: 9, portion: 400 },
  { n: ["rårakor", "råraka"], label: "Rårakor", kcal: 180, p: 3, st: 70, portion: 210 },
  { n: ["laxsoppa"], label: "Laxsoppa", kcal: 80, p: 6, portion: 400, dl: 100 },
  { n: ["skarpsås"], label: "Skarpsås", kcal: 420, p: 1, msk: 15, dl: 100 },
  { n: ["hasselbackspotatis"], label: "Hasselbackspotatis", kcal: 130, p: 2, st: 100, portion: 250 },
  { n: ["skinksmörgås", "skinkmacka"], label: "Skinksmörgås", kcal: 220, p: 11, st: 70 },
  { n: ["grillspett", "fläskspett"], label: "Grillspett", kcal: 200, p: 20, st: 120 },
  { n: ["kassler"], label: "Kassler", kcal: 140, p: 20, skiva: 50, portion: 150 },
  { n: ["skinkstek", "rostad skinka"], label: "Skinkstek", kcal: 150, p: 22, skiva: 30, portion: 150 },
  { n: ["julskinka"], label: "Julskinka", kcal: 160, p: 21, skiva: 25, portion: 100 },
  { n: ["tacogratäng"], label: "Tacogratäng", kcal: 170, p: 10, portion: 350 },
  { n: ["västerbottenpaj", "västerbottensostpaj"], label: "Västerbottenpaj", kcal: 330, p: 11, bit: 120, portion: 120 },
  { n: ["skinkpaj", "quiche med skinka"], label: "Skinkpaj", kcal: 290, p: 11, bit: 150, portion: 150 },
  { n: ["kantarellsoppa"], label: "Kantarellsoppa", kcal: 80, p: 2, portion: 300, dl: 100 },
  { n: ["purjolökssoppa", "potatis och purjolökssoppa", "potatissoppa"], label: "Potatis- och purjolökssoppa", kcal: 60, p: 1.5, portion: 350, dl: 100 },
  { n: ["viltgryta"], label: "Viltgryta", kcal: 120, p: 14, portion: 400 },
  { n: ["älggryta"], label: "Älggryta", kcal: 120, p: 15, portion: 400 },
  { n: ["souvas", "souvasrulle"], label: "Souvas", kcal: 150, p: 22, portion: 120 },
  { n: ["ris à la malta", "ris a la malta"], label: "Ris à la Malta", kcal: 160, p: 3, portion: 150, dl: 100 },
  { n: ["stekt ägg", "stekta ägg"], label: "Stekt ägg", kcal: 200, p: 13, st: 55 },
  { n: ["avokadotoast", "avokadomacka"], label: "Avokadotoast", kcal: 220, p: 5, st: 120 },
  { n: ["proteinpannkakor", "proteinpannkaka"], label: "Proteinpannkakor", kcal: 180, p: 15, st: 60, portion: 180 },
  { n: ["kardemummabulle", "kardemummabullar"], label: "Kardemummabulle", kcal: 330, p: 7, st: 45 },
  { n: ["vaniljbulle", "vaniljbullar"], label: "Vaniljbulle", kcal: 330, p: 6, st: 55 },
  { n: ["lussekatt", "lussekatter", "saffransbulle"], label: "Lussekatt", kcal: 300, p: 7, st: 50 },
  { n: ["mjuk pepparkaka", "mjuk pepparkakskaka"], label: "Mjuk pepparkaka", kcal: 380, p: 5, bit: 50 },
  { n: ["drömmar", "drömmar kaka"], label: "Drömmar", kcal: 500, p: 4, st: 12 },
  { n: ["havreflarn"], label: "Havreflarn", kcal: 480, p: 5, st: 10 },
  { n: ["mazarin", "mazariner"], label: "Mazarin", kcal: 440, p: 7, st: 50 },
  { n: ["biskvi", "biskvier"], label: "Biskvi", kcal: 480, p: 7, st: 30 },
  { n: ["cupcake", "cupcakes"], label: "Cupcake", kcal: 400, p: 4, st: 70 },
  { n: ["rulltårta"], label: "Rulltårta", kcal: 330, p: 5, bit: 50 },
  { n: ["budapestbakelse", "budapestrulle"], label: "Budapestbakelse", kcal: 360, p: 6, bit: 90 },
  { n: ["smulpaj", "äppelsmulpaj"], label: "Smulpaj", kcal: 280, p: 3, portion: 150 },
  { n: ["plättar"], label: "Plättar", kcal: 190, p: 7, st: 15, portion: 150 },
  { n: ["donut", "donuts", "munk med glasyr"], label: "Donut", kcal: 420, p: 5, st: 60 },
  { n: ["sorbet"], label: "Sorbet", kcal: 120, p: 0.3, portion: 100, dl: 60 },
  { n: ["rispudding"], label: "Rispudding", kcal: 150, p: 3, portion: 150 },
  { n: ["räksallad"], label: "Räksallad", kcal: 90, p: 8, portion: 300 },
  { n: ["linssallad"], label: "Linssallad", kcal: 130, p: 7, portion: 250 },
  { n: ["bönsallad"], label: "Bönsallad", kcal: 120, p: 6, portion: 250 },
  { n: ["quinoasallad"], label: "Quinoasallad", kcal: 140, p: 5, portion: 300 },
  { n: ["halloumisallad"], label: "Halloumisallad", kcal: 180, p: 9, portion: 350 },
  { n: ["räkcocktail"], label: "Räkcocktail", kcal: 180, p: 9, portion: 150 },
  { n: ["whopper"], label: "Whopper", kcal: 235, p: 11, st: 290 },
  { n: ["veggieburgare", "vegoburgare", "vegetarisk burgare"], label: "Vegoburgare", kcal: 220, p: 9, st: 220 },
  { n: ["halloumiburgare"], label: "Halloumiburgare", kcal: 280, p: 12, st: 250 },
  { n: ["falafelrulle", "falafel i bröd"], label: "Falafelrulle", kcal: 230, p: 7, st: 350 },
  { n: ["hamburgertallrik"], label: "Hamburgertallrik", kcal: 200, p: 8, portion: 550 },
  { n: ["sashimi"], label: "Sashimi", kcal: 140, p: 22, portion: 150, bit: 15 },
  { n: ["yakisoba"], label: "Yakisoba", kcal: 160, p: 6, portion: 350 },
  { n: ["bibimbap"], label: "Bibimbap", kcal: 140, p: 7, portion: 500 },
  { n: ["kimchi"], label: "Kimchi", kcal: 20, p: 1.5, portion: 50 },
  { n: ["bulgogi"], label: "Bulgogi", kcal: 190, p: 16, portion: 300 },
  { n: ["satay", "sataykyckling", "kycklingsatay"], label: "Satay", kcal: 200, p: 18, st: 30, portion: 250 },
  { n: ["laksa"], label: "Laksa", kcal: 110, p: 6, portion: 500 },
  { n: ["rendang"], label: "Rendang", kcal: 200, p: 17, portion: 300 },
  { n: ["tandoori", "tandoorikyckling", "tandoori kyckling"], label: "Tandoorikyckling", kcal: 150, p: 24, portion: 250 },
  { n: ["kycklingtikka", "kyckling tikka"], label: "Kycklingtikka", kcal: 150, p: 18, portion: 300 },
  { n: ["kycklingnudlar", "nudlar med kyckling"], label: "Kycklingnudlar", kcal: 150, p: 9, portion: 400 },
  { n: ["chana masala"], label: "Chana masala", kcal: 130, p: 6, portion: 300 },
  { n: ["aloo gobi"], label: "Aloo gobi", kcal: 90, p: 2.5, portion: 300 },
  // Vanliga varor som saknades eller gav fel träff (ungefärliga värden per 100 g eller 100 ml)
  { n: ["kesella", "kesella kvarg"], label: "Kesella", kcal: 125, p: 7.5, dl: 100, msk: 20 },
  { n: ["messmör"], label: "Messmör", kcal: 310, p: 8, msk: 15, tsk: 5 },
  { n: ["risifrutti"], label: "Risifrutti", kcal: 120, p: 3, st: 175 },
  { n: ["nudlar", "äggnudlar", "risnudlar"], label: "Nudlar kokta", kcal: 140, p: 4.5, portion: 200 },
  { n: ["snabbnudlar", "nudelpaket"], label: "Snabbnudlar", kcal: 450, p: 9, st: 65 },
  { n: ["special k"], label: "Special K", kcal: 375, p: 9, dl: 12, portion: 40 },
  { n: ["pannbiff", "pannbiffar"], label: "Pannbiff", kcal: 230, p: 16, st: 120 },
  { n: ["kalles kaviar", "kalles"], label: "Kalles kaviar", kcal: 450, p: 12, msk: 15, tsk: 5 },
  { n: ["proviva"], label: "Proviva", kcal: 45, p: 0.3, dl: 100, glas: 200, st: 200 },
  { n: ["gainomax", "gainomax recovery"], label: "Gainomax", kcal: 90, p: 8, dl: 100, st: 250 },
  { n: ["barebells"], label: "Barebells", kcal: 360, p: 36, st: 55 },
  { n: ["nocco"], label: "Nocco", kcal: 5, p: 0, dl: 100, burk: 330, st: 330 },
  { n: ["celsius"], label: "Celsius", kcal: 3, p: 0, dl: 100, burk: 355, st: 355 },
  { n: ["daim"], label: "Daim", kcal: 535, p: 5, st: 28 },
  { n: ["piggelin"], label: "Piggelin", kcal: 70, p: 0, st: 60 },
];

const UNITS = [
  [["kg", "kilo"], "kg"], [["hg"], "hg"], [["gram", "g"], "g"],
  [["liter", "l"], "l"], [["dl"], "dl"], [["cl"], "cl"], [["ml"], "ml"],
  [["msk", "matsked", "matskedar"], "msk"], [["tsk", "tesked", "teskedar"], "tsk"], [["krm"], "krm"],
  [["skivor", "skiva"], "skiva"], [["portioner", "portion", "port"], "portion"],
  [["bitar", "bit"], "bit"], [["burkar", "burk"], "burk"], [["glas"], "glas"],
  [["koppar", "kopp"], "kopp"], [["skopor", "skopa", "scoop"], "skopa"],
  [["nävar", "näve"], "nave"], [["klyftor", "klyfta"], "klyfta"], [["påsar", "påse"], "pase"], [["styck", "st"], "st"], [["förpackningar", "förpackning", "förp", "forp"], "forp"],
];
const NUM_WORDS = { en: 1, ett: 1, två: 2, tre: 3, fyra: 4, fem: 5, sex: 6, halv: 0.5, halva: 0.5 };
// Standardvikt per enhet när livsmedlet saknar egen (volym räknas som vatten)
const UNIT_DEFAULT = { klyfta: 4, msk: 15, tsk: 5, krm: 1, skiva: 20, portion: 200, bit: 30, burk: 330, glas: 200, kopp: 150, skopa: 30, nave: 30, pase: 200 };

// Namnet måste börja ett ord, så att "laxfilé" inte blir "fil"
function startsWord(text, name) {
  for (let i = text.indexOf(name); i >= 0; i = text.indexOf(name, i + 1)) {
    if (i === 0 || /[\s,(/-]/.test(text[i - 1])) return true;
  }
  return false;
}

function findFood(text, list = FOODS) {
  let best = null, len = 0;
  for (const f of list) for (const name of f.n) {
    if ((name.length > len || (name.length === len && f.restaurant && !(best && best.restaurant))) && startsWord(text, name)) { best = f; len = name.length; }
  }
  return best;
}

// Namnet slutar mitt i ett ord: "lingon" i "lingongrova". Då vinner ett livsmedel som har hela ordet.
function midWord(text, food) {
  const name = food.n.filter(n => startsWord(text, n)).sort((a, b) => b.length - a.length)[0];
  if (!name) return false;
  for (let i = text.indexOf(name); i >= 0; i = text.indexOf(name, i + 1)) {
    if ((i === 0 || /[\s,(/-]/.test(text[i - 1])) && !/\p{L}/u.test(text[i + name.length] || "")) return false;
  }
  return true;
}
// Hur många bokstäver ordet fortsätter efter namnet: böjningar som "-er" och "-arna" är korta
function midRest(text, food) {
  let best = Infinity;
  for (const name of food.n) for (let i = text.indexOf(name); i >= 0; i = text.indexOf(name, i + 1)) {
    if (i && !/[\s,(/-]/.test(text[i - 1])) continue;
    const m = text.slice(i + name.length).match(/^\p{L}*/u);
    best = Math.min(best, m ? m[0].length : 0);
  }
  return best === Infinity ? 0 : best;
}
function wholeWordFood(text) {
  const toks = fold(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  if (!toks.length) return null;
  let best = null;
  for (const e of searchIndex()) {
    const words = e.words.map(w => w.replace(/[^\p{L}\p{N}]/gu, ""));
    if (toks.every(t => words.includes(t)) && (!best || e.key.length < best.key.length)) best = e;
  }
  return best ? FOODS[best.i] : null;
}

function grams(food, qty, unit) {
  if (food.basis === "portion" && unit && unit !== "portion") return null;
  if (food.code && ((food.basis === "ml" && ["g", "hg", "kg"].includes(unit)) ||
    (food.basis !== "ml" && ["ml", "cl", "dl", "l"].includes(unit)))) return null;
  if (food.code && unit && !["g", "hg", "kg", "ml", "cl", "dl", "l"].includes(unit) && !food[unit]) return null;
  const vol = ml => ml / 100 * (food.dl || 100);
  switch (unit) {
    case "g": return qty;
    case "hg": return qty * 100;
    case "kg": return qty * 1000;
    case "ml": return vol(qty);
    case "cl": return vol(qty * 10);
    case "dl": return vol(qty * 100);
    case "l": return vol(qty * 1000);
    case "st": case null: return qty * (food.st || food.portion || 100);
    default: return qty * (food[unit] || UNIT_DEFAULT[unit] || 100);
  }
}

function parseItem(raw, index = 0) {
  let s = raw.trim().toLowerCase().replace(/\s+/g, " ");
  if (!s) return null;
  // "laxfilé 125 g" → "125 g laxfilé"
  const tail = s.match(/^([^\d].*?)\s+(\d+(?:[.,]\d+)?\s*[a-zåäö]*)$/);
  // Storleken i ett exakt restaurangnamn hör till produktens identitet.
  if (tail && !(typeof exactRestaurantProduct === "function" && exactRestaurantProduct(s, index))) s = tail[2] + " " + tail[1];
  let qty = null, unit = null;
  const num = s.match(/^(\d+(?:[.,]\d+)?|\d+\/\d+)\s*/);
  if (num) {
    const v = num[1];
    qty = v.includes("/") ? +v.split("/")[0] / +v.split("/")[1] : +v.replace(",", ".");
    s = s.slice(num[0].length);
  } else {
    const w = s.match(/^(en halv|ett halvt|[a-zåäö]+)\s+/);
    if (w && (NUM_WORDS[w[1]] || w[1].startsWith("en halv") || w[1].startsWith("ett halv"))) {
      qty = NUM_WORDS[w[1]] || 0.5;
      s = s.slice(w[0].length);
    }
  }
  for (const [names, key] of UNITS) {
    const m = names.find(n => s === n || s.startsWith(n + " ") || s.startsWith(n + "."));
    if (m) { unit = key; s = s.slice(m.length).replace(/^\.?\s*/, ""); break; }
  }
  const selected = typeof chosenProduct === "function" ? chosenProduct(s, index) : null;
  if (!selected && typeof ambiguousProduct === "function" && ambiguousProduct(s)) return { text: raw.trim(), known: false };
  let food = selected || findFood(s), corrected = null;
  if (!selected && food && midWord(s, food)) { const whole = wholeWordFood(s); if (whole) food = whole; else { const n = food.n.filter(x => startsWord(s, x)).sort((a, b) => b.length - a.length)[0] || "", rest = midRest(s, food); if (rest > 4 && n.length < rest) food = null; } }
  if (!food) {
    const pre = suggestFoods(s, 1)[0];
    if (pre && !pre.fuzzy && !pre.food.code && fold(pre.name).startsWith(fold(s) + " ")) food = pre.food;
  }
  if (!food) {
    const fz = fuzzyFood(s);
    if (fz) { food = fz.food; corrected = fz.label; }
  }
  if (!food || (!food.code && !food.n.some(n => fold(n) === fold(s)) && typeof brandedQuery === "function" && brandedQuery(s))) return { text: raw.trim(), known: false };
  if (food.restaurant && /(?:meny(?:n|er)?\b|\b(?:menu|meal)\b)/.test(s)) return { text: raw.trim(), known: false, note: "Lägg till burgare, pommes och dryck var för sig. En produkt är inte en hel meny." };
  // Utan mängd: en portion, en styck, eller två matskedar för såser och pålägg
  const g = qty == null && !unit
    ? (food.def ? food[food.def] : food.portion || food.st || (food.msk ? 2 * food.msk : 100))
    : grams(food, qty == null ? 1 : qty, unit);
  if (g === null) return { text: raw.trim(), known: false };
  return { text: raw.trim(), known: true, corrected, grams: Math.round(g), kcal: Math.round(food.kcal * g / 100), protein: Math.round(food.p * g / 10) / 10,
    fat: food.fat == null ? null : Math.round(food.fat * g / 10) / 10, fiber: food.fib == null ? null : Math.round(food.fib * g / 10) / 10,
    food, qty, unit, typed: s, name: cap(corrected || shownName(food, s)) };
}
// Namnet som visas: livsmedlets namn, men har man skrivit ett annat livsmedel som räknas likadant
// ("te" räknas som kaffe, "hallon" som blåbär) visas det man skrev, så att det inte står fel sak.
function shownName(food, s) {
  const label = food.label || food.n[0], hit = food.n.filter(n => startsWord(s, n)).sort((a, b) => b.length - a.length)[0];
  if (!hit || food.label) return label;
  const fl = fold(label), fh = fold(hit), stem = fl.replace(/(arna|orna|erna|ar|or|er|en|et|n|r|s)$/, "");
  return fl.includes(fh) || fh.includes(stem) ? label : hit;
}

// Delar på komma (inte decimalkomma), "och", "+" och radbrytning
// "med" delar också, utom när det är en del av en rätt som "korv med bröd"
const MED_DISHES = FOODS.flatMap(f => f.n).filter(n => n.includes(" med "));
function splitMed(part) {
  const low = part.toLowerCase();
  return MED_DISHES.some(n => low.includes(n)) ? [part] : part.split(/\s+med\s+/i);
}

function parseFood(text) {
  const items = text.split(/\s+och\s+|\s*\+\s*|\s*;\s*|\n|,(?!\d)/).flatMap(splitMed).map(parseItem).filter(Boolean);
  const known = items.filter(i => i.known);
  return {
    items,
    kcal: known.reduce((a, i) => a + i.kcal, 0),
    protein: Math.round(known.reduce((a, i) => a + i.protein, 0)),
    fat: Math.round(known.reduce((a, i) => a + (i.fat || 0), 0)),
    fiber: Math.round(known.reduce((a, i) => a + (i.fiber || 0), 0)),
    unknown: items.filter(i => !i.known).map(i => i.text),
  };
}


// ---------- Livsmedelsverket ----------
// Läggs efter de egna livsmedlen, så att egna namn med portionsstorlekar vinner vid lika långa träffar.
// Ett livsmedel ärver styck- och portionsvikter från det egna livsmedel namnet börjar med ("Ägg stekt" → ägg).

const CURATED = FOODS.length;
const UNIT_KEYS = ["dl", "st", "msk", "tsk", "krm", "skiva", "portion", "bit", "burk", "glas", "kopp", "skopa", "nave", "pase", "klyfta", "forp"];
// Det längsta egna namn som hela namnet börjar med
function baseFood(name, list) {
  let best = null, len = 0;
  for (const f of list) for (const a of f.n) {
    if (a.length > len && (name === a || name.startsWith(a + " "))) { best = f; len = a.length; }
  }
  return best;
}
// Egna livsmedel där namnet ger fel träff hos Livsmedelsverket ("nötfärs" blir annars "Lasagne nötfärs")
const LMV_MATCH = {
  "nötfärs": "Nöt färs rå fett 10%", "halloumi": "Ost halloumi rå fett 22%", "kokos": "Kokosflingor", "glass": "Glass fett 12%",
  "baguette": "Bröd vitt vete fibrer ca 2,5% typ baguette", "mandlar": "Sötmandel", "havredryck": "Havredryck fett 1,5% berikad",
  "kokt ägg": "Ägg kokt", "knäckebröd": "Hårt bröd fullkorn råg fibrer 14,5% typ Vika",
};
function addLMV(list) {
  const own = FOODS.slice(0, CURATED);
  const lmv = [];
  for (const [label, kcal, p, fat, fib] of list) {
    const n = label.toLowerCase();
    const base = baseFood(n, own), units = {};
    if (base) for (const k of UNIT_KEYS) if (base[k]) units[k] = base[k];
    const f = { ...units, n: [n], kcal, p, fat, fib, lmv: true, label };
    FOODS.push(f); lmv.push(f);
  }
  // De egna livsmedlen får fett och fibrer från Livsmedelsverkets närmaste livsmedel med samma namn
  // (räknat i proportion till kalorierna). Utan en rimlig träff blir de okända.
  const byLabel = new Map(lmv.map(l => [l.label, l]));
  for (const f of own) {
    if (f.fat != null) continue;
    const fixed = byLabel.get(LMV_MATCH[f.n[0]]);
    // Först namn som börjar likadant, annars namnet som andra ord ("keso" i "Ost keso fett 4%")
    // Bland träffar med rimliga kalorier vinner det kortaste namnet: "Pasta okokt" före "Pasta carbonara m. …"
    let best = fixed || null;
    const ok = l => Math.abs(l.kcal - f.kcal) <= 0.35 * Math.max(f.kcal, 1);
    const near = l => ok(l) && (!best || l.label.length < best.label.length);
    const a = f.n[0];   // bara huvudnamnet: synonymer som "biff" eller "paj" ger fel träffar
    if (!best) for (const l of lmv) if (l.kcal && (l.n[0] === a || l.n[0].startsWith(a + " ")) && near(l)) best = l;
    if (!best) {
      for (const l of lmv) {
        const w = l.n[0].split(" ");
        if (l.kcal && w.slice(1, 1 + a.split(" ").length).join(" ") === a && near(l)) best = l;
      }
    }
    if (best) {
      const k = f.kcal / best.kcal;
      f.fat = Math.round(best.fat * k * 10) / 10;
      f.fib = Math.round(best.fib * k * 10) / 10;
    }
  }
  SEARCH = null;   // sökindexet byggs om med de nya livsmedlen
}

// ---------- Sökning och felstavning ----------
const fold = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

// Avstånd mellan två ord där en bokstavsförväxling räknas som ett fel (Damerau–Levenshtein)
function editDistance(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d = [];
  for (let i = 0; i <= a.length; i++) d[i] = [i];
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    let rowMin = Infinity;
    for (let j = 1; j <= b.length; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      rowMin = Math.min(rowMin, d[i][j]);
    }
    if (rowMin > max) return max + 1;
  }
  return d[a.length][b.length];
}
const allowedErrors = len => len <= 3 ? 0 : len <= 6 ? 1 : 2;

// Ett sökord per namn; egna livsmedel får ett per alias
let SEARCH = null;
function searchIndex() {
  if (!SEARCH) {
    SEARCH = [];
    FOODS.forEach((f, i) => {
      for (const n of f.n) SEARCH.push({ i, name: n, label: f.label || cap(n), key: fold(n), words: fold(n).split(/\s+/), lmv: !!f.lmv });
    });
  }
  return SEARCH;
}

// Hur väl ett sökord passar ett namn: 0 början, 1 början av ett ord, 2 inuti, 3 felstavat, annars null
function matchScore(q, e) {
  if (e.key.startsWith(q)) return 0;
  if (e.words.some(w => w.startsWith(q))) return 1;
  if (q.length >= 3 && e.key.includes(q)) return 2;
  const terms = q.split(/\s+/).filter(Boolean);
  if (terms.length > 1 && terms.every(t => e.words.some(w => w.startsWith(t)))) return 1;
  const max = allowedErrors(q.length);
  if (!max) return null;
  for (const w of [e.key, ...e.words]) {
    for (const len of [q.length - 1, q.length, q.length + 1]) {
      if (len > 0 && len <= w.length && editDistance(q, w.slice(0, len), max) <= max) return 3;
    }
  }
  return null;
}

// Förslag medan man skriver: bästa träffar först, egna livsmedel före Livsmedelsverkets vid lika träff
function suggestFoods(query, limit = 8) {
  const q = fold(query.trim().replace(/\s+/g, " "));
  if (q.length < 2) return [];
  const hits = [];
  for (const e of searchIndex()) {
    const sc = matchScore(q, e);
    if (sc != null) hits.push({ e, sc });
  }
  hits.sort((a, b) => a.sc - b.sc || a.e.lmv - b.e.lmv || a.e.name.length - b.e.name.length);
  const seen = new Set(), out = [];
  for (const { e, sc } of hits) {
    if (seen.has(e.i) || (!FOODS[e.i].code && seen.has(e.label))) continue;
    seen.add(e.i); seen.add(e.label);
    out.push({ food: FOODS[e.i], name: e.name, label: e.label, fuzzy: sc === 3 });
    if (out.length >= limit) break;
  }
  return out;
}

// Felstavat namn i fritext: närmaste hela namn, bara om det är tydligt nära
function fuzzyFood(text) {
  const q = fold(text.trim());
  const max = allowedErrors(q.length);
  if (!max) return null;
  let best = null, bestD = max + 1;
  for (const e of searchIndex()) {
    const d = editDistance(q, e.key, Math.min(max, bestD - (best && !best.lmv ? 1 : 0)));
    if (d < bestD || (d === bestD && best && best.lmv && !e.lmv)) { best = e; bestD = d; }
  }
  return best && bestD <= max ? { food: FOODS[best.i], label: best.label } : null;
}

// Andra sorter av samma sak när man skrivit ett allmänt ord: "grädde" → matlagningsgrädde, kaffegrädde …
// Sammansatta ord som slutar på ordet, eller ordet följt av en sort ("ägg stekt"). Inga rätter.
function variantFoods(text, chosen, limit = 3) {
  const q = fold((text || "").trim());
  if (q.length < 3 || q.includes(" ")) return [];
  const own = new Set(chosen.n.map(fold));
  const hits = [];
  for (const e of searchIndex()) {
    const f = FOODS[e.i], w0 = e.words[0];
    if (f === chosen || own.has(e.key) || e.label === (chosen.label || cap(chosen.n[0])) || / (m|u)\. |,/.test(e.key)) continue;
    const compound = q.length >= 4 && w0 !== q && !own.has(w0) && w0.endsWith(q) && e.words.length <= 3;   // "ris" ska inte ge sparris
    const kind = w0 === q && e.words.length > 1 && e.words.length <= 4;
    if (compound || kind) hits.push({ e, f, group: compound ? w0 : e.key });
  }
  hits.sort((a, b) => a.e.lmv - b.e.lmv || a.e.key.length - b.e.key.length);
  const seen = new Set(), out = [];
  for (const { e, f, group } of hits) {
    if (seen.has(group) || seen.has(f)) continue;
    seen.add(group); seen.add(f);
    out.push({ food: f, name: e.name, label: e.label });
    if (out.length >= limit) break;
  }
  return out;
}

// Delar upp början av en del i mängd och namn: "150 g ryggb" → { prefix: "150 g ", rest: "ryggb" }
function splitAmount(seg) {
  const m = seg.match(/^\s*((?:\d+(?:[.,]\d+)?|\d+\/\d+|en halv|ett halvt|en|ett|två|tre|fyra|fem|sex|halv|halva)\s*)?/i);
  let prefix = m[0], rest = seg.slice(prefix.length);
  if (m[1]) {
    for (const [names] of UNITS) {
      const u = names.find(n => rest.toLowerCase() === n || rest.toLowerCase().startsWith(n + " "));
      if (u) { prefix += rest.slice(0, u.length + 1); rest = rest.slice(u.length + 1); break; }
    }
  }
  return { prefix, rest };
}
