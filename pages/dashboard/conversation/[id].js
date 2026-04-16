import { useRouter } from "next/router";
import { useEffect, useState } from "react";

export default function ConversationDetailPage() {
  const router = useRouter();
  const { id } = router.query;

  const [messages, setMessages] = useState([]);
  const [status, setStatus] = useState("Loading...");

  useEffect(() => {
    if (id) {
      loadMessages();
    }
  }, [id]);

  async function loadMessages() {
    const response = await fetch(`/api/conversations/messages?conversationId=${id}`);
    const data = await response.json();

    if (!response.ok) {
      setStatus(data.error || "Failed to load messages.");
      return;
    }

    setMessages(data.messages || []);
    setStatus("");
  }

  return (
    <div style={{ minHeight: "100vh", background: "#f3f4f6", padding: "24px", fontFamily: "Arial, sans-serif" }}>
      <div style={{ maxWidth: "900px", margin: "0 auto" }}>
        <div style={cardStyle}>
          <h1 style={{ marginTop: 0 }}>Conversation</h1>
          <p style={{ color: "#6b7280", wordBreak: "break-all" }}>{id}</p>
        </div>

        {status ? <div style={{ ...cardStyle, marginTop: "20px" }}>{status}</div> : null}

        <div style={{ marginTop: "20px", display: "grid", gap: "12px" }}>
          {messages.map((item) => (
            <div
              key={item.id}
              style={{
                ...messageStyle,
                marginLeft: item.role === "assistant" ? "0" : "auto",
                background: item.role === "assistant" ? "#fff" : "#111827",
                color: item.role === "assistant" ? "#111827" : "#fff"
              }}
            >
              <div style={{ fontSize: "12px", opacity: 0.7, marginBottom: "8px" }}>
                {item.role}
              </div>
              <div style={{ whiteSpace: "pre-wrap" }}>{item.content}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const cardStyle = {
  background: "#fff",
  padding: "24px",
  borderRadius: "18px",
  boxShadow: "0 10px 30px rgba(0,0,0,0.08)"
};

const messageStyle = {
  width: "fit-content",
  maxWidth: "80%",
  padding: "14px",
  borderRadius: "16px",
  boxShadow: "0 8px 24px rgba(0,0,0,0.06)"
};