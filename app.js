// Chat Shore - Fixed app.js
const API_KEY = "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"; // ⚠️ ضع مفتاح OpenAI هنا

let currentSessionId = Date.now().toString();
let sessions = JSON.parse(localStorage.getItem("chatshore-sessions") || "{}");

const chatBox = document.getElementById("chat-box");
const userInput = document.getElementById("user-input");
const sendBtn = document.getElementById("send-btn");
const typingIndicator = document.getElementById("typing-indicator");
const historyPanel = document.getElementById("history-panel");
const historyList = document.getElementById("history-list");
const toggleHistoryBtn = document.getElementById("toggle-history");
const newChatBtn = document.getElementById("new-chat");

// =======================
// Helpers
// =======================
function saveSessions() {
  localStorage.setItem("chatshore-sessions", JSON.stringify(sessions));
}
function ensureSession(id) {
  if (!sessions[id]) sessions[id] = { title: null, messages: [] };
}
function renderHistory() {
  historyList.innerHTML = "";
  Object.keys(sessions).sort((a, b) => b - a).forEach(id => {
    const li = document.createElement("li");
    li.textContent = sessions[id].title || `Chat ${new Date(Number(id)).toLocaleString()}`;
    li.onclick = () => loadSession(id);
    historyList.appendChild(li);
  });
}
function renderMessage(text, sender, doSave = true) {
  const el = document.createElement("div");
  el.className = `message ${sender}`;

  // Code block detection
  if (text.includes("```")) {
    const parts = text.split(/```/);
    parts.forEach((p, i) => {
      if (i % 2 === 0) {
        if (p.trim()) el.appendChild(document.createTextNode(p));
      } else {
        const pre = document.createElement("pre");
        pre.textContent = p.trim();
        el.appendChild(pre);
      }
    });
  } else {
    el.textContent = text;
  }

  chatBox.appendChild(el);
  chatBox.scrollTop = chatBox.scrollHeight;

  // Save session
  if (doSave) {
    ensureSession(currentSessionId);
    sessions[currentSessionId].messages.push({ sender, text });
    if (sender === "ai" && !sessions[currentSessionId].title) {
      const t = text.replace(/\s+/g, " ").trim().slice(0, 60);
      sessions[currentSessionId].title = t + (t.length >= 60 ? "…" : "");
    }
    saveSessions();
    renderHistory();
  }
}
function showTyping() {
  typingIndicator.textContent = "🌊 Shore is typing…";
  typingIndicator.classList.remove("hidden");
}
function hideTyping() {
  typingIndicator.classList.add("hidden");
}
function customReplyFor(userText) {
  const lower = userText.trim().toLowerCase();
  if (lower.includes("who created you") || lower.includes("who made you") || lower.includes("مين عملك") || lower.includes("من عملك")) {
    return "أنا معمولي من Amr, قائد Wolf Studio 🐺";
  }
  return null;
}
function loadSession(id) {
  currentSessionId = id;
  chatBox.innerHTML = "";
  ensureSession(id);
  sessions[id].messages.forEach(m => renderMessage(m.text, m.sender, false));
}
function newChat() {
  const id = Date.now().toString();
  currentSessionId = id;
  sessions[id] = { title: null, messages: [] };
  saveSessions();
  chatBox.innerHTML = "";
  renderHistory();
}
function buildOpenAIMessages(userPrompt) {
  ensureSession(currentSessionId);
  const msgs = [{ role: "system", content: "You are Shore, a helpful AI assistant." }];
  sessions[currentSessionId].messages.forEach(m => {
    msgs.push({ role: m.sender === "user" ? "user" : "assistant", content: m.text });
  });
  msgs.push({ role: "user", content: userPrompt });
  return msgs;
}

// =======================
// OpenAI Request
// =======================
async function sendToOpenAI(userText) {
  const payload = {
    model: "gpt-4o-mini",
    messages: buildOpenAIMessages(userText),
    max_tokens: 1000,
  };
  try {
    const resp = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    if (!resp.ok) throw new Error("Network or auth error");
    const data = await resp.json();
    return data.choices?.[0]?.message?.content || "⚠️ No response";
  } catch (e) {
    // fallback mock reply if API fails
    return "⚠️ (Mock Reply) لم أقدر أوصل لـ OpenAI. تأكد من المفتاح أو السيرفر.";
  }
}

// =======================
// Send Handler
// =======================
async function handleSend() {
  const text = userInput.value.trim();
  if (!text) return;

  renderMessage(text, "user", true);
  userInput.value = "";

  const custom = customReplyFor(text);
  if (custom) {
    showTyping();
    setTimeout(() => {
      hideTyping();
      renderMessage(custom, "ai", true);
    }, 600);
    return;
  }

  showTyping();
  try {
    const reply = await sendToOpenAI(text);
    hideTyping();
    renderMessage(reply, "ai", true);
  } catch (err) {
    hideTyping();
    renderMessage("⚠️ Error: " + err.message, "ai", true);
  }
}

// =======================
// Events
// =======================
sendBtn.addEventListener("click", handleSend);
userInput.addEventListener("keydown", e => { if (e.key === "Enter") handleSend(); });
toggleHistoryBtn.addEventListener("click", () => historyPanel.classList.toggle("hidden"));
newChatBtn.addEventListener("click", newChat);

// =======================
// Init
// =======================
if (Object.keys(sessions).length) {
  const ids = Object.keys(sessions).sort((a, b) => b - a);
  loadSession(ids[0]);
} else {
  newChat();
}
renderHistory();
