/* Homepage: the walk into the academy, which plays once, the film before it on the first visit, and the five study paths. */
(function(){"use strict";
var d=document,root=d.documentElement,walk=d.getElementById("home"),stage=walk&&walk.querySelector(".stage");if(!stage)return;
var all=function(s,n){return Array.prototype.slice.call((n||d).querySelectorAll(s))},calm=matchMedia("(prefers-reduced-motion: reduce)"),tall=matchMedia("(max-aspect-ratio: 4/5)"),net=navigator.connection||{};
function clamp(v,a,b){a=a===undefined?0:a;b=b===undefined?1:b;return Math.min(b,Math.max(a,v))}
function ease(t){return t*t*(3-2*t)}

/* ---------- the walk ----------
   One step of the walk is a number q from 0 to 1. The opening in this room (door, board, prism, window) grows until it fills the screen,
   and the next room is seen through it. The far room grows more slowly than the frame around it: that is what makes it look deep. */
var rooms=all(".room",stage),pics=rooms.map(function(r){return r.querySelector("picture img")}),says=all(".say",stage),links=all(".route a",stage),line=stage.querySelector(".route"),shade=stage.querySelector(".shade"),last=rooms.length-1;
var numbers=function(t){return(t||"").trim().split(/\s+/).filter(Boolean).map(Number)};
var info=rooms.map(function(r){var a=r.dataset;return{wide:numbers(a.wide),tall:numbers(a.tall),focus:+a.focus||.5,shape:a.shape||"pane",keep:numbers(a.keep),x:.5,y:.5}});
function load(i){var r=rooms[i];if(!r||r.dataset.done)return;r.dataset.done=1;var s=r.querySelector("source[data-srcset]"),m=pics[i];if(s)s.srcset=s.dataset.srcset;if(m.dataset.src)m.src=m.dataset.src}
/* A narrow window shows only part of a wide picture: focus is the part that must stay in view (sign, board, prism, window, phone).
   A short phone cuts the tall picture above and below: data-keep=".2 150" lets the thing that begins at .2 of the picture stand 150 pixels under the top.
   On a phone that lies on its side the sign of the entrance stays under the menu bar. */
function frame(){var W=stage.clientWidth,H=stage.clientHeight,w=1920*Math.max(W/1920,H/1080);info.forEach(function(s,i){s.x=!tall.matches&&W<.8*w?clamp((W/2-s.focus*w)/(W-w)):.5;var h=tall.matches?Math.max(W*1864/860,H):Math.max(W*9/16,H),k=s.keep,cut=h-H;s.y=cut<1||!k.length?.5:tall.matches?clamp(k[0]*h-k[1],0,cut)/cut:H<520&&!i?0:.5;pics[i].style.objectPosition=s.x*100+"% "+s.y*100+"%"})}
var seen=0,spin=0,at=-1,dots=[],started=false,gone=root.dataset.walk==="done";
function measure(){frame();dots=links.map(function(a){return a.parentElement.offsetLeft});line.style.setProperty("--len",dots[last]+7+"px");place(seen)}
function step(i,q){
  var W=stage.clientWidth,H=stage.clientHeight,A=rooms[i],B=rooms[i+1],s=info[i],ia=pics[i],ib=pics[i+1];
  rooms.forEach(function(r,n){r.classList.toggle("on",n===i||(n===i+1&&q>.1))});A.style.zIndex=1;A.style.clipPath="none";A.style.opacity=1;
  if(!B||q<=.1){ia.style.transform="none";return}
  var ready=ib.complete&&ib.naturalWidth>0;B.style.zIndex=2;
  if(calm.matches){ia.style.transform=ib.style.transform="none";B.style.clipPath="none";B.style.opacity=ready?ease(clamp((q-.35)/.3)):0;return}
  var k=ease(clamp((q-.1)/.8)),w=tall.matches?860:1920,h=tall.matches?1864:1080,z=Math.max(W/w,H/h),o=tall.matches?s.tall:s.wide,X=(W-w*z)*s.x,Y=(H-h*z)*s.y,glass=s.shape==="glass",arch=s.shape==="arch";
  var corners=(glass?[[o[0],o[1]],[o[2],o[3]],[o[4],o[5]],[o[6],o[7]]]:[[o[0],o[1]],[o[2],o[1]],[o[2],o[3]],[o[0],o[3]]]).map(function(c){return[X+c[0]*w*z,Y+c[1]*h*z]});
  var xs=corners.map(function(c){return c[0]}),ys=corners.map(function(c){return c[1]}),l=Math.min.apply(0,xs),r=Math.max.apply(0,xs),t=Math.min.apply(0,ys),b=Math.max.apply(0,ys),dw=r-l,dh=b-t,cx=(l+r)/2,cy=(t+b)/2;
  var full=Math.max(W/dw,H/dh)*1.06,zoom=Math.pow(full,k),ox=(W/2-full*cx)/(1-full),oy=(H/2-full*cy)/(1-full);
  ia.style.transform="translate("+ox*(1-zoom)+"px,"+oy*(1-zoom)+"px) scale("+zoom+")";
  var mx=ox+zoom*(cx-ox),my=oy+zoom*(cy-oy),hw=dw*zoom/2,hh=dh*zoom/2,L=mx-hw,T=my-hh,R=mx+hw,D=my+hh,rad=arch?Math.min(hw,hh*2)*(1-ease(clamp((k-.55)/.45))):6*(1-k),wide=ease(clamp((k-.45)/.55)),edge=[[-9,-9],[W+9,-9],[W+9,H+9],[-9,H+9]];
  B.style.clipPath=k>=1?"none":glass?"polygon("+corners.map(function(c,n){return[0,1].map(function(a){var v=(a?oy:ox)+zoom*(c[a]-(a?oy:ox));return v+(edge[n][a]-v)*wide+"px"}).join(" ")}).join(",")+")":"inset("+T+"px "+(W-R)+"px "+(H-D)+"px "+L+"px round "+rad+"px "+rad+"px "+(arch?0:rad)+"px "+(arch?0:rad)+"px)";
  B.style.opacity=ready?ease(clamp(k/(glass?.5:.28))):0;
  /* the next room, sized so that it always fills what the opening shows */
  var vl=Math.max(L,0),vt=Math.max(T,0),vr=Math.min(R,W),vb=Math.min(D,H),a0=Math.min(.9,Math.max(dw/W,dh/H)*1.25),u=1-Math.pow(1-k,2.2),size=Math.min(1,Math.max(a0+(1-a0)*u,(vr-vl)/W,(vb-vt)/H));
  var gx=clamp(W/2+(cx-W/2)*(1-u),vr-W*size/2,vl+W*size/2),gy=clamp(H/2+(cy-H/2)*(1-u),vb-H*size/2,vt+H*size/2);
  ib.style.transform=k>=1?"none":"translate("+(gx-W*size/2)+"px,"+(gy-H*size/2)+"px) scale("+size+")";
}
function place(p){
  var i=Math.min(Math.floor(p),last),q=p-i,n=Math.round(p);step(i,q);
  if(n!==at){at=n;links.forEach(function(a,k){if(k===n)a.setAttribute("aria-current","step");else a.removeAttribute("aria-current")});d.body.classList.toggle("at-door",(n===0||n===last)&&!d.body.classList.contains("past-room"));load(n);if(!root.dataset.intro&&(!net.saveData||started))load(n+1);started=true}
  says.forEach(function(s,k){s.classList.toggle("on",Math.abs(p-k)<.13)});
  shade.style.opacity=1-.8*ease(clamp(Math.min(q,1-q)/.22));
  var e=Math.min(i,last-1);line.style.setProperty("--walked",dots[last]?(dots[e]+(dots[e+1]-dots[e])*(p-e))/dots[last]:0);
}
/* follow the page softly, so that a mouse wheel does not make the picture jump; stops by itself */
function want(){return gone?last:clamp((scrollY-walk.offsetTop)/(walk.offsetHeight-innerHeight))*last}
function run(){var w=want(),gap=w-seen;seen=calm.matches||Math.abs(gap)<.0006?w:seen+gap*.2;place(seen);spin=seen===w?0:requestAnimationFrame(run)}
function wake(){if(!spin&&!gone)spin=requestAnimationFrame(run)}
addEventListener("scroll",wake,{passive:true});addEventListener("resize",measure);tall.addEventListener("change",measure);if(d.fonts)d.fonts.ready.then(measure);
pics.forEach(function(m){m.addEventListener("load",function(){place(seen)})});d.addEventListener("qsa:pastroom",function(){at=-1;place(seen)});d.addEventListener("qsa:open",function(){at=-1;measure()});seen=want();measure();
links.forEach(function(a,i){a.addEventListener("click",function(e){e.preventDefault();load(i);scrollTo({top:walk.offsetTop+(walk.offsetHeight-innerHeight)*i/last,behavior:calm.matches?"auto":"smooth"})})});
all(".header .logo").forEach(function(a){a.addEventListener("click",function(e){if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();history.replaceState(null,"",location.pathname);scrollTo({top:0,behavior:scrollY>walk.offsetHeight||calm.matches?"auto":"smooth"})})});

/* ---------- the walk plays once ----------
   Skip, or scrolling through all of it, leaves only the last scene: the desk with the phone. This device remembers it (qsa-walk).
   from = the earliest place of the walk this visitor has stood in. A link that jumps past the walk does not count as walking through it. */
var next=d.getElementById("results"),from=location.hash?9:want(),touching=false,rest=0;
function onlyLast(){gone=true;root.dataset.walk="done";cancelAnimationFrame(spin);spin=0;clearTimeout(rest);seen=last;at=-1;measure();var h=says[last].querySelector("h2");h.setAttribute("role","heading");h.setAttribute("aria-level","1")}
/* The page above the reader gets shorter: the scroll position follows in the same step, so nothing on the screen moves. */
function finish(skipped){
  if(gone)return;try{localStorage.setItem("qsa-walk","done")}catch(e){}
  var y=next.getBoundingClientRect().top;root.style.overflowAnchor="none";onlyLast();
  if(skipped){next.scrollIntoView();next.tabIndex=-1;next.focus({preventScroll:true})}else scrollTo(0,scrollY+next.getBoundingClientRect().top-y);
  requestAnimationFrame(function(){requestAnimationFrame(function(){root.style.overflowAnchor=""})});
}
/* Never while a finger is on the screen or the page is still gliding: a phone would jump. */
function settle(){if(gone)return;clearTimeout(rest);if(walk.getBoundingClientRect().bottom>0)from=Math.min(from,want());else if(from<.5)rest=setTimeout(function(){var y=scrollY;requestAnimationFrame(function(){if(scrollY!==y)settle();else if(!touching&&from<.5)finish()})},200)}
if(gone)onlyLast();else{
  stage.querySelector(".past").addEventListener("click",function(e){if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();finish(true)});
  addEventListener("scroll",settle,{passive:true});addEventListener("hashchange",function(){from=9});
  d.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[href*='#']");if(a&&a.hash&&!walk.contains(a)&&a.pathname===location.pathname)from=9},true);
  ["touchstart","touchend","touchcancel"].forEach(function(n){addEventListener(n,function(e){touching=e.touches.length>0;if(!touching)settle()},{passive:true})});
}

/* ---------- the film opens the page, once ----------
   The gate in the head of the page decides (data-intro). The words are real text and follow the film's own clock: data-from and data-to are seconds.
   Another film needs: its six files (data-opening), its words and times, and its name in the gate.
   Nobody has to wait: if the film cannot start, or stands still for five seconds in all, the page opens. */
(function(){
  if(root.dataset.intro!=="wait")return;
  var box=d.getElementById("qsaIntro"),film=box&&box.querySelector(".intro-film");
  function done(){delete root.dataset.intro;if(box)box.remove();d.dispatchEvent(new Event("qsa:open"))}
  if(!film)return done();
  var name=box.dataset.opening,file=name+(matchMedia("(max-aspect-ratio: 1/1)").matches?"-phone":""),video=d.createElement("video"),end=box.querySelector(".intro-end"),mark=end.querySelector(".mark"),home=d.querySelector(".header .logo .mark"),timed=all("[data-from]",box);
  var page=all("body > :not(script)").filter(function(e){return e!==box&&!e.inert}),off=[],over=false,whole="",at=-1,last=performance.now(),still=0,beat,later,push=0,pushed=0,finger=null;
  try{localStorage.setItem("qsa-intro",name.split("/").pop())}catch(e){}
  if(getComputedStyle(box).visibility==="hidden")return done(); /* everything came too slowly, and the page is open already */
  function on(t,n,f){t.addEventListener(n,f,{passive:n!=="keydown"});off.push(function(){t.removeEventListener(n,f)})}
  /* landed = the film has ended: its logo flies to its place in the menu */
  function open(landed){
    if(over)return;over=true;clearInterval(beat);clearTimeout(later);off.forEach(function(f){f()});page.forEach(function(e){e.inert=false});
    if(landed&&home){var f=mark.getBoundingClientRect(),h=home.getBoundingClientRect();root.dataset.intro="land";mark.style.transform="translate("+(h.left-f.left)+"px,"+(h.top-f.top)+"px) scale("+h.width/f.width+")"}else root.dataset.intro="fade";
    setTimeout(function(){video.pause();video.textContent="";video.removeAttribute("src");video.load();if(whole)URL.revokeObjectURL(whole);done()},landed&&home?720:360);
  }
  function skip(){open(false)}
  function play(){if(d.hidden||over)return;var p=video.play();if(p)p.catch(function(e){if(e.name==="NotAllowedError")skip()})}
  /* Some hosts cannot send a film in pieces, and Safari refuses to play it then. The film is fetched in one piece and tried once more. */
  function again(){if(whole||over||video.currentTime>0)return skip();whole=" ";fetch(file+".mp4").then(function(r){if(!r.ok)throw r.status;return r.blob()}).then(function(b){whole=URL.createObjectURL(b);if(over)return;video.src=whole;play()}).catch(skip)}
  root.dataset.intro="film";page.forEach(function(e){e.inert=true});box.focus({preventScroll:true});
  video.muted=true;video.playsInline=true;video.setAttribute("muted","");video.setAttribute("playsinline","");video.preload="auto";video.tabIndex=-1;video.setAttribute("aria-hidden","true");video.disablePictureInPicture=video.disableRemotePlayback=true;
  [["webm",'video/webm; codecs="av01.0.05M.08"'],["mp4","video/mp4"]].forEach(function(t){var s=d.createElement("source");s.src=file+"."+t[0];s.type=t[1];video.appendChild(s)});
  video.lastChild.addEventListener("error",again);on(video,"error",again);on(video,"playing",function(){film.classList.add("on")});on(video,"ended",function(){later=setTimeout(function(){open(true)},900)});
  film.appendChild(video);play();
  beat=setInterval(function(){
    var t=video.currentTime,now=performance.now();if(t===at&&!d.hidden&&!video.ended)still+=now-last;at=t;last=now;if(still>5000)return skip();
    timed.forEach(function(e){var a=+e.dataset.from,b=+e.dataset.to||1e9;e.classList.toggle("on",t>=a&&t<b);e.classList.toggle("off",t>=b)});
    box.classList.toggle("words",!!box.querySelector(".intro-line.on"));box.classList.toggle("dark",t>=end.dataset.from-.25);
  },80);
  /* Skip: the button, a key that goes on, two turns of the wheel or a real swipe. A tap on the film does nothing. */
  on(box.querySelector(".intro-skip"),"click",skip);on(d,"visibilitychange",function(){if(d.hidden)video.pause();else{last=performance.now();play()}});
  on(window,"keydown",function(e){if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&/^(Escape|Enter| |ArrowDown|PageDown|End)$/.test(e.key)){e.preventDefault();skip()}});
  on(window,"wheel",function(e){var n=performance.now();if(e.ctrlKey)return;push=(n-pushed>500?0:push)+Math.abs(e.deltaY)*(e.deltaMode===1?40:e.deltaMode===2?innerHeight:1);pushed=n;if(push>150)skip()});
  on(window,"touchstart",function(e){finger=e.touches.length===1?e.touches[0].clientY:null});on(window,"touchmove",function(e){if(finger!==null&&e.touches.length===1&&Math.abs(e.touches[0].clientY-finger)>70)skip()});
})();

/* ---------- five study paths on one stage ---------- */
(function(){
  var box=d.querySelector(".paths");if(!box)return;
  var paths=all(".path",box),art=box.querySelector(".path-art"),img=art.querySelector("img"),src=art.querySelector("source"),bar=d.createElement("div"),now="wb",tabs;
  function light(){return root.dataset.theme==="light"?"light-":""}
  function file(set,wide){return"assets/images/study/"+light()+"set-"+set+(wide?"-wide":"")+".webp"}
  function url(set){return file(set,!matchMedia("(max-width: 860px)").matches)}
  function picture(set){
    now=set;var next=new Image();next.src=url(set);
    next.decode().catch(function(){}).then(function(){if(now!==set)return;
      var old=img.cloneNode();old.removeAttribute("loading");old.src=img.currentSrc||img.src;art.appendChild(old);src.srcset=file(set);img.src=file(set,true);
      requestAnimationFrame(function(){requestAnimationFrame(function(){old.classList.add("going");setTimeout(function(){old.remove()},480)})})});
  }
  if(light()){src.srcset=file("wb");img.src=file("wb",true)}
  d.addEventListener("qsa:themechange",function(){picture(now)});
  bar.className="path-tabs";bar.setAttribute("role","tablist");bar.setAttribute("aria-label","Choose what you are preparing for");
  function show(i,focus){tabs.forEach(function(b,k){var on=k===i;b.setAttribute("aria-selected",on);b.tabIndex=on?0:-1;paths[k].classList.toggle("on",on)});if(focus)tabs[i].focus();if(paths[i].dataset.set!==now)picture(paths[i].dataset.set)}
  tabs=paths.map(function(p,i){var b=d.createElement("button");b.type="button";b.id="path-tab-"+i;b.setAttribute("role","tab");b.textContent=p.querySelector("h3").textContent;p.id="path-"+i;b.setAttribute("aria-controls",p.id);p.setAttribute("role","tabpanel");p.setAttribute("aria-labelledby",b.id);
    b.addEventListener("click",function(){show(i)});b.addEventListener("pointerenter",function(){new Image().src=url(p.dataset.set)});
    b.addEventListener("keydown",function(e){var m={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];if(m){e.preventDefault();show((i+m+paths.length)%paths.length,true)}});bar.appendChild(b);return b});
  box.insertBefore(bar,box.querySelector(".path-list"));show(0);
})();
})();
