/* =====================================================================
   NỘI DUNG TRANG – CHỈ CẦN SỬA FILE NÀY
   ---------------------------------------------------------------------
   • Chữ: sửa phần nằm trong dấu ngoặc kép "..."
   • Ảnh: bỏ ảnh vào thư mục images/ rồi ghi tên file, vd "images/anh1.jpg"
          Để trống "" thì trang hiện ô xám thay ảnh.
   • Muốn thêm/bớt một mục (bài hát, ảnh, kênh…): copy hoặc xoá nguyên
     cụm { ... }, nhớ giữ dấu phẩy giữa các cụm.
   • Danh sách nào để trống [] thì cả phần đó tự ẩn (kể cả nút trên menu).
   • Muốn xuống dòng trong đoạn văn: gõ \n
   ===================================================================== */

window.SITE = {

  /* ---------- Quyền chỉnh sửa ----------
     false: trang có thanh công cụ Sửa trực tiếp / Lưu / Khóa (dùng khi bạn đang sửa)
     true : người xem chỉ thấy nút Xuất PDF. Bấm nút "Khóa chỉnh sửa" trên trang
            sẽ tự tải về content.js đã đổi dòng này thành true.
     Đang khóa mà muốn sửa tiếp: mở link có thêm ?mo-khoa ở cuối. */
  khoaChinhSua: false,
  hienNutXuatPdf: true,     // false: ẩn luôn nút Xuất PDF với người xem khi đã khóa

  /* ---------- Chung ---------- */
  tenNgheSi: "NEENEE",
  tieuDeTab: "NEENEE – Ca sĩ · Vocalist",     // chữ hiện trên tab trình duyệt
  namBanQuyen: "2026",

  /* ---------- Menu (nút bấm nhảy tới từng phần) ----------
     "toi" là mã của phần, giữ nguyên; chỉ đổi "ten" nếu muốn. */
  menu: [
    { ten: "Giới thiệu",  toi: "gioi-thieu" },
    { ten: "Âm nhạc",     toi: "am-nhac" },
    { ten: "Demo",        toi: "demo" },
    { ten: "Hình ảnh",    toi: "hinh-anh" },
    { ten: "Mạng xã hội", toi: "mang-xa-hoi" },
    { ten: "Liên hệ",     toi: "lien-he", noiBat: true }
  ],

  /* ---------- Đầu trang ---------- */
  dauTrang: {
    dongNho: "Ca sĩ · Vocalist",
    moTa: "[Một câu về chất giọng và màu sắc âm nhạc của bạn]",
    anhChanDung: "",                      // vd "images/chan-dung.jpg"
    nutChinh: { chu: "Nghe giọng hát", toi: "demo" },
    nutPhu:   { chu: "Liên hệ",        toi: "lien-he" }
  },

  /* ---------- Thông tin nhanh ---------- */
  thongTin: [
    { nhan: "Chiều cao",      giaTri: "[— cm]" },
    { nhan: "Quãng giọng",    giaTri: "[A2 – E5]" },
    { nhan: "Dòng nhạc",      giaTri: "[Pop / R&B]" },
    { nhan: "Hát được tiếng", giaTri: "[Việt, Anh]" },
    { nhan: "Khu vực",        giaTri: "[TP.HCM]" },
    { nhan: "Hoạt động từ",   giaTri: "2019" }
  ],

  /* ---------- Giới thiệu ---------- */
  gioiThieu: {
    tieuDe: "Giới thiệu",
    noiDung: "[3–4 câu: bạn là ai, bắt đầu từ đâu, đã làm gì nổi bật, đang muốn hướng tới vai trò/dự án gì.]",
    kyNang: ["[Hát live]", "[Thu phòng thu]", "[Bè / back vocal]", "[Kỹ năng khác]"]
  },

  /* ---------- Showreel ----------
     Dán MÃ video YouTube (phần sau "v=" trong link).
     vd link https://www.youtube.com/watch?v=abc123XYZ → ghi "abc123XYZ"
     Chưa có video thì trang hiện ô xám. Muốn bỏ hẳn phần này: đổi cả cụm thành  showreel: null,  */
  showreel: {
    tieuDe: "Showreel",
    ghiChu: "[Video 1–2 phút ghép các đoạn hay nhất]",
    youtube: ""
  },

  /* ---------- Âm nhạc đã phát hành ---------- */
  amNhac: {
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

  /* ---------- Demo ----------
     Mỗi bài chọn MỘT trong hai cách:
       file:       "demos/demo1.mp3"   → phát bằng trình phát của trang
       soundcloud: "https://soundcloud.com/.../s-xxxx" → link SoundCloud (để private, tắt tải về)
     Nên cắt đoạn ngắn 30–60s và chèn voice tag trước khi đưa lên. */
  demo: {
    tieuDe: "Demo giọng hát",
    ghiChu: "Chỉ nghe trực tiếp · đoạn ngắn · không tải về",
    bai: [
      { ten: "[Tên demo 1]", ghiChu: "[Dòng nhạc · cover / sáng tác]", file: "" },
      { ten: "[Tên demo 2]", ghiChu: "[Dòng nhạc · cover / sáng tác]", file: "" },
      { ten: "[Tên demo 3]", ghiChu: "[Hát live / acoustic]",          file: "" },
      { ten: "[Tên demo 4]", ghiChu: "[Bè / back vocal]",              file: "" }
    ]
  },

  /* ---------- Kinh nghiệm ---------- */
  kinhNghiem: {
    tieuDe: "Kinh nghiệm",
    muc: [
      { nam: "[Năm]", duAn: "[Dự án / sân khấu / MV]", vaiTro: "[Vai trò]" },
      { nam: "[Năm]", duAn: "[Dự án / sân khấu / MV]", vaiTro: "[Vai trò]" },
      { nam: "[Năm]", duAn: "[Dự án / sân khấu / MV]", vaiTro: "[Vai trò]" },
      { nam: "[Năm]", duAn: "[Dự án / sân khấu / MV]", vaiTro: "[Vai trò]" }
    ]
  },

  /* ---------- Hình ảnh ---------- */
  hinhAnh: {
    tieuDe: "Hình ảnh",
    anh: [
      { file: "", nhan: "Toàn thân" },
      { file: "", nhan: "Nửa người" },
      { file: "", nhan: "Trên sân khấu" },
      { file: "", nhan: "Phong cách khác" }
    ]
  },

  /* ---------- Mạng xã hội ----------
     Kênh nào không dùng thì xoá nguyên cụm { ... }. */
  mangXaHoi: {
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

  /* ---------- Liên hệ ---------- */
  lienHe: {
    tieuDe: "Liên hệ",
    email: "[email@...]",
    dienThoai: "[09xx xxx xxx]",
    nhanDienThoai: "Điện thoại / Zalo",
    filePdf: ""                            // vd "ho-so-NEENEE.pdf"; trống thì ẩn nút
  }
};
