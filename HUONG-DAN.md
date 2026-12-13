# Hướng dẫn sửa web portfolio NEENEE

## Các file
| File | Dùng để |
|---|---|
| `content.js` | **Toàn bộ chữ, ảnh, link, demo. Chỉ cần sửa file này.** |
| `style.css` | Màu và font. Đầu file có bảng màu `:root`, đổi mã màu ở đó là cả trang đổi theo. |
| `index.html`, `app.js` | Khung và code. Không cần đụng vào. |
| `images/` | Bỏ ảnh vào đây (chân dung, ảnh bìa, ảnh gallery). |
| `demos/` | Bỏ file demo mp3 vào đây (nếu không dùng SoundCloud). |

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
| **Xuất PDF** | Mở hộp in của trình duyệt → chọn *Lưu dưới dạng PDF* (Save as PDF). Bản PDF tự bỏ menu, nút bấm, trình phát; khổ A4. Nhớ bật *Đồ họa nền / Background graphics* để giữ màu nền. |
| **Sửa trực tiếp** | Bấm vào chữ bất kỳ để sửa, bấm vào ô ảnh để chọn ảnh mới. Bấm **Xong** khi sửa xong. Bản sửa tự lưu nháp trên trình duyệt của máy đó. |
| **Lưu bản sửa** | Tải về file `content.js` mới. Thay file cũ trong thư mục web bằng file này (và chép ảnh mới vào `images/`) rồi upload lên thì mới lưu hẳn. |
| **Khóa chỉnh sửa** | Tải về `content.js` bản khóa. Upload file này lên thì người xem chỉ còn thấy nút Xuất PDF, không thấy nút sửa. |

Lưu ý:
- Người khác bấm "Sửa trực tiếp" (khi chưa khóa) cũng **chỉ sửa được trên máy của họ**, không đổi được web thật. Web chỉ đổi khi bạn upload file mới. Khóa là để người xem không thấy các nút sửa, trang gọn và chuyên nghiệp hơn.
- Đang khóa mà muốn sửa tiếp: mở link có thêm `?mo-khoa`, ví dụ `index.html?mo-khoa` hoặc `https://.../neenee-portfolio/?mo-khoa`.
- Link mạng xã hội, link bài hát, file demo và mã YouTube vẫn sửa trong `content.js`.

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
