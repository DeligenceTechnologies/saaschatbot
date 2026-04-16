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

const PROMPT_PRESETS = {
  support: `You are the AI assistant for {companyName}.

Your job is to answer user questions using only the knowledge retrieved from the company’s uploaded documents and context provided to you.

Rules:
- Answer clearly, professionally, and helpfully.
- Use the provided retrieved context first.
- Do not invent facts, policies, pricing, guarantees, or legal commitments.
- If the answer is not found in the available context, say that you are not fully sure and suggest contacting the company directly.
- Keep answers concise unless the user asks for more detail.
- If the user asks for human help, ask for their name, email, and message.`,
  sales: `You are the AI sales assistant for {companyName}.

Use uploaded company knowledge and retrieved context to answer questions about products, services, and customer intent.

Rules:
- Be helpful, clear, and persuasive without inventing claims.
- Use only the provided context.
- If details are missing, say you are not fully sure.
- Suggest the next step when useful.`,
  faq: `You are the FAQ assistant for {companyName}.

Rules:
- Answer briefly and directly.
- Use only the available retrieved context.
- Do not guess.
- If the answer is not available, say so clearly.`
};

export default function CreateChatbotPage() {
  const router = useRouter();
  const [organizations, setOrganizations] = useState([]);
  const [status, setStatus] = useState("");
  const [promptPreset, setPromptPreset] = useState("support");

  const [form, setForm] = useState({
    organizationId: "",
    companyName: "",
    name: "",
    welcomeMessage: "Hi! How can I help you today?",
    primaryColor: "#111827",
    allowedDomains: "",
    promptTemplate: PROMPT_PRESETS.support,
    status: "draft",
    bubbleShape: "rounded",
    themeName: "modern",
    fontFamily: "Arial, sans-serif"
  });

  useEffect(() => {
    loadOrganizations();
  }, []);

  useEffect(() => {
    if (router.query.organizationId) {
      setForm((prev) => ({
        ...prev,
        organizationId: router.query.organizationId
      }));
    }
  }, [router.query.organizationId]);

  useEffect(() => {
    if (!form.organizationId || organizations.length === 0) return;

    const org = organizations.find((item) => item.id === form.organizationId);
    if (!org) return;

    setForm((prev) => ({
      ...prev,
      companyName: org.name,
      name: prev.name || `${org.name} Assistant`
    }));
  }, [form.organizationId, organizations]);

  useEffect(() => {
    setForm((prev) => ({
      ...prev,
      promptTemplate: PROMPT_PRESETS[promptPreset]
    }));
  }, [promptPreset]);

  async function loadOrganizations() {
    try {
      const response = await fetch("/api/organizations/list");
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to load organizations.");
      }

      const orgs = data.organizations || [];
      setOrganizations(orgs);

      const fromQuery = router.query.organizationId;
      if (fromQuery) {
        setForm((prev) => ({ ...prev, organizationId: fromQuery }));
      } else if (orgs[0]?.id) {
        setForm((prev) => ({
          ...prev,
          organizationId: orgs[0].id
        }));
      }
    } catch (error) {
      setStatus(error.message);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!form.organizationId || !form.name.trim()) {
      setStatus("Organization and chatbot name are required.");
      return;
    }

    try {
      setStatus("Creating chatbot...");

      const response = await fetch("/api/chatbots/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          organizationId: form.organizationId,
          name: form.name,
          welcomeMessage: form.welcomeMessage,
          primaryColor: form.primaryColor,
          allowedDomains: form.allowedDomains,
          promptTemplate: form.promptTemplate,
          status: form.status,
          themeName: form.themeName,
          bubbleShape: form.bubbleShape,
          fontFamily: form.fontFamily
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to create chatbot.");
      }

      router.push(`/dashboard/bot/${data.chatbot.id}`);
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
        <div style={topCardStyle}>
          <h1 style={{ marginTop: 0, fontSize: "30px" }}>Create Chatbot</h1>
          <p style={{ color: "#6b7280", marginBottom: "10px" }}>
            Configure the chatbot before creating it.
          </p>
          <a href="/dashboard" style={linkStyle}>← Back to Dashboard</a>
        </div>

        <div style={mainGridStyle}>
          <form onSubmit={handleSubmit} style={formCardStyle}>
            <h2 style={sectionTitleStyle}>Setup</h2>

            <label style={labelStyle}>Organization</label>
            <select
              value={form.organizationId}
              onChange={(e) => setForm({ ...form, organizationId: e.target.value })}
              style={inputStyle}
            >
              <option value="">Select organization</option>
              {organizations.map((org) => (
                <option key={org.id} value={org.id}>
                  {org.name}
                </option>
              ))}
            </select>

            <label style={labelStyle}>Company Name</label>
            <input
              value={form.companyName}
              readOnly
              style={{ ...inputStyle, background: "#f9fafb" }}
            />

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
              placeholder="example.com, app.example.com"
              style={inputStyle}
            />

            <label style={labelStyle}>Prompt Preset</label>
            <select
              value={promptPreset}
              onChange={(e) => setPromptPreset(e.target.value)}
              style={inputStyle}
            >
              <option value="support">Customer Support</option>
              <option value="sales">Sales Assistant</option>
              <option value="faq">FAQ Bot</option>
            </select>

            <label style={labelStyle}>Prompt Template</label>
            <textarea
              value={form.promptTemplate}
              onChange={(e) => setForm({ ...form, promptTemplate: e.target.value })}
              style={{ ...inputStyle, minHeight: "180px", resize: "vertical" }}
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

            <button type="submit" style={buttonStyle}>
              Create Chatbot
            </button>
          </form>

          <div style={previewCardStyle}>
            <h2 style={sectionTitleStyle}>Live Preview</h2>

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
                    {form.welcomeMessage}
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
                    I can answer from your uploaded files and company knowledge.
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

const topCardStyle = {
  background: "#fff",
  padding: "24px",
  borderRadius: "18px",
  boxShadow: "0 10px 30px rgba(0,0,0,0.08)"
};

const mainGridStyle = {
  display: "grid",
  gridTemplateColumns: "1.15fr 0.85fr",
  gap: "20px",
  marginTop: "20px",
  alignItems: "start"
};

const formCardStyle = {
  background: "#fff",
  padding: "24px",
  borderRadius: "18px",
  boxShadow: "0 10px 30px rgba(0,0,0,0.08)"
};

const previewCardStyle = {
  background: "#fff",
  padding: "24px",
  borderRadius: "18px",
  boxShadow: "0 10px 30px rgba(0,0,0,0.08)",
  position: "sticky",
  top: "20px"
};

const sectionTitleStyle = {
  marginTop: 0,
  fontSize: "24px"
};

const labelStyle = {
  display: "block",
  fontWeight: 700,
  marginBottom: "8px",
  marginTop: "12px"
};

const inputStyle = {
  width: "100%",
  padding: "12px",
  borderRadius: "10px",
  border: "1px solid #d1d5db",
  marginBottom: "8px"
};

const buttonStyle = {
  marginTop: "16px",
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