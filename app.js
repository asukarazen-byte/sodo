/* CONECTA+ | Funciones de interacción y accesibilidad */

(() => {
  "use strict";

  // ==========================================
  // MENÚ ADAPTABLE
  // ==========================================

  const menuButton = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".nav");

  menuButton?.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("open");
    menuButton.setAttribute("aria-expanded", String(isOpen));
  });


  // ==========================================
  // FUNCIÓN PARA LEER TEXTOS EN ESPAÑOL
  // ==========================================

  function speakText(text, statusElement) {
    const content = String(text || "").trim();

    if (!content) {
      if (statusElement) {
        statusElement.textContent = "No hay texto para escuchar.";
      }
      return;
    }

    if (
      !("speechSynthesis" in window) ||
      !("SpeechSynthesisUtterance" in window)
    ) {
      if (statusElement) {
        statusElement.textContent = "Tu navegador no admite lectura de voz.";
      }
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(content);

    utterance.lang = "es-PE";
    utterance.rate = 0.95;
    utterance.pitch = 1;
    utterance.volume = 1;

    const chooseVoice = () => {
      const voices = window.speechSynthesis.getVoices();

      const spanishVoice =
        voices.find(v => v.lang.toLowerCase() === "es-pe") ||
        voices.find(v => v.lang.toLowerCase().startsWith("es"));

      if (spanishVoice) {
        utterance.voice = spanishVoice;
      }

      utterance.onstart = () => {
        if (statusElement) {
          statusElement.textContent = "Reproduciendo el mensaje…";
        }
      };

      utterance.onend = () => {
        if (statusElement) {
          statusElement.textContent = "Lectura finalizada.";
        }
      };

      utterance.onerror = () => {
        if (statusElement) {
          statusElement.textContent =
            "No se pudo reproducir la voz. Intenta nuevamente.";
        }
      };

      window.speechSynthesis.speak(utterance);
    };

    if (window.speechSynthesis.getVoices().length) {
      chooseVoice();
    } else {
      window.speechSynthesis.onvoiceschanged = chooseVoice;

      setTimeout(() => {
        if (
          window.speechSynthesis.pending ||
          window.speechSynthesis.speaking
        ) {
          return;
        }

        if (!utterance.voice) {
          chooseVoice();
        }
      }, 500);
    }
  }


  // ==========================================
  // FUNCIÓN PARA COPIAR TEXTOS
  // Se conserva para las páginas de señas y mensajes.
  // ==========================================

  function copyText(text, statusElement) {
    const value = String(text || "").trim();

    if (!value) {
      if (statusElement) {
        statusElement.textContent = "No hay texto para copiar.";
      }
      return;
    }

    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(value)
        .then(() => {
          if (statusElement) {
            statusElement.textContent = "Texto copiado.";
          }
        })
        .catch(() => fallbackCopy(value, statusElement));
    } else {
      fallbackCopy(value, statusElement);
    }
  }

  function fallbackCopy(value, statusElement) {
    const helper = document.createElement("textarea");

    helper.value = value;
    document.body.appendChild(helper);
    helper.select();

    try {
      document.execCommand("copy");

      if (statusElement) {
        statusElement.textContent = "Texto copiado.";
      }
    } catch {
      if (statusElement) {
        statusElement.textContent =
          "No se pudo copiar automáticamente.";
      }
    }

    helper.remove();
  }


  // ==========================================
  // CÁMARA: VISTA PREVIA CORREGIDA
  // ==========================================

  const video = document.getElementById("cameraVideo");
  const placeholder = document.getElementById("cameraPlaceholder");
  const cameraStatus = document.getElementById("cameraStatus");

  const startCameraButton = document.getElementById("startCamera");
  const stopCameraButton = document.getElementById("stopCamera");

  let cameraStream = null;

  async function activateCamera() {

    if (!video || !startCameraButton || !stopCameraButton) {
      console.error("No se encontraron los elementos HTML de la cámara.");
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      cameraStatus.textContent =
        "La cámara requiere HTTPS o ejecutar el proyecto mediante localhost.";
      return;
    }

    try {

      startCameraButton.disabled = true;

      cameraStatus.textContent =
        "Solicitando permiso para acceder a la cámara...";

      // Solicitar acceso a la cámara frontal
      cameraStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      });

      // Conectar la cámara al elemento video
      video.srcObject = cameraStream;

      // Esperar a que el navegador reproduzca el video
      await video.play();

      // Mostrar la cámara
      video.style.display = "block";

      if (placeholder) {
        placeholder.style.display = "none";
      }

      stopCameraButton.disabled = false;

      cameraStatus.textContent =
        "¡Cámara activada correctamente! Ya puedes mostrar tus señas.";

      // Detectar si la cámara se desconecta
      cameraStream.getVideoTracks()[0].addEventListener("ended", () => {
        stopCamera();
        cameraStatus.textContent =
          "La conexión con la cámara se ha interrumpido.";
      });

    } catch (error) {

      console.error("Error de cámara:", error);

      // Liberar cualquier conexión iniciada
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
        cameraStream = null;
      }

      video.srcObject = null;
      video.style.display = "none";

      if (placeholder) {
        placeholder.style.display = "flex";
      }

      startCameraButton.disabled = false;
      stopCameraButton.disabled = true;

      if (error.name === "NotAllowedError") {
        cameraStatus.textContent =
          "Permiso denegado. Debes permitir el acceso a la cámara en tu navegador.";

      } else if (error.name === "NotFoundError") {
        cameraStatus.textContent =
          "No se encontró ninguna cámara conectada.";

      } else if (error.name === "NotReadableError") {
        cameraStatus.textContent =
          "La cámara está siendo utilizada por otra aplicación.";

      } else {
        cameraStatus.textContent =
          "No se pudo iniciar la cámara: " + error.message;
      }
    }
  }

  // ACTIVAR
  startCameraButton?.addEventListener("click", activateCamera);

  // DETENER
  function stopCamera() {

    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      cameraStream = null;
    }

    if (video) {
      video.pause();
      video.srcObject = null;
      video.style.display = "none";
    }

    if (placeholder) {
      placeholder.style.display = "flex";
    }

    if (startCameraButton) {
      startCameraButton.disabled = false;
    }

    if (stopCameraButton) {
      stopCameraButton.disabled = true;
    }

    if (cameraStatus) {
      cameraStatus.textContent = "Cámara desactivada.";
    }
  }

  stopCameraButton?.addEventListener("click", stopCamera);

  window.addEventListener("pagehide", stopCamera);

  // LECTURA DE RESULTADOS DE CÁMARA

  const signResult = document.getElementById("signResult");
  const speechStatus = document.getElementById("speechStatus");

  document.getElementById("listenSign")?.addEventListener("click", () => {
    speakText(signResult?.value, speechStatus);
  });

  document.getElementById("stopSpeech")?.addEventListener("click", () => {
    window.speechSynthesis?.cancel();

    if (speechStatus) {
      speechStatus.textContent = "Audio detenido.";
    }
  });

  document.getElementById("copySign")?.addEventListener("click", () => {
    copyText(signResult?.value, speechStatus);
  });


  // ==========================================
  // RECONOCIMIENTO DE VOZ
  // ==========================================

  const transcript = document.getElementById("transcript");
  const recognitionStatus = document.getElementById("recognitionStatus");

  const startRecognitionButton =
    document.getElementById("startRecognition");

  const stopRecognitionButton =
    document.getElementById("stopRecognition");

  const clearTranscriptButton =
    document.getElementById("clearTranscript");

  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  let recognition = null;
  let finalTranscript = "";
  let isListening = false;


  // ==========================================
  // HISTORIAL DE CONVERSACIONES
  // ==========================================

  const saveConversationButton =
    document.getElementById("saveConversation");

  const historyContainer =
    document.getElementById("conversationHistory");

  const historyCount =
    document.getElementById("historyCount");

  const deleteAllHistoryButton =
    document.getElementById("deleteAllHistory");


  // CARGAR CONVERSACIONES GUARDADAS

  let conversations = [];

  try {
    conversations = JSON.parse(
      localStorage.getItem("conectaHistory") || "[]"
    );

    if (!Array.isArray(conversations)) {
      conversations = [];
    }

  } catch (error) {
    conversations = [];
  }


  // GUARDAR HISTORIAL EN EL NAVEGADOR

  function saveHistory() {
    try {
      localStorage.setItem(
        "conectaHistory",
        JSON.stringify(conversations)
      );

      return true;

    } catch (error) {

      if (recognitionStatus) {
        recognitionStatus.textContent =
          "No se pudo guardar el historial. Revisa el almacenamiento del navegador.";
      }

      return false;
    }
  }


  // MOSTRAR HISTORIAL DE CONVERSACIONES

  function renderHistory() {

    if (!historyContainer) return;

    historyContainer.innerHTML = "";

    if (historyCount) {
      historyCount.textContent =
        conversations.length +
        (conversations.length === 1
          ? " conversación guardada"
          : " conversaciones guardadas");
    }

    if (conversations.length === 0) {

      historyContainer.innerHTML =
        '<p class="hint">Todavía no tienes conversaciones guardadas.</p>';

      return;
    }

    conversations.forEach(conversation => {

      const card = document.createElement("article");
      card.className = "history-card";

      const title = document.createElement("h3");
      title.textContent = "Conversación";

      const date = document.createElement("p");

      date.textContent =
        "📅 Fecha: " + conversation.date +
        " | 🕒 Hora: " + conversation.time;

      const content = document.createElement("p");
      content.className = "history-content";
      content.textContent = conversation.text;

      const actions = document.createElement("div");
      actions.className = "actions";


      // BOTÓN PARA RECUPERAR CONVERSACIÓN

      const viewButton = document.createElement("button");

      viewButton.className = "btn secondary";
      viewButton.textContent = "Ver conversación";

      viewButton.addEventListener("click", () => {

        if (transcript) {
          transcript.value = conversation.text;
        }

        finalTranscript = conversation.text;

        if (recognitionStatus) {
          recognitionStatus.textContent =
            "Conversación recuperada del historial.";
        }

        transcript?.scrollIntoView({
          behavior: "smooth",
          block: "center"
        });

      });


      // BOTÓN PARA ELIMINAR UNA CONVERSACIÓN

      const deleteButton = document.createElement("button");

      deleteButton.className = "btn secondary";
      deleteButton.textContent = "🗑️ Eliminar";

      deleteButton.addEventListener("click", () => {

        const confirmDelete = confirm(
          "¿Deseas eliminar esta conversación?"
        );

        if (!confirmDelete) return;

        const previous = conversations;

        conversations = conversations.filter(
          item => item.id !== conversation.id
        );

        if (saveHistory()) {
          renderHistory();
        } else {
          conversations = previous;
        }

      });

      actions.append(viewButton, deleteButton);

      card.append(title, date, content, actions);

      historyContainer.appendChild(card);

    });
  }


  // ==========================================
  // CONFIGURACIÓN DEL RECONOCIMIENTO
  // ==========================================

  if (SpeechRecognition) {

    recognition = new SpeechRecognition();

    recognition.lang = "es-PE";
    recognition.continuous = true;
    recognition.interimResults = true;


    // CUANDO COMIENZA A ESCUCHAR

    recognition.onstart = () => {

      isListening = true;

      if (recognitionStatus) {
        recognitionStatus.textContent =
          "Escuchando… habla con claridad.";
      }

      if (startRecognitionButton) {
        startRecognitionButton.disabled = true;
      }

      if (stopRecognitionButton) {
        stopRecognitionButton.disabled = false;
      }
    };


    // CONVERTIR VOZ EN TEXTO

    recognition.onresult = event => {

      let interim = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {

        const piece = event.results[i][0].transcript;

        if (event.results[i].isFinal) {
          finalTranscript += piece + " ";
        } else {
          interim += piece;
        }
      }

      if (transcript) {
        transcript.value = (finalTranscript + interim).trim();
      }
    };


    // ERRORES DE RECONOCIMIENTO

    recognition.onerror = event => {

      if (recognitionStatus) {
        recognitionStatus.textContent =
          "No se pudo reconocer la voz: " + event.error + ".";
      }
    };


    // CUANDO TERMINA EL RECONOCIMIENTO

    recognition.onend = () => {

      isListening = false;

      if (
        recognitionStatus &&
        recognitionStatus.textContent.startsWith("Escuchando")
      ) {
        recognitionStatus.textContent =
          "Reconocimiento detenido. Puedes guardar tu conversación.";
      }

      if (startRecognitionButton) {
        startRecognitionButton.disabled = false;
      }

      if (stopRecognitionButton) {
        stopRecognitionButton.disabled = true;
      }
    };

  } else if (recognitionStatus) {

    recognitionStatus.textContent =
      "Tu navegador no admite reconocimiento de voz. Prueba Chrome o Edge actualizado.";

    if (startRecognitionButton) {
      startRecognitionButton.disabled = true;
    }
  }


  // ==========================================
  // INICIAR RECONOCIMIENTO
  // ==========================================

  startRecognitionButton?.addEventListener("click", () => {

    if (!recognition) return;

    finalTranscript = transcript?.value
      ? transcript.value + " "
      : "";

    try {
      recognition.start();

    } catch (error) {

      if (recognitionStatus) {
        recognitionStatus.textContent =
          "El micrófono ya está activo.";
      }
    }

  });


  // ==========================================
  // DETENER RECONOCIMIENTO
  // ==========================================

  stopRecognitionButton?.addEventListener("click", () => {
    recognition?.stop();
  });


  // ==========================================
  // LIMPIAR TRANSCRIPCIÓN
  // ==========================================

  clearTranscriptButton?.addEventListener("click", () => {

    if (isListening) {
      recognition.stop();
    }

    if (transcript) {
      transcript.value = "";
    }

    finalTranscript = "";

    if (recognitionStatus) {
      recognitionStatus.textContent = "Texto limpiado.";
    }

  });


  // ==========================================
  // GUARDAR CONVERSACIÓN EN EL HISTORIAL
  // ==========================================

  saveConversationButton?.addEventListener("click", () => {

    const text = transcript?.value.trim();

    if (!text) {

      if (recognitionStatus) {
        recognitionStatus.textContent =
          "Primero debes escribir o dictar una conversación.";
      }

      return;
    }

    if (isListening) {
      recognition.stop();
    }

    const now = new Date();

    const conversation = {

      id: (
        window.crypto?.randomUUID
          ? window.crypto.randomUUID()
          : Date.now().toString() + Math.random().toString(36).slice(2)
      ),

      text: text,

      date: now.toLocaleDateString("es-PE"),

      time: now.toLocaleTimeString("es-PE", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
      }),

      timestamp: now.getTime()

    };

    conversations.unshift(conversation);

    if (saveHistory()) {

      renderHistory();

      transcript.value = "";
      finalTranscript = "";

      if (recognitionStatus) {
        recognitionStatus.textContent =
          "¡Conversación guardada correctamente en el historial!";
      }

    } else {

      conversations.shift();

    }

  });


  // ==========================================
  // BORRAR TODO EL HISTORIAL
  // ==========================================

  deleteAllHistoryButton?.addEventListener("click", () => {

    if (conversations.length === 0) {

      alert("No hay conversaciones para eliminar.");

      return;
    }

    const confirmDelete = confirm(
      "¿Estás segura de que deseas borrar todo el historial?"
    );

    if (!confirmDelete) return;

    const previous = conversations;

    conversations = [];

    if (saveHistory()) {

      renderHistory();

      if (recognitionStatus) {
        recognitionStatus.textContent =
          "Todo el historial ha sido eliminado.";
      }

    } else {

      conversations = previous;
      renderHistory();

    }

  });


  // CARGAR HISTORIAL AL ABRIR LA PÁGINA

  renderHistory();


  // ==========================================
  // MENSAJES RÁPIDOS Y LECTURA AUTOMÁTICA
  // ==========================================

  const messageText = document.getElementById("messageText");
  const messageStatus = document.getElementById("messageStatus");

  document.querySelectorAll(".quick-card[data-message]").forEach(button => {

    button.addEventListener("click", () => {

      // COLOCAR LA FRASE SELECCIONADA

      if (messageText) {
        messageText.value = button.dataset.message;
      }

      // MARCAR BOTÓN SELECCIONADO

      document.querySelectorAll(".quick-card").forEach(card => {
        card.classList.remove("selected");
      });

      button.classList.add("selected");

      // REPRODUCIR MENSAJE AUTOMÁTICAMENTE

      speakText(button.dataset.message, messageStatus);

    });

  });


  // ==========================================
  // ESCUCHAR MENSAJE ESCRITO
  // ==========================================

  document.getElementById("listenMessage")?.addEventListener("click", () => {
    speakText(messageText?.value, messageStatus);
  });


  // ==========================================
  // COPIAR MENSAJE
  // ==========================================

  document.getElementById("copyMessage")?.addEventListener("click", () => {
    copyText(messageText?.value, messageStatus);
  });


  // ==========================================
  // LIMPIAR MENSAJE
  // ==========================================

  document.getElementById("clearMessage")?.addEventListener("click", () => {

    if (messageText) {
      messageText.value = "";
    }

    document.querySelectorAll(".quick-card").forEach(card => {
      card.classList.remove("selected");
    });

    if (messageStatus) {
      messageStatus.textContent = "Mensaje limpiado.";
    }

  });


  
  // ==========================================
  // AVATAR: DELETREO VISUAL CON EL ALFABETO
  // Las imágenes son recortes de la lámina de referencia
  // proporcionada para este proyecto.
  // ==========================================

  const signInput = document.getElementById("signInput");
  const signAvatar = document.getElementById("signAvatar");
  const translateSignButton = document.getElementById("translateSign");
  const replaySignButton = document.getElementById("replaySign");
  const avatarStatus = document.getElementById("avatarStatus");
  const signHandImage = document.getElementById("signHandImage");
  const signCurrentLetter = document.getElementById("signCurrentLetter");
  const signCurrentCaption = document.getElementById("signCurrentCaption");
  const signProgressBar = document.getElementById("signProgressBar");
  const pauseSignButton = document.getElementById("pauseSign");
  const signSpeed = document.getElementById("signSpeed");

  let signSequence = [];
  let signIndex = 0;
  let signTimer = null;
  let signPaused = false;
  let signDelay = 1000;

  const signAssets = {
    A:"A",B:"B",C:"C",D:"D",E:"E",F:"F",G:"G",H:"H",I:"I",J:"J",K:"K",
    L:"L",M:"M",N:"N","Ñ":"Ñ",O:"O",P:"P",Q:"Q",R:"R",S:"S",T:"T",
    U:"U",V:"V",W:"W",X:"X",Y:"Y",Z:"Z",LL:"LL",RR:"RR"
  };

  function stopSignPlayback() {
    if (signTimer) window.clearTimeout(signTimer);
    signTimer = null;
    signPaused = false;
    signAvatar?.classList.remove("signing");
    if (pauseSignButton) pauseSignButton.textContent = "Pausar";
  }

  function showSignToken(token) {
    if (!signHandImage || !signCurrentLetter) return;
    const asset = signAssets[token];
    if (!asset) return;

    signHandImage.src = `assets/senas/${asset}.webp`;
    signHandImage.alt = `Configuración manual de la letra ${token} según la lámina de referencia`;
    signCurrentLetter.textContent = token;
    if (signCurrentCaption) {
      signCurrentCaption.textContent =
        token === "LL" || token === "RR"
          ? `Seña indicada para ${token} en la lámina`
          : `Posición manual de la letra ${token}`;
    }
    if (signProgressBar) {
      signProgressBar.style.width =
        `${((signIndex + 1) / signSequence.length) * 100}%`;
    }
    if (avatarStatus) {
      avatarStatus.textContent =
        `Deletreando: ${signIndex + 1} de ${signSequence.length} · letra ${token}.`;
    }
  }

  function advanceSign() {
    if (signPaused) return;
    signIndex += 1;

    if (signIndex >= signSequence.length) {
      stopSignPlayback();
      if (avatarStatus) {
        avatarStatus.textContent = "Demostración finalizada. Puedes repetir el mensaje.";
      }
      if (signProgressBar) signProgressBar.style.width = "100%";
      return;
    }

    showSignToken(signSequence[signIndex]);
    signTimer = window.setTimeout(advanceSign, signDelay);
  }

  function playSignSequence(fromStart = true) {
    if (!signSequence.length) return;
    stopSignPlayback();
    if (fromStart) signIndex = 0;
    signPaused = false;
    signAvatar?.classList.add("signing");
    if (pauseSignButton) pauseSignButton.textContent = "Pausar";
    showSignToken(signSequence[signIndex]);
    signTimer = window.setTimeout(advanceSign, signDelay);
    if (replaySignButton) replaySignButton.disabled = false;
    if (pauseSignButton) pauseSignButton.disabled = false;
  }

  function tokenizeSignMessage(message) {
    const normalized = message
      .replace(/ñ/gi, "~")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toUpperCase()
      .replace(/~/g, "Ñ");

    const tokens = [];
    for (let i = 0; i < normalized.length; i++) {
      const pair = normalized.slice(i, i + 2);
      if (pair === "LL" || pair === "RR") {
        tokens.push(pair);
        i++;
      } else if (/[A-ZÑ]/.test(normalized[i])) {
        tokens.push(normalized[i]);
      }
      // Los espacios y signos se omiten en el deletreo.
    }
    return tokens;
  }

  function translateTextToSign() {
    const message = signInput?.value.trim() || "";
    if (!message) {
      if (avatarStatus) avatarStatus.textContent = "Escribe un mensaje para iniciar la demostración.";
      return;
    }

    signSequence = tokenizeSignMessage(message);
    if (!signSequence.length) {
      if (avatarStatus) avatarStatus.textContent = "No se encontraron letras para representar.";
      return;
    }

    signDelay = Number(signSpeed?.value || 1000);
    signIndex = 0;
    playSignSequence(true);
  }

  translateSignButton?.addEventListener("click", translateTextToSign);
  replaySignButton?.addEventListener("click", () => playSignSequence(true));

  pauseSignButton?.addEventListener("click", () => {
    if (!signSequence.length) return;
    if (signPaused) {
      signPaused = false;
      if (pauseSignButton) pauseSignButton.textContent = "Pausar";
      signAvatar?.classList.add("signing");
      signTimer = window.setTimeout(advanceSign, signDelay);
      if (avatarStatus) avatarStatus.textContent = "Demostración reanudada.";
    } else {
      signPaused = true;
      if (signTimer) window.clearTimeout(signTimer);
      signTimer = null;
      signAvatar?.classList.remove("signing");
      if (pauseSignButton) pauseSignButton.textContent = "Continuar";
      if (avatarStatus) avatarStatus.textContent = "Demostración pausada.";
    }
  });

  signSpeed?.addEventListener("change", () => {
    signDelay = Number(signSpeed.value || 1000);
  });

  signInput?.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      translateTextToSign();
    }
  });

  window.addEventListener("pagehide", () => {
    window.speechSynthesis?.cancel();
  });

})();