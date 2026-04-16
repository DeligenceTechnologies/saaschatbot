import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/router";
import { useAppStore } from "../../../lib/store/appStore.js";
import { loadBotByIdOnce } from "../../../lib/store/loaders.js";

const SHAPE_RADIUS = {
  rounded: "14px",
  oval: "999px",
  "soft-square": "8px"
};

export default function BotDetailPage() {
  const router = useRouter();
  const { id } = router.query;
  const store = useAppStore();

  const [bot, setBot] = useState(null);
  const [files, setFiles] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [leads, setLeads] = useState([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      loadAll();
    }
  }, [id]);

  async function loadAll() {
    try {
      setLoading(true);
      setStatus("");

      const loadedBot = await loadBotByIdOnce(store, id);

      if (!loadedBot) {
        throw new Error("Failed to load bot.");
      }

      setBot(loadedBot);
      await loadSecondaryData();
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadSecondaryData() {
    try {
      const [filesRes, convRes, leadsRes] = await Promise.all([
        fetch(`/api/files/list?chatbotId=${id}`),
        fetch(`/api/conversations/list?chatbotId=${id}`),
        fetch(`/api/leads/list?chatbotId=${id}`)
      ]);

      const [filesData, convData, leadsData] = await Promise.all([
        filesRes.json(),
        convRes.json(),
        leadsRes.json()
      ]);

      if (filesRes.ok) {
        setFiles(filesData.files || []);
      }

      if (convRes.ok) {
        setConversations(convData.conversations || []);
      }

      if (leadsRes.ok) {
        setLeads(leadsData.leads || []);
      }
    } catch (error) {
      console.error("Secondary load failed:", error);
    }
  }

  async function publishBot() {
    try {
      setStatus("Publishing chatbot...");

      const response = await fetch("/api/chatbots/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chatbotId: id })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to publish chatbot.");
      }

      store.clearBotCache(id);
      setStatus("Chatbot published successfully.");
      await loadAll();
    } catch (error) {
      setStatus(error.message);
    }
  }

  async function pauseBot() {
    try {
      setStatus("Pausing chatbot...");

      const response = await fetch("/api/chatbots/pause", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chatbotId: id })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to pause chatbot.");
      }

      store.clearBotCache(id);
      setStatus("Chatbot paused successfully.");
      await loadAll();
    } catch (error) {
      setStatus(error.message);
    }
  }

  const bubbleRadius = useMemo(() => {
    return SHAPE_RADIUS[bot?.bubble_shape] || "14px";
  }, [bot]);

  if (loading) {
    return <div style={pageStyle}>Loading...</div>;
  }

  if (!bot) {
    return <div style={pageStyle}>{status || "Chatbot not found."}</div>;
  }

  return (
    <div style={pageStyle}>
      <div style={containerStyle}>
        <div style={heroCardStyle}>
          <div>
            <h1 style={{ marginTop: 0 }}>{bot.name}</h1>
            <div style={statusBadge(bot.status)}>{bot.status}</div>
            <p>Widget key: {bot.public_widget_key}</p>
            <p>URL: /bot/{bot.slug}</p>
          </div>

          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <button onClick={publishBot} style={primaryBtn}>
              Publish
            </button>
            <button onClick={pauseBot} style={dangerBtn}>
              Pause
            </button>

            <a href={`/dashboard/files?botId=${id}`} style={linkButtonStyle}>
              Files
            </a>
            <a href={`/dashboard/settings?botId=${id}`} style={linkButtonStyle}>
              Settings
            </a>
            <a href={`/bot/${bot.slug}`} style={linkButtonStyle}>
              Open Bot
            </a>
          </div>
        </div>

        <div style={mainGridStyle}>
          <div>
            <div style={cardStyle}>
              <h3 style={{ marginTop: 0 }}>Files</h3>
              {files.length === 0 ? (
                <div style={emptyStyle}>No files uploaded yet.</div>
              ) : (
                files.map((file) => (
                  <div key={file.id} style={miniRowStyle}>
                    <div style={{ fontWeight: 700 }}>{file.file_name}</div>
                    <div style={{ fontSize: "13px", color: "#6b7280" }}>
                      {file.status}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div style={{ ...cardStyle, marginTop: "20px" }}>
              <h3 style={{ marginTop: 0 }}>Conversations</h3>
              <div style={{ color: "#6b7280" }}>
                Total conversations: {conversations.length}
              </div>
            </div>

            <div style={{ ...cardStyle, marginTop: "20px" }}>
              <h3 style={{ marginTop: 0 }}>Leads</h3>
              <div style={{ color: "#6b7280" }}>
                Total leads: {leads.length}
              </div>
            </div>
          </div>

          <div style={cardStyle}>
            <h3 style={{ marginTop: 0 }}>Preview</h3>

            <div style={{ padding: "10px" }}>
              <div
                style={{
                  background: bot.primary_color || "#111827",
                  color: "#fff",
                  padding: "10px",
                  borderRadius: "10px 10px 0 0"
                }}
              >
                {bot.name}
              </div>

              <div
                style={{
                  padding: "10px",
                  background: "#f9fafb",
                  borderRadius: "0 0 10px 10px"
                }}
              >
                <div
                  style={{
                    background: "#e5e7eb",
                    padding: "10px",
                    borderRadius: bubbleRadius,
                    display: "inline-block",
                    maxWidth: "80%"
                  }}
                >
                  {bot.welcome_message}
                </div>
              </div>
            </div>
          </div>
        </div>

        {status ? <div style={statusStyle}>{status}</div> : null}
      </div>
    </div>
  );
}

const pageStyle = {
  padding: "20px",
  background: "#f3f4f6",
  minHeight: "100vh",
  fontFamily: "Arial, sans-serif"
};

const containerStyle = {
  maxWidth: "1200px",
  margin: "auto"
};

const heroCardStyle = {
  background: "#fff",
  padding: "20px",
  borderRadius: "12px",
  marginBottom: "20px",
  display: "flex",
  justifyContent: "space-between",
  gap: "20px",
  alignItems: "flex-start",
  boxShadow: "0 10px 30px rgba(0,0,0,0.08)"
};

const mainGridStyle = {
  display: "grid",
  gridTemplateColumns: "1fr 1fr",
  gap: "20px"
};

const cardStyle = {
  background: "#fff",
  padding: "20px",
  borderRadius: "12px",
  boxShadow: "0 10px 30px rgba(0,0,0,0.08)"
};

const miniRowStyle = {
  padding: "10px 0",
  borderBottom: "1px solid #e5e7eb"
};

const emptyStyle = {
  padding: "14px",
  background: "#f9fafb",
  borderRadius: "12px",
  color: "#6b7280"
};

const primaryBtn = {
  background: "#111827",
  color: "#fff",
  padding: "10px",
  border: "none",
  borderRadius: "8px",
  cursor: "pointer"
};

const dangerBtn = {
  background: "#ef4444",
  color: "#fff",
  padding: "10px",
  border: "none",
  borderRadius: "8px",
  cursor: "pointer"
};

const linkButtonStyle = {
  background: "#111827",
  color: "#fff",
  padding: "10px",
  borderRadius: "8px",
  textDecoration: "none"
};

const statusStyle = {
  marginTop: "20px",
  padding: "10px",
  background: "#eef2ff",
  borderRadius: "10px"
};

function statusBadge(status) {
  const map = {
    draft: "#9ca3af",
    published: "#10b981",
    paused: "#f59e0b"
  };

  return {
    display: "inline-block",
    padding: "4px 10px",
    borderRadius: "8px",
    background: map[status] || "#ccc",
    color: "#fff",
    fontSize: "12px",
    marginBottom: "10px",
    textTransform: "capitalize"
  };
}