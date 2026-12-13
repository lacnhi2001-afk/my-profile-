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
| **Lưu bản sửa** | Tải về `content.js` mới. Thay file cũ (giữ đúng tên `content.js`) rồi upload lên thì mới lưu hẳn. |
| **Bỏ bản nháp** | Xoá các chỗ đã sửa trên máy, quay về đúng nội dung trong `content.js`. |
| **Khoá chỉnh sửa** | Tải về `content.js` bản khoá. Upload lên thì người xem chỉ thấy nút Xuất PDF. Muốn sửa lại: thêm `?mo-khoa` vào cuối link. |

## Trong chế độ sửa
- **Chữ:** bấm vào chữ có viền nét đứt để sửa.
- **Ảnh:** bấm vào ô ảnh → chọn ảnh trên máy. Nhớ chép file ảnh đó vào thư mục `images/` khi upload.
- **Link / video:** dán link vào ô *Link*, hoặc kéo thả link vào ô video. Nhận được: YouTube (cả Shorts), TikTok, Instagram Reels, Google Drive, SoundCloud, Spotify, file `.mp4`.
- **Thêm / xoá / đổi thứ tự:** nút **+ Thêm…** dưới mỗi phần, nút **×** để xoá, **↑** để đưa lên trước.
- **Ẩn cả phần:** nút **Ẩn phần này** ở đầu mỗi phần (phần đó và nút trên menu cùng ẩn). Bấm **Hiện lại phần này** để bật lại.
- **Tên trên menu:** sửa ở ô cạnh nút ẩn; để trống thì phần đó không có trên menu.
- **Demo / clip từ máy:** nút *Chọn file nhạc* / *Chọn file video*, rồi chép file vào `demos/` / `videos/` khi upload. GitHub upload qua web giới hạn 25MB/file, nên clip nhảy nên để trên TikTok / Instagram / YouTube / Google Drive rồi dán link.
- **Google Drive:** nhớ chia sẻ file ở chế độ *Bất kỳ ai có link đều xem được* thì người khác mới xem được.

Người khác bấm sửa (khi chưa khoá) cũng chỉ thay đổi trên máy họ, không đổi được web thật.

## Kích thước ảnh gợi ý
- Chân dung chính: dọc 4:5, ví dụ 1200×1500
- Ảnh bìa bài hát: vuông, 800×800
- Gallery: dọc 3:4, ví dụ 1200×1600
- Nén ảnh (tinypng.com) cho web tải nhanh, mỗi ảnh nên dưới 500KB.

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
