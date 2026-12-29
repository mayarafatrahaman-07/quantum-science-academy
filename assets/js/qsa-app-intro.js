/* The app opens like the website. The first start on a phone or computer plays the whole film of the homepage, every later start only its end:
   the logo, which flies to its place. Not when a page is opened from inside the website, and not with reduced motion.
   Stands in the head, before the first paint. With ?film in the address the whole film plays again. The words and times are those in index.html. */
(function(){
"use strict";
var d=document,root=d.documentElement,n=navigator.connection||{},seen,open,again=/[?&]film\b/.test(location.search),inside=false;
try{inside=!!d.referrer&&new URL(d.referrer).origin===location.origin}catch(e){}
try{seen=localStorage.getItem("qsa-app-intro");open=sessionStorage.getItem("qsa-app-open");sessionStorage.setItem("qsa-app-open","1")}catch(e){return}
if(!again&&open!=="cut"&&(open||inside)||matchMedia("(prefers-reduced-motion: reduce)").matches||/bot|crawl|spider|lighthouse/i.test(navigator.userAgent))return;
var whole=again||seen!=="universe"&&!n.saveData&&!(n.downlink<.7)&&!/(^|-)2g$/.test(n.effectiveType||"")&&navigator.onLine!==false;
/* A page may send the visitor on at once, for example to the login. The opening then starts again on that page. */
var cut=function(){try{sessionStorage.setItem("qsa-app-open","cut")}catch(e){}};addEventListener("pagehide",cut);
root.dataset.intro="wait";var rescue=setTimeout(function(){if(root.dataset.intro==="wait"){delete root.dataset.intro;removeEventListener("pagehide",cut)}},6000);
function start(){
  clearTimeout(rescue);if(root.dataset.intro!=="wait"||!d.body)return;
  var box=d.createElement("div");box.className="intro night";box.id="qsaIntro";box.tabIndex=-1;box.setAttribute("role","dialog");box.setAttribute("aria-modal","true");box.setAttribute("aria-label","Opening film");
  box.innerHTML="<div class=\"intro-film\"></div><p class=\"intro-line\" data-from=\".35\" data-to=\"2.15\"><b>The universe</b> <i>is one big question.</i></p><p class=\"intro-line\" data-from=\"3\" data-to=\"5.6\"><b>One planet</b> <i>full of curious minds.</i></p><p class=\"intro-line\" data-from=\"8.3\" data-to=\"10.7\"><b>One small town</b> <i>with big dreams.</i></p><p class=\"intro-line\" data-from=\"13.5\" data-to=\"15.5\"><b>Go deeper</b> <i>into the quantum world.</i></p><p class=\"intro-note\" data-from=\"7.9\" data-to=\"12.7\">3D design, not a photo of our centre</p><div class=\"intro-end\" data-from=\"15.95\"><svg class=\"mark\" viewBox=\"-8 -8 270 116\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M86 50A42 42 0 1 0 62 88\"/><path d=\"M48 60C70 60 74 92 100 92L141 92C156 92 168 84 168 72C168 58 156 54 141 50C128 46 116 42 116 28C116 16 126 8 141 8C152 8 160 12 165 21\"/><path class=\"a\" d=\"M184 92L214 13Q218 4 222 13L252 92\"/><circle cx=\"218\" cy=\"67\" r=\"10.5\"/></svg><i>Quantum Science Academy</i></div><button class=\"intro-skip\" type=\"button\">Skip the film</button>";
  var page=[].filter.call(d.body.children,function(e){return e.tagName!=="SCRIPT"&&!e.inert});d.body.prepend(box);
  var film=box.querySelector(".intro-film"),end=box.querySelector(".intro-end"),mark=end.querySelector(".mark"),home=d.querySelector(".header .logo .mark, .acc-bar .mark"),timed=[].slice.call(box.querySelectorAll("[data-from]")),off=[],over=false,video,beat,later,url="",at=-1,last=performance.now(),still=0,finger=null,push=0,pushed=0;
  if(home)home.classList.add("intro-home");page.forEach(function(e){e.inert=true});box.focus({preventScroll:true});
  function on(t,name,f){t.addEventListener(name,f,{passive:name!=="keydown"});off.push(function(){t.removeEventListener(name,f)})}
  function done(){delete root.dataset.intro;box.remove();if(url)URL.revokeObjectURL(url)}
  function leave(landed){
    if(over)return;over=true;removeEventListener("pagehide",cut);if(whole)try{localStorage.setItem("qsa-app-intro","universe")}catch(e){}
    clearInterval(beat);clearTimeout(later);off.forEach(function(f){f()});page.forEach(function(e){e.inert=false});var h=home&&home.getBoundingClientRect();
    if(landed&&h&&h.width){var f=mark.getBoundingClientRect();root.dataset.intro="land";box.classList.remove("short");mark.style.transform="translate("+(h.left-f.left)+"px,"+(h.top-f.top)+"px) scale("+h.width/f.width+")"}else root.dataset.intro="fade";
    setTimeout(function(){if(video){video.pause();video.textContent="";video.removeAttribute("src");video.load()}done()},landed?720:360);
  }
  function skip(){leave(false)}
  function short(){if(over)return;clearInterval(beat);if(video)video.pause();root.dataset.intro="short";box.classList.add("short");void end.offsetWidth;end.classList.add("on");later=setTimeout(function(){leave(true)},1500)}
  on(window,"keydown",function(e){if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&/^(Escape|Enter| |ArrowDown|PageDown|End)$/.test(e.key)){e.preventDefault();skip()}});on(box.querySelector(".intro-skip"),"click",skip);
  if(!whole){on(box,"click",skip);return short()}
  var file="/assets/videos/universe"+(matchMedia("(max-aspect-ratio: 1/1)").matches?"-phone":"");video=d.createElement("video");root.dataset.intro="film";
  function play(){if(d.hidden||over)return;var p=video.play();if(p)p.catch(function(e){if(e.name==="NotAllowedError")short()})}
  /* Safari refuses a film that the host cannot send in pieces: fetch it in one piece and try once more. If that fails too, the end alone. */
  function retry(){if(url||over||video.currentTime>0)return short();url=" ";fetch(file+".mp4").then(function(r){if(!r.ok)throw r.status;return r.blob()}).then(function(b){url=URL.createObjectURL(b);if(over)return;video.src=url;play()}).catch(short)}
  video.muted=true;video.playsInline=true;video.setAttribute("muted","");video.setAttribute("playsinline","");video.preload="auto";video.tabIndex=-1;video.setAttribute("aria-hidden","true");video.disablePictureInPicture=video.disableRemotePlayback=true;
  [["webm",'video/webm; codecs="av01.0.05M.08"'],["mp4","video/mp4"]].forEach(function(t){var s=d.createElement("source");s.src=file+"."+t[0];s.type=t[1];video.appendChild(s)});
  video.lastChild.addEventListener("error",retry);on(video,"error",retry);on(video,"playing",function(){film.classList.add("on")});on(video,"ended",function(){later=setTimeout(function(){leave(true)},900)});film.appendChild(video);play();
  beat=setInterval(function(){
    var t=video.currentTime,now=performance.now();if(t===at&&!d.hidden&&!video.ended)still+=now-last;at=t;last=now;if(still>5000)return short();
    timed.forEach(function(e){var a=+e.dataset.from,b=+e.dataset.to||1e9;e.classList.toggle("on",t>=a&&t<b);e.classList.toggle("off",t>=b)});box.classList.toggle("words",!!box.querySelector(".intro-line.on"));box.classList.toggle("dark",t>=end.dataset.from-.25);
  },80);
  on(d,"visibilitychange",function(){if(d.hidden)video.pause();else{last=performance.now();play()}});
  on(window,"wheel",function(e){var n=performance.now();if(e.ctrlKey)return;push=(n-pushed>500?0:push)+Math.abs(e.deltaY)*(e.deltaMode===1?40:e.deltaMode===2?innerHeight:1);pushed=n;if(push>150)skip()});
  on(window,"touchstart",function(e){finger=e.touches.length===1?e.touches[0].clientY:null});on(window,"touchmove",function(e){if(finger!==null&&e.touches.length===1&&Math.abs(e.touches[0].clientY-finger)>70)skip()});
}
if(d.readyState==="loading")d.addEventListener("DOMContentLoaded",start);else start();
})();
