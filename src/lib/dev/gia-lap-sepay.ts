/**
 * Giả lập SePay (mục 15.2): dựng body webhook đúng dạng SePay và gửi tới chính endpoint
 * `/api/webhook/sepay` với khoá hợp lệ. Module thuần (không phụ thuộc Next) để test Playwright dùng chung.
 */

export type LoaiGiaLap = "du" | "thieu" | "thua";

/** Chênh lệch dùng cho "nhận thiếu" / "nhận thừa". */
export const CHENH_LECH_GIA_LAP = 20_000;

/** Body webhook SePay (developer.sepay.vn/vi/sepay-webhooks). */
export type PayloadSePay = {
  id: number;
  gateway: string;
  /** Giờ Việt Nam "YYYY-MM-DD HH:mm:ss". */
  transactionDate: string;
  accountNumber: string;
  code: string | null;
  content: string;
  transferType: "in" | "out";
  transferAmount: number;
  accumulated: number;
  subAccount: string;
  referenceCode: string;
  description: string;
};

export function soTienGiaLap(tongTien: number, loai: LoaiGiaLap): number {
  if (loai === "thieu") return Math.max(0, tongTien - CHENH_LECH_GIA_LAP);
  if (loai === "thua") return tongTien + CHENH_LECH_GIA_LAP;
  return tongTien;
}

/** "YYYY-MM-DD HH:mm:ss" theo giờ Việt Nam (UTC+7, không có giờ mùa hè). */
export function gioVietNam(d: Date): string {
  return new Date(d.getTime() + 7 * 3_600_000).toISOString().slice(0, 19).replace("T", " ");
}

/** id giao dịch ngẫu nhiên (SePay dùng số nguyên dương). */
export function taoIdGiaLap(): number {
  return 100_000_000 + Math.floor(Math.random() * 900_000_000);
}

export function taoPayloadSePay(v: {
  id: number;
  /** null: nội dung không chứa Mã đơn nào (giao dịch chưa khớp). */
  maDon: string | null;
  soTien: number;
  soTaiKhoan: string;
  nganHang: string;
  bayGio: Date;
}): PayloadSePay {
  const content = v.maDon ? `${v.maDon} chuyen tien` : "chuyen tien khong ghi ma";
  return {
    id: v.id,
    gateway: v.nganHang || "Vietcombank",
    transactionDate: gioVietNam(v.bayGio),
    accountNumber: v.soTaiKhoan,
    code: null,
    content,
    transferType: "in",
    transferAmount: v.soTien,
    accumulated: 0,
    subAccount: "",
    referenceCode: `FT${v.id}`,
    description: `BankAPINotify ${content}`,
  };
}

export type KetQuaGuiWebhook = { status: number; body: unknown };

/** Gửi body tới webhook SePay của app như SePay thật (header `Authorization: Apikey <khoá>`). */
export async function guiWebhookSePay(v: {
  appUrl: string;
  khoa: string;
  payload: unknown;
  fetch?: typeof fetch;
}): Promise<KetQuaGuiWebhook> {
  const res = await (v.fetch ?? fetch)(`${v.appUrl.replace(/\/+$/, "")}/api/webhook/sepay`, {
    method: "POST",
    headers: { authorization: `Apikey ${v.khoa}`, "content-type": "application/json" },
    body: JSON.stringify(v.payload),
    cache: "no-store",
  });
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  return { status: res.status, body };
}
