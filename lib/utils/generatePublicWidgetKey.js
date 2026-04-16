import crypto from "crypto";

export function generatePublicWidgetKey() {
  return `widget_${crypto.randomBytes(18).toString("hex")}`;
}