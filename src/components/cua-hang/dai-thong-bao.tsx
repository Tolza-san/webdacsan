/** Dải thông báo đầu trang khi Nhận đơn đang tắt (mục 10.1). */
export function DaiThongBao({ chu }: { chu: string }) {
  return (
    <div role="status" className="bg-gold px-4 py-2 text-center text-sm text-navy">
      {chu}
    </div>
  );
}
