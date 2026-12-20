const toolData = [
  {id:"chat",name:"AI Chat",desc:"Ask questions and brainstorm ideas.",icon:"✧",color:"#526eeB",prompt:"Ask Delta anything"},
  {id:"image",name:"AI Image",desc:"Turn your ideas into images.",icon:"▧",color:"#925be8",prompt:"Describe the image you want to create"},
  {id:"writer",name:"AI Writer",desc:"Draft articles, emails and more.",icon:"✎",color:"#198dad",prompt:"What would you like to write?"},
  {id:"pdf",name:"AI PDF",desc:"Get help understanding documents.",icon:"▤",color:"#c17c3c",prompt:"What would you like to learn from your PDF?"},
  {id:"translate",name:"AI Translate",desc:"Translate text between languages.",icon:"文",color:"#368e70",prompt:"Enter text to translate"},
  {id:"coding",name:"AI Coding",desc:"Explore code and programming ideas.",icon:"</>",color:"#596bc5",prompt:"Describe the code you need"}
];
const pages = ["home","chat","tools","tool","history","profile"];
let currentTool = toolData[0];
let deferredInstallPrompt = null;
const $ = id => document.getElementById(id);

function go(page){
  pages.forEach(p => $(p+"Page").classList.toggle("active",p===page));
  document.querySelectorAll("[data-page]").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
  window.scrollTo({top:0,behavior:"smooth"});
  if(page==="history") renderHistory();
}
document.querySelectorAll("[data-page]").forEach(el=>el.addEventListener("click",()=>go(el.dataset.page)));
function makeCard(t){
  const b=document.createElement("button"); b.className="tool-card";
  b.innerHTML=`<span class="tool-icon" style="background:${t.color}">${t.icon}</span><b>${t.name}</b><small>${t.desc}</small>`;
  b.addEventListener("click",()=>openTool(t)); return b;
}
toolData.forEach(t=>{ $("homeTools").append(makeCard(t)); $("allTools").append(makeCard(t)); });
function openTool(t){
  currentTool=t; $("toolTitle").textContent=t.name; $("toolDescription").textContent=t.desc;
  $("toolIcon").textContent=t.icon; $("toolPromptTitle").textContent=t.prompt;
  $("toolInput").value=""; $("toolFeedback").textContent="";
  go("tool");
}
function saveHistory(role,text){
  const items=JSON.parse(localStorage.getItem("deltaHistory")||"[]");
  items.unshift({role,text,time:new Date().toLocaleString()});
  localStorage.setItem("deltaHistory",JSON.stringify(items.slice(0,60)));
}
function addMessage(role,text){
  const box=$("chatMessages");
  const welcome=box.querySelector(".welcome-message"); if(welcome) welcome.remove();
  const el=document.createElement("div"); el.className="message "+role; el.textContent=text; box.append(el);
  box.scrollTop=box.scrollHeight; saveHistory(role,text);
}
async function submitChat(text) {
  const message = text.trim();
  if (!message) return;

  addMessage("user", message);

  const box = $("chatMessages");
  const reply = document.createElement("div");
  reply.className = "message assistant";
  reply.textContent = "Thinking...";
  box.append(reply);

  try {
    const response = await fetch(
      "https://black-voice-19f7.hacker46kyy.workers.dev",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ message })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "AI request failed");
    }

    reply.textContent = data.answer;
    saveHistory("assistant", data.answer);

  } catch (error) {
    reply.textContent = "Error: " + error.message;
  }
}
$("homePrompt").addEventListener("submit",e=>{e.preventDefault();const v=$("homeInput").value; if(v.trim()){go("chat");submitChat(v);$("homeInput").value="";}});
$("chatForm").addEventListener("submit",e=>{e.preventDefault();const v=$("chatInput").value;submitChat(v);$("chatInput").value="";});
$("newChat").addEventListener("click",()=>{$("chatMessages").innerHTML='<div class="welcome-message"><span class="big-sparkle">✧</span><h2>What can I help with?</h2><p>Demo mode: live AI replies are not connected yet.</p></div>';go("chat");});

$("toolTry").addEventListener("click", async () => {
  const v = $("toolInput").value.trim();
  const feedback = $("toolFeedback");
  const result = $("imageResult");

  if (!v) {
    feedback.textContent = "Please enter a prompt first.";
    return;
  }

  if (/image/i.test(currentTool.name)) {
    feedback.textContent = "Generating your image...";
    result.replaceChildren();

    try {
      const response = await fetch(
        "https://black-voice-19f7.hacker46kyy.workers.dev",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "generate-image",
            prompt: v
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Image generation failed.");
      }

      const img = document.createElement("img");
      img.src = `data:${data.mimeType};base64,${data.image}`;
      img.alt = "Generated image";
      img.style.width = "100%";
      img.style.borderRadius = "14px";

      const download = document.createElement("a");
      download.href = img.src;
      download.download = "delta-gpt-image.png";
      download.textContent = "Download Image";
      download.style.display = "block";
      download.style.marginTop = "12px";

      result.append(img, download);
      feedback.textContent = "Your image is ready!";
      saveHistory("image", currentTool.name + ": " + v);

    } catch (error) {
      feedback.textContent = error.message;
    }

  } else {
    feedback.textContent =
      "Your prompt is ready. Live " +
      currentTool.name +
      " generation is not connected yet.";
    saveHistory("prompt", currentTool.name + ": " + v);
  }
});

function renderHistory(){
  const list=$("historyList"),items=JSON.parse(localStorage.getItem("deltaHistory")||"[]");list.innerHTML="";
  if(!items.length){list.textContent="No saved activity yet.";return;}
  items.forEach(item=>{const el=document.createElement("div");el.className="history-item";el.textContent=item.time+" — "+item.role+": "+item.text;list.append(el);});
}
$("clearHistory").addEventListener("click",()=>{localStorage.removeItem("deltaHistory");renderHistory();});
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredInstallPrompt=e;$("installBtn").hidden=false;});
$("installBtn").addEventListener("click",async()=>{if(!deferredInstallPrompt)return;deferredInstallPrompt.prompt();await deferredInstallPrompt.userChoice;deferredInstallPrompt=null;$("installBtn").hidden=true;});
if("serviceWorker" in navigator && location.protocol.startsWith("http")) window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
