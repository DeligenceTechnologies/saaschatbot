import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/router";

const COLOR_OPTIONS = [
  { label: "Midnight Black", value: "#111827" },
  { label: "Royal Indigo", value: "#4f46e5" },
  { label: "Ocean Blue", value: "#0284c7" },
  { label: "Emerald Green", value: "#059669" },
  { label: "Rose Pink", value: "#e11d48" },
  { label: "Sunset Orange", value: "#ea580c" },
  { label: "Purple Bloom", value: "#7c3aed" },
  { label: "Teal Wave", value: "#0f766e" }
];

const BUBBLE_SHAPES = [
  { label: "Rounded", value: "rounded", radius: "14px" },
  { label: "Oval", value: "oval", radius: "999px" },
  { label: "Soft Square", value: "soft-square", radius: "8px" }
];

const CHAT_STYLES = [
  { label: "Clean Modern", value: "modern" },
  { label: "Glass Soft", value: "glass" },
  { label: "Bold Contrast", value: "bold" }
];

const FONT_OPTIONS = [
  { label: "Arial", value: "Arial, sans-serif" },
  { label: "Inter Style", value: "system-ui, sans-serif" },
  { label: "Georgia", value: "Georgia, serif" }
];

export default function DashboardSettingsPage() {
  const router = useRouter();
  const { botId } = router.query;

  const [bot, setBot] = useState(null);
  const [status, setStatus] = useState("");
  const [form, setForm] = useState({
    name: "",
    welcomeMessage: "",
    primaryColor: "#111827",
    promptTemplate: "",
    allowedDomains: "",
    status: "active",
    themeName: "modern",
    bubbleShape: "rounded",
    fontFamily: "Arial, sans-serif"
  });

  useEffect(() => {
    if (botId) {
      loadBot();
    }
  }, [botId]);

  async function loadBot() {
    try {
      const orgResponse = await fetch("/api/organizations/list");
      const orgData = await orgResponse.json();

      for (const org of orgData.organizations || []) {
        const botResponse = await fetch(`/api/chatbots/list?organizationId=${org.id}`);
        const botData = await botResponse.json();

        const matchedBot = (botData.chatbots || []).find((item) => item.id === botId);
        if (matchedBot) {
          setBot(matchedBot);
          setForm({
            name: matchedBot.name || "",
            welcomeMessage: matchedBot.welcome_message || "",
            primaryColor: matchedBot.primary_color || "#111827",
            promptTemplate: matchedBot.prompt_template || "",
            allowedDomains: matchedBot.allowed_domains || "",
            status: matchedBot.status || "active",
            themeName: matchedBot.theme_name || "modern",
            bubbleShape: matchedBot.bubble_shape || "rounded",
            fontFamily: matchedBot.font_family || "Arial, sans-serif"
          });
          break;
        }
      }
    } catch (error) {
      setStatus(error.message);
    }
  }

  async function saveSettings() {
    try {
      setStatus("Saving settings...");

      const response = await fetch("/api/chatbots/update", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          chatbotId: botId,
          ...form
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to save settings.");
      }

      setBot(data.chatbot);
      setStatus("Settings saved successfully.");
    } catch (error) {
      setStatus(error.message);
    }
  }

  const selectedBubble = useMemo(
    () => BUBBLE_SHAPES.find((item) => item.value === form.bubbleShape) || BUBBLE_SHAPES[0],
    [form.bubbleShape]
  );

  const previewCardBackground =
    form.themeName === "glass"
      ? "rgba(255,255,255,0.75)"
      : form.themeName === "bold"
      ? "#f8fafc"
      : "#ffffff";

  const previewBorder =
    form.themeName === "glass" ? "1px solid rgba(255,255,255,0.5)" : "1px solid #e5e7eb";

  return (
    <div style={pageStyle}>
      <div style={containerStyle}>
        <div style={cardStyle}>
          <h1 style={{ marginTop: 0 }}>Settings</h1>
          <p style={{ color: "#6b7280" }}>
            {bot ? `Settings for ${bot.name}` : "Loading chatbot..."}
          </p>
          <a href="/dashboard" style={linkStyle}>← Back to Dashboard</a>
        </div>

        <div style={gridStyle}>
          <div style={{ ...cardStyle, marginTop: "20px" }}>
            <h2 style={{ marginTop: 0 }}>Bot Configuration</h2>

            <label style={labelStyle}>Chatbot Name</label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              style={inputStyle}
            />

            <label style={labelStyle}>Welcome Message</label>
            <input
              value={form.welcomeMessage}
              onChange={(e) => setForm({ ...form, welcomeMessage: e.target.value })}
              style={inputStyle}
            />

            <label style={labelStyle}>Primary Color Palette</label>
            <select
              value={form.primaryColor}
              onChange={(e) => setForm({ ...form, primaryColor: e.target.value })}
              style={inputStyle}
            >
              {COLOR_OPTIONS.map((color) => (
                <option key={color.value} value={color.value}>
                  {color.label}
                </option>
              ))}
            </select>

            <label style={labelStyle}>Chat Theme</label>
            <select
              value={form.themeName}
              onChange={(e) => setForm({ ...form, themeName: e.target.value })}
              style={inputStyle}
            >
              {CHAT_STYLES.map((style) => (
                <option key={style.value} value={style.value}>
                  {style.label}
                </option>
              ))}
            </select>

            <label style={labelStyle}>Bubble Shape</label>
            <select
              value={form.bubbleShape}
              onChange={(e) => setForm({ ...form, bubbleShape: e.target.value })}
              style={inputStyle}
            >
              {BUBBLE_SHAPES.map((shape) => (
                <option key={shape.value} value={shape.value}>
                  {shape.label}
                </option>
              ))}
            </select>

            <label style={labelStyle}>Font Style</label>
            <select
              value={form.fontFamily}
              onChange={(e) => setForm({ ...form, fontFamily: e.target.value })}
              style={inputStyle}
            >
              {FONT_OPTIONS.map((font) => (
                <option key={font.value} value={font.value}>
                  {font.label}
                </option>
              ))}
            </select>

            <label style={labelStyle}>Allowed Domains</label>
            <input
              value={form.allowedDomains}
              onChange={(e) => setForm({ ...form, allowedDomains: e.target.value })}
              placeholder="Allowed domains separated by commas"
              style={inputStyle}
            />

            <label style={labelStyle}>Prompt Template</label>
            <textarea
              value={form.promptTemplate}
              onChange={(e) => setForm({ ...form, promptTemplate: e.target.value })}
              style={{ ...inputStyle, minHeight: "160px", resize: "vertical" }}
            />

            <label style={labelStyle}>Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              style={inputStyle}
            >
              <option value="draft">draft</option>
              <option value="published">published</option>
              <option value="paused">paused</option>
            </select>

            <button onClick={saveSettings} style={buttonStyle}>
              Save Settings
            </button>
          </div>

          <div style={{ ...cardStyle, marginTop: "20px", position: "sticky", top: "20px" }}>
            <h2 style={{ marginTop: 0 }}>Live Preview</h2>

            <div
              style={{
                ...previewShellStyle,
                background: previewCardBackground,
                border: previewBorder,
                backdropFilter: form.themeName === "glass" ? "blur(10px)" : "none"
              }}
            >
              <div
                style={{
                  background: form.primaryColor,
                  color: "#fff",
                  padding: "16px",
                  fontWeight: 700,
                  fontFamily: form.fontFamily
                }}
              >
                {form.name || "Your Chatbot"}
              </div>

              <div style={{ ...previewBodyStyle, fontFamily: form.fontFamily }}>
                <div style={assistantWrapStyle}>
                  <div
                    style={{
                      ...assistantBubbleStyle,
                      borderRadius: selectedBubble.radius
                    }}
                  >
                    {form.welcomeMessage || "Hi! How can I help you today?"}
                  </div>
                </div>

                <div style={userWrapStyle}>
                  <div
                    style={{
                      ...userBubbleStyle,
                      background: form.primaryColor,
                      borderRadius: selectedBubble.radius
                    }}
                  >
                    Tell me about your services
                  </div>
                </div>

                <div style={assistantWrapStyle}>
                  <div
                    style={{
                      ...assistantBubbleStyle,
                      borderRadius: selectedBubble.radius
                    }}
                  >
                    I can answer from the uploaded knowledge for this chatbot.
                  </div>
                </div>
              </div>

              <div style={previewInputBarStyle}>
                <input
                  readOnly
                  value=""
                  placeholder="Ask a question..."
                  style={{ ...previewInputStyle, fontFamily: form.fontFamily }}
                />
                <button
                  type="button"
                  style={{
                    ...previewSendStyle,
                    background: form.primaryColor,
                    borderRadius: selectedBubble.radius
                  }}
                >
                  Send
                </button>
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
  minHeight: "100vh",
  background: "#f3f4f6",
  padding: "24px",
  fontFamily: "Arial, sans-serif"
};

const containerStyle = {
  maxWidth: "1400px",
  margin: "0 auto"
};

const gridStyle = {
  display: "grid",
  gridTemplateColumns: "1.1fr 0.9fr",
  gap: "20px"
};

const cardStyle = {
  background: "#fff",
  padding: "24px",
  borderRadius: "18px",
  boxShadow: "0 10px 30px rgba(0,0,0,0.08)"
};

const inputStyle = {
  width: "100%",
  padding: "12px",
  borderRadius: "10px",
  border: "1px solid #d1d5db",
  marginBottom: "12px"
};

const labelStyle = {
  display: "block",
  fontWeight: 700,
  marginBottom: "8px"
};

const buttonStyle = {
  padding: "12px 16px",
  borderRadius: "10px",
  border: "none",
  background: "#111827",
  color: "#fff",
  fontWeight: 700,
  cursor: "pointer"
};

const linkStyle = {
  textDecoration: "none",
  color: "#111827",
  fontWeight: 700
};

const statusStyle = {
  marginTop: "20px",
  background: "#eef2ff",
  padding: "16px",
  borderRadius: "14px"
};

const previewShellStyle = {
  borderRadius: "18px",
  overflow: "hidden"
};

const previewBodyStyle = {
  background: "#f9fafb",
  minHeight: "320px",
  padding: "16px"
};

const assistantWrapStyle = {
  display: "flex",
  justifyContent: "flex-start",
  marginBottom: "12px"
};

const userWrapStyle = {
  display: "flex",
  justifyContent: "flex-end",
  marginBottom: "12px"
};

const assistantBubbleStyle = {
  background: "#e5e7eb",
  color: "#111827",
  padding: "10px 14px",
  maxWidth: "80%"
};

const userBubbleStyle = {
  color: "#fff",
  padding: "10px 14px",
  maxWidth: "80%"
};

const previewInputBarStyle = {
  display: "flex",
  gap: "8px",
  padding: "12px",
  borderTop: "1px solid #e5e7eb",
  background: "#fff"
};

const previewInputStyle = {
  flex: 1,
  padding: "10px",
  borderRadius: "10px",
  border: "1px solid #d1d5db"
};

const previewSendStyle = {
  padding: "10px 14px",
  border: "none",
  color: "#fff",
  fontWeight: 700
};