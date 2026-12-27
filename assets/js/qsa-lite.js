(function(){"use strict";
var C=window.QSA_CONFIG||{},all=function(s){return document.querySelectorAll(s)},ok=function(u){return /^https?:\/\//.test(u||"")};
function link(sel,url){all(sel).forEach(function(a){if(ok(url)){a.href=url;a.hidden=false}})}
link("[data-apk]",C.apkUrl);link("[data-play]",C.playStoreUrl);
all("[data-no-apk]").forEach(function(n){n.hidden=ok(C.apkUrl)});
var wall=document.getElementById("wall");
if(wall&&C.wall&&C.wall.length){wall.textContent="";C.wall.forEach(function(s,i){var li=document.createElement("li");li.className="tile";[["b",s.rank||i+1],["span",s.name],["small",s.exam],["strong",s.score]].forEach(function(p){var e=document.createElement(p[0]);e.textContent=p[1]==null?"":p[1];li.appendChild(e)});wall.appendChild(li)})}
var sp=document.getElementById("sponsors");
if(sp&&C.sponsors&&C.sponsors.length){var list=document.getElementById("sponsorList");C.sponsors.forEach(function(s){var a=document.createElement(ok(s.url)?"a":"span");if(ok(s.url))a.href=s.url;a.textContent=s.name;a.className="chip";list.appendChild(a)});sp.hidden=false}
var ev=null;
window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();ev=e;all("[data-install]").forEach(function(b){b.hidden=false})});
all("[data-install]").forEach(function(b){b.addEventListener("click",function(){if(!ev)return;ev.prompt();ev.userChoice.then(function(){ev=null;b.hidden=true})})});
if("serviceWorker" in navigator&&location.protocol!=="file:")window.addEventListener("load",function(){navigator.serviceWorker.register("/service-worker.js").catch(function(){})});
})();
