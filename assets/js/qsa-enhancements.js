/* Shared behaviour for every page: theme, menu, search button, reading position, questions that open,
   WhatsApp, the contact form drafts, and short films that load only when they are near the screen. */
(function(){
"use strict";
var d=document,root=d.documentElement,PHONE="919064026203",EMAIL="arahaman11r@gmail.com",THEME_KEY="qsa-theme",enc=encodeURIComponent;
var still=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)");
function all(s,p){return Array.prototype.slice.call((p||d).querySelectorAll(s))}
function waUrl(text){return "https://wa.me/"+PHONE+"?text="+enc(text||"Hello Quantum Science Academy, I would like to know more about your courses.")}
function gmailUrl(subject,body){return "https://mail.google.com/mail/?view=cm&fs=1&to="+enc(EMAIL)+"&su="+enc(subject||"Website enquiry")+"&body="+enc(body||"")}

/* The bar of the phone's browser takes the colour of the page. */
function paintBar(){var meta=d.querySelector('meta[name="theme-color"]');if(meta)meta.setAttribute("content",d.body.classList.contains("has-room")?"#0a1420":getComputedStyle(root).getPropertyValue("--paper").trim()||"#0a1420")}

/* Theme: dark by default. A visitor's own choice is saved and always wins. */
function setTheme(theme,persist){
  if(theme!=="light"&&theme!=="dark")return;var dark=theme==="dark",label=dark?"Switch to light mode":"Switch to dark mode";
  root.dataset.theme=theme;d.body.classList.toggle("dark-mode",dark);
  all(".theme-toggle,.qsa-theme-control").forEach(function(btn){btn.setAttribute("aria-pressed",String(dark));btn.setAttribute("aria-label",label);btn.title=label;var icon=btn.querySelector("i");if(icon)icon.className=dark?"fa-solid fa-sun":"fa-solid fa-moon"});
  paintBar();
  if(persist){try{localStorage.setItem(THEME_KEY,theme);localStorage.setItem("theme",theme)}catch(error){}}
  d.dispatchEvent(new CustomEvent("qsa:themechange",{detail:{theme:theme}}));
}
function setupTheme(){
  setTheme(root.dataset.theme==="light"?"light":"dark",false);if(window.MutationObserver)new MutationObserver(paintBar).observe(root,{attributes:true,attributeFilter:["data-world"]});
  all(".theme-toggle,.qsa-theme-control").forEach(function(btn){btn.addEventListener("click",function(){setTheme(root.dataset.theme==="dark"?"light":"dark",true)})});
}

/* Menu: a panel under the bar on phones and tablets. */
function setupMobileMenu(){
  var btn=d.querySelector(".mobile-menu"),menu=d.querySelector(".nav-menu");if(!btn||!menu)return;
  function show(open){menu.classList.toggle("active",open);btn.classList.toggle("active",open);d.body.classList.toggle("menu-open",open);btn.setAttribute("aria-expanded",String(open));var i=btn.querySelector("i");if(i)i.className=open?"fa-solid fa-xmark":"fa-solid fa-bars"}
  btn.addEventListener("click",function(){show(!menu.classList.contains("active"))});all("a,[data-search]",menu).forEach(function(a){a.addEventListener("click",function(){show(false)})});
  d.addEventListener("click",function(e){if(menu.classList.contains("active")&&!e.target.closest(".navbar"))show(false)});
  d.addEventListener("keydown",function(e){if(e.key==="Escape"&&menu.classList.contains("active")){show(false);btn.focus()}});
}

/* Pages that open with a picture: over a room of the academy the bar is dark glass, after it the bar takes the colours of the theme. */
function setupRoom(){
  var room=d.querySelector(".walk,.room-hero,.world,.scene-page"),was=null;if(!room||!d.body.matches(".has-room,.pic-top"))return;
  function check(){var past=room.getBoundingClientRect().bottom<70;if(past===was)return;was=past;d.body.classList.toggle("past-room",past);d.dispatchEvent(new CustomEvent("qsa:pastroom"))}
  addEventListener("scroll",check,{passive:true});addEventListener("resize",check);check();
}

/* Reading position: the amber line under the bar. */
function setupReading(){
  var bar=d.querySelector(".navbar");if(!bar)return;var scale=d.querySelector(".scroll-progress")||d.createElement("div");scale.className="scroll-progress";scale.setAttribute("aria-hidden","true");bar.appendChild(scale);var due=false;
  function paint(){due=false;d.body.classList.toggle("moved",scrollY>24);var max=root.scrollHeight-innerHeight;scale.style.setProperty("--read",max>0?Math.min(1,Math.max(0,scrollY/max)).toFixed(4):0)}
  function ask(){if(!due){due=true;requestAnimationFrame(paint)}}
  addEventListener("scroll",ask,{passive:true});addEventListener("resize",ask);paint();
  all(".back-top").forEach(function(b){b.addEventListener("click",function(){scrollTo({top:0,behavior:still&&still.matches?"auto":"smooth"});var first=d.querySelector(".logo");if(first)first.focus({preventScroll:true})})});
}

/* Questions that open one at a time. */
function setupQuestions(){
  var items=all(".accordion-item");
  items.forEach(function(item,n){
    var head=item.querySelector(".accordion-header"),body=item.querySelector(".accordion-body");if(!head||!body)return;
    if(head.tagName!=="BUTTON"){head.setAttribute("role","button");head.tabIndex=0;head.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();toggle()}})}
    if(!body.id)body.id="qsa-answer-"+(n+1);head.setAttribute("aria-controls",body.id);head.setAttribute("aria-expanded",String(item.classList.contains("active")));
    function toggle(){var open=!item.classList.contains("active");items.forEach(function(o){var on=o===item&&open;o.classList.toggle("active",on);var h=o.querySelector(".accordion-header");if(h)h.setAttribute("aria-expanded",String(on))})}
    head.addEventListener("click",toggle);
  });
}

function addFloatingWhatsApp(){
  if(d.querySelector(".qsa-contact-float")||d.body.hasAttribute("data-no-float"))return;var a=d.createElement("a");a.className="qsa-contact-float";a.href=waUrl();a.target="_blank";a.rel="noopener noreferrer";
  a.setAttribute("aria-label","Chat with Quantum on WhatsApp");a.innerHTML='<i class="fa-brands fa-whatsapp" aria-hidden="true"></i><span aria-hidden="true">Chat with Quantum</span>';d.body.appendChild(a);
  /* It steps aside while you read down the page, during the walk on the homepage, and wherever it would cover a link, button or form.
     Before the first scroll back up it also keeps off the text. */
  var last=scrollY,up=true,asked=false,timer=0,hero=d.querySelector(".walk");
  function covers(){var r=a.getBoundingClientRect(),t=getComputedStyle(a).transform,slid=t==="none"?0:new DOMMatrix(t).m42;return [[.5,.5],[.06,.5],[.94,.5],[.5,.06],[.5,.94]].some(function(p){var hit=d.elementsFromPoint(r.left+r.width*p[0],r.top-slid+r.height*p[1]).filter(function(e){return e!==a&&!a.contains(e)})[0];return !!hit&&!!hit.closest("a,button,input,select,textarea,label,summary,form,video,.accordion-header"+(asked?"":",h1,h2,h3,h4,p,li,dl,table"))})}
  function settle(){var y=scrollY;a.classList.toggle("away",!up||!!(hero&&y<hero.offsetHeight-innerHeight*.4)||y+innerHeight>d.documentElement.scrollHeight-40||covers())}
  function place(){var y=scrollY;if(Math.abs(y-last)>6){up=y<last;if(up)asked=true;last=y}if(!up)a.classList.add("away");clearTimeout(timer);timer=setTimeout(settle,160)}
  addEventListener("scroll",place,{passive:true});addEventListener("resize",settle);settle();setTimeout(settle,700);if(window.ResizeObserver)new ResizeObserver(function(){clearTimeout(timer);timer=setTimeout(settle,160)}).observe(d.body);
}

/* The contact form opens a draft in WhatsApp or Gmail. Nothing is sent from this page. */
function setupContactForm(){
  var form=d.getElementById("contactForm");if(!form||form.dataset.qsaContactEnhanced==="true")return;form.dataset.qsaContactEnhanced="true";
  var select=form.querySelector("select"),area=form.querySelector("textarea");if(select&&!select.name)select.name="subject";if(area&&!area.name)area.name="message";
  var actions=d.createElement("div");actions.className="qsa-contact-actions qsa-actions";
  actions.innerHTML='<a class="btn qsa-wa-button" href="#" target="_blank" rel="noopener noreferrer"><i class="fa-brands fa-whatsapp" aria-hidden="true"></i> Send via WhatsApp</a><a class="btn qsa-gmail-button" href="#" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-envelope" aria-hidden="true"></i> Open Gmail</a>';form.appendChild(actions);
  var note=d.createElement("p");note.className="qsa-form-note form-help";note.textContent="Your message opens as a draft for you to review and send. Nothing is sent automatically.";form.appendChild(note);
  function get(n){var e=form.querySelector('[name="'+n+'"]');return e&&e.value?e.value.trim():""}
  function data(){return{name:get("name"),email:get("email"),phone:get("phone"),subject:get("subject")||"Website enquiry",message:get("message")}}
  function body(v){return"Name: "+v.name+"\nEmail: "+v.email+"\nPhone: "+(v.phone||"Not provided")+"\nSubject: "+v.subject+"\n\nMessage:\n"+v.message}
  function valid(){return form.reportValidity()&&!!(data().name&&data().email&&data().message)}
  var wa=actions.querySelector(".qsa-wa-button"),gm=actions.querySelector(".qsa-gmail-button");
  function update(){var v=data();wa.href=waUrl("Hello Quantum Science Academy,\n\n"+body(v));gm.href=gmailUrl(v.subject,body(v))}
  form.addEventListener("input",update);form.addEventListener("change",update);
  [wa,gm].forEach(function(a){a.addEventListener("click",function(e){if(!valid()){e.preventDefault();return}update()})});
  form.addEventListener("submit",function(e){e.preventDefault();if(!valid())return;update();gm.focus();window.qsaToast("Choose WhatsApp or Gmail to send your message.")});update();
}

/* Sign-in needs Firebase. If it can't load, the page says so. The browser never sends the form by itself, so a password can't end up in the address bar. */
function setupLogin(){
  var link=d.getElementById("showRegisterLink"),panel=d.getElementById("registerPanel"),forgot=d.getElementById("forgotPasswordLink"),login=d.getElementById("loginForm");if(!login)return;
  function ready(){return login.dataset.firebaseBound==="true"}
  function say(form){var p=form.querySelector("[data-login-message]")||d.createElement("p");p.dataset.loginMessage="true";p.setAttribute("role","status");p.style.color="var(--bad)";form.appendChild(p);p.textContent="Sign-in could not load. Check your internet connection, then reload this page."}
  all("#loginForm,#registerForm").forEach(function(form){form.addEventListener("submit",function(e){e.preventDefault();if(!ready())say(form)})});
  if(forgot)forgot.addEventListener("click",function(e){if(!ready()){e.preventDefault();say(login)}});
  if(link&&panel)link.addEventListener("click",function(e){if(ready())return;e.preventDefault();panel.hidden=!panel.hidden;if(!panel.hidden)panel.scrollIntoView({block:"center"})});
}

/* Social links come from assets/js/qsa-config.js. Without a real link the column stays hidden. */
function cleanSocialLinks(){
  var links=(window.QSA_CONFIG||{}).social||{},icon={facebook:"facebook-f",instagram:"instagram",youtube:"youtube",linkedin:"linkedin-in"};
  all("[data-social]").forEach(function(col){var box=col.querySelector(".social-links");Object.keys(icon).forEach(function(k){if(!/^https:\/\//.test(links[k]||""))return;var a=d.createElement("a");a.href=links[k];a.target="_blank";a.rel="noopener noreferrer";a.setAttribute("aria-label","QSA on "+k);a.innerHTML='<i class="fa-brands fa-'+icon[k]+'" aria-hidden="true"></i>';box.appendChild(a);col.hidden=false})});
}

/* A picture that is missing leaves its description, never a broken icon. */
function setupImages(){all("img").forEach(function(img){function lost(){if(img.dataset.lost)return;img.dataset.lost="1";img.style.visibility="hidden"}if(img.complete&&!img.naturalWidth&&img.getAttribute("src")&&img.loading!=="lazy")lost();img.addEventListener("error",lost)})}

/* Films: <figure class="film" data-film="assets/videos/name">. The still image shows first; the video loads near the
   screen, pauses off screen, and never loads for reduced motion or data saver. Phones get name-phone.*.
   Safari (every browser on an iPhone) takes a film only in pieces, and Cloudflare Pages sends it whole. So Safari gets it
   from memory: fetched once, then played. Any other browser gets the same second chance when its own way fails. */
function setupFilms(){
  var films=all("[data-film]"),net=navigator.connection||{};if(!films.length||!("IntersectionObserver" in window))return;
  if((still&&still.matches)||net.saveData||/(^|-)2g$/.test(net.effectiveType||""))return;
  films.forEach(function(box){
    var video=null,btn=null,ready=false,seen=false,stopped=false;
    /* the button comes when there is something to pause or to start, so it never does nothing */
    function button(off){stopped=off;btn.setAttribute("aria-label",off?"Play the video":"Pause the video");btn.classList.toggle("off",off);if(!btn.parentNode)box.appendChild(btn)}
    function load(){
      var whole=false,name=box.dataset.film+(box.dataset.phone!=="no"&&matchMedia("(max-width:700px)").matches?"-phone":"");video=d.createElement("video");video.muted=true;video.loop=true;video.playsInline=true;video.setAttribute("playsinline","");video.setAttribute("muted","");video.preload="auto";video.tabIndex=-1;video.setAttribute("aria-hidden","true");
      btn=d.createElement("button");btn.type="button";btn.className="film-toggle";btn.innerHTML='<i class="film-pause" aria-hidden="true"></i>';btn.addEventListener("click",function(){button(!stopped);sync()});
      function none(){ready=false;box.classList.remove("playing");video.remove();btn.remove()} /* the still image stays */
      function again(){if(whole)return none();whole=true;fetch(name+".mp4").then(function(r){if(!r.ok)throw r.status;return r.blob()}).then(function(b){video.src=URL.createObjectURL(b);ready=true;sync()}).catch(none)}
      if(/^Apple/.test(navigator.vendor))again();else{[["webm",'video/webm; codecs="vp9"'],["mp4","video/mp4"]].forEach(function(t){var s=d.createElement("source");s.src=name+"."+t[0];s.type=t[1];video.appendChild(s)});video.lastChild.addEventListener("error",again);ready=true}
      video.addEventListener("error",again);video.addEventListener("playing",function(){box.classList.add("playing");if(!stopped)button(false)});box.appendChild(video);
    }
    /* An iPhone that saves its battery starts a film only after a tap: then the button offers to play it. */
    function sync(){if(!ready)return;if(seen&&!stopped&&!d.hidden){var p=video.play();if(p)p.catch(function(e){if(e.name==="NotAllowedError")button(true)})}else video.pause()}
    new IntersectionObserver(function(e,o){if(e[0].isIntersecting){o.disconnect();load();sync()}},{rootMargin:"360px 0px"}).observe(box);
    new IntersectionObserver(function(e){seen=e[0].isIntersecting;sync()},{threshold:.08}).observe(box);d.addEventListener("visibilitychange",sync);
  });
}

var toastTimer=0;window.qsaToast=function(text){var t=d.getElementById("toast");if(!t)return;t.textContent=text;t.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(function(){t.classList.remove("show")},5000)};
function init(){all("#year").forEach(function(y){y.textContent=new Date().getFullYear()});[setupTheme,setupMobileMenu,setupRoom,setupReading,setupQuestions,addFloatingWhatsApp,setupContactForm,setupLogin,cleanSocialLinks,setupImages,setupFilms].forEach(function(f){try{f()}catch(error){console.error(error)}})}
if(d.readyState==="loading")d.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
