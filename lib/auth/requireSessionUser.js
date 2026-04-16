import { getSessionFromRequest } from "./session";

export function requireSessionUser(req) {
  const session = getSessionFromRequest(req);

  if (!session?.userId) {
    throw new Error("Unauthorized");
  }

  return {
    id: session.userId,
    email: session.email
  };
}