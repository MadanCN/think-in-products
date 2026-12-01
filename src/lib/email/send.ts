import { Resend } from "resend";

// Transactional email only (comment replies, form notifications).
// The newsletter is on Substack and isn't sent from here.
export const FROM = process.env.EMAIL_FROM ?? "ThinkInProducts <notes@example.com>";

export function getResend() {
  const key = process.env.RESEND_API_KEY;
  return key ? new Resend(key) : null;
}
