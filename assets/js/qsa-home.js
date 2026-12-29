/* Homepage detail: the app screen beside the tool list. */
(function(){"use strict";
var d=document,all=function(s){return Array.prototype.slice.call(d.querySelectorAll(s))};
/* The screen shows the tool you point at, tab to, or scroll to. */
var img=d.getElementById("toolScreen"),tools=all(".tool"),wide=matchMedia("(min-width:861px)"),now=wide.matches&&tools.length?tools[0].dataset.screen:"home";
function file(name){return "assets/images/app/"+(d.documentElement.dataset.theme==="light"?"":"dark/")+name+".webp"}
function show(li){var name=li.dataset.screen;tools.forEach(function(t){t.classList.toggle("on",t===li)});if(name===now||!img||!wide.matches)return;now=name;change("The "+li.querySelector("h3").textContent+" page in the QSA app")}
function change(alt){var src=file(now),next=new Image();next.src=src;next.decode().then(function(){if(file(now)!==src)return;var box=img.parentElement;box.classList.add("swap");setTimeout(function(){img.src=src;img.alt=alt;box.classList.remove("swap")},170)}).catch(function(){})}
if(img){if(file(now)!==img.getAttribute("src"))img.src=file(now);d.addEventListener("qsa:themechange",function(){if(file(now)===img.getAttribute("src"))return;if(wide.matches)change(img.alt);else img.src=file(now)})}
if(tools.length){show(tools[0]);tools.forEach(function(li){li.addEventListener("pointerenter",function(e){if(e.pointerType==="mouse")show(li)});li.addEventListener("focusin",function(){show(li)})})}

})();
