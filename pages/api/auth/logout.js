import { destroySessionCookie } from "../../../lib/auth/session";

export default async function handler(req, res) {
  res.setHeader("Set-Cookie", destroySessionCookie());

  return res.status(200).json({
    success: true
  });
}