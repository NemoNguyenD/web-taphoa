# Phần mềm quản lý tạp hóa

Bán hàng quét mã vạch (máy quét / camera điện thoại), nhập hàng, tồn kho, khách nợ, màn hình khách, báo cáo lợi nhuận tháng. Dữ liệu chung trên Google Sheet cho nhiều máy.

| Thư mục / file | Dùng để |
|---|---|
| `index.html`, `sw.js`, `manifest.webmanifest`, `icon-*.png` | Giao diện web (GitHub Pages chạy thẳng từ đây) |
| `backend/Code.gs` | Máy chủ: dán vào Apps Script của Google Sheet |
| `mo-ban-hang/` | Máy tính Windows: nhấp đúp `mo-ban-hang.pyw` là mở bán hàng toàn màn hình (thiết lập trong `cau-hinh.txt`) |
| `huong-dan/HUONG-DAN.md` | **Hướng dẫn cài đặt và sử dụng đầy đủ** |

**Bắt đầu:** đọc [huong-dan/HUONG-DAN.md](huong-dan/HUONG-DAN.md), làm theo Phần A.

Bật GitHub Pages: **Settings → Pages → Deploy from a branch → main / (root) → Save**. Link app: `https://<tên-tài-khoản>.github.io/<tên-repo>/`
