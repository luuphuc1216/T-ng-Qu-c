/**
 * Cấu hình kết nối Supabase (Miễn phí + chạy trực tiếp khi deploy lên GitHub Pages).
 *
 * Hướng dẫn nhanh:
 * 1. Tạo project miễn phí tại https://supabase.com
 * 2. Vào SQL Editor, dán toàn bộ nội dung file `supabase/schema.sql` và bấm Run.
 * 3. Vào Project Settings -> API, copy `Project URL` và `anon public` key dán vào dưới đây:
 */
export const SUPABASE_CONFIG = {
  url: '', // Ví dụ: 'https://abcdefg.supabase.co'
  anonKey: '', // Dán 'anon public' key vào đây
  table: 'wishes',
};

export function isSupabaseConfigured() {
  return Boolean(
    SUPABASE_CONFIG.url &&
    SUPABASE_CONFIG.anonKey &&
    SUPABASE_CONFIG.url.startsWith('https://')
  );
}
