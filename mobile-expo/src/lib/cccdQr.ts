export interface CccdQrData {
  cccd: string;
  oldCmnd: string;
  fullName: string;
  dateOfBirth: string;
  gender: string;
  permanentAddress: string;
  issueDate: string;
}

/**
 * Giai ma chuoi QR tren the CCCD gan chip Viet Nam 100% cuc bo tren thiet bi.
 * Dinh dang chuan: SoCCCD|SoCMND|HoVaTen|ddMMyyyy|GioiTinh|DiaChiThuongTru|NgayCap
 * Khong gui anh hay du lieu CCCD ra bat ky may chu ben ngoai nao.
 */
export function parseVietnameseCccdQr(raw: string): CccdQrData | null {
  if (!raw || !raw.includes('|')) return null;
  const parts = raw.trim().split('|').map((s) => s.trim());
  if (parts.length < 6) return null;

  const cccd = parts[0].replace(/\D/g, '');
  if (cccd.length !== 12) return null;

  return {
    cccd,
    oldCmnd: parts[1] || '',
    fullName: parts[2] || '',
    dateOfBirth: formatCccdDate(parts[3] || ''),
    gender: parts[4] || '',
    permanentAddress: parts[5] || '',
    issueDate: formatCccdDate(parts[6] || ''),
  };
}

function formatCccdDate(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 8) {
    return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)}`;
  }
  return raw;
}

export const SAMPLE_CCCD_QR_DEMO =
  '079095001234|025123456|Nguyễn Văn An|15081995|Nam|Số 18 Đường Lê Lợi, Khu phố 1, Xã Tân Phú|10052022';
