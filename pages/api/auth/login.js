import pool from "../../../lib/db";
import { comparePassword } from "../../../lib/auth/comparePassword";
import { createSessionCookie } from "../../../lib/auth/session";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required." });
    }

    const result = await pool.query(
      `
      SELECT id, name, email, password_hash
      FROM users
      WHERE email = $1
      LIMIT 1
      `,
      [email.toLowerCase().trim()]
    );

    const user = result.rows[0];

    if (!user) {
      return res.status(404).json({
        error: "Account not found.",
        code: "ACCOUNT_NOT_FOUND"
      });
    }

    if (!comparePassword(password, user.password_hash)) {
      return res.status(401).json({
        error: "Incorrect password.",
        code: "INVALID_PASSWORD"
      });
    }

    res.setHeader(
      "Set-Cookie",
      createSessionCookie({
        id: user.id,
        email: user.email
      })
    );

    return res.status(200).json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email
      }
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ error: "Login failed." });
  }
}