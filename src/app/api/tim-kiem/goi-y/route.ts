import { chiMucGoiY } from "@/lib/danh-muc-hang/xem";
import { layDanhMucHang } from "@/lib/doc-du-lieu";

/**
 * Danh sách gợi ý tìm kiếm (Đặc sản + Hộp quà đang hiện), tải một lần khi khách chạm vào ô tìm kiếm.
 * Dữ liệu đọc qua layDanhMucHang ("use cache" + tag) nên route được dựng sẵn và làm mới khi admin sửa hàng.
 */
export async function GET() {
  return Response.json(chiMucGoiY(await layDanhMucHang()));
}
