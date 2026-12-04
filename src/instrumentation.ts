/**
 * Chạy một lần khi server Next.js khởi động: kiểm tra biến môi trường,
 * thiếu hoặc sai thì dừng ngay (mục 16 của đặc tả).
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { getEnv } = await import("./lib/env");
    getEnv();
  }
}
