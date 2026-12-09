# -*- coding: utf-8 -*-
"""
MỞ BÁN HÀNG TẠP HÓA: nhấp đúp là chạy.
- Đọc thiết lập trong file  cau-hinh.txt  (cùng thư mục).
- Mở cửa sổ THU NGÂN (và MÀN HÌNH KHÁCH nếu bật) bằng Chrome / Edge,
  đặt đúng màn hình, tự bấm F11 cho toàn màn hình, rồi trả con trỏ về cửa sổ thu ngân
  (để máy quét mã vạch gõ vào đúng chỗ).
- Lỗi (nếu có) hiện bằng hộp thông báo tiếng Việt, không tạo thêm file nào.
Chỉ dùng thư viện có sẵn của Python 3.8+ (không cần cài thêm).
"""
import os
import re
import sys
import time
import subprocess

TEN_APP = 'Bán hàng tạp hóa'
LA_WIN = os.name == 'nt'
THU_MUC = os.path.dirname(os.path.abspath(sys.executable if getattr(sys, 'frozen', False) else __file__))
FILE_CAU_HINH = os.path.join(THU_MUC, 'cau-hinh.txt')
NHAT_KY = []  # chỉ giữ trong bộ nhớ, dùng cho CHAY_THU

MAC_DINH = {
    'LINK': '',
    'MAY_CHU': '',
    'MAN_HINH_KHACH': 'KHONG',
    'SO_MAN_HINH_KHACH': '2',
    'SO_MAN_HINH_THU_NGAN': '1',
    'TOAN_MAN_HINH_THU_NGAN': 'CO',
    'TOAN_MAN_HINH_KHACH': 'CO',
    'NEU_CHI_1_MAN_HINH': 'BO_QUA',
    'TRINH_DUYET': 'TU_DONG',
    'HO_SO_RIENG': 'CO',
    'DONG_CUA_SO_CU': 'CO',
    'CHO_GIAY': '4',
    'CHAY_THU': 'KHONG',
    'TU_MO_KHI_BAT_MAY': 'KHONG',
}


# ---------------------------------------------------------------- tiện ích chung
def ghi_nhat_ky(noi_dung):
    NHAT_KY.append(str(noi_dung))


def thong_bao(noi_dung, loi=False):
    """Hiện hộp thông báo (Windows) và ghi nhật ký."""
    ghi_nhat_ky(('LỖI: ' if loi else '') + noi_dung)
    if LA_WIN:
        try:
            import ctypes
            ctypes.windll.user32.MessageBoxW(0, noi_dung, TEN_APP, 0x10 if loi else 0x40)
            return
        except Exception:
            pass
    print(noi_dung)


def la_co(gia_tri):
    return str(gia_tri).strip().upper() in ('CO', 'CÓ', 'YES', 'Y', '1', 'TRUE', 'BAT', 'BẬT')


def la_so(gia_tri, mac_dinh):
    try:
        return max(0, int(float(str(gia_tri).strip())))
    except Exception:
        return mac_dinh


def doc_cau_hinh(duong_dan=None):
    """Đọc file thiết lập dạng  TÊN = giá trị  (bỏ qua dòng #). Trả về dict đã gộp giá trị mặc định."""
    duong_dan = duong_dan or FILE_CAU_HINH
    cfg = dict(MAC_DINH)
    if not os.path.exists(duong_dan):
        raise FileNotFoundError('Không thấy file thiết lập:\n' + duong_dan)
    with open(duong_dan, 'r', encoding='utf-8-sig', errors='replace') as f:
        for so_dong, dong in enumerate(f, 1):
            dong = dong.strip()
            if not dong or dong.startswith('#'):
                continue
            if '=' not in dong:
                ghi_nhat_ky('Bỏ qua dòng %d trong cau-hinh.txt (thiếu dấu =): %s' % (so_dong, dong))
                continue
            ten, gia_tri = dong.split('=', 1)
            ten = ten.strip().upper()
            gia_tri = gia_tri.split(' #')[0].strip()  # cho phép ghi chú cuối dòng
            if ten not in MAC_DINH:
                ghi_nhat_ky('Thiết lập không biết, bỏ qua: ' + ten)
                continue
            cfg[ten] = gia_tri
    return cfg


def link_man_hinh_khach(link):
    link = link.strip()
    if 'manhinh=khach' in link:
        return link
    neo = ''
    if '#' in link:
        link, neo = link.split('#', 1)
        neo = '#' + neo
    return link + ('&' if '?' in link else '?') + 'manhinh=khach' + neo


def ma_may_chu(gia_tri):
    """Lấy mã máy chủ Apps Script từ: link kết nối nhanh (#ms=…), link máy chủ (…/macros/s/<mã>/exec) hoặc chỉ mã."""
    v = (gia_tri or '').strip()
    if not v:
        return ''
    m = re.search(r'[#&?]ms=([\w-]{20,})', v) or re.search(r'/macros/s/([\w-]{20,})/', v)
    if m:
        return m.group(1)
    return v if re.fullmatch(r'[\w-]{20,}', v) else None


def tach_link(link):
    """Tách link web và mã máy chủ nếu LINK đã là link kết nối nhanh."""
    link = (link or '').strip()
    ma = ''
    if '#' in link:
        link, neo = link.split('#', 1)
        m = re.search(r'(?:^|&)ms=([\w-]{20,})', neo)
        if m:
            ma = m.group(1)
    return link, ma


def link_thu_ngan(link, ma):
    """Gắn mã máy chủ vào link: mất dữ liệu trình duyệt thì app chỉ hỏi mã PIN (không chứa PIN)."""
    return link + '#ms=' + ma if ma else link


def kiem_tra_link(link):
    link = (link or '').strip()
    if not link:
        return 'Chưa điền LINK trong file cau-hinh.txt'
    if 'ten-cua-ban' in link:
        return 'Chưa sửa LINK trong file cau-hinh.txt (đang là link mẫu).\nHãy dán đường link web bán hàng của tiệm.'
    if not (link.startswith('https://') or link.startswith('http://') or link.startswith('file:')):
        return 'LINK phải bắt đầu bằng https://  (đang là: %s)' % link
    return ''


def thu_muc_ho_so():
    goc = os.environ.get('LOCALAPPDATA') or os.path.join(os.path.expanduser('~'), '.local', 'share')
    return os.path.join(goc, 'TapHoaBanHang', 'ho-so-trinh-duyet')


# ---------------------------------------------------------------- tìm trình duyệt
def _tu_registry(ten_exe):
    if not LA_WIN:
        return None
    try:
        import winreg
        for goc in (winreg.HKEY_LOCAL_MACHINE, winreg.HKEY_CURRENT_USER):
            try:
                with winreg.OpenKey(goc, r'SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\\' + ten_exe) as k:
                    p = winreg.QueryValue(k, None)
                    if p and os.path.exists(p.strip('"')):
                        return p.strip('"')
            except OSError:
                pass
    except Exception:
        pass
    return None


def tim_trinh_duyet(lua_chon='TU_DONG'):
    lua_chon = (lua_chon or 'TU_DONG').upper()
    pf = [os.environ.get(k, '') for k in ('PROGRAMFILES', 'PROGRAMFILES(X86)', 'LOCALAPPDATA')]
    chrome = [_tu_registry('chrome.exe')] + [os.path.join(p, 'Google', 'Chrome', 'Application', 'chrome.exe') for p in pf if p] \
        + ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']
    edge = [_tu_registry('msedge.exe')] + [os.path.join(p, 'Microsoft', 'Edge', 'Application', 'msedge.exe') for p in pf if p] \
        + ['/usr/bin/microsoft-edge', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge']
    thu = chrome if lua_chon == 'CHROME' else edge if lua_chon == 'EDGE' else chrome + edge
    for p in thu:
        if p and os.path.exists(p):
            return p
    return None


def lenh_mo(trinh_duyet, url, ho_so=None, vung=None):
    """Tạo dòng lệnh mở 1 cửa sổ dạng ứng dụng (không thanh địa chỉ)."""
    lenh = [trinh_duyet, '--app=' + url, '--new-window', '--no-first-run', '--no-default-browser-check',
            '--disable-session-crashed-bubble', '--disable-features=Translate,TranslateUI']
    if ho_so:
        lenh.append('--user-data-dir=' + ho_so)
    if vung:
        lenh += ['--window-position=%d,%d' % (vung['trai'], vung['tren']),
                 '--window-size=%d,%d' % (max(800, vung['phai'] - vung['trai']), max(600, vung['duoi'] - vung['tren']))]
    return lenh


def chon_man_hinh(ds_man_hinh, so_thu_tu):
    """ds_man_hinh: danh sách vùng (màn chính trước). so_thu_tu đếm từ 1. Không có thì trả None."""
    if 1 <= so_thu_tu <= len(ds_man_hinh):
        return ds_man_hinh[so_thu_tu - 1]
    return None


# ---------------------------------------------------------------- Windows: màn hình, cửa sổ, F11
if LA_WIN:
    import ctypes
    from ctypes import wintypes
    user32 = ctypes.windll.user32
    kernel32 = ctypes.windll.kernel32
    try:
        ctypes.windll.shcore.SetProcessDpiAwareness(2)  # tọa độ đúng với màn hình độ phân giải cao
    except Exception:
        try:
            user32.SetProcessDPIAware()
        except Exception:
            pass

    class _MONITORINFO(ctypes.Structure):
        _fields_ = [('cbSize', wintypes.DWORD), ('rcMonitor', wintypes.RECT), ('rcWork', wintypes.RECT), ('dwFlags', wintypes.DWORD)]

    def danh_sach_man_hinh():
        ds = []
        _CB = ctypes.WINFUNCTYPE(ctypes.c_int, wintypes.HMONITOR, wintypes.HDC, ctypes.POINTER(wintypes.RECT), wintypes.LPARAM)

        def _moi(hmon, hdc, rect, lp):
            mi = _MONITORINFO(); mi.cbSize = ctypes.sizeof(_MONITORINFO)
            user32.GetMonitorInfoW(hmon, ctypes.byref(mi))
            r = mi.rcMonitor
            ds.append({'trai': r.left, 'tren': r.top, 'phai': r.right, 'duoi': r.bottom, 'chinh': bool(mi.dwFlags & 1)})
            return 1
        user32.EnumDisplayMonitors(None, None, _CB(_moi), 0)
        ds.sort(key=lambda m: (not m['chinh'], m['trai'], m['tren']))  # màn chính là số 1
        return ds

    def cac_cua_so_trinh_duyet():
        kq = set()
        _CB = ctypes.WINFUNCTYPE(ctypes.c_bool, wintypes.HWND, wintypes.LPARAM)
        lop = ctypes.create_unicode_buffer(256)

        def _moi(hwnd, lp):
            if user32.IsWindowVisible(hwnd):
                user32.GetClassNameW(hwnd, lop, 256)
                if lop.value == 'Chrome_WidgetWin_1' and user32.GetWindowTextLengthW(hwnd) > 0:
                    kq.add(hwnd)
            return True
        user32.EnumWindows(_CB(_moi), 0)
        return kq

    def cho_cua_so_moi(truoc, toi_da_giay):
        het = time.time() + toi_da_giay
        while time.time() < het:
            moi = cac_cua_so_trinh_duyet() - truoc
            if moi:
                return sorted(moi)[-1]
            time.sleep(0.3)
        return None

    def dat_vi_tri(hwnd, vung):
        user32.ShowWindow(hwnd, 9)  # SW_RESTORE
        user32.MoveWindow(hwnd, vung['trai'], vung['tren'], vung['phai'] - vung['trai'], vung['duoi'] - vung['tren'], True)

    def dua_len_truoc(hwnd):
        """Đưa cửa sổ lên trước và nhận phím (Windows hạn chế, nên gắn tạm luồng nhập)."""
        try:
            fg = user32.GetForegroundWindow()
            t_fg = user32.GetWindowThreadProcessId(fg, None)
            t_minh = kernel32.GetCurrentThreadId()
            t_dich = user32.GetWindowThreadProcessId(hwnd, None)
            user32.AttachThreadInput(t_minh, t_fg, True); user32.AttachThreadInput(t_minh, t_dich, True)
            user32.ShowWindow(hwnd, 5)  # SW_SHOW
            user32.BringWindowToTop(hwnd); user32.SetForegroundWindow(hwnd); user32.SetFocus(hwnd)
            user32.AttachThreadInput(t_minh, t_fg, False); user32.AttachThreadInput(t_minh, t_dich, False)
        except Exception as e:
            ghi_nhat_ky('Không đưa được cửa sổ lên trước: %s' % e)
            user32.SetForegroundWindow(hwnd)
        time.sleep(0.3)

    def bam_f11(hwnd):
        dua_len_truoc(hwnd)
        user32.keybd_event(0x7A, 0, 0, 0)  # F11 xuống
        time.sleep(0.05)
        user32.keybd_event(0x7A, 0, 2, 0)  # F11 lên
        time.sleep(0.5)
else:
    def danh_sach_man_hinh():
        return [{'trai': 0, 'tren': 0, 'phai': 1920, 'duoi': 1080, 'chinh': True}]

    def cac_cua_so_trinh_duyet():
        return set()

    def cho_cua_so_moi(truoc, toi_da_giay):
        return None

    def dat_vi_tri(hwnd, vung):
        pass

    def dua_len_truoc(hwnd):
        pass

    def bam_f11(hwnd):
        pass


def dong_cua_so_cu(ho_so):
    """Đóng các cửa sổ trình duyệt đang dùng hồ sơ bán hàng (không đụng trình duyệt cá nhân)."""
    if not LA_WIN or not ho_so:
        return
    ps = ("Get-CimInstance Win32_Process -Filter \"Name='chrome.exe' or Name='msedge.exe'\" | "
          "Where-Object { $_.CommandLine -like '*%s*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }"
          % ho_so.replace("'", "''"))
    try:
        subprocess.run(['powershell', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', ps],
                       timeout=20, creationflags=0x08000000)  # CREATE_NO_WINDOW
    except Exception as e:
        ghi_nhat_ky('Không đóng được cửa sổ cũ: %s' % e)


def dat_tu_mo(bat, chay_thu):
    """TU_MO_KHI_BAT_MAY: tạo / xóa lối tắt trong thư mục Startup của Windows."""
    if not LA_WIN:
        return
    lnk = os.path.join(os.environ.get('APPDATA', ''), 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Startup', 'Mo ban hang.lnk')
    if bat == os.path.exists(lnk):
        return
    ghi_nhat_ky(('Tạo' if bat else 'Xóa') + ' tự mở khi bật máy: ' + lnk)
    if chay_thu:
        return
    try:
        if not bat:
            os.remove(lnk); return
        if getattr(sys, 'frozen', False):
            dich, ts = sys.executable, ''
        else:
            exe = sys.executable
            w = os.path.join(os.path.dirname(exe), 'pythonw.exe')
            dich, ts = (w if os.path.exists(w) else exe), '"%s"' % os.path.abspath(__file__)
        q = lambda x: x.replace("'", "''")
        ps = ("$s=(New-Object -ComObject WScript.Shell).CreateShortcut('%s'); $s.TargetPath='%s'; $s.Arguments='%s'; "
              "$s.WorkingDirectory='%s'; $s.Save()" % (q(lnk), q(dich), q(ts), q(THU_MUC)))
        subprocess.run(['powershell', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', ps], timeout=20, creationflags=0x08000000)
    except Exception as e:
        ghi_nhat_ky('Không đặt được tự mở khi bật máy: %s' % e)


def mo_cua_so(trinh_duyet, url, ho_so, vung, toan_man_hinh, cho_giay, chay_thu):
    lenh = lenh_mo(trinh_duyet, url, ho_so, vung)
    ghi_nhat_ky('Mở: ' + ' '.join('"%s"' % x if ' ' in x else x for x in lenh))
    if chay_thu:
        return None
    truoc = cac_cua_so_trinh_duyet()
    co_tao = 0x00000008 | 0x00000200 if LA_WIN else 0  # DETACHED_PROCESS | CREATE_NEW_PROCESS_GROUP
    subprocess.Popen(lenh, close_fds=True, creationflags=co_tao)
    hwnd = cho_cua_so_moi(truoc, max(15, cho_giay * 3))
    if LA_WIN and not hwnd:
        ghi_nhat_ky('Không tìm thấy cửa sổ vừa mở (vẫn có thể đã mở). Bỏ qua bước đặt vị trí / F11.')
        return None
    if hwnd and vung:
        dat_vi_tri(hwnd, vung)
    if hwnd and toan_man_hinh:
        time.sleep(cho_giay)  # chờ trang tải xong
        if vung:
            dat_vi_tri(hwnd, vung)
        bam_f11(hwnd)
    return hwnd


def chay(tham_so):
    try:
        cfg = doc_cau_hinh()
    except Exception as e:
        thong_bao(str(e), loi=True); return 1

    ho_so = thu_muc_ho_so() if la_co(cfg['HO_SO_RIENG']) else None
    chay_thu = la_co(cfg['CHAY_THU'])

    dat_tu_mo(la_co(cfg['TU_MO_KHI_BAT_MAY']), chay_thu)

    loi_link = kiem_tra_link(cfg['LINK'])
    if loi_link:
        thong_bao(loi_link + '\n\nFile thiết lập: ' + FILE_CAU_HINH, loi=True); return 1

    trinh_duyet = tim_trinh_duyet(cfg['TRINH_DUYET'])
    if not trinh_duyet:
        thong_bao('Không tìm thấy Google Chrome hoặc Microsoft Edge trên máy.\nHãy cài Chrome tại https://www.google.com/chrome', loi=True); return 1
    ghi_nhat_ky('Trình duyệt: ' + trinh_duyet)

    if ho_so:
        os.makedirs(ho_so, exist_ok=True)
        if la_co(cfg['DONG_CUA_SO_CU']) and not chay_thu:
            dong_cua_so_cu(ho_so); time.sleep(1.5)

    ds = danh_sach_man_hinh()
    ghi_nhat_ky('Số màn hình: %d → %s' % (len(ds), ds))
    cho_giay = la_so(cfg['CHO_GIAY'], 4)
    vung_tn = chon_man_hinh(ds, la_so(cfg['SO_MAN_HINH_THU_NGAN'], 1)) or ds[0]

    mo_khach = la_co(cfg['MAN_HINH_KHACH'])
    vung_kh = None
    if mo_khach:
        vung_kh = chon_man_hinh(ds, la_so(cfg['SO_MAN_HINH_KHACH'], 2))
        if not vung_kh or vung_kh is vung_tn:
            if str(cfg['NEU_CHI_1_MAN_HINH']).upper() == 'VAN_MO':
                vung_kh = vung_tn
            else:
                mo_khach = False
                ghi_nhat_ky('Không thấy màn hình số %s cho khách → không mở màn hình khách (NEU_CHI_1_MAN_HINH = BO_QUA)' % cfg['SO_MAN_HINH_KHACH'])

    link, ma = tach_link(cfg['LINK'])
    ma_cfg = ma_may_chu(cfg['MAY_CHU'])
    if ma_cfg is None:
        thong_bao('MAY_CHU trong cau-hinh.txt không đúng.\nHãy dán link kết nối nhanh lấy trong app (⚙️ Cài đặt → 🔧 Thiết lập → 🔗 Kết nối → 📲 Kết nối máy khác nhanh → 📋 Chép link), hoặc để trống.\n\nFile thiết lập: ' + FILE_CAU_HINH, loi=True); return 1
    ma = ma_cfg or ma
    ghi_nhat_ky('Mã máy chủ: ' + (ma[:10] + '…' if ma else '(không có: mất dữ liệu trình duyệt thì phải dán lại link máy chủ)'))
    hwnd_tn = mo_cua_so(trinh_duyet, link_thu_ngan(link, ma), ho_so, vung_tn, la_co(cfg['TOAN_MAN_HINH_THU_NGAN']), cho_giay, chay_thu)
    if mo_khach:
        time.sleep(1)
        mo_cua_so(trinh_duyet, link_man_hinh_khach(link), ho_so, vung_kh, la_co(cfg['TOAN_MAN_HINH_KHACH']), cho_giay, chay_thu)
        if hwnd_tn:
            dua_len_truoc(hwnd_tn)  # trả con trỏ về thu ngân để máy quét gõ đúng chỗ

    if chay_thu:
        thong_bao('CHẠY THỬ (không mở gì):\n\n' + '\n\n'.join(NHAT_KY[-12:]))
    return 0


if __name__ == '__main__':
    try:
        sys.exit(chay(sys.argv))
    except Exception as e:  # không để người dùng thấy lỗi khó hiểu
        import traceback
        thong_bao('Có lỗi khi mở bán hàng:\n%s\n\n%s' % (e, traceback.format_exc()[-600:]), loi=True)
        sys.exit(1)
