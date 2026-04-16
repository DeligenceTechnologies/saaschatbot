import { useEffect, useMemo, useState } from "react";
import { useAppStore } from "../../lib/store/appStore.js";
import {
  loadOrganizationsOnce,
  loadChatbotsForOrgOnce
} from "../../lib/store/loaders.js";

export default function DashboardPage() {
  const store = useAppStore();
  const {
    organizations,
    setOrganizations,
    clearOrganizationChatbots
  } = store;

  const [user, setUser] = useState(null);
  const [selectedOrgId, setSelectedOrgId] = useState("");
  const [chatbots, setChatbots] = useState([]);
  const [newOrgName, setNewOrgName] = useState("");
  const [status, setStatus] = useState("");

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("editor");
  const [inviteLink, setInviteLink] = useState("");

  useEffect(() => {
    loadInitial();
  }, []);

  useEffect(() => {
    if (selectedOrgId) {
      loadChatbots(selectedOrgId);
    } else {
      setChatbots([]);
    }
  }, [selectedOrgId]);

  const selectedOrg = useMemo(() => {
    return organizations.find((org) => org.id === selectedOrgId) || null;
  }, [organizations, selectedOrgId]);

  async function loadInitial() {
    try {
      const meResponse = await fetch("/api/auth/me");

      if (!meResponse.ok) {
        window.location.href = "/login";
        return;
      }

      const meData = await meResponse.json();
      setUser(meData.user);

      const orgs = await loadOrganizationsOnce(store);

      if (orgs[0]?.id && !selectedOrgId) {
        setSelectedOrgId(orgs[0].id);
      }
    } catch (error) {
      setStatus(error.message);
    }
  }

  async function loadChatbots(organizationId) {
    try {
      const bots = await loadChatbotsForOrgOnce(store, organizationId);
      setChatbots(bots);
    } catch (error) {
      setStatus(error.message);
    }
  }

  async function createOrganization() {
    if (!newOrgName.trim()) {
      setStatus("Please enter organization name.");
      return;
    }

    try {
      setStatus("Creating organization...");

      const response = await fetch("/api/organizations/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          name: newOrgName
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to create organization.");
      }

      setOrganizations((prev) => [data.organization, ...prev]);
      setSelectedOrgId(data.organization.id);
      setChatbots([]);
      setNewOrgName("");
      setStatus("Organization created successfully.");
    } catch (error) {
      setStatus(error.message);
    }
  }

  async function generateInviteLink() {
    if (!selectedOrgId) {
      setStatus("Please select an organization first.");
      return;
    }

    if (!inviteEmail.trim()) {
      setStatus("Please enter an email to invite.");
      return;
    }

    try {
      setStatus("Generating invite link...");
      setInviteLink("");

      const response = await fetch("/api/organizations/invite", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          organizationId: selectedOrgId,
          email: inviteEmail,
          role: inviteRole
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to generate invite.");
      }

      setInviteLink(data.inviteLink || "");
      setStatus("Invite link generated successfully.");
    } catch (error) {
      setStatus(error.message);
    }
  }

  async function copyInviteLink() {
    if (!inviteLink) return;

    try {
      await navigator.clipboard.writeText(inviteLink);
      setStatus("Invite link copied.");
    } catch (error) {
      setStatus("Could not copy invite link.");
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }

  function handleOrgSelect(orgId) {
    setSelectedOrgId(orgId);
  }

  return (
    <div style={pageStyle}>
      <div style={containerStyle}>
        <div style={headerStyle}>
          <div>
            <h1 style={{ margin: 0, fontSize: "30px" }}>Dashboard</h1>
            <p style={{ margin: "8px 0 0 0", color: "#6b7280" }}>
              {user ? `Logged in as ${user.email}` : "Loading..."}
            </p>
          </div>

          <button onClick={logout} style={darkButtonStyle}>
            Logout
          </button>
        </div>

        <div style={gridStyle}>
          <div style={cardStyle}>
            <h2 style={titleStyle}>Organizations</h2>

            <div style={{ display: "flex", gap: "10px", marginBottom: "16px" }}>
              <input
                value={newOrgName}
                onChange={(e) => setNewOrgName(e.target.value)}
                placeholder="Enter organization name"
                style={inputStyle}
              />
              <button onClick={createOrganization} style={darkButtonStyle}>
                Create
              </button>
            </div>

            {organizations.length === 0 ? (
              <div style={emptyStyle}>No organizations yet.</div>
            ) : (
              organizations.map((org) => (
                <div
                  key={org.id}
                  onClick={() => handleOrgSelect(org.id)}
                  style={{
                    ...listCardStyle,
                    border:
                      selectedOrgId === org.id
                        ? "2px solid #111827"
                        : "1px solid #e5e7eb"
                  }}
                >
                  <div style={{ fontWeight: 700 }}>{org.name}</div>
                  <div
                    style={{
                      fontSize: "13px",
                      color: "#6b7280",
                      marginTop: "4px"
                    }}
                  >
                    {org.slug}
                  </div>
                </div>
              ))
            )}
          </div>

          <div style={cardStyle}>
            <h2 style={titleStyle}>Chatbots</h2>

            {selectedOrg ? (
              <p style={{ color: "#6b7280" }}>
                Selected organization: <strong>{selectedOrg.name}</strong>
              </p>
            ) : (
              <p style={{ color: "#6b7280" }}>
                Create or select an organization first.
              </p>
            )}

            <div style={{ marginBottom: "16px" }}>
              <a
                href={
                  selectedOrgId
                    ? `/dashboard/create-chatbot?organizationId=${selectedOrgId}`
                    : "#"
                }
                style={{
                  ...linkButtonStyle,
                  opacity: selectedOrgId ? 1 : 0.6,
                  pointerEvents: selectedOrgId ? "auto" : "none"
                }}
              >
                Create Chatbot
              </a>
            </div>

            {chatbots.length === 0 ? (
              <div style={emptyStyle}>No chatbots yet.</div>
            ) : (
              chatbots.map((bot) => {
                const isPublished = bot.status === "published";

                return (
                  <div key={bot.id} style={botCardStyle}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: "12px",
                        alignItems: "start"
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, fontSize: "18px" }}>
                          {bot.name}
                        </div>
                        <div
                          style={{
                            fontSize: "13px",
                            color: "#6b7280",
                            marginTop: "4px"
                          }}
                        >
                          {bot.slug}
                        </div>
                      </div>

                      <span style={statusBadgeStyle(bot.status)}>
                        {bot.status}
                      </span>
                    </div>

                    <div
                      style={{
                        marginTop: "14px",
                        display: "flex",
                        gap: "8px",
                        flexWrap: "wrap"
                      }}
                    >
                      <a
                        href={`/dashboard/bot/${bot.id}`}
                        style={smallLinkButtonStyle}
                      >
                        Open
                      </a>

                      <a
                        href={`/dashboard/files?botId=${bot.id}`}
                        style={smallLinkButtonStyle}
                      >
                        Files
                      </a>

                      <a
                        href={`/dashboard/settings?botId=${bot.id}`}
                        style={smallLinkButtonStyle}
                      >
                        Settings
                      </a>

                      <a
                        href={`/dashboard/analytics?botId=${bot.id}`}
                        style={smallLinkButtonStyle}
                      >
                        Analytics
                      </a>

                      <a
                        href={isPublished ? `/bot/${bot.slug}` : "#"}
                        style={{
                          ...smallLinkButtonStyle,
                          opacity: isPublished ? 1 : 0.45,
                          pointerEvents: isPublished ? "auto" : "none"
                        }}
                        title={
                          isPublished
                            ? "Open public hosted bot"
                            : "Only published bots are available publicly"
                        }
                      >
                        Hosted Bot
                      </a>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div style={{ ...cardStyle, marginTop: "20px" }}>
          <h2 style={titleStyle}>Invite Members</h2>

          {selectedOrg ? (
            <p style={{ color: "#6b7280" }}>
              Generate an invite link for <strong>{selectedOrg.name}</strong>
            </p>
          ) : (
            <p style={{ color: "#6b7280" }}>
              Select an organization first to invite members.
            </p>
          )}

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 180px 160px",
              gap: "10px"
            }}
          >
            <input
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="Enter member email"
              style={inputStyle}
              disabled={!selectedOrgId}
            />

            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value)}
              style={inputStyle}
              disabled={!selectedOrgId}
            >
              <option value="admin">admin</option>
              <option value="editor">editor</option>
              <option value="viewer">viewer</option>
            </select>

            <button
              onClick={generateInviteLink}
              style={darkButtonStyle}
              disabled={!selectedOrgId}
            >
              Generate Link
            </button>
          </div>

          {inviteLink ? (
            <div style={inviteBoxStyle}>
              <div style={{ fontWeight: 700, marginBottom: "8px" }}>
                Invite Link
              </div>
              <div style={inviteLinkStyle}>{inviteLink}</div>
              <button
                onClick={copyInviteLink}
                style={{ ...darkButtonStyle, marginTop: "12px" }}
              >
                Copy Link
              </button>
            </div>
          ) : null}
        </div>

        {status ? <div style={statusStyle}>{status}</div> : null}
      </div>
    </div>
  );
}

function statusBadgeStyle(status) {
  const map = {
    draft: {
      background: "#e5e7eb",
      color: "#111827"
    },
    published: {
      background: "#dcfce7",
      color: "#166534"
    },
    paused: {
      background: "#fef3c7",
      color: "#92400e"
    }
  };

  return {
    display: "inline-block",
    padding: "6px 10px",
    borderRadius: "999px",
    fontSize: "12px",
    fontWeight: 700,
    textTransform: "capitalize",
    ...(map[status] || {
      background: "#e5e7eb",
      color: "#111827"
    })
  };
}

const pageStyle = {
  minHeight: "100vh",
  background: "#f3f4f6",
  padding: "24px",
  fontFamily: "Arial, sans-serif"
};

const containerStyle = {
  maxWidth: "1200px",
  margin: "0 auto"
};

const headerStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  background: "#fff",
  padding: "24px",
  borderRadius: "18px",
  boxShadow: "0 10px 30px rgba(0,0,0,0.08)"
};

const gridStyle = {
  display: "grid",
  gridTemplateColumns: "1fr 1fr",
  gap: "20px",
  marginTop: "20px"
};

const cardStyle = {
  background: "#fff",
  padding: "24px",
  borderRadius: "18px",
  boxShadow: "0 10px 30px rgba(0,0,0,0.08)"
};

const titleStyle = {
  marginTop: 0,
  fontSize: "24px"
};

const inputStyle = {
  width: "100%",
  padding: "12px",
  borderRadius: "10px",
  border: "1px solid #d1d5db",
  boxSizing: "border-box"
};

const darkButtonStyle = {
  padding: "12px 16px",
  borderRadius: "10px",
  border: "none",
  background: "#111827",
  color: "#fff",
  fontWeight: 700,
  cursor: "pointer"
};

const linkButtonStyle = {
  textDecoration: "none",
  background: "#111827",
  color: "#fff",
  padding: "10px 14px",
  borderRadius: "10px",
  fontWeight: 700,
  display: "inline-block"
};

const smallLinkButtonStyle = {
  textDecoration: "none",
  background: "#111827",
  color: "#fff",
  padding: "8px 12px",
  borderRadius: "10px",
  fontWeight: 700,
  display: "inline-block",
  fontSize: "13px"
};

const listCardStyle = {
  padding: "14px",
  borderRadius: "14px",
  background: "#fff",
  marginBottom: "12px",
  cursor: "pointer"
};

const botCardStyle = {
  padding: "14px",
  borderRadius: "14px",
  background: "#f8fafc",
  marginBottom: "12px",
  border: "1px solid #e5e7eb"
};

const emptyStyle = {
  padding: "14px",
  borderRadius: "12px",
  background: "#f9fafb",
  color: "#6b7280"
};

const statusStyle = {
  marginTop: "20px",
  background: "#eef2ff",
  padding: "16px",
  borderRadius: "14px"
};

const inviteBoxStyle = {
  marginTop: "16px",
  padding: "16px",
  borderRadius: "12px",
  background: "#f8fafc",
  border: "1px solid #e2e8f0"
};

const inviteLinkStyle = {
  wordBreak: "break-all",
  color: "#0f172a",
  fontSize: "14px"
};