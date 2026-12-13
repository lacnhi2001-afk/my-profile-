# Hướng dẫn sửa web portfolio NEENEE

## Các file
| File | Dùng để |
|---|---|
| `content.js` | **Toàn bộ chữ, ảnh, link, demo. Chỉ cần sửa file này.** |
| `style.css` | Màu và font. Đầu file có bảng màu `:root`, đổi mã màu ở đó là cả trang đổi theo. |
| `index.html`, `app.js` | Khung và code. Không cần đụng vào. |
| `images/` | Bỏ ảnh vào đây (chân dung, ảnh bìa, ảnh gallery). |
| `demos/` | Bỏ file demo mp3 vào đây (nếu không dùng SoundCloud). |
| `videos/` | Bỏ clip mp4 vào đây (nếu không dùng link TikTok/Instagram/YouTube). |

## Sửa nội dung
1. Mở `content.js` bằng Notepad, VS Code hoặc sửa thẳng trên GitHub (nút bút chì).
2. Sửa phần chữ trong dấu ngoặc kép `"..."`.
3. Ảnh: bỏ file vào `images/`, rồi ghi đường dẫn, ví dụ `anhChanDung: "images/chan-dung.jpg"`.
4. Thêm/bớt bài hát, ảnh, kênh mạng xã hội: copy hoặc xoá nguyên một cụm `{ ... }`, nhớ dấu phẩy giữa các cụm.
5. Danh sách nào để trống `[]` thì cả phần đó và nút trên menu tự ẩn. Muốn bỏ phần Showreel: ghi `showreel: null,`.

Mẹo: sau khi sửa, mở `index.html` trên máy để xem trước. Nếu trang trắng trơn, thường là thiếu dấu phẩy hoặc dấu ngoặc kép trong `content.js`.

## Thanh công cụ góc dưới bên phải
| Nút | Tác dụng |
|---|---|
| **Xuất PDF** | Mở hộp in → chọn *Lưu dưới dạng PDF*. Nhớ bật *Đồ họa nền*. Bản PDF tự bỏ menu, nút, trình phát; video/clip được thay bằng link. |
| **Sửa trực tiếp** | Bật chế độ sửa (xem bên dưới). Bấm **Xong** khi sửa xong. |
| **Lưu bản sửa** | Mở bảng lưu. Bấm **Sao chép nội dung** → vào GitHub mở `content.js` → bút chì → Ctrl+A → Ctrl+V → Commit. (Hoặc bấm *Tải file content.js*; nếu máy cảnh báo file .js thì chọn *Giữ lại / Keep*.) |
| **Bỏ bản nháp** | Bấm 2 lần để xác nhận. Trang quay về đúng nội dung trong `content.js`. Lỡ tay thì bấm **Khôi phục bản nháp**. |
| **Khoá chỉnh sửa** | Mở bảng lưu với bản đã khoá; dán lên GitHub y như Lưu bản sửa. Người xem chỉ còn nút Xuất PDF. Trên máy bạn vẫn sửa bình thường, **bản nháp không bị xoá**. Muốn mở khoá web thật: mở link có thêm `?mo-khoa` ở cuối. |

## Trong chế độ sửa
- **Chữ:** bấm vào chữ có viền nét đứt để sửa.
- **Ảnh:** **kéo thả file ảnh thẳng vào ô** (hoặc bấm vào ô để chọn). Ảnh lớn được **tự nén** (tối đa 1600px, thường còn 150–400KB) và tải về một bản nhẹ, tên không dấu. Upload **bản đã nén đó** vào thư mục `images/`, không cần ảnh gốc.
- **Căn khung ảnh:** bấm nút **Căn khung** ở góc trên bên trái ảnh → kéo ảnh để dời vị trí, kéo thanh **Phóng to** để zoom → bấm **Lưu khung**. *Đặt lại* để về giữa. Khung được lưu cùng nội dung, nên nhớ Lưu bản sửa lên GitHub như bình thường.
- **Demo / clip:** cũng kéo thả file nhạc / video vào ô video hoặc dòng demo được.
- **Link / video:** dán link vào ô *Link*, hoặc kéo thả link vào ô video. Nhận được: YouTube (cả Shorts), TikTok, Instagram Reels, Google Drive, SoundCloud, Spotify, file `.mp4`.
- **Thêm / xoá / đổi thứ tự:** nút **+ Thêm…** dưới mỗi phần, nút **×** để xoá, **↑** để đưa lên trước.
- **Ẩn cả phần:** nút **Ẩn phần này** ở đầu mỗi phần (phần đó và nút trên menu cùng ẩn). Bấm **Hiện lại phần này** để bật lại.
- **Tên trên menu:** sửa ở ô cạnh nút ẩn; để trống thì phần đó không có trên menu.
- **Demo / clip từ máy:** nút *Chọn file nhạc* / *Chọn file video*, rồi chép file vào `demos/` / `videos/` khi upload. GitHub upload qua web giới hạn 25MB/file, nên clip nhảy nên để trên TikTok / Instagram / YouTube / Google Drive rồi dán link.
- **Google Drive:** nhớ chia sẻ file ở chế độ *Bất kỳ ai có link đều xem được* thì người khác mới xem được.

Người khác bấm sửa (khi chưa khoá) cũng chỉ thay đổi trên máy họ, không đổi được web thật.

## Ảnh xem trước khi gửi link (Zalo, Messenger, Facebook…)
1. Chuẩn bị 1 ảnh ngang **1200×630**, đặt tên `share.jpg`, upload vào thư mục `images/`.
2. Trên GitHub mở `index.html` → bút chì → tìm dòng `og:image` và sửa `images/share.jpg` thành link đầy đủ, ví dụ
   `https://ten-github.github.io/neenee-portfolio/images/share.jpg` → Commit.
3. Hai dòng `description` và `og:description` ngay trên đó là câu mô tả hiện kèm link – sửa tuỳ ý.
(Zalo/Facebook có thể lưu ảnh cũ vài ngày; trên Facebook dùng công cụ *Sharing Debugger* để làm mới.)

## Tiện ích cho người xem
- Bấm ảnh trong phần Hình ảnh để **xem toàn màn hình**; vuốt trái/phải (điện thoại) hoặc phím ← → (máy tính, remote TV) để chuyển ảnh.
- Nút **Sao chép** cạnh email và số điện thoại.
- Demo đang phát hiện tên bài trên **màn hình khoá điện thoại**, dừng/phát được từ tai nghe.
- Dùng được hoàn toàn bằng bàn phím / remote (phím Tab, Enter, mũi tên).

## Web nhẹ, đỡ tốn data
- Video (YouTube, TikTok, Instagram, Drive) và trình phát SoundCloud **chỉ tải khi người xem bấm nút phát**. Trước đó trang chỉ hiện ảnh xem trước rất nhẹ.
- Ảnh tự nén khi gắn, chỉ tải khi cuộn tới.
- Demo mp3 chỉ tải khi bấm phát.

## Kích thước ảnh gợi ý
- Chân dung chính: dọc 4:5, ví dụ 1200×1500
- Ảnh bìa bài hát: vuông, 800×800
- Gallery: dọc 3:4, ví dụ 1200×1600
- Gắn ảnh bằng nút trong chế độ sửa thì ảnh tự được nén, không cần làm gì thêm.

## Demo – lưu ý bảo mật
- Trình phát trên trang không có nút tải, có chặn chuột phải, nhưng **file nào phát được trên web thì người rành kỹ thuật vẫn lấy được**.
- Nếu đăng lên GitHub Pages bằng repo công khai, file trong `demos/` ai vào repo cũng tải được. Vì vậy:
  - Chỉ đưa đoạn ngắn 30–60s, chèn voice tag, xuất mp3 128kbps; **hoặc**
  - Dùng SoundCloud: đăng ở chế độ Private, tắt Downloads, rồi dán link riêng (có đoạn `/s-xxxx`) vào `soundcloud: "..."`.
- Demo thu cho khách: hỏi khách trước khi đưa lên.

## Đưa lên mạng (GitHub Pages, giống app "Sổ đời mình")
1. Tạo repo mới, ví dụ `neenee-portfolio`.
2. Upload toàn bộ file và thư mục (giữ nguyên cấu trúc).
3. Settings → Pages → Source: `Deploy from a branch`, chọn `main` / `root` → Save.
4. Sau 1–2 phút web chạy ở `https://<tên-github>.github.io/neenee-portfolio/`.
