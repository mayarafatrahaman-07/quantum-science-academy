/* Runs before the first paint: dark for everyone, unless the visitor chose light. Also marks that scripts work,
   and tells the study app which picture to show: the chosen goal on its home page, the subject on a subject page and in the course navigator. */
(function(){"use strict";var root=document.documentElement,theme="",goal="",subject=/[?&]subject=(Physics|Chemistry|Mathematics|Biology|English|Bengali)(&|$)/.exec(location.search);
try{theme=localStorage.getItem("qsa-theme")||localStorage.getItem("theme")||"";goal=localStorage.getItem("qsa-app-goal-v1")||""}catch(error){}
root.dataset.theme=theme==="light"?"light":"dark";root.classList.add("js");
if(/^(wb|jee|neet)$/.test(goal))root.dataset.goal=goal;
if(subject&&/\/(course-catalog|subject)(\.html)?$/.test(location.pathname))root.dataset.world=subject[1];
/* a link that starts or continues a test: the page waits for the question instead of showing the settings first */
if(/[?&](start|continue)=1(&|$)/.test(location.search)&&/\/practice-test(\.html)?$/.test(location.pathname))root.dataset.run="1"})();
