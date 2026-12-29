(function(){"use strict";
var still=matchMedia("(prefers-reduced-motion: reduce)").matches;
document.querySelectorAll(window.qsaWorld?".ai-icon":".hero-image,.ai-icon").forEach(function(host){
var cv=document.createElement("canvas"),g=cv.getContext("2d");if(!g)return;
cv.setAttribute("role","img");cv.setAttribute("aria-label","Rotating 3D atom. Drag to turn it.");
host.classList.add("qsa3d");host.textContent="";host.appendChild(cv);
var home=document.getElementById("home"),stage=!!home&&host.classList.contains("hero-image"),mx=0;if(stage){host.classList.add("qsa-stage");home.prepend(host)}var el=stage?home:cv;
var W=0,H=0,R=0,ry=.6,rx=-.3,t=0,raf=0,drag=null,vis=true,i;
function ball(n,r){var a=[];for(var k=0;k<n;k++){var y=1-2*(k+.5)/n,q=Math.sqrt(1-y*y),p=k*2.39996;a.push([Math.cos(p)*q*r,y*r,Math.sin(p)*q*r])}return a}
var stars=ball(150,1.35),core=ball(16,.15);
function glow(c){var s=document.createElement("canvas");s.width=s.height=64;var q=s.getContext("2d"),d=q.createRadialGradient(32,32,0,32,32,32);d.addColorStop(0,"#fff");d.addColorStop(.22,c);d.addColorStop(1,"rgba(0,0,0,0)");q.fillStyle=d;q.fillRect(0,0,64,64);return s}
var cyan=glow("#22d3ee"),violet=glow("#6366f1");
function pr(x,y,z){var c=Math.cos(ry+mx),s=Math.sin(ry+mx),X=x*c+z*s,Z=z*c-x*s,c2=Math.cos(rx),s2=Math.sin(rx),Y=y*c2-Z*s2;Z=y*s2+Z*c2;var k=3.4/(3.4+Z);return[W*(stage&&W>900?.73:.5)+X*R*k,H/2+Y*R*k,k]}
function orb(n,a){var x=Math.cos(a),z=Math.sin(a),y=-z*.95,zz=z*.31,p=n*1.0472+.2;return pr(x*Math.cos(p)-y*Math.sin(p),x*Math.sin(p)+y*Math.cos(p),zz)}
function dot(im,p,r){r*=p[2];g.drawImage(im,p[0]-r,p[1]-r,r*2,r*2)}
function draw(){
g.clearRect(0,0,W,H);g.globalCompositeOperation="lighter";
if(W>100)stars.forEach(function(s){dot(violet,pr(s[0],s[1],s[2]),3)});
for(i=0;i<3;i++){g.beginPath();for(var j=0;j<=90;j++){var p=orb(i,j*.069813);j?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])}g.strokeStyle="rgba(125,160,255,.6)";g.lineWidth=W>100?1.5:1;g.stroke();
for(var k=0;k<8;k++)dot(cyan,orb(i,t*(1+i*.3)+i*2-k*.06),R*(.12-k*.012))}
core.forEach(function(c,n){dot(n%2?cyan:violet,pr(c[0],c[1],c[2]),R*.11)});
g.globalCompositeOperation="source-over"}
function loop(){raf=0;if(!vis)return;t+=.016;if(!drag)ry+=.004;draw();raf=requestAnimationFrame(loop)}
function start(){if(still)draw();else if(!raf&&vis)raf=requestAnimationFrame(loop)}
function size(){var d=Math.min(window.devicePixelRatio||1,2);W=host.clientWidth;H=host.clientHeight;cv.width=W*d;cv.height=H*d;g.setTransform(d,0,0,d,0,0);R=Math.min(W,H)*(stage?.34:.38);draw();start()}
el.addEventListener("pointerdown",function(e){if(!e.target.closest("a,button"))drag=[e.clientX,e.clientY]});
el.addEventListener("pointermove",function(e){if(!drag){if(stage&&!still)mx=(e.clientX/innerWidth-.5)*.7;return}ry+=(e.clientX-drag[0])*.01;rx=Math.max(-1.2,Math.min(1.2,rx-(e.clientY-drag[1])*.01));drag=[e.clientX,e.clientY];if(still)draw()});
["pointerup","pointercancel"].forEach(function(n){addEventListener(n,function(){drag=null})});
new ResizeObserver(size).observe(host);
new IntersectionObserver(function(e){vis=e[0].isIntersecting;start()}).observe(host);
});
})();
