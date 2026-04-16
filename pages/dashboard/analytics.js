import { useEffect, useState } from "react";
import { useRouter } from "next/router";

export default function DashboardAnalyticsPage() {
  const router = useRouter();
  const { botId } = router.query;

  const [summary, setSummary] = useState(null);
  const [status, setStatus] = useState("");
  const [botName, setBotName] = useState("");

  useEffect(() => {
    if (botId) {
      loadData();
    }
  }, [botId]);

  async function loadData() {
    try {
      const orgResponse = await fetch("/api/organizations/list");
      const orgData = await orgResponse.json();

      for (const org of orgData.organizations || []) {
        const botResponse = await fetch(`/api/chatbots/list?organizationId=${org.id}`);
        const botData = await botResponse.json();

        const matchedBot = (botData.chatbots || []).find((item) => item.id === botId);
        if (matchedBot) {
          setBotName(matchedBot.name);
          break;
        }
      }

      const response = await fetch(`/api/analytics/summary?chatbotId=${botId}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to load analytics.");
      }

      setSummary(data.summary);
    } catch (error) {
      setStatus(error.message);
    }
  }

  return (
    <div style={pageStyle}>
      <div style={containerStyle}>
        <div style={cardStyle}>
          <h1 style={{ marginTop: 0 }}>Analytics</h1>
          <p style={{ color: "#6b7280" }}>
            {botName ? `Analytics for ${botName}` : "Loading chatbot..."}
          </p>
          <a href="/dashboard" style={linkStyle}>← Back to Dashboard</a>
        </div>

        {summary ? (
          <div style={gridStyle}>
            <div style={metricCardStyle}>
              <div style={metricValueStyle}>{summary.files}</div>
              <div style={metricLabelStyle}>Files</div>
            </div>

            <div style={metricCardStyle}>
              <div style={metricValueStyle}>{summary.conversations}</div>
              <div style={metricLabelStyle}>Conversations</div>
            </div>

            <div style={metricCardStyle}>
              <div style={metricValueStyle}>{summary.leads}</div>
              <div style={metricLabelStyle}>Leads</div>
            </div>

            <div style={metricCardStyle}>
              <div style={metricValueStyle}>{summary.vectorQueries}</div>
              <div style={metricLabelStyle}>Vector Queries</div>
            </div>

            <div style={metricCardStyle}>
              <div style={metricValueStyle}>{summary.tokensUsed}</div>
              <div style={metricLabelStyle}>Tokens Used</div>
            </div>
          </div>
        ) : null}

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
  maxWidth: "1000px",
  margin: "0 auto"
};

const cardStyle = {
  background: "#fff",
  padding: "24px",
  borderRadius: "18px",
  boxShadow: "0 10px 30px rgba(0,0,0,0.08)"
};

const gridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
  gap: "20px",
  marginTop: "20px"
};

const metricCardStyle = {
  background: "#fff",
  padding: "24px",
  borderRadius: "18px",
  boxShadow: "0 10px 30px rgba(0,0,0,0.08)"
};

const metricValueStyle = {
  fontSize: "32px",
  fontWeight: 800
};

const metricLabelStyle = {
  marginTop: "8px",
  color: "#6b7280"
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