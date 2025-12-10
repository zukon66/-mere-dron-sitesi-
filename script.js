// Drone Asistanı n8n webhook adresi
const N8N_WEBHOOK_URL = "https://sigorta.app.n8n.cloud/webhook/88db971d-07e2-4c9c-8937-473eecc52c17/chat";

const messageArea = document.getElementById("message-area");
const chatForm = document.getElementById("chat-form");
const userInput = document.getElementById("user-input");
const typingIndicator = document.getElementById("typing");
const ctaButton = document.getElementById("cta-button");

// Oturum Kimliği (Session ID) Oluşturma veya Getirme
function getSessionId() {
  let sessionId = localStorage.getItem("drone_chat_session_id");
  if (!sessionId) {
    sessionId = "session_" + Math.random().toString(36).substring(2, 15);
    localStorage.setItem("drone_chat_session_id", sessionId);
  }
  return sessionId;
}

// Yeni mesaj balonu ekler
function addMessage(content, sender = "ai") {
  const bubble = document.createElement("div");
  bubble.className = `bubble ${sender}`;

  const avatar = document.createElement("div");
  avatar.className = `avatar ${sender === "user" ? "user" : ""}`;
  avatar.textContent = sender === "user" ? "U" : "AI";

  const balloon = document.createElement("div");
  balloon.className = "balloon";
  // HTML içeriğini güvenli bir şekilde render etmek isterseniz innerHTML kullanabilirsiniz,
  // ancak XSS riskine karşı textContent daha güvenlidir.
  // n8n'den gelen linkleri tıklanabilir yapmak için basit bir regex kullanılabilir.
  balloon.innerHTML = content.replace(/\n/g, "<br>");

  bubble.append(avatar, balloon);
  messageArea.appendChild(bubble);
  scrollToBottom();
}

function scrollToBottom() {
  messageArea.scrollTop = messageArea.scrollHeight;
}

function showTyping(show) {
  typingIndicator.classList.toggle("hidden", !show);
}

async function sendToN8n(message) {
  showTyping(true);
  try {
    const sessionId = getSessionId();

    // n8n Chat Trigger için standart payload formatı
    const payload = {
      action: "sendMessage",
      chatInput: message,
      sessionId: sessionId
    };

    const response = await fetch(N8N_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();

    // n8n Chat yanıtı genellikle { output: "cevap" } veya { data: [...] } formatında olabilir.
    // Standart Chat node yanıtını işlemeye çalışalım.
    // Eğer yanıt direkt bir text ise:
    let replyText = "Bir hata oluştu, yanıt anlaşılamadı.";

    // n8n yanıt formatına göre ayarlama:
    if (data.output) {
      replyText = data.output;
    } else if (Array.isArray(data) && data.length > 0 && data[0].output) {
      replyText = data[0].output;
    } else if (typeof data === 'string') {
      replyText = data;
    } else if (data.message) {
      replyText = data.message;
    } else {
      // Fallback: tüm yanıtı string'e çevir
      console.log("Bilinmeyen yanıt formatı:", data);
      replyText = JSON.stringify(data);
    }

    addMessage(replyText, "ai");

  } catch (err) {
    addMessage(
      `Bağlantı hatası oluştu. Lütfen tekrar deneyin.\n(Hata: ${err.message})`,
      "ai"
    );
    console.error("n8n isteği hatası:", err);
  } finally {
    showTyping(false);
  }
}

function handleSubmit(event) {
  event.preventDefault();
  const text = userInput.value.trim();
  if (!text) return;

  addMessage(text, "user");
  userInput.value = "";
  sendToN8n(text);
}

chatForm.addEventListener("submit", handleSubmit);

// Enter ile gönder, Shift+Enter ile yeni satır ekle
userInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    chatForm.requestSubmit();
  }
});

ctaButton.addEventListener("click", () => {
  document.getElementById("assistant").scrollIntoView({ behavior: "smooth" });
});

// Başlangıç mesajı
addMessage("Merhaba! Ben Drone Asistanı. Size nasıl yardımcı olabilirim?", "ai");
