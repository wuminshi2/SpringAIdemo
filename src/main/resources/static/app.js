const byId = (id) => document.getElementById(id);

const modeTitle = byId("modeTitle");
const modeDesc = byId("modeDesc");
const messagesEl = byId("messages");
const messageInput = byId("messageInput");
const sendBtn = byId("sendBtn");
const stopBtn = byId("stopBtn");
const newChatBtn = byId("newChatBtn");
const sessionIdInput = byId("sessionIdInput");
const langInput = byId("langInput");
const paramsSection = byId("paramsSection");
const sessionIdField = byId("sessionIdField");
const translateLangField = byId("translateLangField");
const modeButtons = Array.from(document.querySelectorAll(".nav-item"));

const modeMeta = {
    chat: {
        title: "对话助手",
        desc: "使用流式输出进行聊天",
        icon: "\u26A1"
    },
    memory: {
        title: "记忆对话",
        desc: "同 sessionId 共享上下文",
        icon: "\uD83D\uDCC8"
    },
    translate: {
        title: "翻译助手",
        desc: "将输入文本翻译为目标语言",
        icon: "\uD83C\uDF10"
    }
};

let currentMode = "chat";
let abortController = null;
let streamingBubble = null;
let cursorEl = null;
let typewriterQueue = [];
let typewriterTimer = null;

function createAvatar(role) {
    const el = document.createElement("div");
    el.className = "avatar";
    if (role === "user") {
        el.textContent = "U";
    } else if (role === "assistant") {
        el.textContent = "AI";
    } else {
        el.textContent = "i";
    }
    return el;
}

function addMessage(role, text) {
    const row = document.createElement("div");
    row.className = `msg ${role}`;
    row.appendChild(createAvatar(role));
    const bubble = document.createElement("div");
    bubble.className = "bubble";
    bubble.textContent = text;
    row.appendChild(bubble);
    messagesEl.appendChild(row);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return bubble;
}

function showCursor() {
    if (cursorEl) return;
    cursorEl = document.createElement("span");
    cursorEl.className = "cursor-blink";
    if (streamingBubble) {
        streamingBubble.appendChild(cursorEl);
    }
}

function removeCursor() {
    if (cursorEl) {
        cursorEl.remove();
        cursorEl = null;
    }
}

function setMode(mode) {
    currentMode = mode;
    modeButtons.forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.mode === mode);
    });
    modeTitle.textContent = modeMeta[mode].title;
    modeDesc.textContent = modeMeta[mode].desc;

    const showParams = mode !== "chat";
    paramsSection.classList.toggle("hidden", !showParams);
    sessionIdField.classList.toggle("hidden", mode !== "memory");
    translateLangField.classList.toggle("hidden", mode !== "translate");
}

function flushTypewriter() {
    if (typewriterQueue.length === 0) {
        clearInterval(typewriterTimer);
        typewriterTimer = null;
        return;
    }
    if (!streamingBubble) {
        typewriterQueue = [];
        clearInterval(typewriterTimer);
        typewriterTimer = null;
        return;
    }
    removeCursor();
    const char = typewriterQueue.shift();
    streamingBubble.textContent += char;
    showCursor();
    messagesEl.scrollTop = messagesEl.scrollHeight;
}

function enqueueText(text) {
    for (const ch of text) {
        typewriterQueue.push(ch);
    }
    if (!typewriterTimer) {
        typewriterTimer = setInterval(flushTypewriter, 25);
    }
}

function drainTypewriter() {
    removeCursor();
    if (streamingBubble && typewriterQueue.length > 0) {
        streamingBubble.textContent += typewriterQueue.join("");
        messagesEl.scrollTop = messagesEl.scrollHeight;
    }
    typewriterQueue = [];
    if (typewriterTimer) {
        clearInterval(typewriterTimer);
        typewriterTimer = null;
    }
}

function stopStream(showHint) {
    if (abortController) {
        abortController.abort();
        abortController = null;
    }
    drainTypewriter();
    streamingBubble = null;
    if (showHint) {
        addMessage("system", "已停止生成。");
    }
}

async function callText(url) {
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
    }
    return response.text();
}

async function streamChat(text) {
    streamingBubble = addMessage("assistant", "");
    showCursor();
    abortController = new AbortController();

    const url = `/api/chat/stream?message=${encodeURIComponent(text)}`;
    const response = await fetch(url, { signal: abortController.signal });
    if (!response.ok) {
        removeCursor();
        throw new Error(`HTTP ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buffer = "";

    while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop();

        for (const line of lines) {
            if (line.startsWith("data:")) {
                enqueueText(line.slice(5));
            }
        }
    }

    if (buffer.startsWith("data:")) {
        enqueueText(buffer.slice(5));
    }

    abortController = null;
}

async function sendByMode(text) {
    if (currentMode === "chat") {
        await streamChat(text);
        return;
    }

    if (currentMode === "memory") {
        const thinkBubble = addMessage("assistant", "");
        thinkBubble.innerHTML = '<span class="typing-dots"><span></span><span></span><span></span></span>';
        const sessionId = (sessionIdInput.value || "").trim() || "default";
        const result = await callText(
            `/api/memory-chat?message=${encodeURIComponent(text)}&sessionId=${encodeURIComponent(sessionId)}`
        );
        thinkBubble.textContent = result;
        return;
    }

    if (currentMode === "translate") {
        const thinkBubble = addMessage("assistant", "");
        thinkBubble.innerHTML = '<span class="typing-dots"><span></span><span></span><span></span></span>';
        const lang = (langInput.value || "").trim() || "English";
        const result = await callText(
            `/api/prompt/translate?text=${encodeURIComponent(text)}&lang=${encodeURIComponent(lang)}`
        );
        thinkBubble.textContent = result;
    }
}

async function sendMessage() {
    const text = messageInput.value.trim();
    if (!text) return;

    stopStream(false);
    addMessage("user", text);
    messageInput.value = "";
    messageInput.style.height = "44px";

    try {
        await sendByMode(text);
    } catch (error) {
        if (error.name === "AbortError") return;
        addMessage("system", `请求失败: ${error.message}`);
    }
}

messageInput.addEventListener("input", () => {
    messageInput.style.height = "44px";
    messageInput.style.height = `${Math.min(messageInput.scrollHeight, 160)}px`;
});

messageInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
    }
});

sendBtn.addEventListener("click", sendMessage);
stopBtn.addEventListener("click", () => stopStream(true));
newChatBtn.addEventListener("click", () => {
    stopStream(false);
    messagesEl.innerHTML = "";
    addMessage("system", "已创建新会话，开始新的对话吧。");
});

modeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
        setMode(btn.dataset.mode);
    });
});

setMode("chat");
addMessage("system", "欢迎使用 Spring AI 智能助手，左侧切换功能，在下方输入消息开始对话。");
