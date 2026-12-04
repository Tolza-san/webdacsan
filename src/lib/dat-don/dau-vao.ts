import { z } from "zod";
import { chuanHoaSdt } from "@/lib/sdt";
import { gioSchema } from "./gio";

/** Đầu vào của form thanh toán; dùng chung cho kiểm tra từng bước ở trình duyệt và ở server. */

export const nguoiNhanSchema = z.object({
  hoTen: z.string().trim().min(2, { error: "Vui lòng nhập họ tên." }).max(100),
  sdt: z
    .string()
    .transform((s, ctx) => {
      const so = chuanHoaSdt(s);
      if (!so) {
        ctx.addIssue({ code: "custom", message: "Số điện thoại di động không hợp lệ (10 số)." });
        return z.NEVER;
      }
      return so;
    }),
  email: z.email({ error: "Email không hợp lệ." }).trim().toLowerCase().max(200),
});

export const diaChiSchema = z.object({
  tinhMa: z.string().min(1, { error: "Vui lòng chọn Tỉnh/Thành." }),
  xaMa: z.string().min(1, { error: "Vui lòng chọn Phường/Xã." }),
  diaChiChiTiet: z.string().trim().min(5, { error: "Vui lòng nhập số nhà, tên đường." }).max(200),
  ghiChu: z.string().trim().max(500).optional(),
});

export const datDonSchema = z.object({
  /** Khoá chống đặt trùng (bấm hai lần, gửi lại): trình duyệt tạo một lần cho mỗi lần thanh toán. */
  maYeuCau: z.uuid(),
  gio: gioSchema.min(1),
  nguoiNhan: nguoiNhanSchema,
  diaChi: diaChiSchema,
  phuongThuc: z.enum(["cod", "vietqr"]),
  /** Mã giảm giá khách nhập (mỗi đơn tối đa 1 mã). */
  maGiamGia: z.string().trim().max(30).optional(),
  dongY: z.object({
    dieuKhoan: z.literal(true, { error: "Bạn cần đồng ý Điều khoản giao dịch chung và Chính sách đổi trả." }),
    duLieu: z.literal(true, { error: "Bạn cần đồng ý cho xử lý dữ liệu cá nhân để giao đơn." }),
    khuyenMai: z.boolean(),
  }),
  /** Những gì khách đã thấy ở bước Xem lại; khác với kết quả tính lại thì không tạo đơn. */
  daThay: z.object({
    tongTien: z.number().int(),
    dong: z.array(z.object({ khoa: z.string().max(500), donGia: z.number().int(), soLuong: z.number().int() })).max(50),
  }),
});

export type DatDonInput = z.input<typeof datDonSchema>;
export type DatDonDaKiemTra = z.output<typeof datDonSchema>;
