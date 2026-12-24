import { Platform } from 'react-native';

/**
 * Dia chi Java Spring Boot Backend:
 * - Tren Web/Browser may tinh: mac dinh http://localhost:8080
 * - Khi deploy VPS hoac Cloudflare Tunnel: dat bien EXPO_PUBLIC_API_URL=https://api.conganxaso.vn
 * - Khi test tren dien thoai cung Wi-Fi: dat EXPO_PUBLIC_API_URL=http://<IP-MAY-TINH>:8080
 */
const DEFAULT_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  (Platform.OS === 'android' ? 'http://10.0.2.2:8080' : 'http://localhost:8080');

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
  priority: 'KHAN_CAP' | 'CAN_XU_LY' | 'TIN_RAC';
  status: 'MOI_TIEP_NHAN' | 'DANG_XAC_MINH' | 'DA_XU_LY' | 'DA_LOC_RAC';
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
  location: string;
  summary: string;
  legalBasis: string;
  expectedPenalty: string;
  maskedPromptSentToAi: string;
  piiMaskingProof: string;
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
  getAreas: () => request<AreaItem[]>('/api/public/areas'),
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
};
