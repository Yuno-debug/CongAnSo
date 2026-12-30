import { Platform } from 'react-native';

/**
 * Dia chi Java Spring Boot Backend:
 * - Tren Web/Browser may tinh: mac dinh http://localhost:8080
 * - Khi deploy VPS hoac Cloudflare Tunnel: dat bien EXPO_PUBLIC_API_URL=https://api.conganxaso.vn
 * - Khi test tren dien thoai cung Wi-Fi: dat EXPO_PUBLIC_API_URL=http://<IP-MAY-TINH>:8080
 */
function detectDefaultBaseUrl(): string {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location?.hostname) {
    const { hostname: host, protocol: proto, port } = window.location;
    // Khi chay qua HTTPS (Cloudflare Tunnel / VPS / Render) hoac serve-pwa.mjs (port 3000),
    // goi cung nguon /api/... de tranh loi Mixed Content & CORS tren iPhone Safari
    if (proto === 'https:' || port === '3000') {
      return '';
    }
    if (host !== 'localhost' && host !== '127.0.0.1') {
      return `${proto}//${host}:8080`;
    }
    return 'http://localhost:8080';
  }
  if (Platform.OS === 'android' || Platform.OS === 'ios') {
    return 'https://donca-kcn-bacdongphu.onrender.com';
  }
  return 'http://localhost:8080';
}

const B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function bytesToBase64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const triple = (b0 << 16) | (b1 << 8) | b2;
    out += B64_CHARS[(triple >> 18) & 0x3f];
    out += B64_CHARS[(triple >> 12) & 0x3f];
    out += i + 1 < bytes.length ? B64_CHARS[(triple >> 6) & 0x3f] : '=';
    out += i + 2 < bytes.length ? B64_CHARS[triple & 0x3f] : '=';
  }
  return out;
}

const DEFAULT_BASE_URL = detectDefaultBaseUrl();

let runtimeBaseUrl = DEFAULT_BASE_URL;

export function getApiBaseUrl(): string {
  return runtimeBaseUrl;
}

export function setApiBaseUrl(url: string): void {
  runtimeBaseUrl = url.replace(/\/+$/, '');
}

async function request<T>(
  path: string,
  options: { method?: string; body?: unknown; token?: string | null } = {}
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const res = await fetch(`${runtimeBaseUrl}${path}`, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Lỗi máy chủ (${res.status})`);
  }
  return data as T;
}

export interface AreaItem {
  id: number;
  code: string;
  name: string;
  centerLat: number;
  centerLng: number;
}

export interface RagAnswer {
  answer: string;
  checklist: string[];
  citations: { documentName: string; articleRef: string }[];
  feeInfo: string | null;
  processingTime: string | null;
  piiMaskingProof: string;
  aiModel: string;
  disclaimer: string | null;
}

export interface OfficerProfile {
  id: number;
  username: string;
  fullName: string;
  rankTitle: string;
  role: 'CHI_HUY' | 'CSKV' | 'TIEP_DAN';
  areaId: number | null;
  areaName: string;
}

export interface ReportItem {
  id: number;
  trackingCode: string;
  category: string;
  title: string;
  description: string;
  anonymous: boolean;
  reporterName: string;
  reporterPhone: string;
  areaId: number;
  areaName: string;
  latitude: number;
  longitude: number;
  locationAddress?: string | null;
  geoStatus?: 'TRONG_DIA_BAN' | 'NGOAI_DIA_BAN' | 'CHUA_CO_GPS';
  distanceKm?: number | null;
  trustScore?: number;
  trustReason?: string | null;
  hasPhoto?: boolean;
  priority: 'KHAN_CAP' | 'CAN_XU_LY' | 'TIN_RAC';
  status: 'MOI_TIEP_NHAN' | 'DANG_XAC_MINH' | 'DA_XU_LY' | 'DA_LOC_RAC' | 'TIN_GIA_PHA_HOAI';
  aiSummary: string;
  aiSuggestedAction: string;
  officerNote: string | null;
  createdAt: string;
}

export interface ExtractedFormDraft {
  formTitle: string;
  citizenName: string;
  citizenCccd: string;
  citizenPhone: string;
  dateOfBirth?: string;
  gender?: string;
  permanentAddress?: string;
  location: string;
  reason?: string;
  summary: string;
  legalBasis: string;
  expectedPenalty: string;
  citizenStatement?: string;
  maskedPromptSentToAi: string;
  piiMaskingProof: string;
}

export interface BlockedIpItem {
  id: number;
  ipAddress: string;
  reason: string;
  blockedBy: string;
  blockedAt: string;
}

export interface EnterpriseItem {
  id: number;
  zoneCode: string;
  zoneName: string;
  name: string;
  industry: string;
  nationality: string;
  fdi: boolean;
  lotLocation: string;
  leasedAreaSqm: number | null;
  status: 'DANG_HOAT_DONG' | 'DANG_XAY_DUNG' | 'CHUA_XAY_DUNG' | 'TAM_NGUNG';
  hasContact: boolean;
  contactInfo: string;
  note: string | null;
}

export interface EnterpriseListResponse {
  stats: {
    total: number;
    khuA: number;
    khuB: number;
    fdi: number;
    active: number;
  };
  items: EnterpriseItem[];
}

export interface HotspotItem {
  areaId: number;
  code: string;
  name: string;
  lat: number;
  lng: number;
  totalReports: number;
  urgentReports: number;
  openReports: number;
  riskLevel: 'CAO' | 'TRUNG_BINH' | 'AN_TOAN';
}

export interface FieldLogItem {
  id: number;
  officerName: string;
  areaId: number;
  areaName: string;
  logType: string;
  title: string;
  note: string;
  reminderDate: string | null;
  createdAt: string;
}

export interface AuditLogItem {
  id: number;
  actorUsername: string;
  actorRole: string;
  action: string;
  targetRef: string;
  detail: string;
  ipAddress: string;
  createdAt: string;
}

export const api = {
  getHealthInfo: () =>
    request<{
      provinceName: string;
      unitName: string;
      unitAddress: string;
      hotline: string;
      aiModel: string;
    }>('/api/public/health-info'),
  getAreas: () => request<AreaItem[]>('/api/public/areas'),
  findNearestArea: (lat: number, lng: number) =>
    request<{
      area: AreaItem;
      areaDistanceKm: number;
      geoStatus: string;
      communeDistanceKm: number | null;
    }>(`/api/public/areas/nearest?lat=${lat}&lng=${lng}`),
  getPublicQuickQuestions: () => request<string[]>('/api/public/quick-questions'),
  askCitizenAi: (question: string) =>
    request<RagAnswer>('/api/public/assistant/ask', { method: 'POST', body: { question } }),
  submitReport: (body: Record<string, unknown>) =>
    request<{ trackingCode: string; priority: string; message: string; aiSummary: string; exifStripped?: boolean }>(
      '/api/public/reports',
      { method: 'POST', body }
    ),
  submitReportWithPhoto: async (
    fields: Record<string, string | number | boolean | null | undefined>,
    photo: { uri: string; name: string; mimeType: string; file?: File }
  ) => {
    const form = new FormData();
    Object.entries(fields).forEach(([k, v]) => {
      if (v !== null && v !== undefined && v !== '') {
        form.append(k, String(v));
      }
    });
    if (Platform.OS === 'web' && photo.file) {
      form.append('photo', photo.file, photo.name);
    } else if (Platform.OS === 'web') {
      const resp = await fetch(photo.uri);
      const blob = await resp.blob();
      form.append('photo', blob, photo.name);
    } else {
      form.append('photo', {
        uri: photo.uri,
        name: photo.name,
        type: photo.mimeType || 'image/jpeg',
      } as unknown as Blob);
    }

    const res = await fetch(`${runtimeBaseUrl}/api/public/reports/with-photo`, {
      method: 'POST',
      body: form,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Lỗi máy chủ (${res.status})`);
    }
    return data as {
      trackingCode: string;
      priority: string;
      message: string;
      aiSummary: string;
      exifStripped?: boolean;
    };
  },
  trackReport: (code: string) =>
    request<{
      trackingCode: string;
      category: string;
      title: string;
      areaName: string;
      priority: string;
      status: string;
      officerNote: string;
      createdAt: string;
    }>(`/api/public/reports/track/${encodeURIComponent(code)}`),

  login: (username: string, password: string, otp: string) =>
    request<{ token: string; user: OfficerProfile }>('/api/auth/login', {
      method: 'POST',
      body: { username, password, otp },
    }),

  getOfficerQuickQuestions: (token: string) =>
    request<string[]>('/api/officer/quick-questions', { token }),
  getEnterprises: (
    params: { zone?: string; fdiOnly?: boolean; q?: string },
    token: string
  ) => {
    const qs = new URLSearchParams();
    if (params.zone && params.zone !== 'ALL') qs.set('zone', params.zone);
    if (params.fdiOnly) qs.set('fdiOnly', 'true');
    if (params.q && params.q.trim()) qs.set('q', params.q.trim());
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<EnterpriseListResponse>(`/api/officer/enterprises${suffix}`, { token });
  },
  getEnterpriseDetail: (id: number, unmask: boolean, token: string) =>
    request<EnterpriseItem>(`/api/officer/enterprises/${id}?unmask=${unmask}`, { token }),
  askOfficerAi: (question: string, token: string) =>
    request<RagAnswer>('/api/officer/assistant/ask', {
      method: 'POST',
      body: { question },
      token,
    }),
  extractForm: (narrative: string, formType: string, token: string) =>
    request<ExtractedFormDraft>('/api/officer/forms/extract', {
      method: 'POST',
      body: { narrative, formType },
      token,
    }),
  getOfficerReports: (token: string) => request<ReportItem[]>('/api/officer/reports', { token }),
  getReportDetail: (id: number, unmask: boolean, token: string) =>
    request<ReportItem>(`/api/officer/reports/${id}?unmask=${unmask}`, { token }),
  updateReportStatus: (id: number, status: string, officerNote: string, token: string) =>
    request<ReportItem>(`/api/officer/reports/${id}/status`, {
      method: 'PATCH',
      body: { status, officerNote },
      token,
    }),
  getHotspots: (token: string) => request<HotspotItem[]>('/api/officer/hotspots', { token }),
  getFieldLogs: (token: string) => request<FieldLogItem[]>('/api/officer/field-logs', { token }),
  createFieldLog: (body: Record<string, unknown>, token: string) =>
    request<FieldLogItem>('/api/officer/field-logs', { method: 'POST', body, token }),
  getAuditLogs: (token: string) => request<AuditLogItem[]>('/api/commander/audit-logs', { token }),
  flagFalseReport: (id: number, blockSourceIp: boolean, reason: string, token: string) =>
    request<{ trackingCode: string; status: string; ipBlocked: boolean; message: string }>(
      `/api/commander/reports/${id}/flag-false`,
      { method: 'POST', body: { blockSourceIp, reason }, token }
    ),
  getBlockedIps: (token: string) => request<BlockedIpItem[]>('/api/commander/blocked-ips', { token }),
  unblockIp: (id: number, token: string) =>
    request<{ message: string }>(`/api/commander/blocked-ips/${id}`, { method: 'DELETE', token }),
  importEnterprisesExcel: async (file: File, token: string) => {
    const form = new FormData();
    form.append('file', file, file.name);
    const res = await fetch(`${runtimeBaseUrl}/api/commander/enterprises/import-excel`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Lỗi nạp tệp Excel (${res.status})`);
    }
    return data as { imported: number; message: string };
  },
  fetchReportPhotoDataUrl: async (id: number, token: string): Promise<string | null> => {
    const res = await fetch(`${runtimeBaseUrl}/api/officer/reports/${id}/photo`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const buffer = await res.arrayBuffer();
    return `data:image/jpeg;base64,${bytesToBase64(new Uint8Array(buffer))}`;
  },
};
