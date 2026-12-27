(function(){
  "use strict";
  window.QSA_PRACTICE_BANK = [
    {id:"phy-1",subject:"Physics",topic:"Units and measurement",question:"What is the SI unit of force?",options:["Joule","Newton","Watt","Pascal"],answer:1,explanation:"Force is measured in newtons (N), equivalent to kg·m/s².",marks:1},
    {id:"phy-2",subject:"Physics",topic:"Kinematics",question:"An object starts at 2 m/s and accelerates at 3 m/s² for 4 s. What is its final speed?",options:["10 m/s","12 m/s","14 m/s","18 m/s"],answer:2,explanation:"Use v = u + at: 2 + (3 × 4) = 14 m/s.",marks:2},
    {id:"phy-3",subject:"Physics",topic:"Dimensions",question:"What are the dimensions of acceleration?",options:["L T⁻¹","L T⁻²","M L T⁻²","M L² T⁻²"],answer:1,explanation:"Acceleration is change in velocity per time, so its dimensions are L T⁻².",marks:1},
    {id:"phy-4",subject:"Physics",topic:"Vectors",question:"A student completes one full lap and returns to the starting point. What is the displacement?",options:["Equal to the lap distance","Zero","Half the lap distance","Cannot be determined"],answer:1,explanation:"Displacement depends on the change in position. The initial and final positions are the same.",marks:1},
    {id:"chem-1",subject:"Chemistry",topic:"Mole concept",question:"How many moles are present in 11 g of carbon dioxide (molar mass 44 g/mol)?",options:["0.10 mol","0.25 mol","0.50 mol","2.00 mol"],answer:1,explanation:"n = mass ÷ molar mass = 11 ÷ 44 = 0.25 mol.",marks:2},
    {id:"chem-2",subject:"Chemistry",topic:"Atomic structure",question:"How many electrons can occupy a p subshell at most?",options:["2","6","8","10"],answer:1,explanation:"A p subshell has three orbitals, each holding up to two electrons: 3 × 2 = 6.",marks:1},
    {id:"chem-3",subject:"Chemistry",topic:"Chemical equations",question:"Which coefficients balance H₂ + O₂ → H₂O?",options:["1, 1, 1","2, 1, 2","1, 2, 1","2, 2, 1"],answer:1,explanation:"2H₂ + O₂ → 2H₂O gives four hydrogen atoms and two oxygen atoms on each side.",marks:2},
    {id:"chem-4",subject:"Chemistry",topic:"Periodic table",question:"Which element has atomic number 11?",options:["Sodium","Magnesium","Neon","Chlorine"],answer:0,explanation:"Sodium (Na) has atomic number 11.",marks:1},
    {id:"math-1",subject:"Mathematics",topic:"Quadratic equations",question:"What are the roots of x² − 5x + 6 = 0?",options:["1 and 6","2 and 3","−2 and −3","−1 and −6"],answer:1,explanation:"Factor: (x − 2)(x − 3) = 0, so x = 2 or x = 3.",marks:2},
    {id:"math-2",subject:"Mathematics",topic:"Trigonometry",question:"What is sin 30°?",options:["0","1/2","√2/2","1"],answer:1,explanation:"The standard trigonometric value is sin 30° = 1/2.",marks:1},
    {id:"math-3",subject:"Mathematics",topic:"Sequences",question:"What is the sum of the first ten positive integers?",options:["45","50","55","60"],answer:2,explanation:"Use n(n + 1)/2: 10 × 11 ÷ 2 = 55.",marks:1},
    {id:"math-4",subject:"Mathematics",topic:"Differentiation",question:"If f(x) = x², what is f′(3)?",options:["3","6","9","12"],answer:1,explanation:"f′(x) = 2x, so f′(3) = 6.",marks:1},
    {id:"bio-1",subject:"Biology",topic:"Cell biology",question:"Which organelle is the main site of aerobic respiration in eukaryotic cells?",options:["Ribosome","Mitochondrion","Golgi apparatus","Vacuole"],answer:1,explanation:"Mitochondria are the main sites of aerobic cellular respiration.",marks:1},
    {id:"bio-2",subject:"Biology",topic:"Plant tissues",question:"The main structural material in a typical plant cell wall is:",options:["Cellulose","Glycogen","Chitin","Keratin"],answer:0,explanation:"Cellulose forms the main structural framework of most plant cell walls.",marks:1},
    {id:"bio-3",subject:"Biology",topic:"Transport in plants",question:"Which tissue mainly transports water and mineral ions from roots?",options:["Phloem","Xylem","Epidermis","Cortex"],answer:1,explanation:"Xylem conducts water and dissolved mineral ions through the plant.",marks:1},
    {id:"bio-4",subject:"Biology",topic:"Cell cycle",question:"During which stage of interphase is DNA replicated?",options:["G₁ phase","S phase","G₂ phase","M phase"],answer:1,explanation:"DNA synthesis takes place during the S (synthesis) phase.",marks:1},
    {id:"eng-1",subject:"English",topic:"Grammar",question:"Choose the correct passive form: “The teacher explains the lesson.”",options:["The lesson is explained by the teacher.","The lesson was explain by the teacher.","The teacher is explained by the lesson.","The lesson has explain."],answer:0,explanation:"In the simple present passive, use is/are + past participle: “is explained.”",marks:1},
    {id:"eng-2",subject:"English",topic:"Parts of speech",question:"In “They carefully checked the answer,” which word is an adverb?",options:["They","carefully","checked","answer"],answer:1,explanation:"“Carefully” modifies the verb “checked,” so it functions as an adverb.",marks:1},
    {id:"eng-3",subject:"English",topic:"Punctuation",question:"In plural possessive form, which sentence is correct?",options:["The students book is here.","The student's books are here.","The students' books are here.","The students's books are here."],answer:2,explanation:"The plural possessive of students is students', followed by the noun books.",marks:1},
    {id:"eng-4",subject:"English",topic:"Vocabulary",question:"Which word is closest in meaning to “concise”?",options:["Brief","Unclear","Lengthy","Doubtful"],answer:0,explanation:"Concise means brief while still expressing the important information.",marks:1},
    {id:"ben-1",subject:"Bengali",topic:"ভাষা ও ব্যাকরণ",question:"‘আকাশ’ শব্দটির একটি সমার্থক শব্দ কোনটি?",options:["গগন","পাতাল","সমুদ্র","বন"],answer:0,explanation:"‘গগন’ শব্দটি ‘আকাশ’-এর একটি সমার্থক শব্দ।",marks:1},
    {id:"ben-2",subject:"Bengali",topic:"ভাষা ও ব্যাকরণ",question:"‘দিন’ শব্দটির বিপরীত শব্দ কোনটি?",options:["সকাল","রাত","আলো","সময়"],answer:1,explanation:"‘দিন’-এর বিপরীত শব্দ ‘রাত’।",marks:1},
    {id:"ben-3",subject:"Bengali",topic:"ভাষা ও ব্যাকরণ",question:"‘পাখিরা আকাশে উড়ে’ বাক্যে কর্তা কোনটি?",options:["আকাশে","উড়ে","পাখিরা","বাক্য"],answer:2,explanation:"যে কাজটি করছে, ‘পাখিরা’ সেই কর্তা।",marks:1},
    {id:"ben-4",subject:"Bengali",topic:"ভাষা ও ব্যাকরণ",question:"‘সুন্দর’ শব্দটির একটি বিপরীত শব্দ কোনটি?",options:["মনোরম","অসুন্দর","সুশ্রী","আকর্ষণীয়"],answer:1,explanation:"‘অসুন্দর’ শব্দটি ‘সুন্দর’-এর বিপরীত অর্থ প্রকাশ করে।",marks:1}
  ];
  // Structured metadata makes the bank importable/filterable while keeping its provenance honest.
  // V6 did not record individual authors or syllabus mapping, so these fields must not imply PYQ status.
  var difficultyById={"phy-1":"easy","phy-2":"medium","phy-3":"easy","phy-4":"easy","chem-1":"medium","chem-2":"easy","chem-3":"medium","chem-4":"easy","math-1":"easy","math-2":"easy","math-3":"easy","math-4":"medium","bio-1":"easy","bio-2":"easy","bio-3":"easy","bio-4":"easy","eng-1":"easy","eng-2":"easy","eng-3":"easy","eng-4":"easy","ben-1":"easy","ben-2":"easy","ben-3":"easy","ben-4":"easy"};
  window.QSA_PRACTICE_BANK.forEach(function(q){
    q.chapter="Chapter mapping not verified";
    q.difficulty=difficultyById[q.id]||"unreviewed";
    q.questionType="MCQ";
    q.source="QSA V6 included practice bank; individual source record unavailable";
    q.year=null;
    q.paperSet=null;
    q.usage="Practice only; not an official or previous-year question. Individual publication rights were not documented in the source project.";
    q.provenance="Existing project content; provenance requires owner verification";
  });
})();

