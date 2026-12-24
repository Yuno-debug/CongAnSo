import { COLORS } from '@/theme';

export function formatPriority(priority: string): { label: string; color: string; bg: string } {
  switch (priority) {
    case 'KHAN_CAP':
      return { label: 'Khẩn cấp', color: COLORS.accent, bg: COLORS.accentSoft };
    case 'TIN_RAC':
      return { label: 'Tin rác', color: COLORS.textLight, bg: '#EEF2F6' };
    default:
      return { label: 'Cần xử lý', color: COLORS.gold, bg: COLORS.goldSoft };
  }
}

export function formatStatus(status: string): { label: string; color: string; bg: string; step: number } {
  switch (status) {
    case 'DANG_XAC_MINH':
      return { label: 'Đang xác minh', color: COLORS.gold, bg: COLORS.goldSoft, step: 2 };
    case 'DA_XU_LY':
      return { label: 'Đã xử lý', color: COLORS.success, bg: COLORS.successSoft, step: 3 };
    case 'DA_LOC_RAC':
      return { label: 'Đã lọc rác', color: COLORS.textLight, bg: '#EEF2F6', step: 0 };
    default:
      return { label: 'Mới tiếp nhận', color: COLORS.primary, bg: COLORS.primarySoft, step: 1 };
  }
}

export function formatCategory(category: string): string {
  switch (category) {
    case 'AN_NINH_TRAT_TU':
      return 'An ninh trật tự';
    case 'CU_TRU':
      return 'Quản lý cư trú';
    case 'LUA_DAO':
      return 'Lừa đảo & Trộm cắp';
    default:
      return 'Phản ánh khác';
  }
}

export function formatFieldLogType(type: string): string {
  switch (type) {
    case 'TUAN_TRA':
      return 'Tuần tra địa bàn';
    case 'NHAC_LICH':
      return 'Nhắc lịch công tác';
    default:
      return 'Kiểm tra cư trú';
  }
}

export function formatAuditAction(action: string): { label: string; color: string; bg: string } {
  switch (action) {
    case 'LOGIN_SUCCESS':
      return { label: 'Đăng nhập thành công', color: COLORS.success, bg: COLORS.successSoft };
    case 'LOGIN_FAILED':
    case 'LOGIN_2FA_FAILED':
      return { label: 'Đăng nhập thất bại', color: COLORS.accent, bg: COLORS.accentSoft };
    case 'ACCESS_DENIED':
      return { label: 'Chặn xem trái khu vực', color: COLORS.accent, bg: COLORS.accentSoft };
    case 'UNMASK_PII':
      return { label: 'Mở xem thông tin liên hệ', color: COLORS.gold, bg: COLORS.goldSoft };
    case 'GENERATE_DOCX':
      return { label: 'Xuất biên bản Word', color: COLORS.primary, bg: COLORS.primarySoft };
    case 'EXTRACT_FORM_AI':
      return { label: 'Phân tích biên bản AI', color: COLORS.primary, bg: COLORS.primarySoft };
    case 'ASK_LEGAL_AI':
      return { label: 'Tra cứu luật nghiệp vụ', color: COLORS.primary, bg: COLORS.primarySoft };
    case 'UPDATE_REPORT_STATUS':
      return { label: 'Cập nhật xử lý tin báo', color: COLORS.success, bg: COLORS.successSoft };
    case 'CREATE_FIELD_LOG':
      return { label: 'Ghi nhận hiện trường', color: COLORS.primary, bg: COLORS.primarySoft };
    default:
      return { label: 'Xem chi tiết hồ sơ', color: COLORS.textMuted, bg: '#EEF2F6' };
  }
}

export function formatTimeVi(iso?: string | null): string {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mi = String(d.getMinutes()).padStart(2, '0');
    return `${hh}:${mi} · ${dd}/${mm}/${d.getFullYear()}`;
  } catch {
    return '';
  }
}
