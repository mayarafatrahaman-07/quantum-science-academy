(function(){"use strict";
var d=document,still=matchMedia("(prefers-reduced-motion: reduce)").matches;
function el(t,c,p){var e=d.createElement(t);if(c)e.className=c;(p||d.body).appendChild(e);return e}
var hud=el("div","qsa-hud"),ns="http://www.w3.org/2000/svg",svg=d.createElementNS(ns,"svg"),path=d.createElementNS(ns,"path");
[["class","qsa-path"],["viewBox","0 0 100 16"],["preserveAspectRatio","none"]].forEach(function(a){svg.setAttribute(a[0],a[1])});
[["d","M0 12 Q25 3 50 10 T100 8"],["fill","none"],["stroke","#22d3ee"],["stroke-width","2"],["vector-effect","non-scaling-stroke"]].forEach(function(a){path.setAttribute(a[0],a[1])});
svg.appendChild(path);d.body.appendChild(svg);var dot=el("div","qsa-dot");
var ch=[["features","02 · WORKSPACE"],["courses","03 · PATHWAYS"],["concept","04 · CONCEPT LAB"],["fee-structure","05 · METHOD"],["faq","06 · FAQ & WALL"]];
var home=d.getElementById("home"),h1=d.querySelector("#home h1"),feat=d.getElementById("features");
function clamp(v){return Math.max(0,Math.min(1,v))}
function scroll(){
var max=d.documentElement.scrollHeight-innerHeight,pt=path.getPointAtLength(clamp(scrollY/(max||1))*path.getTotalLength()),label="01 · QUANTUM FIELD";
dot.style.left=pt.x+"%";dot.style.bottom=(16-pt.y)+"px";
ch.forEach(function(c){var n=d.getElementById(c[0]);if(n&&n.getBoundingClientRect().top<innerHeight*.5)label=c[1]});hud.textContent=label;
if(still)return;
if(h1&&home)h1.style.transform="perspective(900px) rotateY("+clamp((scrollY-home.offsetHeight*.25)/(home.offsetHeight*.75))*90+"deg)";
if(feat){var k=clamp((innerHeight-feat.getBoundingClientRect().top)/(innerHeight*.7));feat.style.clipPath=k<1?"circle("+(8+k*142)+"% at 70% 30%)":""}}
addEventListener("scroll",scroll,{passive:true});addEventListener("resize",scroll);scroll();
var courses=d.getElementById("courses");
if(courses&&!still){var w=el("div","qsa-wipe",courses);for(var i=0;i<7;i++)el("i","",w).style.transitionDelay=i*60+"ms";
new IntersectionObserver(function(e,o){if(e[0].isIntersecting){w.classList.add("go");o.disconnect();setTimeout(function(){w.remove()},1500)}},{rootMargin:"0px 0px -25% 0px"}).observe(courses)}
var cv=d.getElementById("qsaScratch");if(!cv)return;
var g=cv.getContext("2d"),cover=d.createElement("canvas"),cg=cover.getContext("2d"),W=0,H=0,raf=0,vis=false;
function size(){var r=Math.min(devicePixelRatio||1,2);W=cv.clientWidth;H=cv.clientHeight;cv.width=cover.width=W*r;cv.height=cover.height=H*r;g.setTransform(r,0,0,r,0,0);cg.setTransform(r,0,0,r,0,0);
cg.fillStyle="#232a5c";cg.fillRect(0,0,W,H);cg.fillStyle="#c3ccff";cg.font="600 15px monospace";
var f=["F = ma","v² = u² + 2as","PV = nRT","E = mc²","V = IR","λ = h/p","pH = −log[H⁺]","sin²θ + cos²θ = 1"],n=0;
for(var y=24;y<H;y+=30)for(var x=8+(n%3)*22;x<W;x+=165)cg.fillText(f[n++%f.length],x,y);
g.drawImage(cover,0,0,W,H)}
function rub(e){var b=cv.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;g.beginPath();
for(var i=0;i<14;i++){var a=i/14*6.2832,r=46*(.8+Math.random()*.3);g[i?"lineTo":"moveTo"](x+Math.cos(a)*r,y+Math.sin(a)*r)}
g.closePath();g.globalCompositeOperation="destination-out";g.fill();g.globalCompositeOperation="source-atop";g.lineWidth=6;g.strokeStyle="#fff";g.stroke();g.globalCompositeOperation="source-over"}
function heal(){raf=0;if(!vis)return;g.globalAlpha=.02;g.drawImage(cover,0,0,W,H);g.globalAlpha=1;raf=requestAnimationFrame(heal)}
cv.addEventListener("pointermove",rub);cv.addEventListener("pointerdown",rub);
new ResizeObserver(size).observe(cv);
new IntersectionObserver(function(e){vis=e[0].isIntersecting;if(vis&&!raf)heal()}).observe(cv);
})();
