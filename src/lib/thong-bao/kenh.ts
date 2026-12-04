import type { Env } from "@/lib/env";

/** Gửi thật qua Resend/Telegram. Chỉ được gọi khi guiThat(env) và có đủ biến. */

export async function guiEmailResend(
  env: Pick<Env, "RESEND_API_KEY" | "EMAIL_FROM">,
  thu: { den: string; tieuDe: string; html: string; text: string; traLoiVe?: string },
): Promise<void> {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: env.EMAIL_FROM,
      to: [thu.den],
      subject: thu.tieuDe,
      html: thu.html,
      text: thu.text,
      ...(thu.traLoiVe ? { reply_to: thu.traLoiVe } : {}),
    }),
  });
  // Chỉ ghi mã lỗi: nội dung phản hồi có thể chứa email người nhận.
  if (!res.ok) throw new Error(`Resend trả lỗi ${res.status}`);
}

/** Telegram sendMessage, parse_mode HTML; gặp 429 thì chờ retry_after rồi thử lại một lần. Không log URL (có token). */
export async function guiTelegram(
  env: Pick<Env, "TELEGRAM_BOT_TOKEN" | "TELEGRAM_CHAT_ID">,
  tin: { html: string; nut?: { chu: string; url: string } },
): Promise<void> {
  const body = JSON.stringify({
    chat_id: env.TELEGRAM_CHAT_ID,
    text: tin.html,
    parse_mode: "HTML",
    ...(tin.nut ? { reply_markup: { inline_keyboard: [[{ text: tin.nut.chu, url: tin.nut.url }]] } } : {}),
  });
  for (let lan = 0; lan < 2; lan++) {
    const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    });
    if (res.ok) return;
    if (res.status === 429 && lan === 0) {
      const { parameters } = (await res.json()) as { parameters?: { retry_after?: number } };
      await new Promise((r) => setTimeout(r, Math.min(30, parameters?.retry_after ?? 1) * 1_000));
      continue;
    }
    throw new Error(`Telegram trả lỗi ${res.status}`);
  }
}

/** Escape dữ liệu người dùng cho parse_mode HTML của Telegram. */
export const escapeHtml = (s: string) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
