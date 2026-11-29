import { Resend } from "resend";

export async function sendMail(o: { to: string; subject: string; text: string; replyTo?: string }) {
  const key = process.env.RESEND_API_KEY;
  if (!key || !o.to) {
    if (process.env.NODE_ENV !== "production") console.log(`\n[mail not sent: no key]\n${o.subject}\n${o.text}\n`);
    else console.error("Mail not sent: RESEND_API_KEY or recipient is missing.");
    return;
  }
  const { error } = await new Resend(key).emails.send({
    from: process.env.MAIL_FROM || "Portfolio <onboarding@resend.dev>",
    to: o.to, subject: o.subject, text: o.text, replyTo: o.replyTo,
  });
  if (error) throw new Error(error.message);
}