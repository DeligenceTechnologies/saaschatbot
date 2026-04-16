import { serialize, parse } from "cookie";
import { signToken, verifyToken } from "./token";

const COOKIE_NAME = "saas_chatbot_session";

export function createSessionCookie(user) {
  const expiresInMs = 1000 * 60 * 60 * 24 * 7;

  const token = signToken({
    userId: user.id,
    email: user.email,
    exp: Date.now() + expiresInMs
  });

  return serialize(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7
  });
}

export function destroySessionCookie() {
  return serialize(COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(0)
  });
}

export function getSessionFromRequest(req) {
  const cookieHeader = req.headers.cookie || "";
  const cookies = parse(cookieHeader);
  const token = cookies[COOKIE_NAME];

  if (!token) {
    return null;
  }

  return verifyToken(token);
}