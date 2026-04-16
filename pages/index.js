import { useEffect } from "react";

export default function HomePage() {
  useEffect(() => {
    async function checkAuth() {
      try {
        const response = await fetch("/api/auth/me");

        if (response.ok) {
          window.location.href = "/dashboard";
        } else {
          window.location.href = "/signup";
        }
      } catch (error) {
        window.location.href = "/signup";
      }
    }

    checkAuth();
  }, []);

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "Arial, sans-serif",
        background: "#f3f4f6"
      }}
    >
      Loading...
    </div>
  );
}