import { hashPassword } from "./hashPassword";

export function comparePassword(password, hashedPassword) {
  return hashPassword(password) === hashedPassword;
}