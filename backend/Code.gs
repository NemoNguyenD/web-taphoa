// Quản lý tạp hóa - máy chủ Google Apps Script. Dán TOÀN BỘ file này vào Code.gs

// ===================== APPS SCRIPT: Google Sheet làm nơi lưu dữ liệu =====================
// Cách cài: xem file huong-dan-cai-dat. Chạy hàm caiDat() 1 lần, rồi Triển khai > Ứng dụng web.
var TZ = 'Asia/Ho_Chi_Minh';
var DINH_DANG_TIEN = { giaBan:1, giaVon:1, giaNhap:1, thanhTien:1, tongHang:1, giamGia:1, tongTien:1, khachTra:1, ghiNo:1, loiNhuan:1, no:1, soTien:1 };

function caiDat() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('Hãy mở Apps Script từ trong Google Sheet (Tiện ích mở rộng > Apps Script).');
  PropertiesService.getScriptProperties().setProperty('SS_ID', ss.getId());
  ss.setSpreadsheetTimeZone(TZ);
  Object.keys(BANG).forEach(function (ten) {
    var cot = BANG[ten], sh = ss.getSheetByName(ten);
    if (!sh) sh = ss.insertSheet(ten);
    sh.getRange(1, 1, 1, cot.length).setValues([cot.map(function (c) { return c[1]; })])
      .setFontWeight('bold').setBackground('#1f6f43').setFontColor('#ffffff');
    sh.setFrozenRows(1);
    cot.forEach(function (c, i) {
      var r = sh.getRange(2, i + 1, sh.getMaxRows() - 1, 1);
      if (DINH_DANG_TIEN[c[0]]) r.setNumberFormat('#,##0');
      else if (!COT_SO[c[0]]) r.setNumberFormat('@'); // giữ số 0 ở đầu mã vạch
    });
    sh.autoResizeColumns(1, cot.length);
  });
  var db = new DbSheet(ss);
  if (!_tim(db, 'CaiDat', 'khoa', 'pin')) _datCd(db, 'pin', '1234');
  if (!_tim(db, 'CaiDat', 'khoa', 'tenCuaHang')) _datCd(db, 'tenCuaHang', 'Tạp hóa của tôi');
  db.commit();
  var mac = ss.getSheetByName('Sheet1') || ss.getSheetByName('Trang tính1');
  if (mac && mac.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(mac);
  try { batSaoLuuHangTuan(); } catch (e) { Logger.log('Chưa bật được sao lưu tự động: ' + e.message); }
  Logger.log('Xong! Mã PIN mặc định: 1234. Bây giờ hãy Triển khai > Tùy chọn triển khai mới > Ứng dụng web.');
}

function doGet() {
  return ContentService.createTextOutput('Máy chủ Quản lý tạp hóa đang chạy. Hãy dán đường link này vào phần Cài đặt của ứng dụng.');
}

function doPost(e) {
  var kq;
  try {
    var yc = JSON.parse(e.postData.contents);
    var ssId = PropertiesService.getScriptProperties().getProperty('SS_ID');
    if (!ssId) throw new Error('Chưa chạy hàm caiDat() trong Apps Script');
    var cache = CacheService.getScriptCache(), sai = Number(cache.get('saiPin') || 0), db = null;
    var moDb = function () { return db || (db = new DbSheet(SpreadsheetApp.openById(ssId))); };
    var pin = cache.get('pin'); // nhớ PIN 10 phút: màn hình khách hỏi liên tục mà không phải mở Sheet
    if (pin === null) { pin = _cd(moDb(), 'pin', '1234'); cache.put('pin', pin, 600); }
    if (sai >= 30) kq = { ok: false, loi: 'Tạm khóa 15 phút do nhập sai PIN quá nhiều lần', saiPin: true, khoa: true }; // chống dò PIN
    else if (String(yc.pin) !== pin) { cache.put('saiPin', String(sai + 1), 900); kq = { ok: false, loi: 'Sai mã PIN', saiPin: true }; }
    else if (yc.action === 'thongTinSaoLuu') kq = { ok: true, kq: _thongTinSaoLuu() };
    else if (yc.action === 'saoLuuNgay') kq = { ok: true, kq: saoLuu() };
    else if (yc.action === 'datManHinh' || yc.action === 'xemManHinh') kq = { ok: true, kq: _manHinhKhach(yc.action, yc.data || {}, cache) };
    else if (yc.action === 'taiDuLieu' && yc.data && yc.data.v && yc.data.v === cache.get('dlv')) kq = { ok: true, kq: { giuNguyen: true, v: yc.data.v, luc: Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm') } }; // dữ liệu chưa đổi: trả lời ngay, không mở Sheet
    else {
      var ghi = !!HANH_DONG_GHI[yc.action], lock = null, dlv = null;
      if (yc.action === 'taiDuLieu') { dlv = cache.get('dlv') || _dlvMoi(cache); } // lấy phiên bản TRƯỚC khi đọc: có ai ghi giữa chừng thì lần sau tải lại
      if (ghi) { lock = LockService.getScriptLock(); lock.waitLock(25000); } // nhiều máy bán cùng lúc: xếp hàng
      try {
        var r = yc.action === 'luuTruNam' ? _luuTruNam(yc.data || {}, moDb()) : xuLy(yc.action, yc.data, moDb());
        if (ghi) { moDb().commit(); _dlvMoi(cache); }
        if (dlv) r.v = dlv;
        kq = { ok: true, kq: r };
      }
      finally { if (lock) lock.releaseLock(); }
      if (yc.action === 'doiCaiDat') cache.remove('pin');
    }
  } catch (err) {
    kq = { ok: false, loi: err && err.message ? err.message : String(err) };
  }
  return ContentService.createTextOutput(JSON.stringify(kq)).setMimeType(ContentService.MimeType.JSON);
}

// Phiên bản dữ liệu: đổi mỗi lần ghi, để máy khác biết có cần tải lại không
function _dlvMoi(cache) { var v = String(new Date().getTime()) + '-' + Math.floor(Math.random() * 1e6); cache.put('dlv', v, 21600); return v; }
function _cotA1(n) { var s = ''; while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }

// Màn hình khách: máy thu ngân gửi giỏ hàng lên bộ nhớ tạm (không ghi Sheet), máy khách hỏi về
function _manHinhKhach(hd, d, cache) {
  var kenh = String(d.kenh || '1').replace(/[^0-9A-Za-z]/g, '').slice(0, 8) || '1';
  if (hd === 'datManHinh') {
    var v = String(Date.now());
    var s = JSON.stringify({ v: v, tt: d.tt || null });
    if (s.length > 90000) throw new Error('Giỏ hàng quá lớn để hiện lên màn hình khách');
    var o = {}; o['mh_' + kenh] = s; o['mhv_' + kenh] = v; cache.putAll(o, 21600);
    return { v: v };
  }
  var vMoi = cache.get('mhv_' + kenh);
  if (!vMoi) return { v: '' };
  if (vMoi === String(d.v || '')) return { v: vMoi, giuNguyen: true };
  return JSON.parse(cache.get('mh_' + kenh) || '{"v":""}');
}

// ----- Bộ đọc/ghi Sheet: đọc cả bảng 1 lần, ghi lại các dòng đã đổi khi commit() -----
function DbSheet(ss) { this.ss = ss; this.c = {}; }
DbSheet.prototype.now = function () { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'); };
DbSheet.prototype._moBang = function (t) { // mở trang nhưng CHƯA đọc dữ liệu (ghi thêm dòng không cần đọc cả bảng)
  if (this.c[t]) return this.c[t];
  var sh = this.ss.getSheetByName(t);
  if (!sh) throw new Error('Thiếu trang "' + t + '". Hãy chạy lại hàm caiDat()');
  this.c[t] = { sh: sh, cot: BANG[t].map(function (c) { return c[0]; }), rows: null, sua: [], them: [], xoa: [] };
  return this.c[t];
};
DbSheet.prototype._docDong = function (b, tu, soDong) {
  var vals = soDong > 0 ? b.sh.getRange(tu, 1, soDong, b.cot.length).getValues() : [], rows = [];
  vals.forEach(function (r, i) {
    if (String(r[0]) === '') return; // bỏ dòng trống
    var o = {};
    b.cot.forEach(function (c, j) {
      var v = r[j];
      if (v instanceof Date) v = Utilities.formatDate(v, TZ, c === 'hsd' ? 'yyyy-MM-dd' : 'yyyy-MM-dd HH:mm');
      o[c] = COT_SO[c] ? (Number(v) || 0) : String(v);
    });
    Object.defineProperty(o, '_r', { value: tu + i, writable: true, enumerable: false });
    rows.push(o);
  });
  return rows;
};
DbSheet.prototype._bang = function (t) {
  var b = this._moBang(t);
  if (b.rows === null) b.rows = this._docDong(b, 2, b.sh.getLastRow() - 1).concat(b.them);
  return b;
};
DbSheet.prototype.rowsCuoi = function (t, n) { // chỉ đọc n dòng cuối (hóa đơn gần đây) cho nhanh
  var b = this._moBang(t); if (b.rows) return b.rows;
  var cuoi = b.sh.getLastRow(), tu = Math.max(2, cuoi - n + 1);
  return this._docDong(b, tu, cuoi - tu + 1).concat(b.them);
};
DbSheet.prototype.rows = function (t) { return this._bang(t).rows; };
DbSheet.prototype.add = function (t, o) { var b = this._moBang(t); if (b.rows) b.rows.push(o); b.them.push(o); };
DbSheet.prototype.save = function (t, o) { var b = this._bang(t); if (o._r && b.sua.indexOf(o) < 0) b.sua.push(o); };
DbSheet.prototype.remove = function (t, o) {
  var b = this._bang(t), i = b.rows.indexOf(o); if (i >= 0) b.rows.splice(i, 1);
  if (o._r) b.xoa.push(o._r); else { var j = b.them.indexOf(o); if (j >= 0) b.them.splice(j, 1); }
};
DbSheet.prototype.commit = function () {
  var self = this;
  Object.keys(this.c).forEach(function (t) {
    var b = self.c[t], dong = function (o) { return b.cot.map(function (c) { return o[c] == null ? '' : o[c]; }); };
    b.sua.forEach(function (o) { if (b.xoa.indexOf(o._r) < 0) b.sh.getRange(o._r, 1, 1, b.cot.length).setValues([dong(o)]); });
    if (b.them.length) {
      var dau = b.sh.getLastRow() + 1, can = dau + b.them.length - 1 - b.sh.getMaxRows();
      if (can > 0) b.sh.insertRowsAfter(b.sh.getMaxRows(), can + 200);
      var a1 = []; b.cot.forEach(function (c, j) { if (!COT_SO[c]) a1.push(_cotA1(j + 1) + dau + ':' + _cotA1(j + 1) + (dau + b.them.length - 1)); });
      if (a1.length) b.sh.getRangeList(a1).setNumberFormat('@'); // 1 lần gọi cho mọi cột chữ (trước đây mỗi cột 1 lần)
      b.sh.getRange(dau, 1, b.them.length, b.cot.length).setValues(b.them.map(dong));
    }
    b.xoa.sort(function (x, y) { return y - x; }).forEach(function (r) { b.sh.deleteRow(r); });
    b.sua = []; b.them = []; b.xoa = [];
  });
  SpreadsheetApp.flush();
};

// ----- Lưu trữ năm cũ: chép sang file Google Sheet mới, kiểm tra đủ dòng rồi mới xóa khỏi file chính -----
var BANG_LUU_TRU = ['HoaDon', 'ChiTiet', 'NhapHang', 'SoNo', 'KiemKho', 'ChotCa', 'TraHang'];
function _luuTruNam(d, db) {
  var nam = String(d.nam || '');
  if (!/^\d{4}$/.test(nam)) throw new Error('Năm không hợp lệ');
  var namNay = db.now().slice(0, 4);
  if (nam >= namNay) throw new Error('Chỉ lưu trữ được năm đã qua (trước năm ' + namNay + ')');
  var chuyen = {}, tong = 0, dem = {};
  BANG_LUU_TRU.forEach(function (t) { chuyen[t] = db.rows(t).filter(function (r) { return String(r.ngay).indexOf(nam) === 0; }); tong += chuyen[t].length; dem[t] = chuyen[t].length; });
  if (!tong) throw new Error('Không có dữ liệu năm ' + nam);
  var moi = SpreadsheetApp.create(db.ss.getName() + ' - lưu trữ ' + nam), dau = moi.getSheets()[0];
  BANG_LUU_TRU.forEach(function (t) {
    if (!chuyen[t].length) return;
    var cot = BANG[t], sh = moi.insertSheet(t), n = cot.length;
    sh.getRange(1, 1, 1, n).setValues([cot.map(function (c) { return c[1]; })]).setFontWeight('bold');
    cot.forEach(function (c, j) { if (!COT_SO[c[0]]) sh.getRange(2, j + 1, chuyen[t].length, 1).setNumberFormat('@'); });
    sh.getRange(2, 1, chuyen[t].length, n).setValues(chuyen[t].map(function (o) { return cot.map(function (c) { return o[c[0]] == null ? '' : o[c[0]]; }); }));
    sh.setFrozenRows(1);
  });
  if (moi.getSheets().length > 1) moi.deleteSheet(dau);
  SpreadsheetApp.flush();
  BANG_LUU_TRU.forEach(function (t) { // kiểm tra bản lưu trữ đủ dòng
    if (!chuyen[t].length) return;
    var sh = moi.getSheetByName(t);
    if (!sh || sh.getLastRow() - 1 !== chuyen[t].length) throw new Error('Bản lưu trữ trang ' + t + ' không đủ dòng. Chưa xóa gì ở file chính.');
  });
  BANG_LUU_TRU.forEach(function (t) { // ghi lại file chính chỉ với dữ liệu giữ lại
    if (!chuyen[t].length) return;
    var b = db._bang(t), n = b.cot.length, giu = b.rows.filter(function (r) { return String(r.ngay).indexOf(nam) !== 0; }), cuoi = b.sh.getLastRow();
    if (cuoi > 1) b.sh.getRange(2, 1, cuoi - 1, n).clearContent();
    if (giu.length) b.sh.getRange(2, 1, giu.length, n).setValues(giu.map(function (o) { return b.cot.map(function (c) { return o[c] == null ? '' : o[c]; }); }));
    giu.forEach(function (o, i) { o._r = i + 2; }); b.rows = giu; b.sua = []; b.them = []; b.xoa = [];
  });
  _datCd(db, 'luuTru' + nam, moi.getUrl());
  return { nam: nam, url: moi.getUrl(), soDong: tong, chiTiet: dem };
}

// ----- Tự sao lưu: chép toàn bộ file sang 8 file sao lưu xoay vòng (mỗi tuần 1 lần, Chủ nhật 22h) -----
// Chỉ dùng quyền Google Sheet (không cần quyền toàn bộ Google Drive). Các file sao lưu nằm trong Drive của chủ tiệm.
var SO_BAN_SAO_LUU = 8;
function saoLuu() {
  var lock = LockService.getScriptLock(); lock.waitLock(60000); // chờ các lần bán đang ghi xong để bản sao khớp
  try {
    var props = PropertiesService.getScriptProperties(), ss = SpreadsheetApp.openById(props.getProperty('SS_ID'));
    var ds = JSON.parse(props.getProperty('SAO_LUU_DS') || '[]'), vt = Number(props.getProperty('SAO_LUU_VT') || 0) % SO_BAN_SAO_LUU;
    var luc = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'), ten = ss.getName() + ' - sao lưu ' + luc, dich = null;
    if (ds[vt] && ds[vt].id) { try { dich = SpreadsheetApp.openById(ds[vt].id); } catch (e) { dich = null; } } // file cũ bị xóa → tạo mới
    if (!dich) dich = SpreadsheetApp.create(ten);
    dich.rename(ten);
    var tam = dich.insertSheet('_tam_' + Date.now());
    dich.getSheets().forEach(function (sh) { if (sh.getName() !== tam.getName()) dich.deleteSheet(sh); });
    ss.getSheets().forEach(function (sh) { sh.copyTo(dich).setName(sh.getName()); });
    dich.deleteSheet(tam);
    ds[vt] = { id: dich.getId(), url: dich.getUrl(), luc: luc };
    props.setProperties({ SAO_LUU_DS: JSON.stringify(ds), SAO_LUU_VT: String(vt + 1), SAO_LUU_LUC: luc });
    return { luc: luc, url: dich.getUrl(), ten: ten };
  } finally { lock.releaseLock(); }
}
function batSaoLuuHangTuan() { // tạo lịch tự sao lưu (chạy lại không bị trùng lịch)
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'saoLuu') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('saoLuu').timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(22).create();
}
function _thongTinSaoLuu() {
  var props = PropertiesService.getScriptProperties(), coLich = false;
  try { coLich = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'saoLuu'; }); } catch (e) {}
  var ds = JSON.parse(props.getProperty('SAO_LUU_DS') || '[]').filter(Boolean).sort(function (a, b) { return a.luc < b.luc ? 1 : -1; });
  return { coLich: coLich, lanCuoi: props.getProperty('SAO_LUU_LUC') || '', ds: ds, soBan: SO_BAN_SAO_LUU };
}


// ===================== CORE: nghiệp vụ dùng chung (web dùng thử + Apps Script) =====================
// db cần có: rows(bang), add(bang,obj), save(bang,obj), remove(bang,obj), now() -> 'yyyy-MM-dd HH:mm'
var BANG = {
  SanPham:   [['ma','Mã vạch'],['ten','Tên sản phẩm'],['nhom','Nhóm'],['donVi','Đơn vị'],['giaBan','Giá bán'],['giaVon','Giá vốn (bình quân)'],['ton','Tồn kho'],['tonMin','Báo sắp hết khi ≤'],['capNhat','Cập nhật'],['banNhanh','Nút bán nhanh (1 = có)'],['icon','Biểu tượng'],['khongTon','Không quản lý tồn (1 = đúng)']],
  MaVach:    [['ma','Mã vạch khác'],['maSP','Mã sản phẩm'],['tenDV','Đơn vị (lốc, thùng…)'],['heSo','Bằng bao nhiêu đơn vị lẻ'],['giaBan','Giá bán riêng (0 = tự tính)']],
  NhapHang:  [['id','Mã phiếu'],['ngay','Ngày'],['ma','Mã sản phẩm'],['ten','Tên sản phẩm'],['sl','Số lượng (đơn vị lẻ)'],['giaNhap','Giá nhập / đơn vị lẻ'],['thanhTien','Thành tiền'],['ncc','Nhà cung cấp'],['ghiChu','Ghi chú'],['donViNhap','Nhập theo'],['slNhap','SL theo đơn vị nhập'],['hsd','Hạn sử dụng']],
  HoaDon:    [['id','Mã hóa đơn'],['ngay','Ngày'],['maKH','Mã khách'],['tenKH','Tên khách'],['tongHang','Tiền hàng'],['giamGia','Giảm giá'],['tongTien','Phải trả'],['khachTra','Khách trả'],['ghiNo','Ghi nợ'],['loiNhuan','Lợi nhuận'],['trangThai','Trạng thái'],['ghiChu','Ghi chú'],['hinhThuc','Thanh toán'],['soDon','Số đơn']],
  ChiTiet:   [['idHD','Mã hóa đơn'],['ngay','Ngày'],['ma','Mã vạch'],['ten','Tên sản phẩm'],['sl','Số lượng (đơn vị lẻ)'],['giaBan','Giá bán / đơn vị bán'],['giaVon','Giá vốn / đơn vị lẻ'],['thanhTien','Thành tiền'],['loiNhuan','Lợi nhuận'],['donViBan','Bán theo'],['slBan','SL theo đơn vị bán']],
  KhachHang: [['ma','Mã khách'],['ten','Tên khách'],['sdt','Điện thoại'],['no','Đang nợ'],['ghiChu','Ghi chú']],
  SoNo:      [['id','Mã'],['ngay','Ngày'],['maKH','Mã khách'],['tenKH','Tên khách'],['loai','Loại'],['soTien','Số tiền'],['idHD','Mã hóa đơn'],['ghiChu','Ghi chú'],['hinhThuc','Hình thức']],
  KiemKho:   [['id','Mã'],['ngay','Ngày'],['ma','Mã sản phẩm'],['ten','Tên sản phẩm'],['tonCu','Tồn trên máy'],['tonMoi','Đếm thực tế'],['lech','Chênh lệch'],['giaVon','Giá vốn'],['giaTriLech','Giá trị lệch'],['nguoi','Người kiểm'],['ghiChu','Ghi chú']],
  ChotCa:    [['ngay','Ngày'],['luc','Lúc chốt'],['dauCa','Tiền đầu ca'],['tmBan','Tiền mặt bán'],['ckBan','Chuyển khoản bán'],['thuNoTM','Thu nợ tiền mặt'],['thuNoCK','Thu nợ chuyển khoản'],['ghiNo','Ghi nợ mới'],['phaiCo','Tiền mặt phải có'],['thucDem','Tiền mặt đếm được'],['chenhLech','Chênh lệch'],['nguoi','Người chốt'],['ghiChu','Ghi chú'],['tuLuc','Ca tính từ lúc'],['hoanTM','Hoàn tiền mặt'],['hoanCK','Hoàn chuyển khoản']],
  TraHang:   [['id','Mã phiếu trả'],['ngay','Ngày'],['idHD','Mã hóa đơn'],['ma','Mã sản phẩm'],['ten','Tên sản phẩm'],['donViBan','Đơn vị'],['slBan','SL trả'],['sl','SL lẻ'],['giaBan','Giá bán'],['tienHoan','Tiền hoàn'],['giaVon','Giá vốn / lẻ'],['loiNhuanGiam','Lợi nhuận giảm'],['hinhThuc','Hoàn bằng'],['lyDo','Lý do'],['nguoi','Người']],
  CaiDat:    [['khoa','Cài đặt'],['giaTri','Giá trị']]
};
var COT_SO = {tienHoan:1,loiNhuanGiam:1,hoanTM:1,hoanCK:1,tonCu:1,tonMoi:1,lech:1,giaTriLech:1,dauCa:1,tmBan:1,ckBan:1,thuNoTM:1,thuNoCK:1,phaiCo:1,thucDem:1,chenhLech:1,heSo:1,slNhap:1,slBan:1,giaBan:1,giaVon:1,ton:1,tonMin:1,sl:1,giaNhap:1,thanhTien:1,tongHang:1,giamGia:1,tongTien:1,khachTra:1,ghiNo:1,loiNhuan:1,no:1,soTien:1};
var HANH_DONG_GHI = {traHang:1,luuTruNam:1,kiemKho:1,luuChot:1,ganMa:1,luuSanPham:1,xoaSanPham:1,nhapHang:1,banHang:1,huyHoaDon:1,luuKhach:1,traNo:1,doiCaiDat:1};

function _so(x) { var n = Number(x); return isFinite(n) ? n : 0; }
function _tien(x) { return Math.round(_so(x)); }
function _sl(x) { return Math.round(_so(x) * 1000) / 1000; }
function _str(x) { return x == null ? '' : String(x).trim(); }
function _loi(msg) { var e = new Error(msg); e.nghiepVu = true; throw e; }
function _tim(db, bang, khoa, giaTri) {
  var r = db.rows(bang);
  for (var i = 0; i < r.length; i++) if (String(r[i][khoa]) === String(giaTri)) return r[i];
  return null;
}
function _ma(db, bang, tienTo) { // SP00001, KH0001 ...
  var max = 0, re = new RegExp('^' + tienTo + '(\\d+)$');
  db.rows(bang).forEach(function (r) { var m = re.exec(String(r.ma)); if (m) max = Math.max(max, +m[1]); });
  var s = String(max + 1); while (s.length < 4) s = '0' + s;
  return tienTo + s;
}
function _id(db, tienTo) {
  return tienTo + db.now().replace(/\D/g, '').slice(2) + Math.floor(Math.random() * 900 + 100);
}
// Chuẩn hóa mã: bỏ khoảng trắng; EAN-13 bắt đầu bằng 0 = UPC-A 12 số (máy quét đọc kiểu nào cũng khớp)
function _chuanMa(x) { var m = _str(x).replace(/\s+/g, ''); return /^0\d{12}$/.test(m) ? m.slice(1) : m; }
// Tìm theo mã quét: mã chính (hệ số 1) hoặc mã khác (lốc/thùng…). Trả {sp, heSo, tenDV, giaBan, maVach}
function _timMa(db, ma) {
  var m = _chuanMa(ma); if (!m) return null;
  var sp = _tim(db, 'SanPham', 'ma', m);
  if (sp) return { sp: sp, heSo: 1, tenDV: sp.donVi, giaBan: sp.giaBan, maVach: m };
  var mv = _tim(db, 'MaVach', 'ma', m); if (!mv) return null;
  sp = _tim(db, 'SanPham', 'ma', mv.maSP); if (!sp) return null;
  var hs = mv.heSo > 0 ? mv.heSo : 1;
  return { sp: sp, heSo: hs, tenDV: mv.tenDV || ('x' + hs), giaBan: mv.giaBan > 0 ? mv.giaBan : Math.round(hs * sp.giaBan), maVach: m, mv: mv };
}
function _kiemMa(ma) { // mã vạch / mã hàng: chỉ chữ, số, . _ - (tránh lỗi máy quét và ký tự lạ)
  if (!ma) return;
  if (ma.toUpperCase() === 'KHAC') _loi('Mã "KHAC" dành riêng cho Hàng khác, hãy dùng mã khác');
  if (!/^[0-9A-Za-z._-]{1,40}$/.test(ma)) _loi('Mã "' + ma + '" có ký tự không hợp lệ (chỉ dùng chữ, số, dấu . _ -)');
}
function _maDaDung(db, ma, maSPBo) { // mã đã thuộc sản phẩm khác? trả tên sp đó
  var t = _timMa(db, ma); return t && t.sp.ma !== maSPBo ? t.sp.ten : '';
}
var HINH_THUC = { TM: 'Tiền mặt', CK: 'Chuyển khoản' };
function _ht(x) { return HINH_THUC[x] || (x === HINH_THUC.CK ? x : HINH_THUC.TM); }
function _ghiKiemKho(db, p, tonMoi, d, ghiChu) { // ghi lịch sử khi tồn kho bị sửa tay
  var lech = _sl(tonMoi - p.ton); if (!lech) return null;
  var r = { id: _id(db, 'KK'), ngay: db.now(), ma: p.ma, ten: p.ten, tonCu: p.ton, tonMoi: tonMoi, lech: lech, giaVon: p.giaVon, giaTriLech: Math.round(lech * p.giaVon), nguoi: _str(d.nguoi), ghiChu: ghiChu };
  db.add('KiemKho', r); return r;
}
function _soLieuNgay(db, ngay, tuLuc) { // tiền mặt / chuyển khoản / nợ trong 1 ngày (hoặc từ lần chốt ca trước)
  var k = { tmBan: 0, ckBan: 0, thuNoTM: 0, thuNoCK: 0, ghiNo: 0, soHD: 0, doanhThu: 0, hoanTM: 0, hoanCK: 0, hoanNo: 0, tuLuc: tuLuc || '' };
  var trongCa = function (n) { n = String(n); return n.indexOf(ngay) === 0 && (!tuLuc || n > tuLuc); };
  db.rows('HoaDon').forEach(function (h) {
    if (!trongCa(h.ngay) || h.trangThai === 'HUY') return;
    k.soHD++; k.doanhThu += h.tongTien; k.ghiNo += h.ghiNo;
    if (_ht(h.hinhThuc) === HINH_THUC.CK) k.ckBan += h.khachTra; else k.tmBan += h.khachTra;
  });
  db.rows('SoNo').forEach(function (r) {
    if (!trongCa(r.ngay) || r.loai !== 'Trả nợ') return;
    if (_ht(r.hinhThuc) === HINH_THUC.CK) k.thuNoCK += -r.soTien; else k.thuNoTM += -r.soTien;
  });
  db.rows('TraHang').forEach(function (r) {
    if (!trongCa(r.ngay)) return;
    if (r.hinhThuc === 'Trừ nợ') k.hoanNo += r.tienHoan; else if (_ht(r.hinhThuc) === HINH_THUC.CK) k.hoanCK += r.tienHoan; else k.hoanTM += r.tienHoan;
  });
  return k;
}
function _loConLai(db) { // hàng bán theo kiểu nhập trước bán trước → số còn lại thuộc các lô nhập gần nhất
  var theoMa = {}, kq = {};
  db.rows('NhapHang').forEach(function (r) { (theoMa[r.ma] = theoMa[r.ma] || []).push(r); });
  db.rows('SanPham').forEach(function (p) {
    if (_khongTon(p)) return; // không quản lý tồn → không theo dõi hạn theo lô
    var con = p.ton, ds = theoMa[p.ma] || [], lo = [];
    for (var i = ds.length - 1; i >= 0 && con > 0; i--) {
      var lay = Math.min(con, ds[i].sl); con = _sl(con - lay);
      if (ds[i].hsd && lay > 0) lo.push({ hsd: String(ds[i].hsd).slice(0, 10), sl: _sl(lay) });
    }
    if (lo.length) kq[p.ma] = lo.sort(function (a, b) { return a.hsd < b.hsd ? -1 : 1; });
  });
  return kq;
}
function _khongTon(p) { return p.khongTon === '1' || p.banNhanh === '1'; } // món bán nhanh: không quản lý tồn kho
function _hdGan(db) { return db.rowsCuoi ? db.rowsCuoi('HoaDon', 3000) : db.rows('HoaDon'); } // hóa đơn gần đây (máy chủ chỉ đọc 3000 dòng cuối)
function _soDonMoi(db, ngay) { // số đơn dễ nhớ theo ngày: 0712-015 = ngày 07/12, đơn thứ 15
  var d = String(ngay).slice(0, 10), dau = d.slice(8, 10) + d.slice(5, 7) + '-', max = 0;
  _hdGan(db).forEach(function (h) {
    if (String(h.ngay).indexOf(d) !== 0) return;
    var m = /-(\d+)$/.exec(String(h.soDon || '')); max = Math.max(max, m ? +m[1] : 0);
  });
  var n = String(max + 1); while (n.length < 3) n = '0' + n;
  return dau + n;
}
function _chotCuoi(db, ngay) { var c = db.rows('ChotCa').filter(function (r) { return String(r.ngay) === ngay; }); return c.length ? c[c.length - 1] : null; }
function _ngayHopLe(s) { return /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(_str(s)); }
function _cd(db, khoa, macDinh) { var r = _tim(db, 'CaiDat', 'khoa', khoa); return r ? String(r.giaTri) : macDinh; }
function _datCd(db, khoa, giaTri) {
  var r = _tim(db, 'CaiDat', 'khoa', khoa);
  if (r) { r.giaTri = String(giaTri); db.save('CaiDat', r); } else db.add('CaiDat', { khoa: khoa, giaTri: String(giaTri) });
}

function xuLy(hanhDong, d, db) {
  d = d || {};
  switch (hanhDong) {
    case 'taiDuLieu':
      return { sanPham: db.rows('SanPham'), maVach: db.rows('MaVach'), khachHang: db.rows('KhachHang'), tenCuaHang: _cd(db, 'tenCuaHang', 'Tạp hóa của tôi'), nganHang: { bin: _cd(db, 'nhBin', ''), soTK: _cd(db, 'nhSoTK', ''), tenTK: _cd(db, 'nhTenTK', '') }, loiChao: _cd(db, 'loiChao', 'Cảm ơn quý khách!'), ngayHSD: Number(_cd(db, 'ngayHSD', '30')) || 30, hsd: (function () { var l = _loConLai(db), o = {}; Object.keys(l).forEach(function (m) { o[m] = l[m][0]; }); return o; })(), luc: db.now() };

    case 'luuSanPham': {
      var s = d.sp || {}, ma = _chuanMa(s.ma), sp = ma ? _tim(db, 'SanPham', 'ma', ma) : null;
      if (!_str(s.ten)) _loi('Chưa nhập tên sản phẩm');
      if (d.moi) _kiemMa(ma);
      if (d.moi && ma) { var trung = _maDaDung(db, ma, ''); if (trung) _loi('Mã vạch ' + ma + ' đã thuộc: ' + trung); }
      if (!d.moi && !sp) _loi('Không tìm thấy sản phẩm ' + ma);
      // kiểm tra mã khác (lốc/thùng) trước khi đổi dữ liệu
      var phu = null;
      if (s.maPhu) {
        phu = []; var gap = {}; gap[ma] = 1;
        s.maPhu.forEach(function (x) {
          var mp = _chuanMa(x.ma); if (!mp) return; _kiemMa(mp);
          if (gap[mp]) _loi('Mã ' + mp + ' bị nhập 2 lần'); gap[mp] = 1;
          var t2 = _maDaDung(db, mp, sp ? sp.ma : ''); if (t2) _loi('Mã ' + mp + ' đã thuộc: ' + t2);
          var hs = _sl(x.heSo) || 1; if (hs <= 0) _loi('Quy đổi của mã ' + mp + ' phải lớn hơn 0');
          phu.push({ ma: mp, tenDV: _str(x.tenDV), heSo: hs, giaBan: _tien(x.giaBan) });
        });
      }
      if (!sp) { sp = { ma: ma || _ma(db, 'SanPham', 'SP') }; db.add('SanPham', sp); } else db.save('SanPham', sp);
      if (phu) {
        db.rows('MaVach').filter(function (r) { return r.maSP === sp.ma; }).forEach(function (r) { db.remove('MaVach', r); });
        phu.forEach(function (x) { x.maSP = sp.ma; db.add('MaVach', { ma: x.ma, maSP: sp.ma, tenDV: x.tenDV, heSo: x.heSo, giaBan: x.giaBan }); });
      }
      sp.ten = _str(s.ten); sp.nhom = _str(s.nhom); sp.donVi = _str(s.donVi) || 'cái';
      sp.giaBan = _tien(s.giaBan); sp.giaVon = _tien(s.giaVon); sp.tonMin = _sl(s.tonMin);
      if (d.moi) sp.ton = _sl(s.ton); else if (s.ton != null && s.ton !== '') { _ghiKiemKho(db, sp, _sl(s.ton), d, 'Sửa tồn trong Sản phẩm' + (d.lyDo ? ': ' + _str(d.lyDo) : '')); sp.ton = _sl(s.ton); }
      sp.banNhanh = s.banNhanh ? '1' : ''; sp.icon = _str(s.icon).slice(0, 8); sp.khongTon = s.khongTon ? '1' : '';
      sp.capNhat = db.now();
      return { sp: sp, maVach: db.rows('MaVach').filter(function (r) { return r.maSP === sp.ma; }) };
    }

    case 'ganMa': { // gắn mã lạ vào sản phẩm có sẵn
      var spG = _tim(db, 'SanPham', 'ma', d.maSP); if (!spG) _loi('Không tìm thấy sản phẩm');
      var mg = _chuanMa(d.ma); if (!mg) _loi('Chưa có mã vạch'); _kiemMa(mg);
      var tg = _maDaDung(db, mg, ''); if (tg) _loi('Mã ' + mg + ' đã thuộc: ' + tg);
      var hsg = _sl(d.heSo) || 1; if (hsg <= 0) _loi('Quy đổi phải lớn hơn 0');
      var rg = { ma: mg, maSP: spG.ma, tenDV: _str(d.tenDV) || (hsg === 1 ? spG.donVi : ''), heSo: hsg, giaBan: _tien(d.giaBan) };
      db.add('MaVach', rg);
      return { maVach: rg };
    }

    case 'xoaSanPham': {
      var x = _tim(db, 'SanPham', 'ma', d.ma); if (!x) _loi('Không tìm thấy sản phẩm');
      db.rows('MaVach').filter(function (r) { return r.maSP === x.ma; }).forEach(function (r) { db.remove('MaVach', r); });
      db.remove('SanPham', x); return { ma: d.ma };
    }

    case 'nhapHang': {
      var dong = d.dong || []; if (!dong.length) _loi('Phiếu nhập chưa có hàng');
      var idPN = _id(db, 'PN'), ngay = db.now(), doi = [], tong = 0;
      dong.forEach(function (l) {
        var m = _chuanMa(l.ma), tm = m ? _timMa(db, m) : null, p = tm ? tm.sp : null, hs = tm ? tm.heSo : 1;
        var slDV = _sl(l.sl), gDV = _tien(l.giaNhap); // theo đơn vị nhập (lẻ / lốc / thùng)
        if (slDV <= 0) _loi('Số lượng nhập phải lớn hơn 0');
        var slN = _sl(slDV * hs), tt = Math.round(slDV * gDV), gN = slN > 0 ? tt / slN : 0;
        if (!p) {
          if (!_str(l.ten)) _loi('Mã ' + m + ' chưa có, cần nhập tên sản phẩm'); _kiemMa(m);
          p = { ma: m || _ma(db, 'SanPham', 'SP'), ten: _str(l.ten), nhom: _str(l.nhom), donVi: _str(l.donVi) || 'cái', giaBan: 0, giaVon: 0, ton: 0, tonMin: _sl(l.tonMin) };
          db.add('SanPham', p);
        } else db.save('SanPham', p);
        var tonCu = Math.max(0, p.ton);
        p.giaVon = tonCu + slN > 0 ? Math.round((tonCu * p.giaVon + tt) / (tonCu + slN)) : Math.round(gN); // giá vốn bình quân
        p.ton = _sl(p.ton + slN);
        if (l.giaBan != null && l.giaBan !== '' && _tien(l.giaBan) > 0) p.giaBan = _tien(l.giaBan);
        p.capNhat = ngay;
        tong += tt;
        db.add('NhapHang', { id: idPN, ngay: ngay, ma: p.ma, ten: p.ten, sl: slN, giaNhap: Math.round(gN), thanhTien: tt, ncc: _str(d.ncc), ghiChu: _str(d.ghiChu), donViNhap: hs === 1 ? p.donVi : tm.tenDV + ' (' + hs + ')', slNhap: slDV, hsd: /^\d{4}-\d{2}-\d{2}$/.test(_str(l.hsd)) ? _str(l.hsd) : '' });
        if (doi.indexOf(p) < 0) doi.push(p);
      });
      return { id: idPN, tong: tong, sanPham: doi };
    }

    case 'banHang': {
      var id = _str(d.id) || _id(db, 'HD');
      var cu = _hdGan(db).filter(function (h) { return h.id === id; })[0];
      if (cu) return { hoaDon: cu, trung: true, sanPham: [] }; // gửi lại khi mạng chập chờn: không ghi 2 lần
      var ds = d.dong || []; if (!ds.length) _loi('Giỏ hàng trống');
      var ngayB = _ngayHopLe(d.ngay) ? d.ngay : db.now(), tongHang = 0, lnHang = 0, doiSp = [], ct = [];
      ds.forEach(function (l) { // kiểm tra + tính trước, chưa đổi dữ liệu
        if (l.khac || l.ma === 'KHAC') { // hàng khác: giá tự nhập, không có trong danh mục, không trừ kho
          var slK = _sl(l.sl), gK = _tien(l.giaBan), vK = Math.max(0, _tien(l.giaVon));
          if (slK <= 0) _loi('Số lượng phải lớn hơn 0'); if (gK <= 0) _loi('Hàng khác phải có giá bán');
          var ttK = Math.round(slK * gK), lnK = ttK - Math.round(slK * vK);
          tongHang += ttK; lnHang += lnK;
          ct.push({ idHD: id, ngay: ngayB, ma: 'KHAC', ten: _str(l.ten).slice(0, 60) || 'Hàng khác', sl: slK, giaBan: gK, giaVon: vK, thanhTien: ttK, loiNhuan: lnK, donViBan: '', slBan: slK, _p: null });
          return;
        }
        var t = _timMa(db, l.maVach || l.ma);
        if (!t || (l.ma && t.sp.ma !== _chuanMa(l.ma))) { var p0 = _tim(db, 'SanPham', 'ma', _chuanMa(l.ma)); t = p0 ? { sp: p0, heSo: _sl(l.heSo) || 1, tenDV: _str(l.tenDV) || p0.donVi, giaBan: p0.giaBan } : null; }
        if (!t) _loi('Không tìm thấy sản phẩm ' + (l.maVach || l.ma));
        var p = t.sp, slDV = _sl(l.sl); if (slDV <= 0) _loi('Số lượng của ' + p.ten + ' phải lớn hơn 0');
        var sl = _sl(slDV * t.heSo);
        var gb = l.giaBan != null && l.giaBan !== '' ? _tien(l.giaBan) : t.giaBan;
        var tt = Math.round(slDV * gb), ln = tt - Math.round(sl * p.giaVon);
        tongHang += tt; lnHang += ln;
        ct.push({ idHD: id, ngay: ngayB, ma: p.ma, ten: p.ten, sl: sl, giaBan: gb, giaVon: p.giaVon, thanhTien: tt, loiNhuan: ln, donViBan: t.heSo === 1 ? p.donVi : t.tenDV + ' (' + t.heSo + ')', slBan: slDV, _p: p });
      });
      var giam = Math.min(Math.max(0, _tien(d.giamGia)), tongHang), phaiTra = tongHang - giam;
      var tra = d.khachTra == null || d.khachTra === '' ? phaiTra : Math.max(0, _tien(d.khachTra));
      var no = Math.max(0, phaiTra - tra), kh = null;
      if (d.maKH) { kh = _tim(db, 'KhachHang', 'ma', d.maKH); if (!kh) _loi('Không tìm thấy khách hàng'); }
      if (no > 0 && !kh) _loi('Khách trả thiếu ' + no + 'đ. Hãy chọn khách để ghi nợ');
      ct.forEach(function (c) {
        var p = c._p; delete c._p; if (!p) return;
        if (!_khongTon(p)) p.ton = _sl(p.ton - c.sl); // món pha chế / làm tại chỗ: không trừ kho
        p.capNhat = ngayB; db.save('SanPham', p);
        if (doiSp.indexOf(p) < 0) doiSp.push(p);
      });
      ct.forEach(function (c) { db.add('ChiTiet', c); });
      var hd = { id: id, ngay: ngayB, maKH: kh ? kh.ma : '', tenKH: kh ? kh.ten : '', tongHang: tongHang, giamGia: giam, tongTien: phaiTra, khachTra: Math.min(tra, phaiTra), ghiNo: no, loiNhuan: lnHang - giam, trangThai: 'OK', ghiChu: _str(d.ghiChu), hinhThuc: tra > 0 ? _ht(d.hinhThuc) : 'Nợ', soDon: _soDonMoi(db, ngayB) };
      db.add('HoaDon', hd);
      if (no > 0) {
        kh.no = _tien(kh.no + no); db.save('KhachHang', kh);
        db.add('SoNo', { id: _id(db, 'NO'), ngay: ngayB, maKH: kh.ma, tenKH: kh.ten, loai: 'Mua nợ', soTien: no, idHD: id, ghiChu: '', hinhThuc: '' });
      }
      var sapHet = doiSp.filter(function (p) { return !_khongTon(p) && p.ton <= p.tonMin; }).map(function (p) { return p.ten + ' (còn ' + p.ton + ')'; });
      return { hoaDon: hd, chiTiet: ct, sanPham: doiSp, khach: kh, sapHet: sapHet };
    }

    case 'huyHoaDon': {
      var h = _tim(db, 'HoaDon', 'id', d.id); if (!h) _loi('Không tìm thấy hóa đơn');
      if (h.trangThai === 'HUY') _loi('Hóa đơn đã hủy trước đó');
      if (_tim(db, 'TraHang', 'idHD', h.id)) _loi('Hóa đơn đã trả hàng một phần nên không hủy được. Hãy dùng Trả hàng cho các món còn lại.');
      var dsp = [];
      db.rows('ChiTiet').forEach(function (c) {
        if (c.idHD !== h.id) return;
        var p = _tim(db, 'SanPham', 'ma', c.ma);
        if (p && !_khongTon(p)) { p.ton = _sl(p.ton + c.sl); db.save('SanPham', p); dsp.push(p); }
      });
      var k = null;
      if (h.ghiNo > 0 && h.maKH) {
        k = _tim(db, 'KhachHang', 'ma', h.maKH);
        if (k) { k.no = _tien(k.no - h.ghiNo); db.save('KhachHang', k); }
        db.add('SoNo', { id: _id(db, 'NO'), ngay: db.now(), maKH: h.maKH, tenKH: h.tenKH, loai: 'Hủy hóa đơn', soTien: -h.ghiNo, idHD: h.id, ghiChu: '' });
      }
      h.trangThai = 'HUY'; h.ghiChu = (h.ghiChu ? h.ghiChu + '; ' : '') + 'Hủy lúc ' + db.now() + (d.lyDo ? ': ' + _str(d.lyDo) : '');
      db.save('HoaDon', h);
      return { hoaDon: h, sanPham: dsp, khach: k };
    }

    case 'luuKhach': {
      var kk = d.khach || {}; if (!_str(kk.ten)) _loi('Chưa nhập tên khách');
      var kx = kk.ma ? _tim(db, 'KhachHang', 'ma', kk.ma) : null;
      if (!kx) { kx = { ma: _ma(db, 'KhachHang', 'KH'), no: 0 }; db.add('KhachHang', kx); } else db.save('KhachHang', kx);
      kx.ten = _str(kk.ten); kx.sdt = _str(kk.sdt); kx.ghiChu = _str(kk.ghiChu);
      return { khach: kx };
    }

    case 'traNo': {
      var kt = _tim(db, 'KhachHang', 'ma', d.maKH); if (!kt) _loi('Không tìm thấy khách');
      var st = _tien(d.soTien); if (st <= 0) _loi('Số tiền trả phải lớn hơn 0');
      kt.no = _tien(kt.no - st); db.save('KhachHang', kt);
      db.add('SoNo', { id: _id(db, 'NO'), ngay: db.now(), maKH: kt.ma, tenKH: kt.ten, loai: 'Trả nợ', soTien: -st, idHD: '', ghiChu: _str(d.ghiChu), hinhThuc: _ht(d.hinhThuc) });
      return { khach: kt };
    }

    case 'kiemKho': { // d.dong = [{ma, tonMoi}], d.ghiChu, d.nguoi
      var dk = d.dong || []; if (!dk.length) _loi('Chưa có hàng để kiểm');
      var spK = [], logK = [];
      dk.forEach(function (l) { var p = _tim(db, 'SanPham', 'ma', l.ma); if (!p) _loi('Không tìm thấy sản phẩm ' + l.ma); if (_sl(l.tonMoi) < 0) _loi('Số đếm không được âm'); });
      dk.forEach(function (l) {
        var p = _tim(db, 'SanPham', 'ma', l.ma);
        var tonMoi = l.tonMay != null && l.tonMay !== '' ? _sl(p.ton + _sl(l.tonMoi) - _sl(l.tonMay)) : _sl(l.tonMoi); // trong lúc đếm có bán thêm → trừ tiếp
        var r = _ghiKiemKho(db, p, tonMoi, d, 'Kiểm kho' + (d.ghiChu ? ': ' + _str(d.ghiChu) : ''));
        if (r) { logK.push(r); p.ton = tonMoi; p.capNhat = db.now(); db.save('SanPham', p); spK.push(p); }
      });
      return { sanPham: spK, log: logK, tongLech: logK.reduce(function (a, r) { return a + r.giaTriLech; }, 0) };
    }

    case 'traHang': { // d.idHD, d.dong = [{i (dòng trong hóa đơn), slBan}], d.hinhThuc TM|CK|NO, d.lyDo, d.nguoi
      var hT = _tim(db, 'HoaDon', 'id', d.idHD); if (!hT) _loi('Không tìm thấy hóa đơn');
      if (hT.trangThai === 'HUY') _loi('Hóa đơn đã hủy');
      var ctH = db.rows('ChiTiet').filter(function (c) { return c.idHD === hT.id; });
      var daTra = db.rows('TraHang').filter(function (r) { return r.idHD === hT.id; });
      var khoa = function (x) { return x.ma + '|' + x.donViBan + '|' + x.giaBan; };
      var conLai = {}; // số còn được trả theo từng loại dòng
      ctH.forEach(function (c) { conLai[khoa(c)] = _sl((conLai[khoa(c)] || 0) + (c.slBan || c.sl)); });
      daTra.forEach(function (r) { conLai[khoa(r)] = _sl((conLai[khoa(r)] || 0) - r.slBan); });
      var htT = d.hinhThuc === 'NO' ? 'Trừ nợ' : _ht(d.hinhThuc), khT = null;
      if (htT === 'Trừ nợ') { khT = hT.maKH ? _tim(db, 'KhachHang', 'ma', hT.maKH) : null; if (!khT) _loi('Hóa đơn này không có khách nợ để trừ'); }
      var tyLe = hT.tongHang > 0 ? hT.tongTien / hT.tongHang : 1, idT = _id(db, 'TH'), ngT = db.now(), dongT = [];
      (d.dong || []).forEach(function (l) {
        var c = ctH[l.i], sb = _sl(l.slBan); if (!c) _loi('Dòng hàng không hợp lệ'); if (sb <= 0) return;
        if (sb > conLai[khoa(c)] + 1e-9) _loi(c.ten + ': chỉ còn trả được ' + conLai[khoa(c)]);
        conLai[khoa(c)] = _sl(conLai[khoa(c)] - sb);
        var hs = c.sl / (c.slBan || c.sl), le = _sl(sb * hs), tien = Math.round(sb * c.giaBan * tyLe); // giảm giá chia đều theo tỉ lệ
        dongT.push({ id: idT, ngay: ngT, idHD: hT.id, ma: c.ma, ten: c.ten, donViBan: c.donViBan || '', slBan: sb, sl: le, giaBan: c.giaBan, tienHoan: tien, giaVon: c.giaVon, loiNhuanGiam: tien - Math.round(le * c.giaVon), hinhThuc: htT, lyDo: _str(d.lyDo), nguoi: _str(d.nguoi) });
      });
      if (!dongT.length) _loi('Chưa chọn món cần trả');
      var tongT = 0, spT = [];
      dongT.forEach(function (r) {
        db.add('TraHang', r); tongT += r.tienHoan;
        var p = _tim(db, 'SanPham', 'ma', r.ma); if (p && !_khongTon(p)) { p.ton = _sl(p.ton + r.sl); p.capNhat = ngT; db.save('SanPham', p); if (spT.indexOf(p) < 0) spT.push(p); }
      });
      if (khT) { khT.no = _tien(khT.no - tongT); db.save('KhachHang', khT); db.add('SoNo', { id: _id(db, 'NO'), ngay: ngT, maKH: khT.ma, tenKH: khT.ten, loai: 'Trả hàng trừ nợ', soTien: -tongT, idHD: hT.id, ghiChu: _str(d.lyDo), hinhThuc: '' }); }
      return { id: idT, tongHoan: tongT, dong: dongT, sanPham: spT, khach: khT };
    }

    case 'hanSuDung': { // d.soNgay: báo trước bao nhiêu ngày
      var lo = _loConLai(db), homNay = db.now().slice(0, 10), soNgay = _so(d.soNgay) || Number(_cd(db, 'ngayHSD', '30')) || 30, kqH = [];
      var mocNgay = function (s) { return Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 86400000; };
      Object.keys(lo).forEach(function (m) {
        var p = _tim(db, 'SanPham', 'ma', m);
        lo[m].forEach(function (x) { var con = mocNgay(x.hsd) - mocNgay(homNay); if (con <= soNgay) kqH.push({ ma: m, ten: p.ten, donVi: p.donVi, hsd: x.hsd, sl: x.sl, conNgay: con, giaTri: Math.round(x.sl * p.giaVon) }); });
      });
      return { dong: kqH.sort(function (a, b) { return a.conNgay - b.conNgay; }), soNgay: soNgay };
    }

    case 'cacNam': { // các năm có dữ liệu + các file đã lưu trữ
      var nams = {};
      ['HoaDon', 'NhapHang'].forEach(function (t) { db.rows(t).forEach(function (r) { var y = String(r.ngay).slice(0, 4); if (/^\d{4}$/.test(y)) nams[y] = 1; }); });
      var daLuu = db.rows('CaiDat').filter(function (r) { return /^luuTru\d{4}$/.test(r.khoa); }).map(function (r) { return { nam: r.khoa.slice(6), url: r.giaTri }; });
      return { nam: Object.keys(nams).sort(), namNay: db.now().slice(0, 4), daLuu: daLuu };
    }

    case 'thongTinSaoLuu':
    case 'saoLuuNgay':
      _loi('Sao lưu chỉ dùng được khi kết nối Google Sheet');

    case 'luuTruNam':
      _loi('Lưu trữ năm cũ chỉ dùng được khi kết nối Google Sheet');

    case 'lichSuKiemKho':
      return { dong: db.rows('KiemKho').filter(function (r) { return String(r.ngay).indexOf(_str(d.thang)) === 0; }).reverse() };

    case 'chotNgay': { // xem số liệu cuối ngày d.ngay = 'yyyy-MM-dd'
      var ct0 = _chotCuoi(db, _str(d.ngay)), kn = _soLieuNgay(db, _str(d.ngay), ct0 ? ct0.luc : '');
      kn.daChot = db.rows('ChotCa').filter(function (r) { return String(r.ngay) === _str(d.ngay); });
      kn.dauCaGoiY = ct0 ? ct0.thucDem : null; // ca sau nhận tiền ca trước bàn giao
      return kn;
    }

    case 'luuChot': {
      var nc = _str(d.ngay); if (!/^\d{4}-\d{2}-\d{2}$/.test(nc)) _loi('Ngày không hợp lệ');
      var ct1 = _chotCuoi(db, nc), kc = _soLieuNgay(db, nc, ct1 ? ct1.luc : ''), dau = _tien(d.dauCa), phaiCo = dau + kc.tmBan + kc.thuNoTM - kc.hoanTM, dem = _tien(d.thucDem);
      var rc = { ngay: nc, luc: db.now(), dauCa: dau, tmBan: kc.tmBan, ckBan: kc.ckBan, thuNoTM: kc.thuNoTM, thuNoCK: kc.thuNoCK, ghiNo: kc.ghiNo, phaiCo: phaiCo, thucDem: dem, chenhLech: dem - phaiCo, nguoi: _str(d.nguoi), ghiChu: _str(d.ghiChu), tuLuc: kc.tuLuc, hoanTM: kc.hoanTM, hoanCK: kc.hoanCK };
      db.add('ChotCa', rc); return { chot: rc };
    }

    case 'soNo':
      return { dong: db.rows('SoNo').filter(function (r) { return r.maKH === d.maKH; }).reverse() };

    case 'hoaDonNgay': { // d.ngay = 'yyyy-MM-dd' hoặc 'yyyy-MM'
      var pre = _str(d.ngay), hds = db.rows('HoaDon').filter(function (r) { return String(r.ngay).indexOf(pre) === 0; }).reverse();
      var ids = {}; hds.forEach(function (r) { ids[r.id] = 1; });
      return { hoaDon: hds, chiTiet: db.rows('ChiTiet').filter(function (c) { return ids[c.idHD]; }), traHang: db.rows('TraHang').filter(function (r) { return ids[r.idHD]; }) };
    }

    case 'baoCao': { // d.thang = 'yyyy-MM'
      var th = _str(d.thang);
      var hdT = db.rows('HoaDon').filter(function (r) { return String(r.ngay).indexOf(th) === 0 && r.trangThai !== 'HUY'; });
      var idT = {}; hdT.forEach(function (r) { idT[r.id] = 1; });
      var ctT = db.rows('ChiTiet').filter(function (c) { return idT[c.idHD]; });
      var bc = { thang: th, soHD: hdT.length, doanhThu: 0, giamGia: 0, tienVon: 0, loiNhuan: 0, ghiNoMoi: 0, tienNhap: 0, theoNgay: {}, theoSp: {} };
      hdT.forEach(function (r) {
        bc.doanhThu += r.tongTien; bc.giamGia += r.giamGia; bc.loiNhuan += r.loiNhuan; bc.ghiNoMoi += r.ghiNo;
        var n = String(r.ngay).slice(0, 10), g = bc.theoNgay[n] || (bc.theoNgay[n] = { ngay: n, soHD: 0, doanhThu: 0, loiNhuan: 0 });
        g.soHD++; g.doanhThu += r.tongTien; g.loiNhuan += r.loiNhuan;
      });
      ctT.forEach(function (c) {
        bc.tienVon += Math.round(c.sl * c.giaVon);
        var s2 = bc.theoSp[c.ma] || (bc.theoSp[c.ma] = { ma: c.ma, ten: c.ma === 'KHAC' ? 'Hàng khác (tự nhập giá, gộp chung)' : c.ten, sl: 0, doanhThu: 0, loiNhuan: 0 });
        s2.sl = _sl(s2.sl + c.sl); s2.doanhThu += c.thanhTien; s2.loiNhuan += c.loiNhuan;
      });
      var thT = db.rows('TraHang').filter(function (r) { return String(r.ngay).indexOf(th) === 0; });
      bc.traHang = 0;
      thT.forEach(function (r) { // hàng khách trả: trừ doanh thu, vốn, lãi theo ngày trả
        bc.traHang += r.tienHoan; bc.doanhThu -= r.tienHoan; bc.loiNhuan -= r.loiNhuanGiam; bc.tienVon -= Math.round(r.sl * r.giaVon);
        var n = String(r.ngay).slice(0, 10), g = bc.theoNgay[n] || (bc.theoNgay[n] = { ngay: n, soHD: 0, doanhThu: 0, loiNhuan: 0 });
        g.doanhThu -= r.tienHoan; g.loiNhuan -= r.loiNhuanGiam;
        var s3 = bc.theoSp[r.ma] || (bc.theoSp[r.ma] = { ma: r.ma, ten: r.ten, sl: 0, doanhThu: 0, loiNhuan: 0 });
        s3.sl = _sl(s3.sl - r.sl); s3.doanhThu -= r.tienHoan; s3.loiNhuan -= r.loiNhuanGiam;
      });
      db.rows('NhapHang').forEach(function (r) { if (String(r.ngay).indexOf(th) === 0) bc.tienNhap += r.thanhTien; });
      var sps = db.rows('SanPham');
      bc.giaTriTon = sps.reduce(function (a, p) { return a + (_khongTon(p) ? 0 : Math.max(0, p.ton) * p.giaVon); }, 0);
      bc.sapHet = sps.filter(function (p) { return !_khongTon(p) && p.ton <= p.tonMin; });
      bc.tmBan = 0; bc.ckBan = 0;
      hdT.forEach(function (r) { if (_ht(r.hinhThuc) === HINH_THUC.CK) bc.ckBan += r.khachTra; else bc.tmBan += r.khachTra; });
      thT.forEach(function (r) { if (r.hinhThuc === HINH_THUC.CK) bc.ckBan -= r.tienHoan; else if (r.hinhThuc !== 'Trừ nợ') bc.tmBan -= r.tienHoan; });
      var kkT = db.rows('KiemKho').filter(function (r) { return String(r.ngay).indexOf(th) === 0; });
      bc.lechKho = kkT.reduce(function (a, r) { return a + r.giaTriLech; }, 0);
      bc.tongNo = db.rows('KhachHang').reduce(function (a, k) { return a + k.no; }, 0);
      bc.theoNgay = Object.keys(bc.theoNgay).sort().map(function (k) { return bc.theoNgay[k]; });
      bc.theoSp = Object.keys(bc.theoSp).map(function (k) { return bc.theoSp[k]; }).sort(function (a, b) { return b.loiNhuan - a.loiNhuan; });
      if (d.chiTiet) { bc.hoaDon = hdT; bc.chiTiet = ctT; bc.nhapHang = db.rows('NhapHang').filter(function (r) { return String(r.ngay).indexOf(th) === 0; }); bc.sanPham = sps; bc.khachHang = db.rows('KhachHang'); bc.kiemKho = kkT; bc.chotCa = db.rows('ChotCa').filter(function (r) { return String(r.ngay).indexOf(th) === 0; }); bc.traHangDs = thT; }
      return bc;
    }

    case 'doiCaiDat':
      if (d.tenCuaHang != null) _datCd(db, 'tenCuaHang', _str(d.tenCuaHang) || 'Tạp hóa của tôi');
      if (d.ngayHSD != null) _datCd(db, 'ngayHSD', String(Math.max(1, Math.min(365, Math.round(_so(d.ngayHSD)) || 30))));
      if (d.loiChao != null) _datCd(db, 'loiChao', _str(d.loiChao).slice(0, 200));
      if (d.nganHang) {
        var nh = d.nganHang;
        if (nh.soTK && !/^\d{6}$/.test(_str(nh.bin))) _loi('Chọn ngân hàng');
        if (nh.soTK && !/^[0-9A-Za-z]{4,19}$/.test(_str(nh.soTK))) _loi('Số tài khoản không hợp lệ');
        _datCd(db, 'nhBin', _str(nh.bin)); _datCd(db, 'nhSoTK', _str(nh.soTK)); _datCd(db, 'nhTenTK', _str(nh.tenTK).toUpperCase());
      }
      if (d.pinMoi != null) { if (!/^\d{4,8}$/.test(_str(d.pinMoi))) _loi('Mã PIN phải là 4–8 chữ số'); _datCd(db, 'pin', _str(d.pinMoi)); }
      return { tenCuaHang: _cd(db, 'tenCuaHang', 'Tạp hóa của tôi') };

    case 'ping':
      return { ok: true, tenCuaHang: _cd(db, 'tenCuaHang', 'Tạp hóa của tôi') };
  }
  _loi('Không hiểu yêu cầu: ' + hanhDong);
}
