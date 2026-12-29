/* The study app's home page and the subject pages.
   Everything shown here is the student's own saved work on this device. Nothing is invented and nothing is sent. */
(function(){"use strict";
var d=document,root=d.documentElement,$=function(id){return d.getElementById(id)},bank=Array.isArray(window.QSA_PRACTICE_BANK)?window.QSA_PRACTICE_BANK:[],subject=root.dataset.world||"";
var GOALS={wb:{name:"WB Board",programme:"wb",subjects:["Physics","Chemistry","Mathematics","Biology","English","Bengali"]},jee:{name:"JEE",programme:"jee-main",subjects:["Physics","Chemistry","Mathematics"]},neet:{name:"NEET",programme:"neet",subjects:["Physics","Chemistry","Biology"]}};
function goal(){return GOALS[root.dataset.goal]||null}
function read(key){try{var v=JSON.parse(localStorage.getItem(key));return v&&typeof v==="object"?v:{}}catch(e){return{}}}
function write(key,value){try{localStorage.setItem(key,value);return true}catch(e){return false}}
function test(more){var g=goal(),p={programme:g&&(!subject||g.subjects.indexOf(subject)>-1)?g.programme:"general"};if(subject)p.subject=subject;Object.keys(more||{}).forEach(function(k){p[k]=more[k]});p.start="1";return"practice-test.html?"+new URLSearchParams(p)}

/* Continue: a test that is still open, then the topic opened last, then a first short test. */
function goOn(){
  var card=$("goOn"),run=read("qsa-running-test-v1"),last=read("qsa-learning-progress-v1").last||{},bar=card.querySelector(".bar"),title="Start with a short test",text=subject?"Ten "+subject+" questions, with an explanation for each":"Ten questions, with an explanation for each",href=test(),part=0,g=goal();
  var open=Array.isArray(run.ids)&&run.ids.length>0&&Array.isArray(run.answers)&&(!subject||run.subject===subject);
  if(open){title="Continue";text=String(run.topic||run.subject||"Practice").slice(0,60)+", question "+(Math.min(Number(run.cursor)||0,run.ids.length-1)+1)+" of "+run.ids.length;href="practice-test.html?continue=1";part=run.answers.filter(function(a){return Number.isInteger(a)}).length/run.ids.length}
  else if(typeof last.topic==="string"&&typeof last.subject==="string"&&(subject?last.subject===subject:!g||g.subjects.indexOf(last.subject)>-1)){title="Practise again";text=last.topic.slice(0,60)+(subject?"":", "+last.subject.slice(0,20));href=test({subject:last.subject,topic:last.topic})}
  card.href=href;card.querySelector("strong").textContent=title;card.querySelector("small").textContent=text;bar.hidden=!open;bar.firstChild.style.width=part*100+"%";card.classList.add("ready");
}

/* ---------- home ---------- */
if($("goalPick")){
  var pick=$("goalPick"),change=$("goalChange"),KEY="qsa-study-studio-v2";
  var pad=function(n){return String(n).padStart(2,"0")},now=new Date(),today=now.getFullYear()+"-"+pad(now.getMonth()+1)+"-"+pad(now.getDate());
  var paintGoal=function(){var g=root.dataset.goal||"";change.hidden=!g;pick.querySelectorAll("button").forEach(function(b){b.setAttribute("aria-pressed",String(b.dataset.goalIs===g))});goOn()};
  var show=function(open){pick.classList.toggle("open",open);change.setAttribute("aria-expanded",String(open));change.textContent=open?"Close":"Change"};
  change.addEventListener("click",function(){show(!pick.classList.contains("open"));if(pick.classList.contains("open"))pick.querySelector("button").focus()});
  pick.addEventListener("click",function(e){var b=e.target.closest("[data-goal-is]");if(!b)return;root.dataset.goal=b.dataset.goalIs;write("qsa-app-goal-v1",b.dataset.goalIs);show(false);paintGoal();change.focus()});
  paintGoal();
  /* Today: what the student planned in Study Studio for today, and what is still open from before. */
  var plan=function(){
    var state=read(KEY),tasks=(Array.isArray(state.tasks)?state.tasks:[]).filter(function(t){return t&&typeof t.title==="string"&&typeof t.date==="string"&&(t.date===today||(t.date<today&&!t.done))}).sort(function(a,b){return a.date<b.date?1:-1}).slice(0,6),list=$("dayList");list.textContent="";
    tasks.forEach(function(t){var li=d.createElement("li"),label=d.createElement("label"),box=d.createElement("input"),text=d.createElement("span"),note=d.createElement("small");box.type="checkbox";box.checked=!!t.done;text.textContent=t.title.slice(0,120);
      var say=function(){note.textContent=box.checked?"Done":t.date<today?"Since "+new Date(t.date+"T12:00").toLocaleDateString("en-IN",{day:"numeric",month:"short"}):String(t.subject||"").slice(0,30)};say();
      box.addEventListener("change",function(){var fresh=read(KEY),same=(Array.isArray(fresh.tasks)?fresh.tasks:[]).filter(function(x){return x&&x.id===t.id})[0];if(same)same.done=box.checked;var saved=same&&write(KEY,JSON.stringify(fresh));$("dayStatus").textContent=saved?"":"This change could not be saved in your browser.";say()});
      label.append(box,text,note);li.appendChild(label);list.appendChild(li)});
    var goalMinutes=Number(state.goalMinutes)||0;
    if(goalMinutes>0){var sec=(Array.isArray(state.focusSessions)?state.focusSessions:[]).reduce(function(n,s){return n+(s&&s.date===today?Number(s.seconds)||0:0)},0),li=d.createElement("li"),a=d.createElement("a"),s=d.createElement("span"),m=d.createElement("small");a.href="study-studio.html#focus";s.textContent="Focus time";m.textContent=Math.floor(sec/60)+" of "+goalMinutes+" min";a.append(s,m);li.appendChild(a);list.appendChild(li)}
    $("dayEmpty").hidden=tasks.length>0;
  };
  plan();addEventListener("storage",function(){plan();goOn()});addEventListener("pageshow",function(e){if(e.persisted){plan();goOn()}});
}

/* ---------- a subject ---------- */
if($("subjectPage")){
  if(!subject)d.title="Subjects | QSA study app";
  else{
    $("subjectPage").hidden=false;d.title=subject+" | QSA study app";
    var paint=function(){
      var done=read("qsa-question-progress-v1"),topics=[],by={},started=0,g=goal(),list=$("topics");list.textContent="";
      bank.forEach(function(q){if(q.subject!==subject)return;var t=q.topic||"More questions";if(!by[t]){by[t]=[];topics.push(t)}by[t].push(q.id)});
      topics.forEach(function(t){
        var n=by[t].filter(function(id){return done[id]===0||done[id]===1}).length,li=d.createElement("li"),a=d.createElement("a"),name=d.createElement("span"),count=d.createElement("small"),bar=d.createElement("i"),fill=d.createElement("i");if(n)started++;
        if(subject==="Bengali")name.lang="bn";name.textContent=t;count.textContent=n+" of "+by[t].length;bar.className="bar";fill.style.width=n/by[t].length*100+"%";bar.appendChild(fill);a.href=test({topic:t});a.append(name,count,bar);li.appendChild(a);list.appendChild(li)});
      $("subjectLine").textContent=(g&&g.subjects.indexOf(subject)>-1?g.name+", ":"")+(started?started+" of "+topics.length+" topics started":topics.length+" topics to practise");
      $("topicsNote").textContent="These are the topics in the academy’s own practice bank. They do not cover the whole syllabus yet.";
      goOn();
    };
    paint();$("toPractice").href=test();$("toDoubts").href="quantum-ai.html?subject="+subject;$("toNotes").href="study-studio.html?subject="+subject+"#notes";
    addEventListener("pageshow",function(e){if(e.persisted)paint()});
  }
}
})();
