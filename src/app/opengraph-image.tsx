import { layCauHinh } from "@/lib/doc-du-lieu";
import { ANH_OG_MAC_DINH } from "@/lib/seo";
import { KICH_THUOC_OG, veTheOg } from "@/lib/seo/anh-og";

// Ảnh OG mặc định (mục 14): tên cửa hàng + khẩu hiệu từ Cấu hình cửa hàng.
// layCauHinh có `use cache` nên ảnh được sinh lúc build; admin sửa cấu hình thì tag "cau-hinh" làm mới.
export const alt = ANH_OG_MAC_DINH.alt;
export const size = KICH_THUOC_OG;
export const contentType = "image/png";

export default async function Image() {
  const { tenCuaHang, khauHieu } = await layCauHinh();
  return veTheOg({ tenCuaHang, tieuDe: tenCuaHang, phuDe: khauHieu });
}
