import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import type { GiaoDichChuanHoa, NhaCungCapThanhToan } from "./provider";

/**
 * SePay (docs: developer.sepay.vn/vi/sepay-webhooks). Xác thực API Key:
 * `Authorization: Apikey <SEPAY_WEBHOOK_KEY>`. Phản hồi thành công: HTTP 200 + `{"success": true}`.
 * SePay có thể gửi lại cùng một `id` nhiều lần; `transactionDate` là giờ Việt Nam "YYYY-MM-DD HH:mm:ss".
 */
const payloadSchema = z.object({
  id: z.union([z.number().int(), z.string().regex(/^\d+$/)]),
  gateway: z.string().optional(),
  transactionDate: z.string().regex(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/),
  accountNumber: z.string().optional(),
  code: z.string().nullable().optional(),
  content: z.string().max(1000),
  transferType: z.enum(["in", "out"]),
  transferAmount: z.number().int().nonnegative(),
  referenceCode: z.string().nullable().optional(),
});

export function soSanhAnToan(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function taoSePay(khoa: string | undefined): NhaCungCapThanhToan {
  return {
    ten: "sepay",
    xacThuc(headers) {
      if (!khoa) return false; // chưa cấu hình khoá thì từ chối mọi yêu cầu
      return soSanhAnToan(headers.get("authorization") ?? "", `Apikey ${khoa}`);
    },
    chuanHoa(body): GiaoDichChuanHoa | null {
      const p = payloadSchema.safeParse(body);
      if (!p.success) return null;
      const d = p.data;
      return {
        id: `sepay:${d.id}`,
        laTienVao: d.transferType === "in",
        soTien: d.transferAmount,
        noiDung: d.content,
        maThanhToan: d.code || null,
        thoiDiem: new Date(`${d.transactionDate.replace(" ", "T")}+07:00`),
        duLieuTho: body,
      };
    },
  };
}
