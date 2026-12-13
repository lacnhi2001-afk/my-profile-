/* =====================================================================
   NỘI DUNG TRANG
   ---------------------------------------------------------------------
   Cách dễ nhất: mở web → bấm "Sửa trực tiếp" → sửa, thêm, xoá ngay trên
   trang → bấm "Lưu bản sửa" để tải file content.js mới về thay file này.

   Sửa tay file này cũng được:
   • Chữ: sửa phần trong dấu ngoặc kép "..."
   • Ảnh: "images/ten-anh.jpg" (file nằm trong thư mục images/)
   • Link: dán nguyên link (YouTube, TikTok, Instagram, Google Drive,
     SoundCloud, Spotify…)
   • an: true  → ẩn cả phần đó (kèm nút trên menu)
   • menu: ""  → phần đó không có nút trên menu
   ===================================================================== */

window.SITE = {

  /* false: có thanh Sửa / Lưu / Khoá.  true: người xem chỉ thấy nút Xuất PDF.
     Đang khoá muốn sửa tiếp: mở link có thêm ?mo-khoa ở cuối. */
  khoaChinhSua: false,
  hienNutXuatPdf: true,

  tenNgheSi: "NEENEE",
  tieuDeTab: "NEENEE – Ca sĩ · Vocalist",
  namBanQuyen: "2026",

  dauTrang: {
    dongNho: "Ca sĩ · Vocalist",
    moTa: "[Một câu về chất giọng và màu sắc âm nhạc của bạn]",
    anhChanDung: "",
    nutChinh: "Nghe giọng hát",
    nutPhu: "Liên hệ"
  },

  thongTin: {
    an: false,
    muc: [
      { nhan: "Chiều cao",      giaTri: "[— cm]" },
      { nhan: "Quãng giọng",    giaTri: "[A2 – E5]" },
      { nhan: "Dòng nhạc",      giaTri: "[Pop / R&B]" },
      { nhan: "Hát được tiếng", giaTri: "[Việt, Anh]" },
      { nhan: "Khu vực",        giaTri: "[TP.HCM]" },
      { nhan: "Hoạt động từ",   giaTri: "2019" }
    ]
  },

  gioiThieu: {
    an: false, menu: "Giới thiệu",
    tieuDe: "Giới thiệu",
    noiDung: "[3–4 câu: bạn là ai, bắt đầu từ đâu, đã làm gì nổi bật, đang muốn hướng tới vai trò/dự án gì.]",
    kyNang: ["[Hát live]", "[Thu phòng thu]", "[Vocal producer]", "[Bè / back vocal]", "[Nhảy]"]
  },

  showreel: {
    an: false, menu: "",
    tieuDe: "Showreel",
    ghiChu: "[Video 1–2 phút ghép các đoạn hay nhất]",
    link: ""                       // dán link YouTube / Google Drive / TikTok…
  },

  amNhac: {
    an: false, menu: "Âm nhạc",
    tieuDe: "Âm nhạc đã phát hành",
    bai: [
      { ten: "[Tên bài 1]", nam: "[Năm]", anhBia: "",
        links: [ { ten: "Spotify", url: "" }, { ten: "YouTube", url: "" } ] },
      { ten: "[Tên bài 2]", nam: "[Năm]", anhBia: "",
        links: [ { ten: "Spotify", url: "" }, { ten: "YouTube", url: "" } ] },
      { ten: "[Tên bài 3]", nam: "[Năm]", anhBia: "",
        links: [ { ten: "Spotify", url: "" }, { ten: "YouTube", url: "" } ] }
    ]
  },

  vocalProd: {
    an: false, menu: "Vocal producer",
    tieuDe: "Vocal producer & Backing vocal",
    ghiChu: "[Các dự án đã sản xuất giọng hát, hát bè, back vocal]",
    muc: [
      { ten: "[Tên bài]", ngheSi: "[Nghệ sĩ]", vaiTro: "[Vocal producer]",          nam: "[Năm]", anhBia: "", link: "" },
      { ten: "[Tên bài]", ngheSi: "[Nghệ sĩ]", vaiTro: "[Backing vocal]",           nam: "[Năm]", anhBia: "", link: "" },
      { ten: "[Tên bài]", ngheSi: "[Nghệ sĩ]", vaiTro: "[Bè / sắp xếp bè]",         nam: "[Năm]", anhBia: "", link: "" }
    ]
  },

  demo: {
    an: false, menu: "Demo",
    tieuDe: "Demo giọng hát",
    ghiChu: "Chỉ nghe trực tiếp · đoạn ngắn · không tải về",
    bai: [
      // link: "demos/ten-file.mp3" hoặc link SoundCloud private / Google Drive
      { ten: "[Tên demo 1]", ghiChu: "[Dòng nhạc · cover / sáng tác]", link: "" },
      { ten: "[Tên demo 2]", ghiChu: "[Dòng nhạc · cover / sáng tác]", link: "" },
      { ten: "[Tên demo 3]", ghiChu: "[Hát live / acoustic]",          link: "" }
    ]
  },

  nhay: {
    an: false, menu: "Dance",
    tieuDe: "Clip nhảy",
    ghiChu: "[Vũ đạo, cover dance, biểu diễn sân khấu]",
    clip: [
      // link: TikTok, Instagram Reels, YouTube (Shorts), Google Drive, hoặc "videos/ten-file.mp4"
      { tieuDe: "[Tên clip 1]", link: "" },
      { tieuDe: "[Tên clip 2]", link: "" },
      { tieuDe: "[Tên clip 3]", link: "" }
    ]
  },

  hinhAnh: {
    an: false, menu: "Hình ảnh",
    tieuDe: "Hình ảnh",
    anh: [
      { file: "", nhan: "Toàn thân" },
      { file: "", nhan: "Nửa người" },
      { file: "", nhan: "Trên sân khấu" },
      { file: "", nhan: "Phong cách khác" }
    ]
  },

  mangXaHoi: {
    an: false, menu: "Mạng xã hội",
    tieuDe: "Mạng xã hội",
    ghiChu: "",
    kenh: [
      { ten: "Instagram",  taiKhoan: "[@tên tài khoản]", follower: "[số người theo dõi]", url: "" },
      { ten: "TikTok",     taiKhoan: "[@tên tài khoản]", follower: "[số người theo dõi]", url: "" },
      { ten: "YouTube",    taiKhoan: "[@tên kênh]",      follower: "[số người đăng ký]",  url: "" },
      { ten: "Facebook",   taiKhoan: "[tên trang]",      follower: "[số người theo dõi]", url: "" },
      { ten: "Spotify",    taiKhoan: "[tên nghệ sĩ]",    follower: "[lượt nghe/tháng]",   url: "" },
      { ten: "SoundCloud", taiKhoan: "[@tên tài khoản]", follower: "[số người theo dõi]", url: "" }
    ]
  },

  lienHe: {
    an: false, menu: "Liên hệ",
    tieuDe: "Liên hệ",
    email: "[email@...]",
    nhanDienThoai: "Điện thoại / Zalo",
    dienThoai: "[09xx xxx xxx]",
    filePdf: ""                    // vd "ho-so-NEENEE.pdf"; trống thì ẩn nút
  }
};
