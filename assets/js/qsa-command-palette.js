/* Quick access: Ctrl+K, or the search button in the bar. Finds pages, labs and headings on the page you are reading. */
(function(){"use strict";
var d=document,links=[["Home","index.html"],["Study app","app.html"],["Physics","subject.html?subject=Physics"],["Chemistry","subject.html?subject=Chemistry"],["Mathematics","subject.html?subject=Mathematics"],["Biology","subject.html?subject=Biology"],["English","subject.html?subject=English"],["Bengali","subject.html?subject=Bengali"],["Courses and fees","courses.html"],["Course navigator","course-catalog.html"],["WB Class XI paper","wb-class-xi.html"],["Concept Lab","concept-lab.html"],["Lab: light through a prism","concept-lab.html#prism"],["Lab: projectile motion","concept-lab.html#projectile"],["Lab: atom explorer","concept-lab.html#bohr"],["Lab: wave interference","concept-lab.html#wave"],["Formula Vault","formula-vault.html"],["Practice test","practice-test.html"],["My progress","performance.html"],["Study Studio","study-studio.html"],["Learning Hub","learning-hub.html"],["Quantum AI","quantum-ai.html"],["Faculty","faculty.html"],["About","about.html"],["Contact","contact.html"],["Request a callback","callback.html"],["Download app","download-app.html"],["Privacy policy","privacy.html"],["Student login","login.html"]];
var pal=d.createElement("dialog");pal.className="qsa-pal";pal.setAttribute("aria-label","Quick search");
pal.innerHTML='<input type="search" placeholder="Search pages and labs" aria-label="Search pages and labs" autocomplete="off"><div></div>';d.body.appendChild(pal);
var input=pal.firstChild,list=pal.lastChild,at=0;
function here(q){if(q.length<2)return[];return Array.prototype.slice.call(d.querySelectorAll("main h2,main h3")).filter(function(h){return h.offsetParent&&h.textContent.toLowerCase().indexOf(q)>-1}).slice(0,4).map(function(h,i){var box=h.closest("[id]");if(!h.id)h.id="found-"+i+"-"+h.textContent.toLowerCase().replace(/[^a-z0-9]+/g,"-").slice(0,40);return[h.textContent.trim(),"#"+(box&&box!==h&&box.id!=="main-content"&&h.tagName==="H2"?box.id:h.id),"On this page"]})}
function render(){var q=input.value.trim().toLowerCase(),hits=links.filter(function(l){return l[0].toLowerCase().indexOf(q)>-1}).slice(0,8).concat(here(q));list.textContent="";at=0;
  if(!hits.length){var p=d.createElement("p");p.textContent="Nothing matches. Try “practice” or “formula”.";list.appendChild(p);return}
  hits.forEach(function(l,i){var a=d.createElement("a");a.href=l[1];a.textContent=l[0];if(l[2]){var s=d.createElement("small");s.textContent=l[2];a.appendChild(s)}if(!i)a.className="on";list.appendChild(a)})}
function move(n){var a=list.querySelectorAll("a");if(!a.length)return;a[at].className="";at=(at+n+a.length)%a.length;a[at].className="on";a[at].scrollIntoView({block:"nearest"})}
function open(){input.value="";render();pal.showModal();input.focus()}
input.addEventListener("input",render);
input.addEventListener("keydown",function(e){if(e.key==="Escape"){e.preventDefault();pal.close();return}if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();move(e.key==="ArrowDown"?1:-1)}var a=list.querySelector("a.on");if(e.key==="Enter"&&a){e.preventDefault();pal.close();location.href=a.href}});
pal.addEventListener("click",function(e){if(e.target===pal||e.target.closest("a"))pal.close()});
d.addEventListener("keydown",function(e){if((e.ctrlKey||e.metaKey)&&String(e.key).toLowerCase()==="k"){e.preventDefault();if(pal.open)pal.close();else open()}});
d.addEventListener("click",function(e){if(e.target.closest("[data-search]")){e.preventDefault();open()}});
})();
