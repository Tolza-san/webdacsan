/**
 * Giao dịch chuyển khoản đã chuẩn hoá, độc lập với cổng thanh toán (mục 6.2: logic thanh toán
 * bọc sau một interface provider để sau này đổi sang PayOS hoặc thêm cổng khác).
 */
export type GiaoDichChuanHoa = {
  /** id duy nhất của giao dịch theo nhà cung cấp (khoá chống ghi trùng). */
  id: string;
  laTienVao: boolean;
  soTien: number;
  noiDung: string;
  /** Mã thanh toán nhà cung cấp tự nhận diện (nếu có). */
  maThanhToan: string | null;
  thoiDiem: Date;
  duLieuTho: unknown;
};

export interface NhaCungCapThanhToan {
  ten: string;
  /** Xác thực yêu cầu webhook; sai thì trả 401. */
  xacThuc(headers: Headers): boolean;
  /** Chuẩn hoá body webhook; null nếu không đúng định dạng. */
  chuanHoa(body: unknown): GiaoDichChuanHoa | null;
}
