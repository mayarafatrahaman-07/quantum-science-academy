(function(){
"use strict";
var $=function(id){return document.getElementById(id)},bank=window.QSA_PRACTICE_BANK||[],programme=$("catalogProgramme"),subject=$("catalogSubject"),list=$("topicList"),status=$("catalogStatus"),progressNode=$("catalogProgress"),resume=$("resumePanel"),root=document.documentElement,chosen=false; // the page keeps its own colour until a subject is picked
var subjectsByPath={wb:["Physics","Chemistry","Mathematics","Biology","English","Bengali"],science:["Physics","Chemistry","Mathematics","Biology"],"jee-main":["Physics","Chemistry","Mathematics"],"jee-advanced":["Physics","Chemistry","Mathematics"],neet:["Physics","Chemistry","Biology"],foundation:[]};
var programmeInTest={science:"wb",foundation:"general"};
function read(key){try{var value=JSON.parse(localStorage.getItem(key)||"{}");return value&&typeof value==="object"?value:{}}catch(error){return{}}}
function readProgress(){return read("qsa-learning-progress-v1")}
function writeProgress(value){try{localStorage.setItem("qsa-learning-progress-v1",JSON.stringify(value));return true}catch(error){return false}}
function make(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e}
function practice(path,name,topic){return "practice-test.html?"+new URLSearchParams({programme:programmeInTest[path]||path,subject:name,topic:topic}).toString()}
function plural(n,word){return n+" "+word+(n===1?"":"s")}
function populateSubjects(){var names=subjectsByPath[programme.value]||[],before=subject.value;subject.textContent="";names.forEach(function(name){var option=make("option","",name);option.value=name;subject.appendChild(option)});if(names.indexOf(before)>-1)subject.value=before;render()}
function render(){
  var path=programme.value,selected=subject.value,questions=(subjectsByPath[path]||[]).indexOf(selected)>-1?bank.filter(function(q){return q.subject===selected}):[],topics=Array.from(new Set(questions.map(function(q){return q.topic||"More questions"}))),progress=readProgress(),answered=read("qsa-question-progress-v1"),completed=Array.isArray(progress.completed)?progress.completed:[];
  if(selected&&chosen)root.dataset.world=selected;list.textContent="";resume.textContent="";resume.hidden=true;status.dataset.state="";
  if(!questions.length){status.textContent="There are no practice questions for this programme yet. Ask the academy about study material.";list.appendChild(make("p","qsa-empty","Nothing is published here yet."));renderProgress(completed);return}
  var open=questions.filter(function(q){return q.reviewed===false}).length;
  status.textContent=plural(questions.length,"question")+" in "+plural(topics.length,"topic")+". "+(open?(open===questions.length?"None of them has":"Of these, "+open+" have not")+" been checked by a teacher yet"+(open<questions.length?", and "+(questions.length-open)+" come from the earlier website without a record of their source.":"."):"");
  topics.forEach(function(topic){
    var own=questions.filter(function(q){return(q.topic||"More questions")===topic}),done=own.filter(function(q){return answered[q.id]===0||answered[q.id]===1}).length,key=path+":"+selected+":"+topic,isDone=completed.includes(key);
    var card=make("article","topic-card"),title=make("h3","",topic),bar=make("i","bar"),fill=make("i"),actions=make("div","qsa-actions"),go=make("a","qsa-button primary","Practise this topic"),mark=make("button","qsa-button",isDone?"Mark to revisit":"Mark reviewed");
    if(selected==="Bengali")title.lang="bn";
    fill.style.width=done/own.length*100+"%";bar.appendChild(fill);
    go.href=practice(path,selected,topic);
    go.addEventListener("click",function(){var current=readProgress();current.last={programme:path,subject:selected,topic:topic,key:key,updatedAt:new Date().toISOString()};if(!writeProgress(current)){status.textContent="Practice will open, but your browser did not save where you stopped.";status.dataset.state="error"}});
    mark.type="button";
    mark.addEventListener("click",function(){var current=readProgress();current.completed=Array.isArray(current.completed)?current.completed:[];if(isDone)current.completed=current.completed.filter(function(item){return item!==key});else if(!current.completed.includes(key))current.completed.push(key);current.last={programme:path,subject:selected,topic:topic,key:key,updatedAt:new Date().toISOString()};if(!writeProgress(current)){status.textContent="Your browser does not allow saving. This change was not saved.";status.dataset.state="error";return}render()});
    actions.append(go,mark);
    card.append(make("span","qsa-pill",isDone?"Reviewed":"Not reviewed yet"),title,make("p","",done+" of "+plural(own.length,"question")+" answered"),bar,actions);
    list.appendChild(card);
  });
  renderProgress(completed);
}
function renderProgress(completed){
  progressNode.textContent="";progressNode.appendChild(make("p","qsa-muted","You have marked "+plural(completed.length,"topic")+" as reviewed on this device."));
  var saved=readProgress().last;if(!saved||typeof saved.programme!=="string"||typeof saved.subject!=="string"||typeof saved.topic!=="string")return;
  var link=make("a","qsa-button","Resume "+saved.topic.slice(0,60));link.href=practice(saved.programme,saved.subject,saved.topic);resume.appendChild(link);resume.hidden=false;
}
programme.addEventListener("change",populateSubjects);subject.addEventListener("change",function(){chosen=true;render()});
var params=new URLSearchParams(location.search),requested=params.get("programme"),wanted=params.get("subject");
if(requested&&Object.prototype.hasOwnProperty.call(subjectsByPath,requested))programme.value=requested;
populateSubjects();
if(wanted&&(subjectsByPath[programme.value]||[]).indexOf(wanted)>-1){subject.value=wanted;chosen=true;render()}
})();
