import { useRouter } from "next/router";
import { useEffect, useState } from "react";

function getConversationStorageKey(chatbotId) {
  return `chat_conversation_id_${chatbotId}`;
}

function getOrCreateConversationId(chatbotId) {
  if (typeof window === "undefined" || !chatbotId) {
    return "";
  }

  const storageKey = getConversationStorageKey(chatbotId);
  let existingId = localStorage.getItem(storageKey);

  if (!existingId) {
    existingId = crypto.randomUUID();
    localStorage.setItem(storageKey, existingId);
  }

  return existingId;
}

export default function HostedBotPage() {
  const router = useRouter();
  const { slug } = router.query;

  const [bot, setBot] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [conversationId, setConversationId] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (slug) {
      loadBot();
    }
  }, [slug]);

  useEffect(() => {
    if (bot?.id) {
      const stableConversationId = getOrCreateConversationId(bot.id);
      setConversationId(stableConversationId);
    }
  }, [bot?.id]);

  async function loadBot() {
    try {
      const response = await fetch(`/api/public/bot-by-slug?slug=${encodeURIComponent(slug)}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to load chatbot.");
      }

      setBot(data.chatbot);
      setMessages([
        {
          role: "assistant",
          content: data.chatbot.welcome_message || "Hi! How can I help you today?"
        }
      ]);
    } catch (error) {
      setStatus(error.message);
    }
  }

  async function sendMessage() {
    if (!input.trim() || !bot?.id) {
      return;
    }

    const userMessage = input.trim();
    const stableConversationId =
      conversationId || getOrCreateConversationId(bot.id);

    if (!stableConversationId) {
      setStatus("Could not start conversation.");
      return;
    }

    setMessages((prev) => [
      ...prev,
      { role: "user", content: userMessage }
    ]);
    setInput("");
    setLoading(true);
    setStatus("");

    try {
      const response = await fetch("/api/chat/ask", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          chatbotId: bot.id,
          query: userMessage,
          conversationId: stableConversationId
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to get response.");
      }

      setConversationId(stableConversationId);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.answer }
      ]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: error.message }
      ]);
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  }

  if (!bot) {
    return (
      <div style={pageStyle}>
        <div style={chatShellStyle}>{status || "Loading chatbot..."}</div>
      </div>
    );
  }

  return (
    <div style={pageStyle}>
      <div style={chatShellStyle}>
        <div
          style={{
            ...headerStyle,
            background: bot.primary_color || "#111827",
            fontFamily: bot.font_family || "Arial, sans-serif"
          }}
        >
          {bot.name}
        </div>

        <div style={{ ...messagesStyle, fontFamily: bot.font_family || "Arial, sans-serif" }}>
          {messages.map((message, index) => (
            <div
              key={index}
              style={{
                display: "flex",
                justifyContent: message.role === "user" ? "flex-end" : "flex-start",
                marginBottom: "12px"
              }}
            >
              <div
                style={{
                  maxWidth: "80%",
                  padding: "10px 14px",
                  borderRadius:
                    bot.bubble_shape === "oval"
                      ? "999px"
                      : bot.bubble_shape === "soft-square"
                      ? "8px"
                      : "14px",
                  background:
                    message.role === "user"
                      ? bot.primary_color || "#111827"
                      : "#e5e7eb",
                  color: message.role === "user" ? "#fff" : "#111827"
                }}
              >
                {message.content}
              </div>
            </div>
          ))}
        </div>

        <div style={inputWrapStyle}>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask a question..."
            style={{
              ...inputStyle,
              fontFamily: bot.font_family || "Arial, sans-serif"
            }}
          />
          <button
            onClick={sendMessage}
            disabled={loading}
            style={{
              ...buttonStyle,
              background: bot.primary_color || "#111827"
            }}
          >
            {loading ? "Sending..." : "Send"}
          </button>
        </div>
      </div>
    </div>
  );
}

const pageStyle = {
  minHeight: "100vh",
  background: "#f3f4f6",
  padding: "24px",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  fontFamily: "Arial, sans-serif"
};

const chatShellStyle = {
  width: "100%",
  maxWidth: "820px",
  height: "80vh",
  background: "#fff",
  borderRadius: "18px",
  overflow: "hidden",
  boxShadow: "0 10px 30px rgba(0,0,0,0.1)",
  display: "flex",
  flexDirection: "column"
};

const headerStyle = {
  color: "#fff",
  padding: "16px",
  fontWeight: 700
};

const messagesStyle = {
  flex: 1,
  padding: "16px",
  overflowY: "auto",
  background: "#f9fafb"
};

const inputWrapStyle = {
  display: "flex",
  gap: "10px",
  padding: "16px",
  borderTop: "1px solid #e5e7eb"
};

const inputStyle = {
  flex: 1,
  minHeight: "52px",
  maxHeight: "120px",
  resize: "vertical",
  padding: "12px",
  borderRadius: "10px",
  border: "1px solid #d1d5db"
};

const buttonStyle = {
  border: "none",
  color: "#fff",
  fontWeight: 700,
  borderRadius: "10px",
  padding: "12px 16px",
  cursor: "pointer"
};