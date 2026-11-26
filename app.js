// Navegación adaptable
function toggleMenu() {
  const nav = document.getElementById("main-nav");
  if (nav) nav.classList.toggle("open");
}
function readHistory(){
  try { return JSON.parse(localStorage.getItem("conectaHistory") || "[]"); }
  catch { return []; }
}
function saveToHistory(text) {
  const cleanText = (text || "").trim();
  if (!cleanText || cleanText === "El texto reconocido aparecerá aquí...") {
    alert("Escribe o selecciona un mensaje antes de guardar."); return;
  }
  const history = readHistory();
  history.unshift({ text: cleanText, date: new Date().toLocaleString("es-PE") });
  try { localStorage.setItem("conectaHistory", JSON.stringify(history.slice(0, 50))); alert("Mensaje guardado en el historial."); }
  catch { alert("No se pudo guardar. El almacenamiento del navegador puede estar lleno."); }
}
function speakText(text) {
  if (!("speechSynthesis" in window)) { alert("Tu navegador no admite la lectura en voz alta."); return; }
  const cleanText = (text || "").trim();
  if (!cleanText) { alert("Primero escribe o selecciona un mensaje."); return; }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(cleanText);
  utterance.lang = "es-PE"; utterance.rate = 0.95;
  window.speechSynthesis.speak(utterance);
}
// Voz a texto
const startButton = document.getElementById("start-recognition");
if (startButton) {
  const output = document.getElementById("transcript");
  const status = document.getElementById("speech-status");
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognition = null;
  if (SpeechRecognition) {
    recognition = new SpeechRecognition();
    recognition.lang = "es-PE"; recognition.continuous = true; recognition.interimResults = true;
    recognition.onstart = () => {status.textContent="Escuchando… habla con naturalidad.";startButton.disabled=true;};
    recognition.onerror = (event) => status.textContent = "Aviso del micrófono: " + event.error;
    recognition.onend = () => {status.textContent="Micrófono detenido. Puedes copiar o guardar el texto.";startButton.disabled=false;};
    recognition.onresult = (event) => {
      let finalText = "", interimText = "";
      for (let i = 0; i < event.results.length; i++) {
        const phrase = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalText += phrase + " ";
        else interimText += phrase;
      }
      output.textContent = (finalText + interimText).trim() || "El texto reconocido aparecerá aquí...";
    };
  } else {
    status.textContent = "Este navegador no admite reconocimiento de voz. Prueba con Chrome actualizado.";
    startButton.disabled = true;
  }
  startButton.addEventListener("click", () => {if (recognition) {output.textContent="";try{recognition.start()}catch(e){status.textContent="El micrófono ya está activo."}}});
  document.getElementById("stop-recognition")?.addEventListener("click", () => {if(recognition)recognition.stop()});
  document.getElementById("copy-transcript")?.addEventListener("click", async () => {
    const text=output.textContent;
    try { await navigator.clipboard.writeText(text); alert("Texto copiado."); }
    catch { alert("No se pudo copiar. Selecciona el texto y cópialo manualmente."); }
  });
  document.getElementById("save-transcript")?.addEventListener("click",()=>saveToHistory(output.textContent));
}
// Texto a voz
const speakButton=document.getElementById("speak-message");
if(speakButton){const input=document.getElementById("message-input");
  speakButton.addEventListener("click",()=>speakText(input.value));
  document.getElementById("stop-speech")?.addEventListener("click",()=>{if("speechSynthesis"in window)window.speechSynthesis.cancel()});
  document.getElementById("save-message")?.addEventListener("click",()=>saveToHistory(input.value));
}
// Mensajes rápidos
const quickGrid=document.getElementById("quick-messages");
if(quickGrid){const selectedText=document.getElementById("selected-text");
  quickGrid.querySelectorAll("[data-message]").forEach(button=>button.addEventListener("click",()=>{
    quickGrid.querySelectorAll(".quick-card").forEach(card=>card.classList.remove("selected"));
    button.classList.add("selected");selectedText.value=button.dataset.message;
  }));
  document.getElementById("speak-quick")?.addEventListener("click",()=>speakText(selectedText.value));
  document.getElementById("copy-quick")?.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(selectedText.value);alert("Mensaje copiado.")}catch{alert("No se pudo copiar. Selecciona el texto manualmente.")}});
  document.getElementById("save-quick")?.addEventListener("click",()=>saveToHistory(selectedText.value));
}
// Historial: renderizar de forma segura (sin insertar texto de usuario como HTML)
const historyList=document.getElementById("history-list");
if(historyList){
  function renderHistory(){
    const history=readHistory();
    historyList.replaceChildren();
    if(!history.length){const empty=document.createElement("p");empty.className="empty-state";empty.textContent="Todavía no hay mensajes guardados.";historyList.appendChild(empty);return;}
    history.forEach(item=>{
      const article=document.createElement("article");article.className="history-item";
      const paragraph=document.createElement("p");paragraph.textContent=item.text;
      const date=document.createElement("small");date.textContent=item.date;
      article.append(paragraph,date);historyList.appendChild(article);
    });
  }
  renderHistory();
  document.getElementById("clear-history")?.addEventListener("click",()=>{
    if(confirm("¿Deseas eliminar todos los mensajes guardados?")){localStorage.removeItem("conectaHistory");renderHistory()}
  });
}

/* Filtros de vocabulario de LSP */
document.addEventListener("DOMContentLoaded",()=>{
 const grid=document.getElementById("sign-grid");
 if(!grid)return;
 const search=document.getElementById("sign-search");
 const category=document.getElementById("sign-category");
 const empty=document.getElementById("sign-empty");
 function filterSigns(){
   const term=(search.value||"").toLowerCase().trim();
   const cat=category.value;
   let visible=0;
   grid.querySelectorAll(".sign-card").forEach(card=>{
     const matchesTerm=(card.dataset.word||"").toLowerCase().includes(term)||card.textContent.toLowerCase().includes(term);
     const matchesCategory=cat==="all"||card.dataset.category===cat;
     card.hidden=!(matchesTerm&&matchesCategory);
     if(!card.hidden)visible++;
   });
   empty.hidden=visible!==0;
 }
 search.addEventListener("input",filterSigns);
 category.addEventListener("change",filterSigns);
});

/* Avatar ilustrativo: no es traducción de lengua de señas */
const avatarStage=document.getElementById("avatar-stage");
const avatarMotion=document.getElementById("avatar-motion");
document.getElementById("avatar-play")?.addEventListener("click",()=>{
 if(!avatarStage)return;
 avatarStage.classList.remove("wave","pause");
 avatarStage.classList.add(avatarMotion?.value||"wave");
});
avatarMotion?.addEventListener("change",()=>{if(avatarStage){avatarStage.classList.remove("wave","pause");avatarStage.classList.add(avatarMotion.value);}});
/* Cámara: vista local de prueba, sin clasificación de señas */
const signVideo=document.getElementById("sign-video");
let cameraStream=null;
const cameraStatus=document.getElementById("camera-status");
const cameraPlaceholder=document.getElementById("camera-placeholder");
document.getElementById("camera-start")?.addEventListener("click",async()=>{
 if(!signVideo)return;
 if(!navigator.mediaDevices?.getUserMedia){cameraStatus.textContent="Este navegador no permite acceso a cámara.";return;}
 try{
  cameraStream=await navigator.mediaDevices.getUserMedia({video:true,audio:false});
  signVideo.srcObject=cameraStream;signVideo.style.display="block";cameraPlaceholder.style.display="none";
  cameraStatus.textContent="Cámara activa. Este prototipo muestra video en vivo, pero aún no identifica señas. Para privacidad, el video permanece en esta página.";
 }catch(error){cameraStatus.textContent="No se pudo activar la cámara. Revisa los permisos del navegador y vuelve a intentarlo.";}
});
document.getElementById("camera-stop")?.addEventListener("click",()=>{
 if(cameraStream){cameraStream.getTracks().forEach(track=>track.stop());cameraStream=null;}
 if(signVideo){signVideo.srcObject=null;signVideo.style.display="none";}
 if(cameraPlaceholder)cameraPlaceholder.style.display="grid";
 if(cameraStatus)cameraStatus.textContent="Cámara apagada.";
});
