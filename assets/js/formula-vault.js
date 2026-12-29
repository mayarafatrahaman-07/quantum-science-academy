(function(){"use strict";
var d=document;function $(i){return d.getElementById(i)}
var D=("P;Second law of motion;F = ma|P;Third equation of motion;v² = u² + 2as|P;Kinetic energy;K = ½mv²|P;Gravitational force;F = Gm₁m₂ / r²|P;Ohm’s law;V = IR|P;Thin lens formula;1/f = 1/v − 1/u|P;de Broglie wavelength;λ = h / mv|P;Simple pendulum period;T = 2π√(L/g)|C;Ideal gas equation;PV = nRT|C;Number of moles;n = mass / molar mass|C;pH;pH = −log₁₀[H⁺]|C;Molarity;M = moles of solute / litres of solution|C;Gibbs free energy;ΔG = ΔH − TΔS|C;First-order half-life;t½ = 0.693 / k|M;Quadratic formula;x = (−b ± √(b² − 4ac)) / 2a|M;Sum of first n natural numbers;n(n + 1) / 2|M;Pythagorean identity;sin²θ + cos²θ = 1|M;Power rule;d(xⁿ)/dx = nxⁿ⁻¹|M;Integral of a power;∫xⁿ dx = xⁿ⁺¹/(n+1) + C, n ≠ −1|M;Distance between two points;√((x₂−x₁)² + (y₂−y₁)²)|B;Hardy–Weinberg equation;p² + 2pq + q² = 1|B;Magnification;image size / actual size|B;Cardiac output;stroke volume × heart rate|B;Aerobic respiration;C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O + energy|B;Chargaff’s rule, double-stranded DNA;A + G = T + C").split("|").map(function(s){return s.split(";")});
var allow={all:"PCMB",wb:"PCMB",jee:"PCM",neet:"PCB"},timer=0,left=0,cur,ok=0,seen=0;
function pool(){var a=allow[$("path").value],s=$("sub").value;return D.filter(function(f){return a.indexOf(f[0])>-1&&(s==="all"||f[0]===s)})}
function render(){var list=$("list"),p=pool();list.textContent=p.length?"":"No formulas for this combination.";p.forEach(function(f){var b=d.createElement("button"),n=d.createElement("span"),v=d.createElement("strong");b.type="button";b.dataset.s=f[0];b.className="qsa-f"+($("blur").checked?" blur":"");n.textContent=f[1];v.textContent=f[2];b.append(n,v);b.onclick=function(){b.classList.toggle("blur")};list.appendChild(b)})}
function buttons(show,mark){$("show").hidden=!show;$("yes").hidden=$("no").hidden=!mark}
function next(){var p=pool(),f;do{f=p[Math.random()*p.length|0]}while(p.length>1&&f===cur);cur=f;$("q").textContent=f[1];$("a").textContent="";buttons(true,false)}
["path","sub","blur"].forEach(function(i){$(i).onchange=render});
$("drill").onclick=function(){if(!pool().length)return;clearInterval(timer);left=60;ok=seen=0;$("arena").hidden=false;$("arena").scrollIntoView({block:"nearest"});$("time").textContent="60 s";next();timer=setInterval(function(){$("time").textContent=--left+" s";if(left<=0){clearInterval(timer);$("q").textContent="Time. You recalled "+ok+" of "+seen+".";$("a").textContent="";buttons(false,false)}},1000)};
$("show").onclick=function(){$("a").textContent=cur[2];buttons(false,true)};
$("yes").onclick=function(){ok++;seen++;next()};$("no").onclick=function(){seen++;next()};
render();
})();
