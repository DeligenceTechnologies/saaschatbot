import { useEffect, useState } from "react";
import { useRouter } from "next/router";

export default function SignupPage() {
  const router = useRouter();
  const { inviteToken } = router.query;

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    signupMode: "create_org",
    organizationName: "",
    inviteToken: ""
  });

  const [inviteInfo, setInviteInfo] = useState(null);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (inviteToken) {
      loadInviteInfo(inviteToken);
      setForm((prev) => ({
        ...prev,
        signupMode: "join_org_with_invite",
        inviteToken
      }));
    }
  }, [inviteToken]);

  async function loadInviteInfo(token) {
    try {
      const response = await fetch(
        `/api/organizations/invite-info?token=${encodeURIComponent(token)}`
      );
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Invalid invite.");
      }

      setInviteInfo(data.invite);
      setForm((prev) => ({
        ...prev,
        email: data.invite.email,
        inviteToken: token,
        signupMode: "join_org_with_invite"
      }));
    } catch (error) {
      setStatus(error.message);
    }
  }

  async function handleSignup(event) {
    event.preventDefault();
    setLoading(true);
    setStatus("");

    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(form)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Signup failed.");
      }

      router.push("/dashboard");
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={pageStyle}>
      <div style={cardStyle}>
        <h1 style={titleStyle}>Create account</h1>

        {inviteInfo ? (
          <div style={infoBoxStyle}>
            Joining <strong>{inviteInfo.organization_name}</strong> as{" "}
            <strong>{inviteInfo.role}</strong>
          </div>
        ) : (
          <>
            <label style={labelStyle}>Signup type</label>
            <select
              value={form.signupMode}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  signupMode: e.target.value
                }))
              }
              style={inputStyle}
            >
              <option value="create_org">Create new organization</option>
              <option value="join_org_with_invite" disabled>
                Join with invite link
              </option>
            </select>
          </>
        )}

        <form onSubmit={handleSignup}>
          <input
            type="text"
            placeholder="Full name"
            value={form.name}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, name: e.target.value }))
            }
            style={inputStyle}
          />

          <input
            type="email"
            placeholder="Email"
            value={form.email}
            readOnly={!!inviteInfo}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, email: e.target.value }))
            }
            style={inputStyle}
          />

          <input
            type="password"
            placeholder="Password"
            value={form.password}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, password: e.target.value }))
            }
            style={inputStyle}
          />

          {!inviteInfo && form.signupMode === "create_org" ? (
            <input
              type="text"
              placeholder="Organization / Company name"
              value={form.organizationName}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  organizationName: e.target.value
                }))
              }
              style={inputStyle}
            />
          ) : null}

          <button type="submit" style={buttonStyle} disabled={loading}>
            {loading ? "Signing up..." : "Sign up"}
          </button>
        </form>

        {status ? <div style={statusStyle}>{status}</div> : null}

        <p style={footerTextStyle}>
          Already have an account?{" "}
          <a href="/login" style={linkStyle}>
            Log in
          </a>
        </p>
      </div>
    </div>
  );
}

const pageStyle = {
  minHeight: "100vh",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  background: "#e5e7eb",
  padding: "24px",
  fontFamily: "Arial, sans-serif"
};

const cardStyle = {
  width: "100%",
  maxWidth: "460px",
  background: "#ffffff",
  padding: "28px",
  borderRadius: "20px",
  boxShadow: "0 10px 30px rgba(0,0,0,0.08)"
};

const titleStyle = {
  marginTop: 0,
  marginBottom: "20px",
  fontSize: "28px",
  color: "#0f172a"
};

const labelStyle = {
  display: "block",
  marginBottom: "8px",
  fontWeight: 700,
  color: "#111827"
};

const inputStyle = {
  width: "100%",
  padding: "14px 16px",
  borderRadius: "12px",
  border: "1px solid #cbd5e1",
  marginBottom: "14px",
  fontSize: "16px",
  outline: "none",
  boxSizing: "border-box"
};

const buttonStyle = {
  width: "100%",
  padding: "14px 16px",
  borderRadius: "12px",
  border: "none",
  background: "#0b1730",
  color: "#ffffff",
  fontWeight: 700,
  fontSize: "16px",
  cursor: "pointer"
};

const statusStyle = {
  marginTop: "14px",
  color: "#b91c1c",
  fontSize: "15px"
};

const footerTextStyle = {
  marginTop: "18px",
  color: "#475569",
  fontSize: "15px"
};

const linkStyle = {
  color: "#111827",
  fontWeight: 700,
  textDecoration: "none"
};

const infoBoxStyle = {
  marginBottom: "16px",
  padding: "12px",
  borderRadius: "12px",
  background: "#f8fafc",
  border: "1px solid #e2e8f0",
  color: "#334155"
};