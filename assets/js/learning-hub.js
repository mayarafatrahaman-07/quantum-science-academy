(function(){
"use strict";
var output=document.getElementById("aiAvailability");
if(!output)return;
var controller=new AbortController(),timer=setTimeout(function(){controller.abort()},3000);
fetch("/api/health",{signal:controller.signal}).then(function(r){if(!r.ok)throw new Error("health");return r.json()}).then(function(data){output.textContent=data.aiConfigured?"Connected on this server.":"Not connected yet. The academy still has to add its AI key.";output.dataset.state=data.aiConfigured?"success":""}).catch(function(){output.textContent="Not connected yet. The academy's AI server was not found from this page.";output.dataset.state=""}).finally(function(){clearTimeout(timer)});
})();
