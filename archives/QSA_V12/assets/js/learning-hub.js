(function(){
"use strict";
var output=document.getElementById("aiAvailability");
if(!output)return;
var controller=new AbortController(),timer=setTimeout(function(){controller.abort()},3000);
fetch("/api/health",{signal:controller.signal}).then(function(r){if(!r.ok)throw new Error("health");return r.json()}).then(function(data){output.textContent=data.aiConfigured?"Quantum AI API is configured on this server. Model access still depends on the owner’s provider settings.":"Quantum AI interface is available; the server owner still needs to configure its API key.";output.dataset.state=data.aiConfigured?"success":"error"}).catch(function(){output.textContent="AI service status could not be checked. The chat page will show the current API error when you try it.";output.dataset.state="error"}).finally(function(){clearTimeout(timer)});
})();
