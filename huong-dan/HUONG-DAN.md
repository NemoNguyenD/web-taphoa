# 📘 HƯỚNG DẪN ĐẦY ĐỦ: PHẦN MỀM QUẢN LÝ TẠP HÓA

Hướng dẫn gồm 2 phần chính:
- **Phần A – Cài đặt lần đầu** cho cửa hàng mới: dành cho **người cài đặt** (con cháu, người rành máy tính). Làm 1 lần, khoảng **45–60 phút**.
- **Phần B – Sử dụng hằng ngày**: dành cho **người bán hàng**. Chữ to, làm theo từng bước.

> Ảnh minh họa trong hướng dẫn nằm ở thư mục `anh` cạnh file này.

> 🆕 **Có gì mới (09/12/2026)** — người cài đặt làm theo **Phần E** để cập nhật (lần này **có `Code.gs` mới**):
> - **Camera quét nhanh hơn**, thêm nút **🔦 Đèn** và **🔍 Phóng to** (B2).
> - **Máy quét mã vạch không còn bị khựng** khi có nhiều hàng; chuyển màn, tìm hàng nhanh hơn; app tự làm mới nhẹ hơn (B11).
> - **Sai PIN không còn tự nhảy sang Cài đặt**, đơn bán lúc đó được giữ lại (B2 "Khi sai PIN", D).
> - **⚙️ Cài đặt gọn lại**: hằng ngày chỉ thấy Cỡ chữ, Âm thanh, Tình trạng; phần làm 1 lần nằm trong **🔧 Thiết lập cửa hàng** (có PIN) (B10).
> - **Màn hình cho khách**: chọn 1 trong 3 cách, có hướng dẫn từng bước (A8).
> - **Kết nối máy mới bằng mã QR / link**, chỉ cần nhập PIN; lỡ xóa dữ liệu trình duyệt cũng chỉ cần mở lại link (A6).
> - **Biểu tượng Bán hàng (mo-ban-hang)** có thêm dòng `MAY_CHU`: mất dữ liệu trình duyệt thì chỉ hỏi PIN (A11).

---

## MỤC LỤC

**PHẦN A – CÀI ĐẶT LẦN ĐẦU**
- A0. Hệ thống gồm những gì, cần chuẩn bị gì
- A1. Tạo Google Sheet và máy chủ (Apps Script)
- A2. Chạy hàm `caiDat` và cấp quyền
- A3. Triển khai máy chủ, lấy đường link
- A4. Đưa giao diện lên mạng (GitHub Pages hoặc Netlify)
- A5. Kết nối máy đầu tiên và cài đặt cửa hàng
- A6. Kết nối thêm máy (điện thoại, máy tính khác), cài icon
- A7. Máy quét mã vạch
- A8. Màn hình cho khách xem
- A9. Nhập dữ liệu ban đầu (hàng hóa, tồn kho, khách nợ cũ)
- A10. Kiểm tra trước khi bán thật
- A11. Biểu tượng "Bán hàng": nhấp đúp là mở sẵn (máy tính Windows)

**PHẦN B – SỬ DỤNG HẰNG NGÀY**
- B1. Làm quen màn hình
- B2. Bán hàng
- B3. Tìm hóa đơn, trả hàng, hủy hóa đơn
- B4. Nhập hàng
- B5. Sản phẩm
- B6. Khách nợ
- B7. Kiểm kho
- B8. Chốt ca cuối ngày
- B9. Báo cáo tháng, xuất Excel
- B10. Cài đặt
- B11. Tốc độ

**PHẦN C – VIỆC ĐỊNH KỲ** · **PHẦN D – XỬ LÝ SỰ CỐ** · **PHẦN E – CẬP NHẬT PHIÊN BẢN MỚI** · **PHỤ LỤC**

---

# PHẦN A – CÀI ĐẶT LẦN ĐẦU

## A0. Hệ thống gồm những gì, cần chuẩn bị gì

```
 Máy thu ngân (máy tính / điện thoại)  ─┐
 Máy thứ 2, thứ 3 (nếu có)             ─┼──►  Giao diện web (GitHub Pages / Netlify)
 Màn hình khách (nếu có)               ─┘             │
                                                       ▼
                                   Máy chủ Apps Script (miễn phí của Google)
                                                       │
                                                       ▼
                                   Google Sheet = nơi lưu toàn bộ dữ liệu
```

| Thành phần | File | Ghi chú |
|---|---|---|
| Máy chủ | `backend/Code.gs` | Dán vào Apps Script của Google Sheet |
| Giao diện | 5 file ở thư mục gốc: `index.html`, `sw.js`, `manifest.webmanifest`, `icon-192.png`, `icon-512.png` | Đưa **cả thư mục** lên GitHub (A4) |
| Mở bán hàng 1 chạm | `mo-ban-hang/` (2 file) | Máy tính Windows ở quầy (A11) |
| Hướng dẫn | `huong-dan/` (file này + ảnh) | |

**Cần chuẩn bị:**

| Thứ cần có | Bắt buộc? | Ghi chú |
|---|---|---|
| 1 tài khoản **Google (Gmail)** của chủ tiệm | ✅ | Dữ liệu nằm trong Google Drive của tài khoản này |
| 1 tài khoản **GitHub** hoặc **Netlify** | ✅ (chọn 1) | Để đưa giao diện lên mạng (miễn phí) |
| Máy tính hoặc điện thoại có **Chrome** (iPhone: Safari) | ✅ | Android nên dùng Chrome |
| Mạng Internet | ✅ | Mất mạng vẫn bán được (tự gửi lại sau) |
| Máy quét mã vạch USB / Bluetooth | Tùy | Không có thì quét bằng camera điện thoại |
| Màn hình phụ / máy tính bảng cho khách xem | Tùy | Xem mục A8 |
| Tài khoản ngân hàng nhận chuyển khoản | Tùy | Để app tạo mã QR có sẵn số tiền |

> 💰 **Chi phí**: 0 đồng. Google Sheet, Apps Script, GitHub Pages và Netlify đều miễn phí cho tiệm nhỏ.

---

## A1. Tạo Google Sheet và máy chủ (Apps Script)

1. Đăng nhập Gmail **của chủ tiệm**, mở **https://sheets.new** để tạo Google Sheet mới.
2. Đặt tên file (góc trên bên trái), ví dụ: **`Tạp hóa Cô Hoa - dữ liệu`**.
3. Mở menu **Tiện ích mở rộng → Apps Script** (tiếng Anh: *Extensions → Apps Script*). Một tab mới mở ra.
4. Đặt tên dự án (góc trên bên trái), ví dụ **`Máy chủ tạp hóa`**.
5. Trong file `Code.gs`: **xóa hết** nội dung có sẵn, rồi mở file `backend/Code.gs` của hệ thống, **chép toàn bộ** và dán vào.
6. Bấm biểu tượng **💾 Lưu** (hoặc Ctrl + S).

## A2. Chạy hàm `caiDat` và cấp quyền

1. Trên thanh công cụ, ô chọn hàm: chọn **`caiDat`**, rồi bấm **▶ Chạy** (*Run*).
2. Google hỏi quyền lần đầu:
   - Bấm **Xem xét quyền** (*Review permissions*) và chọn tài khoản Gmail của chủ tiệm.
   - Hiện "**Google chưa xác minh ứng dụng này**" (*Google hasn't verified this app*): đây là bình thường vì app do chính bạn tạo. Bấm **Nâng cao** (*Advanced*), rồi **Đi tới Máy chủ tạp hóa (không an toàn)** (*Go to … (unsafe)*).
   - Bấm **Cho phép** (*Allow*).
3. Chờ dòng "**Đã thực thi xong**" (*Execution completed*) ở phía dưới.
4. Quay lại tab Google Sheet: phía dưới sẽ có các trang **SanPham, MaVach, NhapHang, HoaDon, ChiTiet, KhachHang, SoNo, KiemKho, ChotCa, TraHang, CaiDat**.

Hàm `caiDat` đã làm sẵn:
- Tạo các trang dữ liệu, dòng tiêu đề, định dạng cột (giữ số 0 ở đầu mã vạch).
- Đặt **mã PIN mặc định `1234`** (sẽ đổi ở bước A5).
- **Bật lịch tự sao lưu** vào Chủ nhật 22 giờ hằng tuần.

> ⚠️ **Không đổi tên, không xóa** các trang này. Được phép xem, lọc, và sửa tay trang SanPham.

## A3. Triển khai máy chủ, lấy đường link

1. Trong Apps Script, bấm **Triển khai → Tùy chọn triển khai mới** (*Deploy → New deployment*).
2. Bấm biểu tượng ⚙️ cạnh "Chọn loại" (*Select type*), chọn **Ứng dụng web** (*Web app*).
3. Điền:
   - Mô tả: `Phiên bản 1`
   - **Thực thi với tư cách: Tôi** (*Execute as: Me*)
   - **Người có quyền truy cập: Bất kỳ ai** (*Who has access: Anyone*)
4. Bấm **Triển khai** (*Deploy*). Nếu Google hỏi quyền lần nữa: làm giống bước A2.
5. **Sao chép đường link "Ứng dụng web"** (dạng `https://script.google.com/macros/s/…/exec`) và lưu lại vào một chỗ an toàn (Zalo của mình, sổ tay…).

> 🔒 "Bất kỳ ai" nghĩa là ai có đường link **và đúng mã PIN** mới đọc/ghi được dữ liệu. Google Sheet vẫn riêng tư trong tài khoản của bạn. **Không đưa đường link và PIN cho người ngoài.**

## A4. Đưa giao diện lên mạng

Camera điện thoại chỉ hoạt động khi trang chạy qua `https://`, nên phải đưa giao diện lên mạng. Chọn **1 trong 2 cách**.

### Cách 1: GitHub Pages (nên dùng, dễ cập nhật)
1. Tạo tài khoản tại **https://github.com** (miễn phí).
2. Bấm **New repository**, tên ví dụ `tap-hoa`, chọn **Public**, rồi **Create repository**.
3. Bấm **uploading an existing file**, kéo thả **toàn bộ nội dung** thư mục bộ cài (các file `index.html`, `sw.js`… và các thư mục `mo-ban-hang`, `huong-dan`, `backend`) vào, rồi bấm **Commit changes**.
4. Vào **Settings → Pages**:
   - Source: **Deploy from a branch**
   - Branch: **main**, thư mục **/ (root)**, rồi bấm **Save**
5. Chờ 1–2 phút. Đường link app là: **`https://<tên-tài-khoản>.github.io/tap-hoa/`**

> Trang GitHub là công khai, nhưng **chỉ chứa giao diện, mã nguồn và hướng dẫn; không chứa dữ liệu, link máy chủ hay mã PIN**. Những thứ đó nhập riêng trên từng máy.

### Cách 2: Netlify Drop (không cần GitHub)
1. Vào **https://app.netlify.com/drop** (đăng nhập bằng Gmail cho dễ quản lý).
2. Kéo thả **cả thư mục bộ cài** vào trang.
3. Netlify cho một đường link dạng `https://ten-ngau-nhien.netlify.app`. Có thể đổi tên trong *Site settings*.

> Chỉ dùng **máy quét USB trên máy tính** thì có thể mở thẳng file `index.html` bằng Chrome mà không cần bước A4, nhưng sẽ **không có** camera, cài icon và mở khi mất mạng. Nên làm A4.

## A5. Kết nối máy đầu tiên và cài đặt cửa hàng

1. Mở đường link app (bước A4) bằng **Chrome**. Màn hình chào hiện ra:

   ![Màn hình chào](anh/01-chao.png)

2. Bấm **🔗 Kết nối Google Sheet**.
3. Dán **đường link máy chủ** (bước A3), nhập mã PIN **`1234`**, rồi bấm **💾 Lưu & kiểm tra**. Báo "✅ Kết nối thành công" là xong.

   ![Kết nối](anh/02-ket-noi.png)

4. Vào **⚙️ Cài đặt**. Màn này chỉ hiện **🔠 Cỡ chữ & âm thanh** và **📋 Tình trạng** cho dùng hằng ngày. Máy tính quầy chọn **A Lớn**; điện thoại để **A Vừa**. Bật **🌓 Tương phản cao** nếu thấy chữ còn mờ.
5. Bấm **🔧 Thiết lập cửa hàng** (nhập mã PIN), bấm mở từng mục và làm lần lượt. Xong bấm **🔒 Đóng thiết lập**; rời màn Cài đặt thì phần này tự khóa lại.

| Mục trong 🔧 Thiết lập | Làm gì |
|---|---|
| 🏪 **Tên cửa hàng & mã PIN** | Gõ **tên cửa hàng**. Ô "Đổi mã PIN": gõ **PIN mới 6 số** (không dùng 1234), rồi **💾 Lưu** |
| 🏦 **Tài khoản QR chuyển khoản** | Chọn ngân hàng, gõ số tài khoản và tên chủ tài khoản (không dấu), rồi **💾 Lưu tài khoản** |
| ⏰ **Báo hạn sử dụng** | Số ngày báo trước khi hết hạn (mặc định 30) |
| 🖥 **Màn hình cho khách** | Xem mục A8 |
| 👤 **Người dùng máy này** | Gõ tên người hay dùng máy này (ghi vào lịch sử kiểm kho, chốt ca) |
| 💾 **Sao lưu dữ liệu** | Bấm **🔄 Xem tình trạng**: phải thấy "✅ Đã bật tự sao lưu". Bấm **💾 Sao lưu ngay** 1 lần để thử |

![Cỡ chữ](anh/03-co-chu.png)

![Tài khoản ngân hàng](anh/04-ngan-hang.png)

> 🔑 **Ghi PIN mới ra giấy, cất kỹ.** Các máy khác cần PIN này để kết nối.

## A6. Kết nối thêm máy, cài icon

Trên **mỗi máy** (điện thoại, máy tính bảng, máy tính thứ 2):
1. **Cách nhanh (không phải dán link dài):** trên máy đã kết nối vào ⚙️ Cài đặt → 🔧 Thiết lập → 🔗 Kết nối → bấm **📲 Kết nối máy khác nhanh**. Máy mới quét mã QR bằng camera (hoặc mở link gửi qua Zalo), rồi **chỉ nhập mã PIN** → **🔗 Kết nối**.
   - Cách thường: mở đường link app, chọn **🔗 Kết nối Google Sheet**, dán link máy chủ, gõ PIN, rồi bấm **Lưu & kiểm tra**.
   - 💡 **Lưu link kết nối nhanh** (Zalo, ghi chú, dấu trang). Đổi trình duyệt hay lỡ xóa dữ liệu trình duyệt thì máy quên kết nối: chỉ cần mở lại link đó và nhập PIN. Link không chứa PIN, nhưng đừng đăng công khai.
   ![Kết nối máy khác nhanh](anh/09-ket-noi-nhanh.png)
   - Máy tính dùng file `mo-ban-hang`: dán link kết nối nhanh vào dòng `MAY_CHU` trong `cau-hinh.txt` (mục A11). Mỗi lần mở, nếu trình duyệt đã quên kết nối thì app chỉ hỏi mã PIN.
2. **Cài icon như ứng dụng** (để lần sau mở nhanh, và mở được cả khi mất mạng):
   - **Android (Chrome)**: menu **⋮ → Cài đặt ứng dụng** (hoặc *Thêm vào màn hình chính*).
   - **iPhone (Safari)**: nút **Chia sẻ** (ô vuông có mũi tên) → **Thêm vào MH chính**.
   - **Máy tính (Chrome)**: biểu tượng cài đặt ở cuối thanh địa chỉ, hoặc menu **⋮ → Truyền, lưu và chia sẻ → Cài đặt trang dưới dạng ứng dụng**.
3. Vào ⚙️ Cài đặt, chỉnh **cỡ chữ** và **tên người dùng** cho máy đó.

Tất cả các máy **dùng chung một dữ liệu**: máy này bán thì máy kia thấy tồn kho giảm (tự cập nhật khoảng mỗi 1 phút, hoặc bấm vào ô trạng thái góc trên bên phải).

![Trên điện thoại](anh/70-dien-thoai.png)

## A7. Máy quét mã vạch

| Loại | Cách dùng |
|---|---|
| **Máy quét USB** (loại "giả lập bàn phím", phổ biến nhất) | Cắm vào máy tính là dùng được, **không cần cài gì**. Ở màn 🛒 Bán hàng, cứ bắn mã là món vào giỏ |
| **Máy quét Bluetooth** | Ghép nối như tai nghe Bluetooth với máy tính hoặc **điện thoại**. Sau đó dùng như máy quét USB |
| **Camera điện thoại** | Bấm nút **📷** cạnh ô quét. Lần đầu bấm **Cho phép** dùng camera |

- Máy quét gửi **Enter** hoặc **Tab** sau mã đều được.
- Điện thoại dùng được: Android có Chrome (tốt nhất); iPhone từ **iOS 15.1** trở lên, dùng Safari. Camera cần **tự lấy nét**: máy quá rẻ có thể khó đọc mã nhỏ.

## A8. Màn hình cho khách xem (không bắt buộc)

Khách thấy được: danh sách hàng, **tổng tiền chữ to**, tiền thối, **mã QR chuyển khoản**, lời chào. Khách **không thấy** giá vốn, tồn kho, hạn sử dụng.

![Màn hình khách](anh/60-man-hinh-khach.png)

**Cách 1: 1 máy tính, 2 màn hình** (không cần mạng, hiện ngay)
1. Cắm màn hình phụ (hoặc TV qua HDMI), quay về phía khách.
2. ⚙️ Cài đặt → 🔧 Thiết lập → 🖥 Màn hình cho khách → chọn **🖥 Màn hình thứ 2** → bấm **🖥 Mở màn hình khách**: một cửa sổ mới mở ra.
3. **Kéo cửa sổ đó sang màn hình 2**, rồi bấm **F11** để toàn màn hình.
4. **Chỉ cần làm 1 lần lúc mở tiệm**: cửa sổ khách tự chuyển qua từng khách.
- Trình duyệt chặn cửa sổ mới: bấm biểu tượng chặn popup trên thanh địa chỉ → **Luôn cho phép**.
- **Nên dùng A11**: nhấp đúp 1 biểu tượng là tự mở cả 2 cửa sổ, đúng màn hình, toàn màn hình, không phải kéo hay bấm F11.

**Cách 2: máy tính bảng / điện thoại cũ riêng cho khách** (cần mạng, chậm 1–3 giây)
1. **Máy thu ngân**: ⚙️ Cài đặt → 🔧 Thiết lập → 🖥 Màn hình cho khách → chọn **📱 Máy tính bảng / điện thoại riêng**. Máy tự bật gửi giỏ hàng (quầy 1).
2. **Máy của khách**: mở app → kết nối Google Sheet (cùng link + PIN) → ⚙️ Cài đặt → 🔧 Thiết lập → 🖥 Màn hình cho khách → chọn **📱 Máy tính bảng / điện thoại riêng** → bấm **📱 Biến máy NÀY thành màn hình khách**.
- Nhiều quầy: mở mục **"Cửa hàng có nhiều quầy?"**, gõ cùng số quầy ở máy thu ngân và màn hình khách của quầy đó.
3. Chạm vào màn hình để bật toàn màn hình. Màn hình luôn sáng.
- **Thoát** chế độ màn hình khách: chạm **5 lần liên tiếp vào góc trên bên phải** (chỗ giờ), rồi nhập mã PIN.

![Cài màn hình khách](anh/05-cai-man-hinh-khach.png)

**Lời chào lúc chờ** (ví dụ khuyến mãi): ⚙️ Cài đặt → 🔧 Thiết lập → 🖥 Màn hình cho khách → Lời chào → **💾 Lưu lời chào**.

## A9. Nhập dữ liệu ban đầu

### a) Hàng có mã vạch (cách dễ nhất: đi từng kệ)
1. Vào **📦 Sản phẩm → ＋ Thêm hàng**.
2. Bấm 📷 (hoặc bắn máy quét vào ô Mã vạch) để lấy mã.
3. Điền **Tên, Giá bán, Giá vốn** (giá nhập gần nhất), **Đơn vị**, **Tồn kho hiện có** (đếm trên kệ), và **Báo sắp hết khi còn ≤** (ví dụ 5).
4. **Món có thùng / lốc riêng mã**: ở mục **🏷 Mã vạch khác**, bấm **＋ Thêm mã**, quét mã thùng, ghi "là: **thùng**", "= **24**". Giá thùng để trống thì app tự tính bằng 24 × giá lẻ.
5. Bấm **💾 Lưu**.

![Form sản phẩm](anh/31-form-san-pham.png)

### b) Nhiều hàng một lúc: dán thẳng vào Google Sheet
Mở trang **SanPham**, dán từ dòng 2 trở xuống, **đúng thứ tự cột**:

| A | B | C | D | E | F | G | H |
|---|---|---|---|---|---|---|---|
| Mã vạch | Tên sản phẩm | Nhóm | Đơn vị | Giá bán | Giá vốn | Tồn kho | Báo sắp hết khi ≤ |
| 8934563138165 | Mì Hảo Hảo tôm chua cay | Mì | gói | 5000 | 3700 | 60 | 10 |

- Hàng **không có mã vạch**: tự đặt mã kiểu `SP0101`, `SP0102`… (chỉ dùng **chữ, số, dấu `. _ -`**; không dùng `KHAC`).
- Giá ghi **số không dấu chấm** (5000, không ghi 5.000đ).
- Dán xong, trên app bấm vào **ô trạng thái** (góc trên bên phải) để tải lại.

### c) Hàng không có mã vạch, bán theo giá cố định (⚡ Bán nhanh)
Ví dụ: 1 quả trứng, cốc nước mía, trà đá, bánh mì, xôi…
1. Ở màn 🛒 Bán hàng, khung **⚡ Bán nhanh**, bấm **＋ Thêm nút**.
2. **Để trống mã vạch**, gõ tên và giá bán, tích **⚡ Hiện nút bán nhanh**, chọn **hình** cho dễ nhận ra, rồi **💾 Lưu**.
- Món bán nhanh **không quản lý tồn kho** (không trừ kho, không báo hết hàng).

![Thêm nút bán nhanh](anh/32-them-ban-nhanh.png)

### d) Khách đang nợ từ sổ cũ
1. Vào **📒 Khách nợ → ＋ Thêm khách**, gõ tên và số điện thoại, rồi Lưu.
2. Mở Google Sheet, trang **KhachHang**, cột **"Đang nợ"**: gõ số tiền nợ cũ (số không dấu chấm).
3. Trên app bấm ô trạng thái để tải lại.

### e) Tiền trong két
Lúc mở bán ngày đầu, đếm tiền trong két để nhập vào **"Tiền đầu ca"** khi chốt ca tối (mục B8).

## A10. Kiểm tra trước khi bán thật (5 phút)

| # | Thử | Kết quả đúng |
|---|---|---|
| 1 | Quét 1 món, Thanh toán, Xong | Báo "✅ Đơn ddMM-001", tồn kho món đó giảm |
| 2 | ↩ Trả hàng / Tìm hóa đơn → mở đơn vừa bán → **Hủy cả hóa đơn** | Tồn kho trở lại như cũ |
| 3 | Thanh toán bằng 🏦 Chuyển khoản | Hiện mã QR. Thử quét bằng app ngân hàng (không cần chuyển thật): thấy đúng số tiền và tên chủ tài khoản |
| 4 | Máy thứ 2 mở app | Thấy cùng danh sách hàng |
| 5 | ⚙️ Cài đặt → 🔧 Thiết lập → 💾 Sao lưu ngay | Báo "✅ Đã sao lưu", có link bản sao lưu |
| 6 | Tắt Wi-Fi, bán 1 đơn, bật lại | Báo "📴 Mất mạng: đã lưu tạm…", sau đó "Đã gửi lên: số …" |
| 7 | 📊 Báo cáo | Thấy số liệu tháng này |

> Bán thử xong muốn xóa sạch: hủy các hóa đơn thử như bước 2 (hóa đơn đã hủy không tính vào báo cáo).

---

## A11. Biểu tượng "Bán hàng": nhấp đúp là mở sẵn (máy tính Windows)

Dành cho người không quen máy tính: **nhấp đúp 1 biểu tượng** → cửa sổ thu ngân mở **toàn màn hình**, màn hình khách tự mở ở màn 2, con trỏ nằm sẵn ở ô quét mã.

Thư mục `mo-ban-hang/` trong repo chỉ có **2 file**: `mo-ban-hang.pyw` (file chạy) và `cau-hinh.txt` (thiết lập).

**Cài 1 lần**
1. Cài Python tại python.org/downloads, khi cài **tick "Add python.exe to PATH"**.
2. Tải repo về (trang repo → **Code → Download ZIP**), giải nén, chép thư mục `mo-ban-hang` vào máy (ví dụ `D:\BanHang\`).
3. Mở `cau-hinh.txt` bằng Notepad, sửa các dòng sau rồi **Ctrl + S**:

| Dòng | Ý nghĩa | Ví dụ |
|---|---|---|
| `LINK` | Link web bán hàng (mục A4) | `https://ten.github.io/tap-hoa/` |
| `MAY_CHU` | Link kết nối nhanh (⚙️ Cài đặt → 🔧 Thiết lập → 🔗 Kết nối → 📲 Kết nối máy khác nhanh → 📋 Chép link). Mất dữ liệu trình duyệt thì chỉ cần nhập PIN | `https://ten.github.io/tap-hoa/#ms=AKfy…` |
| `MAN_HINH_KHACH` | Mở màn hình khách? | `CO` / `KHONG` |
| `SO_MAN_HINH_KHACH` | Màn khách là màn số mấy | `2` |
| `TOAN_MAN_HINH_THU_NGAN`, `TOAN_MAN_HINH_KHACH` | Tự bấm F11 | `CO` |
| `NEU_CHI_1_MAN_HINH` | Chỉ có 1 màn hình thì sao | `BO_QUA` (không mở màn khách) |
| `CHO_GIAY` | Chờ trang tải rồi mới F11 | `4` (máy chậm: `7`) |
| `TRINH_DUYET` | Chrome hay Edge | `TU_DONG` |
| `TU_MO_KHI_BAT_MAY` | Bật máy là tự mở bán hàng | `CO` / `KHONG` |

4. Tạo biểu tượng ngoài Desktop: **chuột phải `mo-ban-hang.pyw` → Gửi tới (Send to) → Màn hình nền (tạo lối tắt)**, đổi tên thành "Bán hàng".
5. Nhấp đúp lần đầu → **kết nối Google Sheet (link + PIN) như A5**. Chương trình dùng **hồ sơ trình duyệt riêng** (không lẫn với Chrome cá nhân), nên phải kết nối 1 lần trong cửa sổ này; các lần sau tự nhớ.

**Hằng ngày**
- Mở: nhấp đúp **"Bán hàng"**. Bị treo / lỡ tắt: nhấp đúp lại (cửa sổ cũ tự đóng, mở mới).
- Tắt: **Alt + F4** trên từng cửa sổ. Thoát toàn màn hình tạm thời: **F11**.

> Gặp lỗi: chương trình hiện hộp báo bằng tiếng Việt, không tạo thêm file nào. Muốn xem trước nó sẽ làm gì: `CHAY_THU = CO`.

---

# PHẦN B – SỬ DỤNG HẰNG NGÀY

## B1. Làm quen màn hình

Thanh menu gồm 6 mục: **🛒 Bán hàng · 📦 Sản phẩm · 🚚 Nhập hàng · 📒 Khách nợ · 📊 Báo cáo · ⚙️ Cài đặt**.

- **Ô trạng thái** góc trên bên phải: 🟢 Đã kết nối · 🔴 Mất kết nối · 🧪 Dùng thử. **Bấm vào để tải lại dữ liệu mới.**
- Mọi câu hỏi xác nhận hiện bằng **hộp chữ to**. Việc có thể mất dữ liệu (xóa, hủy) có **nút đỏ** và mặc định chọn **"Không"**. Phím **Enter** = đồng ý, **Esc** = không.

![Hộp hỏi](anh/19-hop-hoi.png)

## B2. Bán hàng

![Màn bán hàng](anh/10-ban-hang.png)

### Cho hàng vào giỏ (4 cách)
| Cách | Làm gì |
|---|---|
| **Máy quét** | Bắn mã: món vào giỏ, nghe "bíp". Bắn lại cùng mã thì số lượng +1 |
| **Camera** 📷 | Bấm 📷, đưa mã vào khung (cách **15–25 cm**, gần quá camera không nét). Quét được máy **rung nhẹ + kêu bíp**. Camera **quét liên tục**: quét xong món này đưa luôn món khác. Mua nhiều cùng món: bấm **×2 / ×3 / ×5 / ×10** rồi quét. Chỗ tối: bấm **🔦 Đèn**. Mã nhỏ / khó nét: bấm **🔍 Phóng to** rồi để máy xa hơn một chút (máy nhớ lựa chọn). Hai nút này chỉ hiện nếu điện thoại hỗ trợ. Xong bấm **✔ Xong** |
| **Gõ tên** | Gõ vài chữ, **không cần dấu** (ví dụ `mi`, `nuoc`), rồi chạm món trong danh sách gợi ý |
| **⚡ Bán nhanh** | Chạm nút có hình (trứng, cốc nước…). Chạm 2 lần = 2 cái |

![Gõ tên](anh/11-go-ten.png)

- **Mua nhiều** khi dùng máy quét: gõ `5*` rồi bắn mã (= 5 cái), hoặc gõ `3x mi` rồi Enter.
- **Thùng / lốc**: quét mã thùng thì giỏ hiện nhãn "thùng 24" kèm giá thùng; kho tự trừ 24 lon.

### ➕ Hàng khác (tự nhập giá)
Dùng cho món chưa khai báo, hoặc bán giá tùy lúc:
1. Bấm **➕ Hàng khác** (nút cuối trong khung Bán nhanh).
2. Gõ **giá** (hoặc chạm nhanh 1.000 / 2.000 / 5.000…). Tên và giá vốn không bắt buộc.
3. Bấm **➕ Thêm vào giỏ**. Hàng khác không trừ kho.

![Hàng khác](anh/12-hang-khac.png)

### Sửa giỏ hàng
- **− / +** để bớt / thêm. Gõ thẳng số lượng được, cả số lẻ như `0,5` (kg).
- Bấm vào **giá** (máy tính) để sửa giá riêng cho lần bán này.
- **🗑** bỏ 1 món · **🗑 Xóa giỏ** bỏ hết.

### Mã lạ (chưa có trong danh sách)
App hỏi 2 lựa chọn:
- **➕ Đây là hàng mới**: tạo sản phẩm mới.
- **🔗 Gắn vào hàng đã có**: dùng khi đó là bao bì mới hoặc thùng/lốc của món đang bán. Tìm món, ghi "bằng bao nhiêu cái lẻ" (bao bì mới = 1, thùng = 24…).

![Mã lạ](anh/16-ma-la.png)

### Thanh toán
Bấm **💵 Thanh toán** (máy tính có thể bấm phím **F9**), rồi chọn:

| | Tiền mặt | Chuyển khoản |
|---|---|---|
| Làm gì | Chạm số tiền khách đưa (Đủ / 50.000 / 100.000…). App hiện **🔁 Tiền thối** | App hiện **mã QR có sẵn số tiền**. Khách quét bằng app ngân hàng |
| Trước khi bấm ✅ Xong | Đưa tiền thối | **Mở app ngân hàng kiểm tra tiền đã vào** |

![Tiền mặt](anh/13-thanh-toan-tien-mat.png) ![Chuyển khoản](anh/14-thanh-toan-qr.png)

- **Giảm giá**: gõ vào ô 🏷 Giảm giá.
- **Bán nợ**: gõ số tiền khách thực trả (trả 0 thì ghi nợ hết), chọn **👤 tên khách**. Phần thiếu tự ghi nợ.
- **Nội dung chuyển khoản** là mã đơn (ví dụ `HDMXD1G0VRX8C`), dùng để đối chiếu với sao kê ngân hàng.

### Số đơn dễ nhớ
Bán xong, app hiện **"Đơn 0712-015"** (ngày 07/12, đơn thứ 15 trong ngày), cả ở dòng **Đơn vừa bán** và trên màn hình khách. Có thể đọc số này cho khách nhớ để đổi trả.

![Đơn vừa bán](anh/15-don-vua-ban.png)

### Khi mất mạng
Vẫn bán bình thường. App báo "📴 Mất mạng: đã lưu tạm", đơn hiện **"chờ số"**. Có mạng lại, app **tự gửi lên** và báo số đơn. **Đừng xóa dữ liệu trình duyệt** khi đang có đơn chờ.

### Khi sai PIN (góc trên hiện 🔴 Sai mã PIN hoặc 🔒 Tạm khóa PIN)
- App **không tự nhảy sang Cài đặt**, vẫn ở màn đang bán. **Vẫn bán được**: đơn được lưu tạm như lúc mất mạng, nhập đúng PIN thì tự gửi lên.
- **🔴 Sai mã PIN**: PIN đã đổi ở máy khác → ⚙️ Cài đặt → 🔧 Thiết lập (lúc này không hỏi PIN) → 🔗 Kết nối → gõ PIN mới → **Lưu & kiểm tra**.
- **🔒 Tạm khóa PIN**: có **máy khác** đang dùng PIN cũ, nhập sai nhiều lần nên máy chủ khóa cả cửa hàng 15 phút. Tìm máy đó (điện thoại, màn hình khách, máy tính) và nhập lại PIN đúng. Hết 15 phút app tự kết nối lại.

### Cảnh báo khi bán (chỉ thu ngân thấy)
- ⚠️ **Tồn kho không đủ**: vẫn bán được, nhưng nên kiểm lại kho.
- ⏰ **Có lô đã HẾT HẠN**: kiểm tra hàng trên kệ trước khi đưa khách.
- ⚠️ **Sắp hết**: hiện sau khi bán, nhắc nhập thêm hàng.

## B3. Tìm hóa đơn, trả hàng, hủy hóa đơn

1. Bấm **↩ Trả hàng / Tìm hóa đơn**.
2. Chọn **ngày**, gõ **số đơn** khách đọc (ví dụ `15`), hoặc tên khách / tên hàng.
3. Chạm vào đơn để xem chi tiết.

![Tìm hóa đơn](anh/17-tim-hoa-don.png)

**↩ Trả từng món** (khách trả 1 phần, đổi hàng):
1. Nhập số lượng khách trả ở từng món (không vượt số đã mua).
2. Chọn **hoàn tiền bằng**: 💵 Tiền mặt / 🏦 Chuyển khoản / 📒 Trừ vào nợ (nếu đơn có tên khách).
3. Ghi lý do, rồi bấm **✅ Xác nhận trả hàng**.
- Hàng được **cộng lại kho** (trừ món bán nhanh, Hàng khác). Tiền hoàn đã tính phần giảm giá.
- **Đổi hàng** = trả món cũ, rồi bán món mới như bình thường.

![Trả hàng](anh/18-tra-hang.png)

**🗑 Hủy cả hóa đơn** (bán nhầm cả đơn): hàng trả lại kho, nợ được trừ lại. Đơn đã trả một phần thì không hủy cả đơn được; hãy trả nốt từng món.

## B4. Nhập hàng

![Nhập hàng](anh/20-nhap-hang.png)

1. Vào **🚚 Nhập hàng**, quét (hoặc gõ tên) từng loại hàng nhập về.
   - Quét **mã thùng** thì app ghi theo **thùng**; quét **mã lẻ** thì ghi theo **cái**.
   - Mã lạ: chọn **Hàng mới** (gõ tên, đơn vị) hoặc **Gắn vào hàng đã có**.
2. Sửa **Số lượng** và **Giá nhập** theo hóa đơn đại lý (giá nhập tính cho **1 đơn vị nhập**: nhập thùng thì ghi giá 1 thùng).
3. **Giá bán lẻ / 1 cái**: sửa nếu muốn đổi giá bán.
4. **Hạn sử dụng**: chọn ngày cho lô này (bỏ trống nếu hàng không có hạn).
5. Ghi **Nhà cung cấp**, so **Tổng tiền nhập** với hóa đơn đại lý, rồi bấm **✅ Lưu phiếu nhập**.
- Tồn kho tăng (thùng tự quy ra số lẻ). **Giá vốn tự tính trung bình** giữa hàng cũ và hàng mới.

## B5. Sản phẩm

![Sản phẩm](anh/30-san-pham.png)

- **Tìm**: gõ tên hoặc mã, hoặc bấm 📷 để quét.
- **Bộ lọc**: Tất cả · ⚠️ Sắp hết · ⏰ Sắp hết hạn · ⚡ Bán nhanh.
- **Nhãn**: 🔴 số tồn đỏ = sắp hết · **HSD dd/mm** (vàng) = sắp hết hạn · **Hết hạn** (đỏ) · **+2 mã** = có mã thùng/lốc · ⚡ = nút bán nhanh.
- Bảng có cột **Lãi/1** cho biết lãi mỗi món và phần trăm lãi.
- **Sửa**: chạm vào món, sửa giá / tên / mã khác, rồi **💾 Lưu**. Sửa ô **Tồn kho** thì app hỏi **lý do** và ghi vào lịch sử kiểm kho.
- **Xóa**: mở món, bấm **🗑** (hóa đơn cũ vẫn giữ nguyên).
- **Tên giống món đã có** khi tạo mới (ví dụ "Bia X thùng" và "Bia X lon"): app hỏi có phải thùng/lốc của món đó không, để tránh tách tồn kho.

## B6. Khách nợ

![Khách nợ](anh/40-khach-no.png)

- **Thêm khách**: **＋ Thêm khách**, gõ tên và số điện thoại.
- **Bán nợ**: lúc thanh toán chọn tên khách (mục B2).
- **Khách trả nợ**: chạm tên khách, gõ số tiền, chọn 💵 Tiền mặt hay 🏦 Chuyển khoản, rồi bấm **💵 Trả nợ**.
- **Lịch sử nợ** hiện ngay dưới (mua nợ +, trả nợ −).
- Trên cùng màn có **Tổng khách đang nợ**.

## B7. Kiểm kho (nên làm 1–3 tháng/lần)

![Kiểm kho](anh/33-kiem-kho.png)

1. Vào **📦 Sản phẩm → 📋 Kiểm kho**.
2. Đi từng kệ, **quét từng món**: mỗi lần quét **+1**, quét mã thùng thì cộng cả thùng. Hoặc gõ thẳng số đếm được.
3. App hiện **Trên máy**, **Đếm được**, **Lệch** và **Giá trị lệch** (tiền).
4. Bấm **✅ Lưu kiểm kho**. Tồn kho được sửa theo số đếm.
- Vừa đếm vừa bán vẫn đúng: hàng bán ra trong lúc đếm được trừ tiếp.
- Tab **Lịch sử** cho biết ai sửa, lúc nào, lệch bao nhiêu.
- Món bán nhanh không cần đếm.

## B8. Chốt ca cuối ngày (khoảng 5 phút)

![Chốt ca](anh/50-chot-ca.png)

1. Vào **📊 Báo cáo**: khung **🧾 Chốt cuối ngày** ở trên cùng (mặc định hôm nay).
2. App hiện: số hóa đơn, doanh thu, **💵 tiền mặt bán**, **🏦 chuyển khoản bán**, thu nợ, ghi nợ mới, tiền hoàn trả hàng.
3. Nhập **Tiền đầu ca** (tiền có sẵn trong két lúc mở) và **Tiền mặt đếm được bây giờ**.
4. App tính **Tiền mặt phải có** = đầu ca + tiền mặt bán + thu nợ tiền mặt − tiền mặt hoàn, rồi báo **✅ khớp / thiếu / dư**.
5. Lệch thì ghi chú lý do, rồi bấm **✅ Chốt ca**.
- **Nhiều ca trong ngày** (sáng / chiều): ca sau chỉ tính từ lần chốt trước. Tiền đầu ca tự điền bằng tiền ca trước bàn giao.

## B9. Báo cáo tháng, xuất Excel

![Báo cáo](anh/51-bao-cao.png)

Chọn **tháng** để xem:
- **💰 Lợi nhuận tháng** (đã trừ giá vốn, giảm giá, hàng khách trả), doanh thu, tiền vốn, số hóa đơn, tiền nhập hàng, giá trị hàng tồn, khách đang nợ, thu tiền mặt / chuyển khoản, lệch kiểm kho.
- **📅 Theo ngày**: doanh thu và lãi từng ngày.
- **🏆 Hàng lãi nhiều nhất** · **⏰ Hàng sắp hết hạn** · **⚠️ Hàng sắp hết** · **🧾 Hóa đơn trong tháng** (chạm để xem / trả / hủy).
- **📥 Xuất Excel**: file 12 trang (Tổng quan, Theo ngày, Theo sản phẩm, Hóa đơn, Chi tiết bán, Nhập hàng, Tồn kho, Kiểm kho, Chốt ca, Trả hàng, Sắp hết hạn, Khách nợ).

> Lợi nhuận ở đây là **lợi nhuận gộp**: chưa trừ tiền điện, nước, mặt bằng, lương.

## B10. Cài đặt (tóm tắt)

Màn **⚙️ Cài đặt** chia 2 phần:

**Dùng hằng ngày (luôn hiện):**

| Mục | Dùng để |
|---|---|
| 🔠 Cỡ chữ & âm thanh | Chữ to hơn, 🌓 tương phản cao, bật/tắt tiếng "bíp" (mỗi máy chọn riêng) |
| 📋 Tình trạng | Xem nhanh: kết nối, tài khoản QR, màn hình khách, người dùng máy này. Có cảnh báo đỏ nếu chưa kết nối / sai PIN / đang dùng PIN 1234 |

**🔧 Thiết lập cửa hàng (làm 1 lần, phải nhập PIN):** bấm nút → nhập PIN → bấm mở từng mục. Mỗi mục hiện sẵn giá trị đang dùng. Xong bấm **🔒 Đóng**; rời màn Cài đặt là tự khóa lại.

| Mục | Dùng để |
|---|---|
| 🔗 Kết nối dữ liệu | Đổi link máy chủ / PIN trên máy này; **📲 Kết nối máy khác nhanh** (mã QR / link, mục A6); chuyển sang **🧪 Dùng thử** để tập |
| 🏪 Tên cửa hàng & mã PIN | Tên cửa hàng, **đổi PIN** (các máy khác phải nhập PIN mới) |
| 🏦 Tài khoản QR chuyển khoản | Để tạo mã QR |
| 🖥 Màn hình cho khách | Mục A8 |
| 👤 Người dùng máy này | Tên ghi vào lịch sử |
| ⏰ Báo hạn sử dụng | Số ngày báo trước |
| 💾 Sao lưu dữ liệu | Xem tình trạng, **Sao lưu ngay**, mở bản sao lưu |
| 🗄 Lưu trữ năm cũ | Mục C |

> Không hỏi PIN khi máy chưa kết nối, đang dùng thử, hoặc đang báo sai PIN (để vào nhập lại).

![Cài đặt hằng ngày](anh/07-cai-dat-hang-ngay.png) ![Thiết lập cửa hàng](anh/08-thiet-lap-cua-hang.png)

## B11. Tốc độ: app tự làm gì, bạn nên làm gì

- **Tự làm mới**: mỗi phút app hỏi máy chủ "có gì mới không". Không ai sửa gì thì máy chủ trả lời ngay, không tải lại. 10 phút app tải đầy đủ 1 lần (phòng khi sửa tay trong Google Sheet). Muốn tải ngay: bấm ô trạng thái góc trên.
- **Máy quét / gõ tìm**: đã tối ưu cho cửa hàng vài nghìn món, quét liên tục không bị khựng.
- **Thanh toán**: mỗi đơn chờ máy chủ Google khoảng **1–3 giây** (tốc độ của Google, không đổi được). Mạng chậm/mất thì đơn tự lưu tạm, không phải chờ.
- Nên: dùng **Chrome / Edge** bản mới; **cài icon** (A6) để mở nhanh; sau 1–2 năm làm **🗄 Lưu trữ năm cũ** (mục C) để Sheet gọn, app nhanh.

---|---|
| 🔠 Cỡ chữ · 🌓 Tương phản cao | Chữ to hơn, đậm hơn (mỗi máy chọn riêng) |
| 🔗 Kết nối dữ liệu | Đổi link máy chủ / PIN trên máy này; chuyển sang **🧪 Dùng thử** để tập |
| 🏪 Cửa hàng | Tên cửa hàng, **đổi PIN** (các máy khác phải nhập PIN mới) |
| 🏦 Tài khoản nhận chuyển khoản | Để tạo mã QR |
| 🖥 Màn hình khách | Mục A8 |
| 👤 Người dùng máy này | Tên ghi vào lịch sử |
| ⏰ Hạn sử dụng | Số ngày báo trước |
| 💾 Sao lưu dữ liệu | Xem tình trạng, **Sao lưu ngay**, mở bản sao lưu |
| 🗄 Lưu trữ năm cũ | Mục C |
| 🔊 Âm thanh | Bật/tắt tiếng "bíp" khi quét |

---

# PHẦN C – VIỆC ĐỊNH KỲ

| Khi nào | Việc | Ở đâu |
|---|---|---|
| **Mỗi lần hàng về** | Nhập hàng (ghi giá nhập, hạn sử dụng) | 🚚 Nhập hàng |
| **Cuối mỗi ngày / ca** | Chốt ca, đối chiếu két | 📊 Báo cáo → Chốt cuối ngày |
| **Cuối ngày** | Lọc ⚠️ Sắp hết, ⏰ Sắp hết hạn để lên danh sách đặt hàng / xả hàng | 📦 Sản phẩm |
| **Mỗi tuần** | *Tự động* sao lưu Chủ nhật 22h. Thỉnh thoảng vào xem tình trạng | ⚙️ Cài đặt → 🔧 Thiết lập → 💾 Sao lưu |
| **Cuối tháng** | Xem lợi nhuận, **📥 Xuất Excel** lưu sổ sách | 📊 Báo cáo |
| **1–3 tháng/lần** | Kiểm kho | 📦 Sản phẩm → 📋 Kiểm kho |
| **Đầu năm mới** | **🗄 Lưu trữ năm cũ** (sau 1–2 năm dùng) | ⚙️ Cài đặt |

**🗄 Lưu trữ năm cũ:** app chuyển toàn bộ hóa đơn, nhập hàng, sổ nợ… của năm đó sang **1 file Google Sheet riêng**, kiểm tra đủ dòng rồi mới xóa khỏi file chính, để app luôn nhanh. Sản phẩm, tồn kho, khách và số nợ hiện tại giữ nguyên. Chỉ lưu trữ được năm đã qua. Link file lưu trữ hiện ở cùng mục.

---

# PHẦN D – XỬ LÝ SỰ CỐ

| Hiện tượng | Nguyên nhân thường gặp | Cách xử lý |
|---|---|---|
| Nhấp "Ban hang" báo **"Chưa sửa LINK"** / **"Không tìm thấy Chrome"** | Chưa sửa `cau-hinh.txt` / máy chưa có Chrome, Edge | Sửa LINK (A11) / cài Chrome |
| Nhấp "Ban hang" báo **"MAY_CHU … không đúng"** | Dán nhầm link | Chép lại link kết nối nhanh trong app, hoặc để trống `MAY_CHU` |
| Nhấp "Ban hang" mở ra nhưng **không toàn màn hình**, hoặc **màn khách nằm sai màn** | Máy chậm / số màn hình khác | Tăng `CHO_GIAY`, đổi `SO_MAN_HINH_KHACH` |
| Mở bằng "Ban hang" lại **hỏi kết nối** | Hồ sơ trình duyệt riêng chưa kết nối | Kết nối 1 lần (A5), lần sau tự nhớ |
| Quét mã báo **"Mã chưa có"** dù đã khai báo | Bao bì mới / mã thùng chưa gắn | Chọn **🔗 Gắn vào hàng đã có** |
| Máy quét bắn mà **không vào giỏ** | Đang ở màn khác, hoặc đang mở một hộp | Về 🛒 Bán hàng, đóng hộp đang mở, bấm vào ô quét |
| Máy quét **gõ mã vào ô số lượng / ô tiền** | Con trỏ đang ở ô đó | App tự nhận ra mã vạch và hỏi lại số tiền lạ. Bấm "Sửa lại" |
| **Camera không mở** | Chưa cho quyền, hoặc mở bằng file trực tiếp (không phải https) | Cho phép camera trong cài đặt trình duyệt; mở app bằng link https (A4) |
| **🔴 Mất kết nối** | Mất mạng, hoặc link máy chủ sai | Kiểm tra mạng; ⚙️ Cài đặt → 🔧 Thiết lập → 🔗 Kết nối → Lưu & kiểm tra lại. Vẫn bán được, đơn sẽ tự gửi |
| **"⚠️ … hóa đơn chưa gửi lên"** | Đang mất mạng | Có mạng thì tự gửi; hoặc bấm **Gửi lại** |
| **"Sai mã PIN"** | PIN đã đổi ở máy khác (app **không** tự nhảy sang Cài đặt, chỉ báo ở góc trên) | ⚙️ Cài đặt → 🔧 Thiết lập (không hỏi PIN khi đang sai PIN) → 🔗 Kết nối → gõ PIN mới → Lưu & kiểm tra |
| **"Tạm khóa 15 phút do nhập sai PIN quá nhiều lần"** | Sai PIN 30 lần (chống dò mã) | Chờ 15 phút rồi nhập đúng PIN |
| **Quên PIN** | | Mở Google Sheet, trang **CaiDat**, dòng `pin`: xem hoặc sửa ở cột Giá trị. Máy chủ nhớ PIN cũ tối đa **10 phút** rồi mới dùng PIN mới |
| Bán xong nhưng **tồn kho máy khác chưa đổi** | Máy khác tự cập nhật khoảng mỗi 1 phút | Bấm ô trạng thái để tải lại ngay |
| Sau khi cập nhật, **giao diện vẫn là bản cũ** | Trình duyệt còn nhớ bản cũ | Tắt hẳn app, mở lại 1–2 lần; máy tính bấm **Ctrl + F5** |
| **Không cài được icon** | Mở bằng file trực tiếp, hoặc không phải Chrome/Safari | Mở bằng link https; Android dùng Chrome, iPhone dùng Safari |
| Màn hình khách **không cập nhật** (Cách 2) | Khác số quầy; máy thu ngân chưa chọn "📱 Máy tính bảng / điện thoại riêng"; mất mạng; sai PIN | Máy thu ngân chọn 📱; kiểm tra số quầy 2 máy giống nhau; nhập lại PIN trên máy khách |
| Màn hình khách **không mở được** (Cách 1) | Trình duyệt chặn popup | Cho phép popup cho trang này |
| **Số liệu sai / lỡ sửa hỏng trong Sheet** | | ⚙️ Cài đặt → 🔧 Thiết lập → 💾 Sao lưu → mở bản sao lưu gần nhất, chép lại phần đúng |
| Cài đặt báo **"Chưa bật lịch tự sao lưu"** | Chưa chạy hàm bật lịch | Apps Script → chọn hàm **`batSaoLuuHangTuan`** → ▶ Chạy (1 lần) |
| Máy chủ báo **"Thiếu trang …"** | Lỡ xóa / đổi tên trang trong Sheet | Đổi lại đúng tên, hoặc Apps Script → chạy lại **`caiDat`** (dữ liệu cũ giữ nguyên) |
| **Đổi điện thoại / máy mới** | | Mở link app → kết nối (link máy chủ + PIN). Dữ liệu nằm trên Google Sheet nên không mất |

---

# PHẦN E – CẬP NHẬT PHIÊN BẢN MỚI (người cài đặt)

1. **Sao lưu trước**: ⚙️ Cài đặt → 🔧 Thiết lập → 💾 Sao lưu dữ liệu → **Sao lưu ngay**.
2. **Máy chủ** (nếu có `Code.gs` mới):
   - Apps Script: xóa hết nội dung `Code.gs`, dán bản mới, rồi **💾 Lưu**.
   - Chọn hàm **`caiDat`** → **▶ Chạy** (thêm cột / trang mới nếu có; dữ liệu cũ **giữ nguyên**). Google hỏi quyền thì **Cho phép**.
   - **Triển khai → Quản lý triển khai** (*Manage deployments*) → bấm ✏️ → Phiên bản: **Phiên bản mới** (*New version*) → **Triển khai**. **Đường link giữ nguyên**, không phải nhập lại trên các máy.
3. **Giao diện** (nếu có `index.html` / `sw.js` mới):
   - GitHub (trên web): vào repository → **Add file → Upload files** → kéo các file mới vào (ghi đè) → **Commit changes**. Chờ 1–2 phút.
   - GitHub (dùng Git trên máy, thư mục repo): mở PowerShell / Git Bash trong thư mục repo rồi chạy:
     ```
     git add -A
     git commit -m "Cập nhật: <ghi ngắn nội dung>"
     git push
     ```
     Kiểm tra trước bằng `git status` (xem file nào đổi). Chờ 1–2 phút để GitHub Pages cập nhật.
   - Netlify: kéo thả lại cả thư mục bộ cài vào trang của site (*Deploys*).
4. Trên mỗi máy: **tắt hẳn app rồi mở lại** (1–2 lần) để nhận bản mới.
5. Máy tính dùng biểu tượng Bán hàng (A11): chép đè `mo-ban-hang.pyw` mới; mở `cau-hinh.txt` cũ, thêm dòng `MAY_CHU = <link kết nối nhanh>` (giữ các dòng cũ).

> ⚠️ Nếu chỉ dán `Code.gs` mà **quên bước "Phiên bản mới"**, máy chủ vẫn chạy bản cũ.

---

# PHỤ LỤC

## 1. Các trang trong Google Sheet

| Trang | Lưu gì | Có nên sửa tay? |
|---|---|---|
| **SanPham** | Danh sách hàng: mã, tên, giá bán, giá vốn, tồn kho, bán nhanh… | ✅ Được (dán hàng loạt) |
| **MaVach** | Mã khác: thùng, lốc, bao bì mới | ✅ Được, cẩn thận |
| **KhachHang** | Khách, số nợ hiện tại | ✅ Chỉ khi nhập nợ cũ |
| **CaiDat** | Tên cửa hàng, PIN, tài khoản ngân hàng, lời chào… | ⚠️ Chỉ khi quên PIN |
| HoaDon, ChiTiet, NhapHang, SoNo, KiemKho, ChotCa, TraHang | Lịch sử bán, nhập, nợ, kiểm kho, chốt ca, trả hàng | ❌ Không nên sửa |

**Cột trang SanPham** (theo thứ tự): Mã vạch · Tên sản phẩm · Nhóm · Đơn vị · Giá bán · Giá vốn · Tồn kho · Báo sắp hết khi ≤ · Cập nhật · Nút bán nhanh (1 = có) · Biểu tượng · Không quản lý tồn (1 = đúng).

**Cột trang MaVach**: Mã vạch khác · Mã sản phẩm (mã chính của món) · Đơn vị (thùng, lốc…) · Bằng bao nhiêu đơn vị lẻ · Giá bán riêng (0 = tự tính).

## 2. Phím tắt (máy tính)

| Phím | Tác dụng |
|---|---|
| **F9** | Mở Thanh toán (ở màn Bán hàng) |
| **Enter** | Ở ô quét: thêm món theo mã / món đang chọn trong gợi ý; ở ô "Khách đưa" = Xong; trong hộp hỏi = Đồng ý |
| **Esc** | Đóng gợi ý; trong hộp hỏi = Không |
| **↑ ↓** | Chọn món trong danh sách gợi ý |
| **F11** | Toàn màn hình (màn hình khách) |
| **Ctrl + / Ctrl −** | Phóng to / thu nhỏ thêm |

## 3. Giới hạn cần biết

- Lợi nhuận là **lợi nhuận gộp** (chưa trừ chi phí điện, nước, mặt bằng…).
- **Chưa có**: in hóa đơn giấy, nợ nhà cung cấp, phân quyền nhân viên, tem cân điện tử.
- Giờ bán ghi đến **phút**.
- Mỗi lần bán, máy chủ mất khoảng **1–2 giây** để ghi vào Google Sheet.
- Màn hình khách trên máy riêng (Cách 2) chậm khoảng 1–3 giây so với máy thu ngân.
- Món **bán nhanh** và **Hàng khác** không quản lý tồn kho.
