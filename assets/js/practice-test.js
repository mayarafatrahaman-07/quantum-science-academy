/* Practice tests: choose, answer, see why.
   Two ways to work: check every answer at once, or all answers at the end like an exam.
   An open test is kept on this device, so a student can leave and go on later. Nothing is sent. */
(function(){
"use strict";
var d=document,root=d.documentElement,bank=Array.isArray(window.QSA_PRACTICE_BANK)?window.QSA_PRACTICE_BANK:[],figures=window.QSA_FIGURES||{},$=function(id){return d.getElementById(id)};
var programme=$("testProgramme"),subject=$("testSubject"),topic=$("testTopic"),difficulty=$("testDifficulty"),count=$("questionCount"),profile=$("scoringProfile"),customFields=$("customScoreFields"),correctPoints=$("correctPoints"),incorrectPoints=$("incorrectPoints"),timeLimit=$("timeLimit"),bookmarksOnly=$("bookmarksOnly"),modeCheck=$("modeCheck"),modeExam=$("modeExam");
var start=$("startTest"),submit=$("submitTest"),form=$("testQuestions"),workspace=$("practiceWorkspace"),result=$("testResult"),status=$("testStatus"),palette=$("questionPalette"),dialog=$("submitDialog"),sheet=$("answerSheet"),card=$("paletteCard"),stage=d.querySelector(".question-stage");
if(!programme||!form)return;
var allowed={general:null,wb:null,"jee-main":["Physics","Chemistry","Mathematics"],"jee-advanced":["Physics","Chemistry","Mathematics"],neet:["Physics","Chemistry","Biology"]};
var RUN="qsa-running-test-v1",DONE="qsa-question-progress-v1",calm=window.matchMedia("(prefers-reduced-motion: reduce)");
var active=[],answers=[],reviewed=[],checked=[],cursor=0,mode="check",timerId=null,endsAt=0,secondsLeft=0,minutes=0,spent=0,openedAt=0,finished=true,frame=0,picked=count.value||"10",lastScoring={positive:1,negative:0,label:"Practice"},running={};
var storage={get:function(key,fallback){try{var value=localStorage.getItem(key);return value?JSON.parse(value):fallback}catch(error){return fallback}},set:function(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch(error){return false}},drop:function(key){try{localStorage.removeItem(key)}catch(error){}}};
function el(tag,cls,text){var node=d.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node}
function when(value){var t=new Date(value);return isNaN(t)?"":t.toLocaleString("en-IN",{day:"numeric",month:"short",year:"numeric",hour:"numeric",minute:"2-digit"})}
function pathName(value){var found=Array.from(programme.options).find(function(o){return o.value===value});return found?found.textContent:"Practice"}
function plural(n,word){return n+" "+word+(n===1?"":"s")}
function bringUp(node){node.scrollIntoView({behavior:calm.matches?"auto":"smooth",block:"start"})}
function setStatus(message,state){status.textContent=message;status.dataset.state=state||""}

/* ---------- the choices ---------- */
function option(value,text){var node=el("option","",text);node.value=value;return node}
function choicesForSubject(){var list=bank.filter(function(q){return !allowed[programme.value]||allowed[programme.value].includes(q.subject)}),names=Array.from(new Set(list.map(function(q){return q.subject})));subject.textContent="";subject.appendChild(option("all","All available subjects"));names.forEach(function(name){subject.appendChild(option(name,name))});updateTopics()}
function updateTopics(){var names=Array.from(new Set(filteredBase().map(function(q){return q.topic||"Unclassified"})));topic.textContent="";topic.appendChild(option("all","All topics"));names.forEach(function(name){topic.appendChild(option(name,name))})}
function bookmarked(){var values=storage.get("qsa-bookmarked-questions-v1",[]);return Array.isArray(values)?values:[]}
function filteredBase(){var only=allowed[programme.value];return bank.filter(function(q){return (!only||only.includes(q.subject))&&(subject.value==="all"||q.subject===subject.value)})}
function matching(){var saved=bookmarksOnly.checked?bookmarked():null;return filteredBase().filter(function(q){return (topic.value==="all"||q.topic===topic.value)&&(difficulty.value==="all"||q.difficulty===difficulty.value)&&(!saved||saved.includes(q.id))})}
function wanted(){return count.value==="all"?Infinity:Math.max(1,Number(count.value)||10)}
function updateCount(){var n=matching().length;count.disabled=n===0;Array.from(count.options).forEach(function(o){if(o.value==="all")o.textContent=n?"All that match ("+n+")":"All that match";else o.disabled=Number(o.value)>n});count.value=picked==="all"||Number(picked)>n?"all":picked;return n}
function showCount(){var n=updateCount();setStatus(n?plural(n,"question")+" available for these filters.":"No questions match these filters.",n?"":"error")}
function scoreConfig(){var kind=profile.value;if(kind==="neet2026")return{positive:4,negative:1,label:"NEET UG 2026 (+4 / −1 / 0)"};if(kind==="jee2026")return{positive:4,negative:1,label:"JEE Main 2026 (+4 / −1 / 0)"};if(kind==="custom")return{positive:Math.max(0,Number(correctPoints.value)||0),negative:Math.max(0,Number(incorrectPoints.value)||0),label:"Custom scoring"};return{positive:1,negative:0,label:"Practice (+1 / 0)"}}
function updateScoringNote(){var notes={neet2026:"NEET UG 2026 bulletin scoring: +4 correct, −1 incorrect, 0 unanswered. Rules may change by exam year.",jee2026:"JEE Main 2026 bulletin scoring for MCQs: +4 correct, −1 incorrect, 0 unanswered. This bank contains MCQs only.",custom:"Custom scoring uses the values below; unanswered questions always score zero.",practice:"Practice mode awards one point for a correct answer; incorrect and unanswered items receive zero."};$("scoringNote").textContent=notes[profile.value]||notes.practice;customFields.hidden=profile.value!=="custom"}
function setProgrammeMessage(){setStatus(programme.value==="jee-advanced"?"JEE Advanced has no marking preset here; the chosen scoring is used. Topics are not checked against the syllabus.":"Choose your practice settings. Topics follow the usual order; check them against your current syllabus.","")}
function settings(){return{programme:programme.value,subject:subject.value,topic:topic.value,difficulty:difficulty.value,count:count.value,profile:profile.value,correct:correctPoints.value,incorrect:incorrectPoints.value,minutes:Number(timeLimit.value)||0,bookmarks:bookmarksOnly.checked,mode:modeExam.checked?"exam":"check"}}
function put(select,value){if(Array.from(select.options).some(function(o){return o.value===String(value)}))select.value=String(value)}
function restoreSettings(s){put(programme,s.programme);choicesForSubject();put(subject,s.subject);updateTopics();put(topic,s.topic);put(difficulty,s.difficulty);put(profile,s.profile);put(timeLimit,s.minutes);correctPoints.value=Math.min(20,Math.max(0,Number(s.correct)||0));incorrectPoints.value=Math.min(20,Math.max(0,Number(s.incorrect)||0));bookmarksOnly.checked=s.bookmarks===true;(s.mode==="exam"?modeExam:modeCheck).checked=true;if(s.count==="all"||Number(s.count)>0)picked=String(s.count);updateScoringNote();updateCount()}

/* ---------- an open test, kept on this device ---------- */
function clock(){if(minutes&&timerId)secondsLeft=Math.max(0,Math.round((endsAt-Date.now())/1000))}
function save(){if(finished||!active.length)return;clock();storage.set(RUN,{ids:active.map(function(q){return q.id}),answers:answers,reviewed:reviewed,checked:checked,cursor:cursor,subject:running.subject==="all"?"Mixed":running.subject,topic:active[cursor].topic,secondsLeft:secondsLeft,spent:spent+(openedAt?Math.round((Date.now()-openedAt)/1000):0),setup:running,updatedAt:new Date().toISOString()})}
/* Saved data can be damaged or old, so every part is checked before it is used. */
function openRun(){var run=storage.get(RUN,null);if(!run||typeof run!=="object"||!Array.isArray(run.ids)||!run.ids.length)return null;var list=run.ids.map(function(id){return bank.find(function(q){return q.id===id})});if(list.some(function(q){return !q}))return null;var part=function(name,good){var from=Array.isArray(run[name])?run[name]:[];return list.map(function(_,i){return good(from[i])})};
  return{list:list,answers:part("answers",function(v){return v===0||v===1||v===2||v===3?v:null}),reviewed:part("reviewed",function(v){return v===true}),checked:part("checked",function(v){return v===true}),cursor:Math.min(list.length-1,Math.max(0,Math.floor(Number(run.cursor))||0)),left:Math.max(0,Math.floor(Number(run.secondsLeft))||0),spent:Math.max(0,Math.floor(Number(run.spent))||0),setup:run.setup&&typeof run.setup==="object"?run.setup:{}}}
function showOpen(){var run=finished?openRun():null,box=$("openTest");box.hidden=!run;if(!run)return;$("openTestText").textContent=run.list[run.cursor].topic+", question "+(run.cursor+1)+" of "+run.list.length;$("openTestBar").style.width=run.answers.filter(function(a){return a!==null}).length/run.list.length*100+"%"}
function address(more){try{history.replaceState(null,"",location.pathname+(more||""))}catch(error){}}

/* ---------- one question ---------- */
function fillQuestion(node,text){var cut=text.indexOf("\n");if(cut<0){node.textContent=text;return}node.textContent=text.slice(0,cut+1);node.appendChild(el("span","qsa-lines",text.slice(cut+1)))}
function details(q){return q.difficulty.charAt(0).toUpperCase()+q.difficulty.slice(1)+" question"+(q.level?", Class "+(q.level===12?"XII":"XI"):"")+(q.reviewed===false?", not yet reviewed by a teacher":", from the earlier website, source not recorded")}
var TICK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l5 5 9-11"/></svg>';
function isLast(){return cursor===active.length-1}
function paintSteps(){var host=$("testSteps"),n=active.length;host.textContent="";host.classList.toggle("one",n>30);host.setAttribute("aria-label","Question "+(cursor+1)+" of "+n);if(n>30){var fill=el("i","done");fill.style.width=(cursor+1)/n*100+"%";host.appendChild(fill);return}active.forEach(function(_,i){host.appendChild(el("i",i===cursor?"now":answers[i]!==null?"done":""))})}
function paintQuestion(){
  if(finished||!active.length)return;
  cancelAnimationFrame(frame);closeSheet();
  var q=active[cursor],done=checked[cursor],set=el("fieldset","qsa-question"),legend=el("legend"),box=el("div","qsa-opts"),fig=figures[q.id];
  root.dataset.world=q.subject;form.textContent="";set.dataset.q=q.id;if(q.subject==="Bengali")set.lang="bn";if(q.question.length>95)set.classList.add("longer");
  fillQuestion(legend,q.question);set.appendChild(legend);
  if(fig){var pic=el("div","fig");pic.innerHTML=fig.svg();set.classList.add("has-fig");set.appendChild(pic)}
  q.options.forEach(function(value,index){
    var label=el("label","qsa-option"),input=el("input"),letter=el("i","","ABCD"[index]);input.type="radio";input.name="answer";input.value=String(index);input.checked=answers[cursor]===index;input.disabled=done;letter.setAttribute("aria-hidden","true");
    input.addEventListener("change",function(){answers[cursor]=index;markPicked();paintControls();renderPalette();save()});
    label.append(input,letter,el("span","",value));box.appendChild(label)});
  set.appendChild(box);form.appendChild(set);markPicked();fit();
  var where=$("questionTopic"),place=$("questionPosition"),before=el("span","sr-only","Question ");where.textContent=(running.subject==="all"?q.subject+", ":"")+q.topic;where.lang=q.subject==="Bengali"&&running.subject!=="all"?"bn":"en";place.textContent="";place.append(before,(cursor+1)+" of "+active.length);
  var saved=bookmarked().includes(q.id),mark=$("bookmarkQuestion");mark.setAttribute("aria-pressed",String(saved));mark.setAttribute("aria-label",saved?"Remove from saved questions":"Save question");
  $("reviewQuestion").setAttribute("aria-pressed",String(reviewed[cursor]));$("reviewQuestion").textContent=reviewed[cursor]?"★ Marked for review":"Mark for review";
  paintControls();paintSteps();renderPalette();if(done)reveal(false);save()
}
function markPicked(){form.querySelectorAll(".qsa-option").forEach(function(label,i){label.classList.toggle("picked",answers[cursor]===i)})}
/* two tiles side by side when every answer fits, otherwise one under the other */
function fit(){var box=form.querySelector(".qsa-opts");if(!box)return;box.classList.remove("long");if(Array.from(box.querySelectorAll("span")).some(function(s){return s.scrollWidth>s.clientWidth+1||s.offsetHeight>62}))box.classList.add("long")}
function paintControls(){
  var exam=mode==="exam",has=answers[cursor]!==null,done=checked[cursor],next=$("nextQuestion"),check=$("checkAnswer");
  workspace.dataset.mode=mode;$("questionState").textContent=done?"Checked":has?"Answered":"Not answered";$("previousQuestion").disabled=cursor===0;$("reviewQuestion").hidden=!exam;
  check.hidden=exam;check.disabled=!has||done;next.classList.toggle("primary",exam);next.textContent=isLast()?exam?"Submit practice":"Finish":exam&&has?"Next":"Skip";next.hidden=done;if(done)check.hidden=true
}
function renderPalette(){palette.textContent="";active.forEach(function(q,index){var button=el("button","palette-item",String(index+1)+(reviewed[index]?" ★":"")),say=answers[index]===null?", not answered":checked[index]?answers[index]===q.answer?", correct":", not correct":", answered";button.type="button";button.setAttribute("aria-label","Question "+(index+1)+say+(reviewed[index]?", marked for review":""));if(index===cursor){button.classList.add("current");button.setAttribute("aria-current","true")}if(answers[index]!==null)button.classList.add("answered");if(checked[index])button.classList.add(answers[index]===q.answer?"right":"wrong");if(reviewed[index])button.classList.add("reviewed");button.addEventListener("click",function(){cursor=index;showPalette(false);paintQuestion()});palette.appendChild(button)})}
function showPalette(open){card.hidden=!open;$("openPalette").setAttribute("aria-expanded",String(open));if(open)$("closePalette").focus()}

/* ---------- the answer ---------- */
function check(){if(mode!=="check"||finished||checked[cursor]||answers[cursor]===null)return;var q=active[cursor];checked[cursor]=true;remember([q],[answers[cursor]]);paintSteps();renderPalette();paintControls();reveal(true);save()}
function remember(list,given){var seen=storage.get(DONE,{});if(!seen||typeof seen!=="object"||Array.isArray(seen))seen={};list.forEach(function(q,i){if(given[i]!==null)seen[q.id]=given[i]===q.answer?1:0});storage.set(DONE,seen)}
function reveal(fresh){
  var q=active[cursor],own=answers[cursor],ok=own===q.answer,box=form.querySelector(".qsa-opts"),from=box.getBoundingClientRect().top;
  form.querySelectorAll(".qsa-option").forEach(function(label,i){label.querySelector("input").disabled=true;label.classList.remove("picked");label.classList.add(i===q.answer?"right":i===own?"wrong":"dim");if(i===q.answer){label.querySelector("i").innerHTML=TICK;label.appendChild(el("b","sr-only",", the correct answer"))}else if(i===own)label.appendChild(el("b","sr-only",", your answer"))});
  var inner=el("div","tell-in"),say=el("div"),head=el("h3"),right=q.options[q.answer].replace(/[.।]$/,""),go=el("button","qsa-button primary",isLast()?"See your result":"Next question");
  if(ok){head.className="ok";head.innerHTML=TICK;head.appendChild(d.createTextNode("Correct"))}else head.textContent=right.length<=26?"The answer is "+right:"The answer is "+"ABCD"[q.answer];
  say.append(head,el("p","",q.explanation),el("small","",details(q)));if(q.subject==="Bengali")say.children[1].lang="bn";go.type="button";go.id="afterAnswer";go.addEventListener("click",next);inner.append(say,go);sheet.textContent="";sheet.appendChild(inner);sheet.classList.toggle("still",!fresh);sheet.classList.add("up");workspace.classList.add("answered");
  /* the sheet covers the lower part: the answers move up, and the right one stays in view */
  stage.style.paddingBottom=sheet.offsetHeight+22+"px";
  var tile=form.querySelector(".right").getBoundingClientRect(),over=tile.bottom-(window.innerHeight-sheet.offsetHeight-16);if(over>0)window.scrollBy(0,over);
  var move=from-box.getBoundingClientRect().top;if(fresh&&!calm.matches&&Math.abs(move)>2&&box.animate)box.animate([{transform:"translateY("+move+"px)"},{transform:"none"}],{duration:420,easing:"cubic-bezier(.2,.9,.25,1)"});
  play(q,fresh);if(fresh)go.focus({preventScroll:true})
}
function closeSheet(){sheet.classList.remove("up");workspace.classList.remove("answered");stage.style.paddingBottom=""}
function play(q,fresh){var fig=figures[q.id],host=form.querySelector(".fig");if(!fig||!host)return;var part=function(name){return host.querySelector(".f-"+name)};if(!fresh||calm.matches){fig.run(part,1);return}var begun=performance.now()+260,step=function(now){var k=Math.min(1,Math.max(0,(now-begun)/1700));fig.run(part,k);if(k<1)frame=requestAnimationFrame(step)};frame=requestAnimationFrame(step)}
function next(){if(isLast()){finish(false);return}cursor+=1;paintQuestion();window.scrollTo(0,0);var first=form.querySelector("input:checked")||form.querySelector("input");if(first&&!first.disabled)first.focus({preventScroll:true})}

/* ---------- begin, leave, go on ---------- */
function showTime(){var m=Math.floor(secondsLeft/60),s=secondsLeft%60,clockFace=$("practiceTimer");clockFace.textContent=String(m).padStart(2,"0")+":"+String(s).padStart(2,"0");clockFace.classList.toggle("low",secondsLeft<=60)}
function startTimer(){clearInterval(timerId);timerId=null;$("practiceTimer").hidden=!minutes;if(!minutes)return;endsAt=Date.now()+secondsLeft*1000;showTime();timerId=setInterval(function(){clock();showTime();if(secondsLeft<=0){clearInterval(timerId);timerId=null;finish(true)}},1000)}
function openWorkspace(){finished=false;openedAt=Date.now();result.hidden=true;result.textContent="";$("openTest").hidden=true;workspace.hidden=false;d.body.classList.add("testing");showPalette(false);start.disabled=true;$("sessionLabel").textContent=programme.options[programme.selectedIndex].text+", "+lastScoring.label;delete root.dataset.run;paintQuestion();startTimer();window.scrollTo(0,0);d.fonts&&d.fonts.ready.then(fit)}
function closeWorkspace(){clock();clearInterval(timerId);timerId=null;cancelAnimationFrame(frame);if(openedAt)spent+=Math.round((Date.now()-openedAt)/1000);openedAt=0;closeSheet();showPalette(false);workspace.hidden=true;start.disabled=false;d.body.classList.remove("testing");delete root.dataset.world;address("")}
function begin(questions){
  var list=questions||matching();if(!list.length){delete root.dataset.run;setStatus("No questions match these filters. Clear one or more filters and try again.","error");return}
  active=shuffled(list).slice(0,questions?list.length:Math.min(list.length,wanted()));answers=active.map(function(){return null});reviewed=active.map(function(){return false});checked=active.map(function(){return false});cursor=0;spent=0;running=settings();mode=running.mode;minutes=running.minutes;secondsLeft=minutes*60;lastScoring=scoreConfig();
  setStatus("Practice session started. You may skip, revisit, or mark any question for review.","");openWorkspace();address("?continue=1")
}
function shuffled(list){var out=list.slice();for(var i=out.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),swap=out[i];out[i]=out[j];out[j]=swap}return out}
function goOn(){var run=openRun();if(!run){delete root.dataset.run;storage.drop(RUN);showOpen();address("");setStatus("There is no open test on this device. Choose your settings and start one.","");return}
  restoreSettings(run.setup);running=settings();mode=running.mode;active=run.list;answers=run.answers;reviewed=run.reviewed;checked=run.checked.map(function(v,i){return v&&answers[i]!==null});cursor=run.cursor;spent=run.spent;minutes=running.minutes;secondsLeft=minutes?Math.min(minutes*60,Math.max(1,run.left)):0;lastScoring=scoreConfig();
  var given={};active.forEach(function(q,i){if(answers[i]!==null)given[q.id]=answers[i]});form.dispatchEvent(new CustomEvent("qsa:restored",{detail:given}));openWorkspace();address("?continue=1")}
function leave(){if(finished)return;save();closeWorkspace();finished=true;showOpen();setStatus("Your test stays open on this device. The clock is stopped until you continue.","success");window.scrollTo(0,0);$("continueTest").focus({preventScroll:true})}

/* ---------- the end ---------- */
function saveAttempt(attempt){var key="qsa-study-attempts-v1",saved=storage.get(key,[]);if(!Array.isArray(saved))saved=[];saved.push(attempt);return storage.set(key,saved.slice(-200))}
function renderHistory(){var host=$("practiceHistory"),saved=storage.get("qsa-study-attempts-v1",[]);host.textContent="";saved=(Array.isArray(saved)?saved:[]).filter(function(item){return item&&typeof item==="object"&&isFinite(item.score)&&isFinite(item.total)});if(!saved.length){host.appendChild(el("p","qsa-empty","No completed practice sessions are saved in this browser yet."));return}
  saved.slice(-5).reverse().forEach(function(item){var row=el("article","history-row"),title=el("strong","",pathName(item.programme)+(item.subject?", "+item.subject:"")),whole=Number.isInteger(item.correct)&&Number.isInteger(item.incorrect)&&Number.isInteger(item.unanswered);var breakdown=whole?", "+item.correct+" correct, "+item.incorrect+" incorrect, "+item.unanswered+" unanswered":"";row.append(title,el("span","","Score "+item.score+" / "+item.total+breakdown+(when(item.completedAt)?", "+when(item.completedAt):"")));host.appendChild(row)})}
function finish(fromTimer){if(finished||!active.length)return;var blank=answers.filter(function(value){return value===null}).length;if(!fromTimer&&blank){$("submitDialogMessage").textContent=blank+" question"+(blank===1?" is":"s are")+" unanswered. They will receive zero marks. Submit your answers?";dialog.showModal();return}complete()}
function complete(){
  if(finished)return;if(dialog.open)dialog.close("submit");closeWorkspace();finished=true;storage.drop(RUN);remember(active,answers);
  var correct=0,incorrect=0,earned=0;active.forEach(function(q,index){if(answers[index]===null)return;if(answers[index]===q.answer){correct+=1;earned+=lastScoring.positive}else{incorrect+=1;earned-=lastScoring.negative}});
  var unanswered=active.length-correct-incorrect,total=active.length*lastScoring.positive;
  var attempt={id:"practice-"+Date.now(),programme:running.programme,subject:running.subject==="all"?"Mixed":running.subject,score:earned,total:total,percent:total?Math.round(earned/total*100):0,correct:correct,incorrect:incorrect,unanswered:unanswered,questionCount:active.length,completedAt:new Date().toISOString(),durationSeconds:Math.max(1,spent),scoring:lastScoring.label};
  var saved=saveAttempt(attempt),head=el("div","result-head pane"),bar=el("div","result-bar"),note=el("p","qsa-status",saved?"This attempt was saved in this browser on this device.":"The score is shown, but browser storage failed; this attempt was not saved.");
  note.dataset.state=saved?"success":"error";bar.setAttribute("aria-hidden","true");[["ok",correct],["no",incorrect],["",unanswered]].forEach(function(part){if(!part[1])return;var piece=el("i",part[0]);piece.style.flexGrow=part[1];bar.appendChild(piece)});
  head.append(el("h2","","Practice result: "+earned+" / "+total+" marks"),bar,el("p","",correct+" correct, "+incorrect+" incorrect, "+unanswered+" unanswered. Accuracy: "+(correct+incorrect?Math.round(correct/(correct+incorrect)*100):0)+"% of answered questions. This is practice feedback, not an academy examination result."),note);
  var actions=el("div","qsa-actions"),retry=el("button","qsa-button primary","Retry incorrect questions"),another=el("button","qsa-button","Build another session"),home=el("a","btn-link","Study home");retry.type=another.type="button";home.href="app.html";retry.disabled=incorrect===0;
  var wrong=active.filter(function(q,index){return answers[index]!==null&&answers[index]!==q.answer});retry.addEventListener("click",function(){begin(wrong)});another.addEventListener("click",function(){result.hidden=true;setStatus("Adjust filters or start another session.","");bringUp(d.querySelector(".practice-setup"));start.focus({preventScroll:true})});actions.append(retry,another,home);head.appendChild(actions);
  var list=el("ol","result-explanations");active.forEach(function(q,index){var own=answers[index],ok=own===q.answer,item=el("li",own===null?"blank":ok?"ok":"no"),text=el("p","asked");item.appendChild(el("strong","",(own===null?"Not answered":ok?"Correct":"Not correct")+", "+q.subject+", "+q.topic));fillQuestion(text,q.question);item.appendChild(text);if(own!==null&&!ok)item.appendChild(el("p","own","Your answer: "+q.options[own]));item.append(el("p","","Correct answer: "+q.options[q.answer].replace(/[.।]$/,"")+". "+q.explanation),el("small","",details(q)));if(q.subject==="Bengali")text.lang="bn";list.appendChild(item)});
  result.textContent="";result.append(head,el("h2","small-title","Every question, with the reason"),el("p","qsa-muted","These are practice questions, not official or previous-year questions."),list);result.hidden=false;setStatus("Practice complete. Your result uses the scoring you chose.","success");renderHistory();showOpen();window.scrollTo(0,0);bringUp(result)
}

/* ---------- buttons and keys ---------- */
programme.addEventListener("change",function(){choicesForSubject();updateCount();setProgrammeMessage()});subject.addEventListener("change",function(){updateTopics();showCount()});profile.addEventListener("change",updateScoringNote);[topic,difficulty,bookmarksOnly].forEach(function(control){control.addEventListener("change",showCount)});count.addEventListener("change",function(){picked=count.value});
start.addEventListener("click",function(){begin()});form.addEventListener("submit",function(e){e.preventDefault();check()});$("checkAnswer").addEventListener("click",check);$("nextQuestion").addEventListener("click",next);$("previousQuestion").addEventListener("click",function(){if(cursor>0){cursor-=1;paintQuestion();window.scrollTo(0,0)}});
$("reviewQuestion").addEventListener("click",function(){reviewed[cursor]=!reviewed[cursor];this.setAttribute("aria-pressed",String(reviewed[cursor]));this.textContent=reviewed[cursor]?"★ Marked for review":"Mark for review";renderPalette();save()});
$("bookmarkQuestion").addEventListener("click",function(){var list=bookmarked(),id=active[cursor].id,had=list.includes(id);list=had?list.filter(function(value){return value!==id}):list.concat(id);if(storage.set("qsa-bookmarked-questions-v1",list)){this.setAttribute("aria-pressed",String(!had));this.setAttribute("aria-label",had?"Save question":"Remove from saved questions");setStatus("Saved question list updated on this device.","success")}else setStatus("Browser storage failed; the bookmark was not saved.","error")});
submit.addEventListener("click",function(){showPalette(false);finish(false)});$("confirmSubmit").addEventListener("click",function(event){event.preventDefault();dialog.close("submit");complete()});$("cancelSubmit").addEventListener("click",function(event){event.preventDefault();dialog.close("cancel")});
$("openPalette").addEventListener("click",function(){showPalette(card.hidden)});$("closePalette").addEventListener("click",function(){showPalette(false);$("openPalette").focus()});$("leaveTest").addEventListener("click",leave);$("continueTest").addEventListener("click",goOn);
$("dropTest").addEventListener("click",function(){storage.drop(RUN);showOpen();setStatus("The open test was discarded.","");start.focus({preventScroll:true})});
d.addEventListener("keydown",function(e){if(finished||dialog.open||e.ctrlKey||e.metaKey||e.altKey)return;if(e.key==="Escape"&&!card.hidden){showPalette(false);$("openPalette").focus();return}if(!card.hidden||checked[cursor])return;var at="1234".indexOf(e.key);if(at<0)at="abcd".indexOf(e.key.toLowerCase());if(at<0||e.key.length!==1)return;var input=form.querySelectorAll(".qsa-option input")[at];if(input){input.focus({preventScroll:true});input.click()}});
window.addEventListener("pagehide",save);d.addEventListener("visibilitychange",function(){if(d.hidden)save()});window.addEventListener("resize",function(){if(!finished){fit();if(checked[cursor])stage.style.paddingBottom=sheet.offsetHeight+22+"px"}});

/* ---------- first look ---------- */
renderHistory();var params=new URLSearchParams(location.search),asked=params.get("programme");if(asked&&Object.prototype.hasOwnProperty.call(allowed,asked))programme.value=asked;choicesForSubject();if(params.get("subject"))put(subject,params.get("subject"));updateTopics();if(params.get("topic"))put(topic,params.get("topic"));updateScoringNote();updateCount();setProgrammeMessage();
/* The other scripts of this page must be ready first: they add the hint and the list of mistakes. */
function open(){if(params.get("continue")==="1")goOn();else if(params.get("start")==="1")begin();else showOpen()}
if(d.readyState==="complete")open();else d.addEventListener("DOMContentLoaded",open,{once:true});
})();
