# Minh Quốc — Ký ức & Hành trình nước Đức (Herne)

Landing page 3D tương tác (Three.js + iOS Liquid Glass) tặng Minh Quốc nhân dịp du học tại **Herne, Đức**.

## Cấu trúc chính
- **Trang chủ 3D Đồng cỏ lau (`js/meadow3d.js`)**: Nhân vật Minh Quốc (đeo kính, áo đấu Bồ Đào Nha #7 RONALDO, quần kem) nằm nghỉ trên đồi cỏ lau, tự động chuyển cảnh Ngày / Đêm ánh sao theo thời gian thực ở Đức hoặc Việt Nam, đứng dậy và chạy vào cổng Bảo tàng ký ức.
- **Bảo tàng ký ức 3D (`js/museum3d.js`)**: Nền tối ấm spotlight, dải tường ảnh cong 3 tầng đọc ảnh từ thư mục `memories/`, chế độ xem từng kỷ niệm và `LIST`.
- **Lời chúc bí mật (`js/wishes.js` + `supabase/`)**: Mã hóa AES-GCM 256-bit theo mật khẩu (`MK pass`) riêng của từng người gửi, hỗ trợ đồng bộ online miễn phí qua Supabase.
- **Hũ "Mở khi..." (`js/openWhen.js`)**: 6 thẻ bài lật 3D.
- **Bí kíp sinh tồn ở Đức (`js/germanyGuide.js`)**: Tiếng Đức cứu nguy (có phát âm `de-DE`), mẹo tàu DB, đổi chai Pfand & checklist món Việt.
- **Bản đồ & Bucket List (`js/journeyMap.js`)**: Đường bay Việt Nam → **Herne (NRW)** và checklist cột mốc tại Đức.
- **Góc âm nhạc Spotify (`js/musicPlayer.js`)**: Dynamic Island thu gọn ↔ Máy đĩa than Glass phóng to khi di chuột, gắn link bài hát Spotify.

## Cách thêm ảnh kỷ niệm của hai bạn
1. Chép ảnh vào thư mục `memories/` (ví dụ `01.jpg`, `02.jpg`, ...).
2. Mở `memories/memories.json`, điền `"image": "./memories/01.jpg"` và chỉnh sửa tiêu đề, ngày, địa điểm, câu chuyện.

## Cách bật Lời chúc Online miễn phí (Supabase + GitHub Pages)
1. Tạo project miễn phí tại [Supabase](https://supabase.com).
2. Vào **SQL Editor**, chạy toàn bộ nội dung trong `supabase/schema.sql`.
3. Vào **Project Settings → API**, copy `Project URL` và `anon public` key dán vào `js/supabaseConfig.js`.
4. Đẩy toàn bộ thư mục lên GitHub repository, vào **Settings → Pages → Deploy from a branch (`main`)** để xuất bản web miễn phí.
