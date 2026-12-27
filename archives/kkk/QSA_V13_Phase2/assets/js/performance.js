(function(){
"use strict";
if(window.QSAStudyStats)window.QSAStudyStats.render();
var key="qsa-study-attempts-v1",empty=document.getElementById("progressEmpty"),data=document.getElementById("progressData"),status=document.getElementById("progressStatus");
if(!empty||!data)return;
var attempts;
try{attempts=JSON.parse(localStorage.getItem(key)||"[]");if(!Array.isArray(attempts))throw new Error("invalid")}catch(error){status.textContent="Saved practice history could not be read. No scores are shown.";status.dataset.state="error";return}
attempts=attempts.filter(function(a){return a&&typeof a.subject==="string"&&Number.isFinite(Number(a.percent))&&Number.isFinite(Number(a.completedAt?Date.parse(a.completedAt):NaN))}).sort(function(a,b){return Date.parse(b.completedAt)-Date.parse(a.completedAt)});
if(!attempts.length){empty.hidden=false;status.textContent="Progress is empty until you complete and save a practice test.";return}
data.hidden=false;document.getElementById("attemptCount").textContent=String(attempts.length);document.getElementById("averageScore").textContent=Math.round(attempts.reduce(function(s,a){return s+Number(a.percent)},0)/attempts.length)+"%";document.getElementById("bestScore").textContent=Math.max.apply(null,attempts.map(function(a){return Number(a.percent)}))+"%";document.getElementById("subjectCount").textContent=String(new Set(attempts.map(function(a){return a.subject})).size);var tbody=document.getElementById("attemptRows");attempts.slice(0,25).forEach(function(a){var tr=document.createElement("tr"),values=[new Date(a.completedAt).toLocaleString(),a.subject,Number(a.percent)+"%",Number(a.questionCount||0)+" questions"];values.forEach(function(value){var td=document.createElement("td");td.textContent=value;tr.appendChild(td)});tbody.appendChild(tr)});status.textContent="Showing "+attempts.length+" practice attempts saved in this browser.";status.dataset.state="success";
document.getElementById("clearProgress").addEventListener("click",function(){if(!window.confirm("Clear all practice results saved in this browser? This cannot be undone."))return;try{localStorage.removeItem(key);location.reload()}catch(error){status.textContent="Browser storage did not allow clearing the saved history.";status.dataset.state="error"}});
})();
