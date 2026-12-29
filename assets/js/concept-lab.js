(function(){"use strict";
var d=document,still=matchMedia("(prefers-reduced-motion: reduce)").matches;
function val(id,def){var e=d.getElementById(id);return e?+e.value:def}
function out(id,t){var e=d.getElementById(id);if(e&&e.textContent!==t)e.textContent=t}
var sym="H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca".split(" "),sel=d.getElementById("z");
if(sel){sym.forEach(function(s,i){var o=d.createElement("option");o.value=i+1;o.textContent=(i+1)+" "+s;sel.appendChild(o)});sel.value=6}
function config(z){var left=z,txt=[],sh=[0,0,0,0];[["1s",2,0],["2s",2,1],["2p",6,1],["3s",2,2],["3p",6,2],["4s",2,3]].forEach(function(s){var n=Math.min(s[1],left);if(n){txt.push(s[0]+"⁰¹²³⁴⁵⁶"[n]);sh[s[2]]+=n;left-=n}});return{txt:txt.join(" "),sh:sh.filter(Boolean)}}
function circle(g,x,y,r){g.beginPath();g.arc(x,y,r,0,7);g.fill()}
/* Colours come from the canvas itself, so a drawing stays readable on a dark stage and on the page. */
var C={};function colours(c){var s=getComputedStyle(c),v=function(n,f){return s.getPropertyValue(n).trim()||f};return{ink:v("--ink","#0e1e2d"),soft:v("--edge","#7a8aa1"),line:v("--line","#d7e0ea"),accent:v("--accent","#a95a08"),on:v("--on-accent","#fff"),night:c.classList.contains("night")}}
/* a ball with light from above, and the glow of a lit line on the dark stage */
function ball(g,x,y,r,a,b,c){var p=g.createRadialGradient(x-r*.35,y-r*.45,r*.08,x,y,r);p.addColorStop(0,a);p.addColorStop(.55,b);p.addColorStop(1,c);g.fillStyle=p;circle(g,x,y,r)}
function glow(g,on){g.shadowColor=on&&C.night?C.accent:"transparent";g.shadowBlur=on&&C.night?18:0}
var draw={
projectile:function(g,W,H,t){var a=val("ang",45)*Math.PI/180,v=val("spd",25),G=val("grav",9.8),R=v*v*Math.sin(2*a)/G,M=Math.pow(v*Math.sin(a),2)/(2*G),T=2*v*Math.sin(a)/G,k=Math.min((W-30)/Math.max(R,70),(H-30)/Math.max(M,30));
function at(s){return[15+v*Math.cos(a)*s*k,H-15-(v*Math.sin(a)*s-G*s*s/2)*k]}
g.fillStyle=C.line;for(var m=0;m*k<W;m+=10)g.fillRect(15+m*k,H-15,1,m%50?6:11);g.fillRect(0,H-15,W,1);g.strokeStyle=C.accent;g.lineWidth=3;glow(g,true);g.beginPath();for(var i=0;i<=60;i++){var p=at(T*i/60);g[i?"lineTo":"moveTo"](p[0],p[1])}g.stroke();glow(g,false);
var q=at(still?T/2:Math.min(t%2.4/2,1)*T);if(C.night)ball(g,q[0],q[1],11,"#fff","#c9dcec","#4d6b86");else{g.fillStyle=C.ink;circle(g,q[0],q[1],7)}
out("projOut","Range "+R.toFixed(1)+" m, max height "+M.toFixed(1)+" m, time of flight "+T.toFixed(2)+" s")},
bohr:function(g,W,H,t){var z=val("z",6),c=config(z),x=W/2,y=H/2,n=c.sh.length,step=(Math.min(W,H)/2-24)/n;
glow(g,true);if(C.night)ball(g,x,y,20,"#ffe6bf","#ffab4a","#d9761a");else{g.fillStyle=C.accent;circle(g,x,y,17)}glow(g,false);g.fillStyle=C.on;g.font='600 15px "Anek Latin",sans-serif';g.textAlign="center";g.textBaseline="middle";g.fillText(sym[z-1],x,y);
c.sh.forEach(function(m,i){var r=18+step*(i+1);g.strokeStyle=C.soft;g.lineWidth=1;g.beginPath();g.arc(x,y,r,0,7);g.stroke();g.fillStyle=C.ink;for(var j=0;j<m;j++){var q=j/m*6.2832+t*1.2/(i+1);C.night?ball(g,x+Math.cos(q)*r,y+Math.sin(q)*r,7,"#fff","#a8d8f2","#2f76a5"):circle(g,x+Math.cos(q)*r,y+Math.sin(q)*r,5)}});
var v=c.sh[n-1];out("bohrOut",c.txt+". Shells: "+c.sh.join(", ")+". Valence electrons: "+v+". Period "+n+", group "+(z===2?18:v<=2?v:v+10)+".")},
wave:function(g,W,H,t){var f=val("freq",2),A=val("amp",.7),p=val("phase",0)*Math.PI/180,s=Math.abs(Math.cos(p/2));
[[0,C.soft,1.5,[]],[p,C.ink,1.5,[6,6]],[null,C.accent,3.5,[]]].forEach(function(w){g.strokeStyle=w[1];g.lineWidth=w[2];g.setLineDash(w[3]);glow(g,w[0]===null);g.beginPath();for(var x=0;x<=W;x+=3){var h=x/W*f*6.2832-t*3,y=w[0]===null?Math.sin(h)+Math.sin(h+p):Math.sin(h+w[0]);g[x?"lineTo":"moveTo"](x,H/2-y*A*H*.22)}g.stroke()});g.setLineDash([]);glow(g,false);
out("waveOut","Resultant amplitude "+(2*A*s).toFixed(2)+", "+(s>.95?"constructive":s<.05?"destructive":"partial")+" interference")}};
var labs=[].slice.call(d.querySelectorAll("canvas[data-lab]")),look=[];function repaint(){look=labs.map(colours)}repaint();d.addEventListener("qsa:themechange",repaint);
/* The first pass draws every lab once, so none is empty when it scrolls into view. A canvas without a size yet (styles still loading) waits. */
var first=true;function frame(ms){var wait=false;requestAnimationFrame(frame);labs.forEach(function(c,n){var b=c.getBoundingClientRect();if(!first&&(b.bottom<0||b.top>innerHeight))return;var r=Math.min(devicePixelRatio||1,2),W=c.clientWidth,H=c.clientHeight,g;if(W<80||H<80){wait=true;return}g=c.getContext("2d");C=look[n];if(c.width!==Math.round(W*r)||c.height!==Math.round(H*r)){c.width=Math.round(W*r);c.height=Math.round(H*r)}g.setTransform(r,0,0,r,0,0);g.clearRect(0,0,W,H);draw[c.dataset.lab](g,W,H,still?1:ms/1000)});first=wait}
if(labs.length)requestAnimationFrame(frame);
})();
