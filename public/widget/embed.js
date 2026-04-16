(function () {
  const script = document.currentScript;
  const widgetKey = script.getAttribute("data-widget-key");
  const apiBase = script.getAttribute("data-api-base") || window.location.origin;

  if (!widgetKey) {
    console.error("Missing data-widget-key on chatbot embed script.");
    return;
  }

  function radiusFromShape(shape) {
    if (shape === "oval") return "999px";
    if (shape === "soft-square") return "8px";
    return "14px";
  }

  function getConversationStorageKey(widgetKeyValue) {
    return `widget_conversation_${widgetKeyValue}`;
  }

  function getOrCreateConversationId(widgetKeyValue) {
    const storageKey = getConversationStorageKey(widgetKeyValue);
    let conversationId = localStorage.getItem(storageKey);

    if (!conversationId) {
      conversationId = crypto.randomUUID();
      localStorage.setItem(storageKey, conversationId);
    }

    return conversationId;
  }

  function appendMessage(messagesContainer, role, content, bot, radius) {
    const wrapper = document.createElement("div");
    wrapper.style.display = "flex";
    wrapper.style.justifyContent = role === "user" ? "flex-end" : "flex-start";
    wrapper.style.marginBottom = "12px";

    const bubble = document.createElement("div");
    bubble.style.maxWidth = "80%";
    bubble.style.padding = "10px 12px";
    bubble.style.borderRadius = radius;
    bubble.style.whiteSpace = "pre-wrap";
    bubble.style.wordBreak = "break-word";
    bubble.style.fontFamily = bot.fontFamily || "Arial, sans-serif";

    if (role === "user") {
      bubble.style.background = bot.primaryColor || "#111827";
      bubble.style.color = "#fff";
    } else {
      bubble.style.background = "#e5e7eb";
      bubble.style.color = "#111827";
    }

    bubble.textContent = content;
    wrapper.appendChild(bubble);
    messagesContainer.appendChild(wrapper);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }

  async function sendMessage({
    input,
    sendButton,
    messagesContainer,
    bot,
    radius
  }) {
    const query = input.value.trim();
    if (!query) return;

    const conversationId = getOrCreateConversationId(widgetKey);

    appendMessage(messagesContainer, "user", query, bot, radius);
    input.value = "";
    input.disabled = true;
    sendButton.disabled = true;
    sendButton.textContent = "Sending...";

    try {
      const response = await fetch(`${apiBase}/api/widget/ask`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          widgetKey,
          query,
          conversationId,
          domain: window.location.hostname
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to get response.");
      }

      appendMessage(messagesContainer, "assistant", data.answer, bot, radius);
    } catch (error) {
      appendMessage(
        messagesContainer,
        "assistant",
        error.message || "Something went wrong.",
        bot,
        radius
      );
      console.error("Widget chat error:", error);
    } finally {
      input.disabled = false;
      sendButton.disabled = false;
      sendButton.textContent = "Send";
      input.focus();
    }
  }

  fetch(
    `${apiBase}/api/widget/config?key=${encodeURIComponent(widgetKey)}&domain=${encodeURIComponent(window.location.hostname)}`
  )
    .then((res) => res.json())
    .then((data) => {
      if (!data.success) {
        throw new Error(data.error || "Failed to load widget config.");
      }

      const bot = data.chatbot;
      const radius = radiusFromShape(bot.bubbleShape);

      const launcher = document.createElement("button");
      launcher.innerText = bot.name || "Chat";
      launcher.style.position = "fixed";
      launcher.style.bottom = "20px";
      launcher.style.right = "20px";
      launcher.style.zIndex = "999999";
      launcher.style.background = bot.primaryColor || "#111827";
      launcher.style.color = "#fff";
      launcher.style.border = "none";
      launcher.style.padding = "14px 18px";
      launcher.style.borderRadius = radius;
      launcher.style.cursor = "pointer";
      launcher.style.boxShadow = "0 10px 25px rgba(0,0,0,0.2)";
      launcher.style.fontFamily = bot.fontFamily || "Arial, sans-serif";

      const panel = document.createElement("div");
      panel.style.position = "fixed";
      panel.style.bottom = "80px";
      panel.style.right = "20px";
      panel.style.width = "360px";
      panel.style.height = "520px";
      panel.style.background = "#fff";
      panel.style.border = "1px solid #e5e7eb";
      panel.style.borderRadius = "18px";
      panel.style.boxShadow = "0 10px 30px rgba(0,0,0,0.18)";
      panel.style.overflow = "hidden";
      panel.style.display = "none";
      panel.style.zIndex = "999999";
      panel.style.fontFamily = bot.fontFamily || "Arial, sans-serif";

      const header = document.createElement("div");
      header.style.background = bot.primaryColor || "#111827";
      header.style.color = "#fff";
      header.style.padding = "14px 16px";
      header.style.fontWeight = "700";
      header.innerText = bot.name || "Chatbot";

      const messages = document.createElement("div");
      messages.style.padding = "12px";
      messages.style.height = "390px";
      messages.style.overflowY = "auto";
      messages.style.background = bot.themeName === "bold" ? "#f8fafc" : "#f9fafb";

      appendMessage(
        messages,
        "assistant",
        bot.welcomeMessage || "Hi! How can I help you today?",
        bot,
        radius
      );

      const inputWrap = document.createElement("div");
      inputWrap.style.display = "flex";
      inputWrap.style.gap = "8px";
      inputWrap.style.padding = "12px";
      inputWrap.style.borderTop = "1px solid #e5e7eb";
      inputWrap.style.background = "#fff";

      const input = document.createElement("input");
      input.placeholder = "Ask a question...";
      input.style.flex = "1";
      input.style.padding = "10px";
      input.style.border = "1px solid #d1d5db";
      input.style.borderRadius = "10px";
      input.style.fontFamily = bot.fontFamily || "Arial, sans-serif";

      const send = document.createElement("button");
      send.innerText = "Send";
      send.style.background = bot.primaryColor || "#111827";
      send.style.color = "#fff";
      send.style.border = "none";
      send.style.padding = "10px 14px";
      send.style.borderRadius = radius;
      send.style.cursor = "pointer";
      send.style.fontFamily = bot.fontFamily || "Arial, sans-serif";

      send.onclick = function () {
        sendMessage({
          input,
          sendButton: send,
          messagesContainer: messages,
          bot,
          radius
        });
      };

      input.addEventListener("keydown", function (event) {
        if (event.key === "Enter") {
          event.preventDefault();
          send.click();
        }
      });

      inputWrap.appendChild(input);
      inputWrap.appendChild(send);

      panel.appendChild(header);
      panel.appendChild(messages);
      panel.appendChild(inputWrap);

      launcher.onclick = function () {
        panel.style.display = panel.style.display === "none" ? "block" : "none";
      };

      document.body.appendChild(panel);
      document.body.appendChild(launcher);
    })
    .catch((error) => {
      console.error("Chatbot widget load error:", error);
    });
})();