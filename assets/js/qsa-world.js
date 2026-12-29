/* QSA V13: zoom-through intro, quantum-world hero, night theme, scroll motion */
(function(){"use strict";
var d=document,root=d.documentElement,still=matchMedia("(prefers-reduced-motion: reduce)").matches;
var STEPS=[["Every big answer starts with a question.","10²⁶ m · The universe"],["Billions of stars obey the same laws.","10²¹ m · A galaxy"],["On one small planet, we learn to read them.","10⁷ m · Earth"],["Look closer. Life is written in DNA.","10⁻⁹ m · DNA"],["Closer still. Matter is made of atoms.","10⁻¹⁰ m · An atom"],["Welcome to the quantum world.","10⁻¹⁵ m · Waves and probability"]];
var VS="attribute vec3 p,c;uniform float s,a,asp,ang,tilt,px,wave,ox;varying vec4 v;void main(){vec3 q=p;if(wave>0.&&p.y<-.5)q.y+=sin(p.x*5.+wave)*cos(p.z*4.+wave*.7)*.17;float cs=cos(ang),sn=sin(ang),ct=cos(tilt),st=sin(tilt);q.xz=mat2(cs,sn,-sn,cs)*q.xz;q.yz=mat2(ct,st,-st,ct)*q.yz;q*=s;float w=3.-q.z;gl_Position=vec4(q.xy*1.7*min(1.,asp*1.25)/vec2(asp,1.),0.,w);gl_Position.x+=ox*w;gl_PointSize=clamp(px*10./w,1.,42.*px);v=vec4(c,a*clamp((w-.2)*2.,0.,1.));if(w<.2)gl_Position=vec4(2.,2.,0.,1.);}";
var FS="precision mediump float;varying vec4 v;void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;float g=smoothstep(.5,0.,r);gl_FragColor=vec4(v.rgb+step(r,.1)*.35,g*v.a);}";
function N(){return (Math.random()+Math.random()+Math.random()-1.5)/1.5}
function S(a){return (Math.random()*2-1)*a}
function build(k){var a=[],i,j,x,y,z,t,q,C;function P(x,y,z,c){a.push(x,y,z,c[0],c[1],c[2])}
if(k===0){C=[];for(i=0;i<80;i++)C.push([S(2.4),S(1.6),S(2)]);for(i=0;i<4800;i++){q=C[i%80];t=i%3?.14:.8;P(q[0]+N()*t,q[1]+N()*t,q[2]+N()*t,i%11?[.6,.72,1]:[1,.6,.85])}}
if(k===1)for(i=0;i<7500;i++){q=Math.pow(Math.random(),.7)*1.55;t=(i%4)*1.5708+q*2.8+N()*.55;P(Math.cos(t)*q+N()*.05,N()*.13*(1.6-q),Math.sin(t)*q+N()*.05,q<.35?[1,.86,.6]:q<.95?[.74,.62,1]:[.35,.62,1])}
if(k===2){for(i=0;i<6000;i++){y=1-2*(i+.5)/6000;q=Math.sqrt(1-y*y);t=i*2.39996;x=Math.cos(t)*q;z=Math.sin(t)*q;j=Math.sin(3*x+1.7)*Math.sin(4*y+.3)*Math.sin(3.5*z+2.1)+.5*Math.sin(7*x)*Math.sin(6*y+1)*Math.sin(8*z);P(x*.95,y*.95,z*.95,Math.abs(y)>.83?[.9,.95,1]:j>.06?[.35,1,.45]:[.05,.2,.62])}for(i=0;i<1400;i++){y=S(1);q=Math.sqrt(1-y*y)*1.03;t=S(3.1416);P(Math.cos(t)*q,y*1.03,Math.sin(t)*q,[.25,.6,1])}}
if(k===3){for(i=0;i<1500;i++){y=-1.5+i/500;t=y*4.2;P(Math.cos(t)*.5+N()*.03,y,Math.sin(t)*.5+N()*.03,[.2,.85,1]);P(-Math.cos(t)*.5+N()*.03,y,-Math.sin(t)*.5+N()*.03,[.7,.5,1])}for(i=0;i<30;i++){y=-1.45+i*.1;t=y*4.2;for(j=0;j<40;j++){q=j/39*2-1;P(Math.cos(t)*.5*q,y+N()*.012,Math.sin(t)*.5*q,(q<0)===!!(i%2)?[1,.45,.6]:[1,.84,.35])}}}
if(k===4){for(i=0;i<650;i++)P(N()*.26,N()*.26,N()*.26,i%2?[1,.45,.35]:[.45,.6,1]);for(j=0;j<3;j++){C=function(t){var x=Math.cos(t)*1.1,y=Math.sin(t)*1.1*.86,c=Math.cos(j*1.047),s=Math.sin(j*1.047);return[x*c-y*s,x*s+y*c,Math.sin(t)*.56]};for(i=0;i<600;i++){q=C(i/600*6.2832);P(q[0],q[1],q[2],[.35,.45,.95])}q=C(j*2.1+.6);for(i=0;i<130;i++)P(q[0]+N()*.08,q[1]+N()*.08,q[2]+N()*.08,[.3,1,1])}}
if(k===5){for(i=0;i<96;i++)for(j=0;j<96;j++){x=-2.4+i*.0505;z=-2.4+j*.0505;q=Math.sqrt(x*x+z*z);P(x,-.62,z,q<.8?[.2,.95,1]:q<1.6?[.52,.45,1]:[1,.34,.74])}for(i=0;i<2600;i++){t=i%2?1:-1;P(N()*.34,.2+t*(.36+N()*.34),N()*.34,t>0?[.3,.9,1]:[1,.5,.82])}}
return a}
function engine(cv){var gl=cv.getContext("webgl",{premultipliedAlpha:false});if(!gl)return null;
function sh(t,src){var o=gl.createShader(t);gl.shaderSource(o,src);gl.compileShader(o);return o}
var pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS)){console.error(gl.getProgramInfoLog(pr));return null}gl.useProgram(pr);
var ap=gl.getAttribLocation(pr,"p"),ac=gl.getAttribLocation(pr,"c"),U={},bufs=[];["s","a","asp","ang","tilt","px","wave","ox"].forEach(function(n){U[n]=gl.getUniformLocation(pr,n)});
gl.enableVertexAttribArray(ap);gl.enableVertexAttribArray(ac);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);
return function(t,time,mx,ox,big){var r=Math.min(devicePixelRatio||1,1.5),W=Math.round(cv.clientWidth*r),H=Math.round(cv.clientHeight*r);if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}gl.viewport(0,0,W,H);gl.clear(gl.COLOR_BUFFER_BIT);
for(var k=0;k<6;k++){var x=t-k;if(x<=-1||x>=1)continue;if(!bufs[k]){var data=new Float32Array(build(k)),b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);bufs[k]=[b,data.length/6]}
gl.bindBuffer(gl.ARRAY_BUFFER,bufs[k][0]);gl.vertexAttribPointer(ap,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(ac,3,gl.FLOAT,false,24,12);
gl.uniform1f(U.s,Math.exp(x*2.7));gl.uniform1f(U.a,Math.pow(1-Math.abs(x),1.2)*(big?1:k===5?.8:.95));gl.uniform1f(U.asp,W/H);gl.uniform1f(U.ang,time*(k===2?.45:k===5?.08:.2)+mx+x*.8);gl.uniform1f(U.tilt,[.2,.95,.35,.18,.45,.42][k]);gl.uniform1f(U.px,r*(big||1));gl.uniform1f(U.wave,k===5?time*1.6+.1:0);gl.uniform1f(U.ox,ox||0);gl.drawArrays(gl.POINTS,0,bufs[k][1])}}}
var ok=false;try{ok=!!d.createElement("canvas").getContext("webgl")}catch(e){}
window.qsaWorld=ok;
function smooth(x){x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
function intro(){if(!ok||d.getElementById("qsaIntro"))return;
var o=d.createElement("div");o.id="qsaIntro";o.setAttribute("role","dialog");o.setAttribute("aria-label","Intro: zoom from the universe into the quantum world");
o.innerHTML='<canvas></canvas><p class="qi-scale"></p><p class="qi-sub" aria-live="polite"></p><div class="qi-title"><h2>Quantum Science <em>Academy</em></h2><button type="button" class="qsa-cta">Enter</button></div><button type="button" class="qi-skip">Skip intro</button><i class="qi-bar"></i>';
d.body.prepend(o);var draw=engine(o.firstChild);if(!draw){o.remove();return}root.style.overflow="hidden";
var T=0,last=0,step=-1,done=false,sub=o.querySelector(".qi-sub"),sc=o.querySelector(".qi-scale"),bar=o.querySelector(".qi-bar");
function close(){if(done)return;done=true;try{sessionStorage.setItem("qsa-intro","1")}catch(e){}root.style.overflow="";o.classList.add("out");removeEventListener("keydown",key);setTimeout(function(){o.remove()},750)}
function key(e){if(e.key==="Escape")close()}
addEventListener("keydown",key);o.querySelector(".qi-skip").onclick=close;o.querySelector(".qsa-cta").onclick=close;
o.addEventListener("wheel",function(e){T+=Math.min(Math.abs(e.deltaY)/250,.7)},{passive:true});
o.firstChild.addEventListener("pointerdown",function(){T=(Math.floor(Math.max(0,T-.9)/1.7)+1)*1.7+.95});
(function frame(ms){if(!o.isConnected)return;var dt=last&&ms?Math.min((ms-last)/1000,.1):0;last=ms||0;T+=dt;
var u=Math.max(0,T-.9)/1.7,i=Math.min(5,Math.floor(u)),t=u>=5?5:i+smooth((u-i-.35)/.65);if(T<.9)t=-.75*(1-smooth(T/.9));
var n=Math.max(0,Math.min(5,Math.round(t)));if(n!==step){step=n;sub.textContent=STEPS[n][0];sc.textContent=STEPS[n][1];sub.classList.remove("show");void sub.offsetWidth;sub.classList.add("show")}
if(u>=5.5)o.classList.add("end");if(u>=7.4)close();bar.style.width=Math.min(100,u/5.5*100)+"%";draw(t,T,0,0);requestAnimationFrame(frame)})()}
window.qsaIntro=intro;
function night(dark){d.body.classList.toggle("qsa-night",dark)}
var saved;try{saved=localStorage.getItem("qsa-theme")}catch(e){}
night(saved!=="light");new MutationObserver(function(){night(root.getAttribute("data-theme")!=="light")}).observe(root,{attributes:true,attributeFilter:["data-theme"]});
var seen;try{seen=sessionStorage.getItem("qsa-intro")}catch(e){}
if(!still&&!seen&&!location.hash)intro();
d.addEventListener("DOMContentLoaded",function(){
var home=d.getElementById("home"),btns=d.querySelector(".hero-buttons");
if(home&&ok){var st=d.createElement("div");st.className="qsa-stage";st.appendChild(d.createElement("canvas"));home.prepend(st);var draw=engine(st.firstChild);
if(draw){var hi=home.querySelector(".hero-image");if(hi)hi.style.display="none";var mx=0,vis=true,time=3,prev=0;
home.addEventListener("pointermove",function(e){mx+=((e.clientX/innerWidth-.5)*1.1-mx)*.12});
new IntersectionObserver(function(e){vis=e[0].isIntersecting}).observe(home);
(function loop(ms){if(vis&&!d.getElementById("qsaIntro")){time+=prev&&ms?Math.min((ms-prev)/1000,.05):0;draw(5,time,mx,innerWidth>992?.42:0,1.9)}prev=ms||0;if(!still)requestAnimationFrame(loop)})()}else st.remove()}
if(ok&&btns){var b=d.createElement("button");b.type="button";b.className="qsa-replay";b.textContent="Watch intro";b.onclick=intro;btns.appendChild(b)}
if(still)return;
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}})},{rootMargin:"0px 0px -6% 0px"});
d.querySelectorAll("section:not(#home) article,section:not(#home) details,.qsa-glass,.qsa-layers li").forEach(function(c,i){c.classList.add("qsa-rise");c.style.transitionDelay=(i%4)*80+"ms";io.observe(c);
if(!matchMedia("(pointer:fine)").matches)return;
c.addEventListener("pointermove",function(e){var b=c.getBoundingClientRect();c.style.transitionDelay="0ms";c.style.transform="perspective(800px) rotateY("+((e.clientX-b.left)/b.width-.5)*9+"deg) rotateX("+(.5-(e.clientY-b.top)/b.height)*9+"deg) translateY(-6px)"});
c.addEventListener("pointerleave",function(){c.style.transform=""})})});
})();
