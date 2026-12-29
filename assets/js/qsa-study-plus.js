(function(){"use strict";
var d=document,bank=window.QSA_PRACTICE_BANK,KEY="qsa-mistake-notebook-v1";
function $(i){return d.getElementById(i)}
function get(k,f){try{return JSON.parse(localStorage.getItem(k))||f}catch(e){return f}}
/* Saved lists can be damaged or come from an older version: only real entries count. */
function list(v){return Array.isArray(v)?v.filter(Boolean):[]}
function el(t,txt,cls){var e=d.createElement(t);if(txt)e.textContent=txt;if(cls)e.className=cls;return e}
var form=$("testQuestions");
if(form&&bank){
var H={"phy-1":"The unit is named after the scientist behind the laws of motion.","phy-2":"Use v = u + at.","phy-3":"Acceleration is the change in velocity per unit time.","phy-4":"Displacement compares only the start and end positions.","chem-1":"Moles = mass ÷ molar mass.","chem-2":"Count the orbitals in a p subshell. Each holds two electrons.","chem-3":"Count the oxygen atoms on both sides first.","chem-4":"It is a soft metal in group 1, period 3.","math-1":"Find two numbers with sum 5 and product 6.","math-2":"Picture half of an equilateral triangle.","math-3":"Use n(n + 1) / 2.","math-4":"Differentiate first, then put in x = 3.","bio-1":"People call it the powerhouse of the cell.","bio-2":"It is a polysaccharide of glucose, but not starch.","bio-3":"It is not the tissue that carries food.","bio-4":"Chromosomes must be copied before G2 and mitosis.","eng-1":"The object becomes the subject. Keep the simple present tense.","eng-2":"An adverb tells how an action is done.","eng-3":"The noun is plural and ends in s. Place the apostrophe with care.","eng-4":"Concise means saying much in few words.","ben-1":"আকাশের আরেকটি নাম ভাবো।","ben-2":"দিনের শেষে কী আসে?","ben-3":"প্রশ্ন করো: কে ওড়ে?","ben-4":"উপসর্গ যোগ করে বিপরীত শব্দ তৈরি হতে পারে।"};
var picks={},start=$("startTest"),res=$("testResult"),btn=el("button","","qsa-button");btn.type="button";start.after(btn);
var current=function(){var l=form.querySelector("legend");return l&&bank.find(function(q){return q.question===l.textContent})};
var label=function(){var n=list(get(KEY,[])).length;btn.textContent="Retry my mistakes ("+n+")";btn.disabled=!n};
new MutationObserver(function(){var q=current(),f=form.querySelector("fieldset");if($("practiceWorkspace").dataset.mode==="exam"){$("hintSpot").textContent="";return}if(!q||!f||f.querySelector(".hint-line"))return;var b=el("button","Show hint","text-btn qsa-hint"),line=el("p","","hint-line");b.type="button";line.hidden=true;line.setAttribute("aria-live","polite");if(q.subject==="Bengali")line.lang="bn";f.insertBefore(line,f.querySelector(".qsa-opts"));b.onclick=function(){line.textContent="Hint: "+(H[q.id]||q.hint||q.topic);line.hidden=false;b.disabled=true};var spot=$("hintSpot");spot.textContent="";spot.appendChild(b)}).observe(form,{childList:true});
form.addEventListener("change",function(e){var q=current();if(q&&e.target.name==="answer")picks[q.id]=+e.target.value});
form.addEventListener("qsa:restored",function(e){picks=e.detail||{}});
start.addEventListener("click",function(){picks={}});
new MutationObserver(function(){if(res.hidden||!res.childNodes.length)return;var wrong=list(get(KEY,[]));Object.keys(picks).forEach(function(id){var q=bank.find(function(x){return x.id===id}),i=wrong.indexOf(id);if(!q)return;if(picks[id]!==q.answer){if(i<0)wrong.push(id)}else if(i>-1)wrong.splice(i,1)});picks={};try{localStorage.setItem(KEY,JSON.stringify(wrong))}catch(e){}label()}).observe(res,{childList:true,attributes:true});
btn.onclick=function(){if(start.disabled){$("testStatus").textContent="Submit the current session first.";return}
var ids=list(get(KEY,[])),all=bank.slice();$("testProgramme").value="general";["testSubject","testTopic","testDifficulty"].forEach(function(i){$(i).value="all"});$("bookmarksOnly").checked=false;
var put=function(a){bank.splice.apply(bank,[0,bank.length].concat(a))},count=$("questionCount"),kept=count.value;put(all.filter(function(q){return ids.indexOf(q.id)>-1}));count.value="all";start.click();put(all);count.value=kept};
label()}
if($("attemptCount")){
var days={},xp=0,key=function(t){var x=new Date(t);return isNaN(x)?"":x.toDateString()},add=function(t){var k=key(t);if(k)days[k]=(days[k]||0)+1};
list(get("qsa-study-attempts-v1",[])).forEach(function(a){if(!key(a.completedAt))return;add(a.completedAt);xp+=5+10*(Number(a.correct)||0)});
list(get("qsa-study-studio-v2",{}).focusSessions).forEach(function(s){add(String(s.date).slice(0,10)+"T12:00");xp+=Math.floor((Number(s.seconds)||0)/60)});
var x=new Date(),n=0,today=!!days[x.toDateString()];if(!today)x.setDate(x.getDate()-1);while(days[x.toDateString()]){n++;x.setDate(x.getDate()-1)}
/* The study atom: each day in a row adds one electron, so the streak is a real element. After Krypton (36) a new atom begins. */
var EL="H Hydrogen,He Helium,Li Lithium,Be Beryllium,B Boron,C Carbon,N Nitrogen,O Oxygen,F Fluorine,Ne Neon,Na Sodium,Mg Magnesium,Al Aluminium,Si Silicon,P Phosphorus,S Sulfur,Cl Chlorine,Ar Argon,K Potassium,Ca Calcium,Sc Scandium,Ti Titanium,V Vanadium,Cr Chromium,Mn Manganese,Fe Iron,Co Cobalt,Ni Nickel,Cu Copper,Zn Zinc,Ga Gallium,Ge Germanium,As Arsenic,Se Selenium,Br Bromine,Kr Krypton".split(",").map(function(e){return e.split(" ")});
var place=function(day){return (day-1)%36+1},shells=function(e){if(e<3)return[e];if(e<11)return[2,e-2];if(e<19)return[2,8,e-10];if(e<21)return[2,8,8,e-18];if(e===24)return[2,8,13,1];if(e===29)return[2,8,18,1];if(e<31)return[2,8,e-12,2];return[2,8,18,e-28]};
var svg=function(t,o,p){var e=d.createElementNS("http://www.w3.org/2000/svg",t);Object.keys(o).forEach(function(k){e.setAttribute(k,o[k])});if(p)p.appendChild(e);return e};
var z=n?place(n):0,name=z?EL[z-1][1]:"",next=EL[place(n+1)-1][1],full=[2,10,18,36].indexOf(z)>-1,rings=z?shells(z):[];
var gap=rings.length>3?30:36,far=Math.max(110,56+(rings.length-1)*gap+14),box=el("section","","study-atom"),pic=svg("svg",{viewBox:[-far,-far,2*far,2*far].join(" "),role:"img","aria-label":z?name+" atom with "+z+(z===1?" electron":" electrons")+", for a study streak of "+n+(n===1?" day":" days"):"An empty atom, waiting for your first study day"},box);
(rings.length?rings:[0]).forEach(function(count,i){var r=56+i*gap,g;svg("circle",{r:r,"class":count?"ring":"ring empty"},pic);g=svg("g",{"class":"spin"},pic);g.style.animationDuration=26+i*13+"s";if(i%2)g.style.animationDirection="reverse";
for(var k=0;k<count;k++){var w=k/count*2*Math.PI-Math.PI/2;svg("circle",{cx:(r*Math.cos(w)).toFixed(2),cy:(r*Math.sin(w)).toFixed(2),r:count>12?5:6.5,"class":"electron"+(i===rings.length-1?" outer":"")},g)}});
svg("circle",{r:33,"class":"core"},pic);svg("text",{y:z?11:10,"text-anchor":"middle"},pic).textContent=z?EL[z-1][0]:"?";
var say=el("div","","atom-say");box.appendChild(say);say.appendChild(el("h2",n?n+(n===1?" day":" days")+": "+name:"Build your study atom"));
say.appendChild(el("p",(n?today?"You studied today. Come back tomorrow to "+(z===36?"start a new atom":"make "+next)+".":"Study today to keep your atom and "+(z===36?"start a new one":"make "+next)+".":"Study today to make your first atom, "+next+".")+(full?" The outer shell of "+name+" is full.":"")+(n>36?" This is atom number "+Math.ceil(n/36)+".":""),"atom-next"));
say.appendChild(el("p","Each day in a row adds one electron. If you miss a day, the atom starts again."));
var xpLine=el("p","","atom-xp");xpLine.appendChild(el("strong",xp.toLocaleString("en-IN")+" XP"));xpLine.appendChild(el("span","10 for each correct answer, 5 for each test and 1 for each focus minute. Saved on this device only."));say.appendChild(xpLine);
$("progressStatus").before(box)}
})();
