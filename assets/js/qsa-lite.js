/* The way into the app: one block, <div data-get-app>, that shows the right button for this device first.
   Links come from assets/js/qsa-config.js. No link: "Install web app" where the browser can do it, install steps where it can't. */
(function(){"use strict";
var d=document,C=window.QSA_CONFIG||{},all=function(s){return Array.prototype.slice.call(d.querySelectorAll(s))},ok=function(u){return /^https?:\/\//.test(u||"")};
var ua=navigator.userAgent||"",ios=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1),device=ios?"ios":/Android/i.test(ua)?"android":/Windows/i.test(ua)?"windows":/Macintosh|Mac OS X/.test(ua)?"mac":"other";
var installed=matchMedia("(display-mode: standalone)").matches||navigator.standalone===true,ev=null;
var STORE={play:["Get it on Google Play",C.playStoreUrl,"fa-brands fa-google-play","android"],apk:["Download APK for Android",C.apkUrl,"fa-brands fa-android","android"],windows:["Download for Windows",C.windowsUrl,"fa-brands fa-windows","windows"],mac:["Download for Mac",C.macUrl,"fa-brands fa-apple","mac"]};
var STEPS={ios:["How to install on iPhone","#iphone"],android:["How to install on Android","#android"],windows:["How to install on a computer","#computer"],mac:["How to install on a computer","#computer"],other:["How to install","#install"]};
function button(tag,cls,icon,text){var b=d.createElement(tag);b.className=cls;b.innerHTML='<i class="'+icon+'" aria-hidden="true"></i>';b.appendChild(d.createTextNode(text));return b}
/* On the page "Get the app" the first way is the large card. */
function card(tag,text){var b=d.createElement(tag);b.className="go pane";b.innerHTML='<span class="go-text"><strong></strong><small></small></span><span class="play" aria-hidden="true"><svg class="ic" viewBox="0 0 24 24"><path d="M12 4v11M7 10.500l5 5 5-5M5 20h14"/></svg></span>';b.querySelector("strong").textContent=text;b.querySelector("small").textContent=tag==="button"?"It opens like any other app on this device":"Three short steps in your browser";return b}
function ask(){if(!ev)return;var e=ev;ev=null;e.prompt();e.userChoice.then(function(){paint()})}
function paint(){
  all("[data-get-app]").forEach(function(box){
    box.textContent="";var row=d.createElement("div");row.className="get-app-row";box.appendChild(row);
    if(installed){var open;if(box.hasAttribute("data-card")){open=card("a","Open the study app");open.querySelector("small").textContent="You are using the installed app";open.querySelector("path").setAttribute("d","M8 5l11 7-11 7z")}else open=button("a","btn btn-primary","fa-solid fa-mobile-screen","Open the study app");open.href="app.html";row.appendChild(open);return}
    var keys=Object.keys(STORE).filter(function(k){return ok(STORE[k][1])}),mine=keys.filter(function(k){return STORE[k][3]===device}),rest=keys.filter(function(k){return STORE[k][3]!==device}),first=true;
    function add(tag,icon,text,later){var b=first&&box.hasAttribute("data-card")?card(tag,text):button(tag,first?"btn btn-primary":later||"btn",icon,text);first=false;row.appendChild(b);return b}
    mine.forEach(function(k){var a=add("a",STORE[k][2],STORE[k][0]);a.href=STORE[k][1];if(a.lastChild.className==="play")a.querySelector("small").textContent="From the academy's own link"});
    if(ev){var b=add("button","fa-solid fa-download","Install web app");b.type="button";b.addEventListener("click",ask)}
    var here=/download-app(\.html)?$/.test(location.pathname),s=add("a","fa-solid "+(device==="ios"||device==="android"?"fa-mobile-screen":"fa-desktop"),STEPS[device][0],"btn-link");s.href=(here?"":"download-app.html")+STEPS[device][1];
    if(rest.length){var also=d.createElement("p");also.className="get-app-note";also.append("Also for ");rest.forEach(function(k,i){var a=d.createElement("a");a.href=STORE[k][1];a.textContent={play:"Android",apk:"Android (APK)",windows:"Windows",mac:"Mac"}[k];also.append(i?", ":"",a)});box.appendChild(also)}
  });
  all("[data-no-apk]").forEach(function(n){n.hidden=ok(C.apkUrl)||ok(C.playStoreUrl)});
}
window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();ev=e;paint()});
window.addEventListener("appinstalled",function(){ev=null;installed=true;paint();keep()});
paint();
var wall=d.getElementById("wall");
if(wall&&C.wall&&C.wall.length){wall.textContent="";var wallBox=wall.closest(".wall-box");if(wallBox)wallBox.hidden=false;C.wall.forEach(function(s,i){var li=d.createElement("li");li.className="tile";[["b",s.rank||i+1],["span",s.name],["small",s.exam],["strong",s.score]].forEach(function(p){var e=d.createElement(p[0]);e.textContent=p[1]==null?"":p[1];li.appendChild(e)});wall.appendChild(li)})}
/* The installed app looks after itself: it asks the phone not to clear the student's saved work when space runs low,
   and it stores the pictures of the study pages, so they are there on a day without internet. Not with data saver or a very slow line. */
function keep(){
  var disk=navigator.storage,net=navigator.connection||{};if(!("serviceWorker" in navigator))return;
  if(disk&&disk.persist)disk.persisted().then(function(yes){if(!yes)return disk.persist()}).catch(function(){});
  if(net.saveData||/2g$/.test(net.effectiveType||""))return;
  navigator.serviceWorker.ready.then(function(r){setTimeout(function(){if(r.active)r.active.postMessage({qsa:"pictures",light:d.documentElement.dataset.theme==="light",width:innerWidth})},2500)});
}
if(installed)window.addEventListener("load",keep);
if("serviceWorker" in navigator&&location.protocol!=="file:")window.addEventListener("load",function(){function go(){navigator.serviceWorker.register("/service-worker.js").catch(function(){})}if(d.documentElement.dataset.intro)d.addEventListener("qsa:open",go,{once:true});else go()});
})();
