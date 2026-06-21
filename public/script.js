const form = document.getElementById("chat-form");
const input = document.getElementById("user-input");
const chatBox = document.getElementById("chat-box");

form.addEventListener("submit", async function (e) {
  e.preventDefault();

  const userMessage = input.value.trim();
  if (!userMessage) return;

  appendMessage("user", userMessage);

  // Show loading bubble
  const thinkingEl = appendLoadingMessage("bot");

  // Disable input while waiting
  input.disabled = true;
  const submitButton = form.querySelector('button[type="submit"]');
  if (submitButton) submitButton.disabled = true;

  const payload = { conversation: [{ role: "user", text: userMessage }] };

  try {
    const resp = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!resp.ok) {
      console.error("Server responded with status", resp.status);
      replaceMessageText(thinkingEl, "Failed to get response from server.");
      return;
    }

    let data;
    try {
      data = await resp.json();
    } catch (err) {
      console.error("Invalid JSON from server", err);
      replaceMessageText(thinkingEl, "Failed to get response from server.");
      return;
    }

    const result =
      data && typeof data.result === "string" ? data.result.trim() : "";
    if (result) formatAIResponse(result, thinkingEl);
    else replaceMessageText(thinkingEl, "Sorry, no response received.");
  } catch (err) {
    console.error("Network or fetch error", err);
    replaceMessageText(thinkingEl, "Failed to get response from server.");
  } finally {
    input.disabled = false;
    if (submitButton) submitButton.disabled = false;
    input.value = "";
    input.focus();
  }
});

function appendMessage(sender, text) {
  const wrapper = document.createElement("div");
  wrapper.classList.add("message", sender);

  const bubble = document.createElement("div");
  bubble.classList.add("bubble");
  setTextPreserveLines(bubble, text);

  wrapper.appendChild(bubble);
  chatBox.appendChild(wrapper);
  scrollToBottom();
  return bubble;
}

function appendLoadingMessage(sender) {
  const wrapper = document.createElement("div");
  wrapper.classList.add("message", sender);
  const bubble = document.createElement("div");
  bubble.classList.add("bubble", "loading");
  for (let i = 0; i < 3; i++) {
    const dot = document.createElement("span");
    dot.classList.add("dot");
    bubble.appendChild(dot);
  }
  wrapper.appendChild(bubble);
  chatBox.appendChild(wrapper);
  scrollToBottom();
  return bubble;
}

function replaceMessageText(node, text) {
  if (!node) return;
  node.classList.remove("loading");
  while (node.firstChild) node.removeChild(node.firstChild);
  setTextPreserveLines(node, text);
  scrollToBottom();
}

function formatAIResponse(text, node) {
  if (!node) return;
  node.classList.remove("loading");
  while (node.firstChild) node.removeChild(node.firstChild);

  // Normalize lines and remove stray asterisks
  const lines = String(text)
    .split("\n")
    .map((l) =>
      l
        .trim()
        .replace(/^\*+\s*/, "")
        .replace(/\*\*/g, ""),
    )
    .filter((l) => l !== "");

  const isList = lines.every(
    (l) => /^(-|\d+\.)\s+/.test(l) || /^\*\s+/.test(l),
  );

  if (isList) {
    lines.forEach((l) => {
      const cleaned = l.replace(/^(-|\d+\.|\*)\s+/, "").replace(/^\*+\s*/, "");
      const item = document.createElement("div");
      const strong = document.createElement("strong");
      strong.textContent = cleaned;
      item.appendChild(strong);
      node.appendChild(item);
    });
  } else {
    lines.forEach((l, idx) => {
      if (/^(-|\d+\.|\*)\s+/.test(l)) {
        const cleaned = l
          .replace(/^(-|\d+\.|\*)\s+/, "")
          .replace(/^\*+\s*/, "");
        const div = document.createElement("div");
        const strong = document.createElement("strong");
        strong.textContent = cleaned;
        div.appendChild(strong);
        node.appendChild(div);
      } else if (/^\*\*(.+)\*\*$/.test(l)) {
        const m = l.match(/^\*\*(.+)\*\*$/);
        const div = document.createElement("div");
        const strong = document.createElement("strong");
        strong.textContent = m ? m[1] : l.replace(/\*/g, "");
        div.appendChild(strong);
        node.appendChild(div);
      } else {
        // remove stray asterisks
        const cleaned = l.replace(/^\*+\s*/, "").replace(/\*+/g, "");
        node.appendChild(document.createTextNode(cleaned));
        if (idx < lines.length - 1)
          node.appendChild(document.createElement("br"));
      }
    });
  }

  scrollToBottom();
}

function setTextPreserveLines(el, text) {
  el.textContent = "";
  if (text == null) return;
  const lines = String(text).split("\n");
  lines.forEach((line, idx) => {
    el.appendChild(document.createTextNode(line));
    if (idx < lines.length - 1) el.appendChild(document.createElement("br"));
  });
}

function scrollToBottom() {
  chatBox.scrollTop = chatBox.scrollHeight;
}
