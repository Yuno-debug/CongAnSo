import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/context/AuthContext';
import {
  api,
  AuditLogItem,
  BlockedIpItem,
  EnterpriseItem,
  EnterpriseListResponse,
  ExtractedFormDraft,
  FieldLogItem,
  getApiBaseUrl,
  HotspotItem,
  RagAnswer,
  ReportItem,
} from '@/lib/api';
import { CccdQrData } from '@/lib/cccdQr';
import { downloadAndOpenDocx } from '@/lib/download';
import { detectSmartLocation } from '@/lib/geo';
import {
  formatAuditAction,
  formatCategory,
  formatEnterpriseStatus,
  formatFieldLogType,
  formatGeoStatus,
  formatPriority,
  formatStatus,
  formatTimeVi,
  formatTrustScore,
} from '@/lib/labels';
import { CccdQrModal } from '@/components/CccdQrModal';
import { HotspotMap } from '@/components/HotspotMap';
import { COLORS, SHADOW } from '@/theme';

type TabKey = 'reports' | 'enterprises' | 'legal' | 'forms' | 'field';
type ReportFilter = 'ALL' | 'KHAN_CAP' | 'OPEN' | 'SUSPECT';
type FieldSubTab = 'map' | 'logs' | 'security';

interface ReasonPreset {
  label: string;
  legalBasis: string;
  penalty: string;
}

const REASON_PRESETS: Record<'VPHC' | 'TO_GIAC' | 'KIEM_TRA_CU_TRU', ReasonPreset[]> = {
  VPHC: [
    {
      label: 'Không khai báo tạm trú người nước ngoài (TT 87/2026)',
      legalBasis: 'Điều 33 Luật 47/2014 (sửa đổi 2019, 2023), Thông tư 87/2026/TT-BCA và Điều 18 Nghị định 144/2021/NĐ-CP.',
      penalty: 'Phạt tiền từ 3.000.000đ đến 5.000.000đ đối với cá nhân (gấp 2 lần với tổ chức); yêu cầu khai báo tạm trú ngay.',
    },
    {
      label: 'Vi phạm quy định lao động nước ngoài (NĐ 393/2026)',
      legalBasis: 'Mục 3 Chương XI (Điều 151 - 157) Bộ luật Lao động 2019 và Nghị định 393/2026/NĐ-CP.',
      penalty: 'Lập biên bản kiểm tra việc sử dụng lao động nước ngoài và giấy phép lao động, phối hợp xử lý theo thẩm quyền.',
    },
    {
      label: 'Không đăng ký tạm trú quá 30 ngày',
      legalBasis: 'Điểm a Khoản 1 Điều 9 Nghị định 144/2021/NĐ-CP về quản lý cư trú.',
      penalty: 'Phạt tiền từ 500.000đ đến 1.000.000đ đối với cá nhân; yêu cầu đăng ký tạm trú theo quy định.',
    },
    {
      label: 'Không thực hiện thông báo lưu trú',
      legalBasis: 'Điểm b Khoản 1 Điều 9 Nghị định 144/2021/NĐ-CP và Điều 30 Luật Cư trú 2020.',
      penalty: 'Phạt tiền từ 500.000đ đến 1.000.000đ (gấp 2 lần với tổ chức).',
    },
    {
      label: 'Gây rối trật tự công cộng / ẩu đả',
      legalBasis: 'Khoản 2 Điều 7 Nghị định 144/2021/NĐ-CP về trật tự công cộng.',
      penalty: 'Phạt tiền từ 1.000.000đ đến 2.000.000đ; lập hồ sơ xác minh ban đầu.',
    },
    {
      label: 'Báo thông tin giả đến cơ quan Công an',
      legalBasis: 'Điểm c Khoản 3 Điều 7 Nghị định 144/2021/NĐ-CP.',
      penalty: 'Phạt tiền từ 2.000.000đ đến 3.000.000đ đối với hành vi báo thông tin giả, không đúng sự thật.',
    },
  ],
  TO_GIAC: [
    {
      label: 'Tố giác hành vi lừa đảo chiếm đoạt tài sản',
      legalBasis: 'Điều 145, Điều 146 Bộ luật Tố tụng hình sự 2015 và TTLT 01/2017.',
      penalty: 'Tiếp nhận, thu giữ chứng cứ/sao kê ban đầu và chuyển Cơ quan CSĐT trong 24 giờ.',
    },
    {
      label: 'Tố giác hành vi trộm cắp tài sản',
      legalBasis: 'Điều 145, Điều 146 Bộ luật Tố tụng hình sự 2015 và TTLT 01/2017.',
      penalty: 'Bảo vệ hiện trường, trích xuất camera và chuyển Cơ quan CSĐT có thẩm quyền.',
    },
  ],
  KIEM_TRA_CU_TRU: [
    {
      label: 'Kiểm tra cư trú định kỳ cơ sở nhà trọ',
      legalBasis: 'Điều 26 Thông tư 55/2021/TT-BCA (sửa đổi bởi Thông tư 66/2023/TT-BCA).',
      penalty: 'Đối chiếu nhân hộ khẩu thực tế, cập nhật dữ liệu dân cư đúng – đủ – sạch – sống.',
    },
    {
      label: 'Kiểm tra cư trú đột xuất theo tin báo nhân dân',
      legalBasis: 'Luật Cư trú 2020 và Thông tư 66/2023/TT-BCA.',
      penalty: 'Xác minh đối tượng lưu trú, nhắc nhở hoặc lập biên bản VPHC nếu có vi phạm.',
    },
  ],
};

export default function OfficerDashboardScreen() {
  const router = useRouter();
  const { user, token, loading: authLoading, logout } = useAuth();
  const [tab, setTab] = useState<TabKey>('reports');
  const [reportFilter, setReportFilter] = useState<ReportFilter>('ALL');
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [hotspots, setHotspots] = useState<HotspotItem[]>([]);
  const [fieldLogs, setFieldLogs] = useState<FieldLogItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [blockedIps, setBlockedIps] = useState<BlockedIpItem[]>([]);
  const [enterpriseData, setEnterpriseData] = useState<EnterpriseListResponse | null>(null);
  const [enterpriseSearch, setEnterpriseSearch] = useState('');
  const [enterpriseZone, setEnterpriseZone] = useState<'ALL' | 'KHU_A_TMDV' | 'KHU_A_SX' | 'KHU_B'>('ALL');
  const [enterpriseFdiOnly, setEnterpriseFdiOnly] = useState(false);
  const [unmaskedContacts, setUnmaskedContacts] = useState<Record<number, string>>({});
  const [selectedReport, setSelectedReport] = useState<ReportItem | null>(null);
  const [reportPhotoUrl, setReportPhotoUrl] = useState<string | null>(null);
  const [officerNoteInput, setOfficerNoteInput] = useState('');
  const [liveAlert, setLiveAlert] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Tab Tra cuu luat
  const [legalQuery, setLegalQuery] = useState('');
  const [legalAnswer, setLegalAnswer] = useState<RagAnswer | null>(null);
  const [legalLoading, setLegalLoading] = useState(false);

  // Tab Tao Bien ban Word + Quet QR CCCD cuc bo
  const [formType, setFormType] = useState<'VPHC' | 'TO_GIAC' | 'KIEM_TRA_CU_TRU'>('VPHC');
  const [selectedReason, setSelectedReason] = useState('');
  const [narrative, setNarrative] = useState('');
  const [scannedCccd, setScannedCccd] = useState<CccdQrData | null>(null);
  const [draft, setDraft] = useState<ExtractedFormDraft | null>(null);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [qrTarget, setQrTarget] = useState<'form' | 'field' | null>(null);

  // Tab Dia ban chia 3 muc con sach se: Ban do | So cong tac | Bao mat (Truong Don)
  const [fieldSubTab, setFieldSubTab] = useState<FieldSubTab>('map');
  const [logType, setLogType] = useState<'KIEM_TRA_CU_TRU' | 'TUAN_TRA' | 'NHAC_LICH'>('KIEM_TRA_CU_TRU');
  const [logAreaId, setLogAreaId] = useState<number | null>(null);
  const [logTitle, setLogTitle] = useState('');
  const [logNote, setLogNote] = useState('');
  const [logCoords, setLogCoords] = useState<{ lat: number; lng: number; address?: string } | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!token) {
      router.replace('/officer/login');
      return;
    }
    loadDashboardData();

    let es: EventSource | null = null;
    let pollTimer: ReturnType<typeof setInterval> | null = null;

    if (Platform.OS === 'web' && typeof EventSource !== 'undefined') {
      try {
        es = new EventSource(
          `${getApiBaseUrl()}/api/officer/alerts/stream?token=${encodeURIComponent(token)}`
        );
        es.addEventListener('report-alert', (ev) => {
          try {
            const payload = JSON.parse((ev as MessageEvent).data);
            setLiveAlert(`Tin báo mới · ${payload.areaName}: ${payload.title}`);
            loadDashboardData();
          } catch {}
        });
      } catch {}
    } else {
      pollTimer = setInterval(loadDashboardData, 15000);
    }

    return () => {
      if (es) es.close();
      if (pollTimer) clearInterval(pollTimer);
    };
  }, [token, authLoading]);

  const loadDashboardData = async () => {
    if (!token) return;
    try {
      const [repList, hsList, logs, entData] = await Promise.all([
        api.getOfficerReports(token),
        api.getHotspots(token),
        api.getFieldLogs(token),
        api.getEnterprises({}, token),
      ]);
      setReports(repList);
      setHotspots(hsList);
      setFieldLogs(logs);
      setEnterpriseData(entData);
      if (user?.role === 'CHI_HUY') {
        const [audits, ips] = await Promise.all([
          api.getAuditLogs(token),
          api.getBlockedIps(token),
        ]);
        setAuditLogs(audits);
        setBlockedIps(ips);
      }
    } catch (e: unknown) {
      setStatusMsg(e instanceof Error ? e.message : 'Lỗi tải dữ liệu.');
    }
  };

  const handleViewReport = async (id: number, unmask = false) => {
    if (!token) return;
    try {
      setReportPhotoUrl(null);
      const detail = await api.getReportDetail(id, unmask, token);
      setSelectedReport(detail);
      setOfficerNoteInput(detail.officerNote || '');
      if (detail.hasPhoto) {
        api.fetchReportPhotoDataUrl(id, token).then(setReportPhotoUrl).catch(() => {});
      }
      if (user?.role === 'CHI_HUY') {
        api.getAuditLogs(token).then(setAuditLogs).catch(() => {});
      }
    } catch (e: unknown) {
      setStatusMsg(e instanceof Error ? e.message : 'Không thể xem chi tiết tin báo.');
    }
  };

  const handleUpdateStatus = async (id: number, nextStatus: 'DANG_XAC_MINH' | 'DA_XU_LY') => {
    if (!token) return;
    const note =
      officerNoteInput.trim() ||
      (nextStatus === 'DA_XU_LY'
        ? 'Đã xác minh và hoàn tất xử lý tại địa bàn.'
        : 'Cán bộ phụ trách đã tiếp nhận và đang tiến hành xác minh.');
    await api.updateReportStatus(id, nextStatus, note, token);
    setSelectedReport(null);
    setStatusMsg(
      nextStatus === 'DA_XU_LY'
        ? 'Đã chuyển trạng thái tin báo sang Đã xử lý.'
        : 'Đã chuyển trạng thái tin báo sang Đang xác minh.'
    );
    loadDashboardData();
  };

  const handleFlagFalse = async (id: number) => {
    if (!token) return;
    try {
      const res = await api.flagFalseReport(
        id,
        true,
        officerNoteInput.trim() ||
          'Xác minh là tin báo giả / cố ý phá hoại theo Khoản 3 Điều 7 Nghị định 144/2021/NĐ-CP',
        token
      );
      setSelectedReport(null);
      setStatusMsg(res.message);
      loadDashboardData();
    } catch (e: unknown) {
      setStatusMsg(e instanceof Error ? e.message : 'Không thể đánh dấu tin giả.');
    }
  };

  const handleUnblockIp = async (id: number) => {
    if (!token) return;
    const res = await api.unblockIp(id, token);
    setStatusMsg(res.message);
    loadDashboardData();
  };

  const handleUnmaskEnterpriseContact = async (ent: EnterpriseItem) => {
    if (!token) return;
    try {
      const detail = await api.getEnterpriseDetail(ent.id, true, token);
      setUnmaskedContacts((prev) => ({ ...prev, [ent.id]: detail.contactInfo }));
      if (user?.role === 'CHI_HUY') {
        api.getAuditLogs(token).then(setAuditLogs).catch(() => {});
      }
    } catch (e: unknown) {
      setStatusMsg(e instanceof Error ? e.message : 'Không thể giải mã thông tin liên hệ.');
    }
  };

  const [enterpriseUploading, setEnterpriseUploading] = useState(false);

  const handleImportEnterpriseExcel = () => {
    if (!token || Platform.OS !== 'web' || typeof document === 'undefined') return;
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.xls,.xlsx,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      setEnterpriseUploading(true);
      setStatusMsg(null);
      try {
        const res = await api.importEnterprisesExcel(file, token);
        setStatusMsg(res.message);
        const refreshed = await api.getEnterprises(
          { zone: enterpriseZone, fdiOnly: enterpriseFdiOnly, q: enterpriseSearch },
          token
        );
        setEnterpriseData(refreshed);
        api.getAuditLogs(token).then(setAuditLogs).catch(() => {});
      } catch (e: unknown) {
        setStatusMsg(e instanceof Error ? e.message : 'Không thể nạp tệp Excel doanh nghiệp.');
      } finally {
        setEnterpriseUploading(false);
      }
    };
    input.click();
  };

  const handleInspectEnterprise = (ent: EnterpriseItem) => {
    setLogType('KIEM_TRA_CU_TRU');
    const matchedArea = hotspots.find((h) =>
      ent.zoneCode === 'KHU_B' ? h.code === 'KHU_B' : h.code === 'KHU_A'
    );
    if (matchedArea) setLogAreaId(matchedArea.areaId);
    setLogTitle(`Kiểm tra DN: ${ent.name}`);
    setLogNote(
      `Địa điểm: ${ent.lotLocation} (${ent.zoneName}). Quốc tịch đầu tư: ${ent.nationality}. Kiểm tra khai báo tạm trú người nước ngoài (TT 87/2026) và ANTT.`
    );
    setFieldSubTab('logs');
    setTab('field');
    setStatusMsg(`Đã mở sẵn phiếu kiểm tra cho ${ent.name}.`);
  };

  const handleAskLegal = async (preset?: string) => {
    if (!token) return;
    const q = (preset ?? legalQuery).trim();
    if (!q) return;
    setLegalQuery(q);
    setLegalLoading(true);
    try {
      const res = await api.askOfficerAi(q, token);
      setLegalAnswer(res);
    } finally {
      setLegalLoading(false);
    }
  };

  const buildSyncedNarrative = (currentText: string, reasonText: string, cccd: CccdQrData | null) => {
    const cleanReason = reasonText.trim();
    if (cccd) {
      const base = `Lập biên bản đối với công dân ${cccd.fullName}, sinh ngày ${cccd.dateOfBirth} (${cccd.gender}), CCCD ${cccd.cccd}, thường trú tại ${cccd.permanentAddress}.`;
      return cleanReason ? `${base} Lý do xử lý: ${cleanReason}.` : base;
    }
    const trimmed = currentText.trim();
    if (!cleanReason) {
      return trimmed.replace(/\s*Lý do xử lý:\s*[^.]*\.?/i, '').trim();
    }
    if (!trimmed) {
      return `Lý do xử lý: ${cleanReason}.`;
    }
    if (/Lý do xử lý:/i.test(trimmed)) {
      return trimmed.replace(/Lý do xử lý:\s*[^.]*\.?/i, `Lý do xử lý: ${cleanReason}.`);
    }
    return `${trimmed.replace(/\.$/, '')}. Lý do xử lý: ${cleanReason}.`;
  };

  const handleExtractDraft = async () => {
    if (!token) return;
    setFormError(null);
    const textToAnalyze = narrative.trim() || (selectedReason.trim() ? `Lý do xử lý: ${selectedReason.trim()}.` : '');
    if (!textToAnalyze) {
      setFormError('Vui lòng quét QR CCCD, chọn lý do xử lý hoặc nhập diễn biến vụ việc.');
      return;
    }
    setFormLoading(true);
    setStatusMsg(null);
    try {
      const res = await api.extractForm(textToAnalyze, formType, token);
      const nextDraft: ExtractedFormDraft = {
        ...res,
        citizenName: scannedCccd?.fullName || res.citizenName || '',
        citizenCccd: scannedCccd?.cccd || res.citizenCccd || '',
        dateOfBirth: scannedCccd?.dateOfBirth || res.dateOfBirth,
        gender: scannedCccd?.gender || res.gender,
        permanentAddress: scannedCccd?.permanentAddress || res.permanentAddress,
        reason: selectedReason.trim() || res.reason || '',
        summary: narrative.trim() || res.summary,
        citizenStatement:
          res.citizenStatement || 'Tôi công nhận nội dung biên bản đúng sự thật và cam kết chấp hành.',
      };
      setDraft(nextDraft);
      if (!nextDraft.citizenName.trim() || !/^\d{12}$/.test(nextDraft.citizenCccd.trim())) {
        setFormError(
          'Chưa có thông tin công dân. Vui lòng Quét QR CCCD hoặc nhập đầy đủ Họ tên và Số CCCD (12 chữ số) trước khi xuất biên bản.'
        );
      }
    } catch (e: unknown) {
      setFormError(e instanceof Error ? e.message : 'Lỗi phân tích nội dung.');
    } finally {
      setFormLoading(false);
    }
  };

  const handleSelectReasonPreset = (preset: ReasonPreset) => {
    setSelectedReason(preset.label);
    const updatedNarrative = buildSyncedNarrative(narrative, preset.label, scannedCccd);
    setNarrative(updatedNarrative);
    setDraft((prev) =>
      prev
        ? {
            ...prev,
            reason: preset.label,
            summary: updatedNarrative,
            legalBasis: preset.legalBasis,
            expectedPenalty: preset.penalty,
          }
        : prev
    );
  };

  const handleReasonTextChange = (text: string) => {
    setSelectedReason(text);
    const updatedNarrative = buildSyncedNarrative(narrative, text, scannedCccd);
    setNarrative(updatedNarrative);
    setDraft((prev) =>
      prev
        ? {
            ...prev,
            reason: text,
            summary: updatedNarrative,
          }
        : prev
    );
  };

  const handleCccdQrParsed = (data: CccdQrData) => {
    if (qrTarget === 'field') {
      const line = `Công dân: ${data.fullName} · SN: ${data.dateOfBirth} · CCCD: ${data.cccd} · Thường trú: ${data.permanentAddress}`;
      setLogTitle((prev) => prev.trim() || `Kiểm tra cư trú - ${data.fullName}`);
      setLogNote((prev) => (prev.trim() ? `${prev.trim()}\n${line}` : line));
      setStatusMsg(`Đã quét QR CCCD và tự điền thông tin công dân ${data.fullName} vào sổ hiện trường.`);
      return;
    }

    setScannedCccd(data);
    const activePreset =
      REASON_PRESETS[formType].find((p) => p.label === selectedReason) || REASON_PRESETS[formType][0];
    const reasonText = selectedReason.trim();
    const autoNarrative = buildSyncedNarrative('', reasonText, data);
    setNarrative(autoNarrative);
    setDraft((prev) => ({
      formTitle:
        prev?.formTitle ||
        (formType === 'TO_GIAC'
          ? 'BIÊN BẢN TIẾP NHẬN NGUỒN TIN VỀ TỘI PHẠM'
          : formType === 'KIEM_TRA_CU_TRU'
            ? 'BIÊN BẢN KIỂM TRA CƯ TRÚ'
            : 'BIÊN BẢN VI PHẠM HÀNH CHÍNH'),
      citizenName: data.fullName,
      citizenCccd: data.cccd,
      citizenPhone: prev?.citizenPhone || '',
      dateOfBirth: data.dateOfBirth,
      gender: data.gender,
      permanentAddress: data.permanentAddress,
      location: prev?.location || data.permanentAddress,
      reason: reasonText,
      summary: autoNarrative,
      legalBasis: reasonText ? activePreset.legalBasis : prev?.legalBasis || '',
      expectedPenalty: reasonText ? activePreset.penalty : prev?.expectedPenalty || '',
      citizenStatement:
        prev?.citizenStatement || 'Tôi công nhận nội dung biên bản đúng sự thật và cam kết chấp hành.',
      maskedPromptSentToAi: prev?.maskedPromptSentToAi || '',
      piiMaskingProof:
        'Đã quét QR CCCD trực tiếp trên thiết bị (0 byte ảnh hay dữ liệu thẻ gửi lên mạng).',
    }));
    setStatusMsg(`Đã quét QR CCCD của công dân ${data.fullName}. Chọn Lý do xử lý để tự cập nhật biên bản.`);
  };

  const handleDownloadDocx = async () => {
    if (!token || !draft) return;
    setFormError(null);

    const name = (draft.citizenName || '').trim();
    const cccd = (draft.citizenCccd || '').trim();
    const reason = (draft.reason || '').trim();
    const loc = (draft.location || '').trim();

    if (!name || name.includes('[')) {
      setFormError('Thiếu Họ và tên người liên quan. Vui lòng Quét QR CCCD hoặc nhập đầy đủ họ tên.');
      return;
    }
    if (!/^\d{12}$/.test(cccd)) {
      setFormError('Số CCCD chưa hợp lệ (bắt buộc đúng 12 chữ số). Vui lòng Quét QR CCCD hoặc nhập lại.');
      return;
    }
    if (!reason) {
      setFormError('Vui lòng chọn hoặc nhập Lý do xử lý / Hành vi vi phạm.');
      return;
    }
    if (!loc) {
      setFormError('Vui lòng nhập Địa điểm lập biên bản.');
      return;
    }

    setFormLoading(true);
    try {
      await downloadAndOpenDocx(
        `${getApiBaseUrl()}/api/officer/forms/generate-docx`,
        token,
        { ...draft },
        `bien-ban-${formType.toLowerCase()}.docx`
      );
      setStatusMsg('Đã xuất biên bản Word chuẩn thể thức thành công.');
      if (user?.role === 'CHI_HUY') {
        api.getAuditLogs(token).then(setAuditLogs).catch(() => {});
      }
    } catch (e: unknown) {
      setFormError(e instanceof Error ? e.message : 'Lỗi tải file biên bản.');
    } finally {
      setFormLoading(false);
    }
  };

  const handleCaptureFieldGps = async () => {
    try {
      const smart = await detectSmartLocation();
      setLogCoords({ lat: smart.lat, lng: smart.lng, address: smart.address });
      if (!logNote.trim() && smart.address) {
        setLogNote(`Vị trí ghi nhận: ${smart.address}`);
      }
    } catch {}
  };

  const handleAddFieldLog = async () => {
    if (!token || !logTitle.trim() || !logNote.trim()) {
      setStatusMsg('Vui lòng nhập tiêu đề và nội dung ghi nhận hiện trường.');
      return;
    }
    const targetAreaId = user?.areaId ?? logAreaId ?? hotspots[0]?.areaId ?? 1;
    await api.createFieldLog(
      {
        areaId: targetAreaId,
        logType,
        title: logTitle.trim(),
        note: logNote.trim(),
        latitude: logCoords?.lat ?? null,
        longitude: logCoords?.lng ?? null,
      },
      token
    );
    setLogTitle('');
    setLogNote('');
    setLogCoords(null);
    setStatusMsg('Đã lưu ghi nhận hiện trường.');
    loadDashboardData();
  };

  if (!user || !token) return null;

  const urgentCount = reports.filter(
    (r) => r.priority === 'KHAN_CAP' && r.status !== 'DA_XU_LY' && r.status !== 'TIN_GIA_PHA_HOAI'
  ).length;
  const openCount = reports.filter(
    (r) => r.status !== 'DA_XU_LY' && r.status !== 'DA_LOC_RAC' && r.status !== 'TIN_GIA_PHA_HOAI'
  ).length;
  const suspectCount = reports.filter(
    (r) =>
      r.status === 'TIN_GIA_PHA_HOAI' ||
      r.priority === 'TIN_RAC' ||
      r.geoStatus === 'NGOAI_DIA_BAN'
  ).length;

  const filteredReports = reports.filter((r) => {
    if (reportFilter === 'KHAN_CAP') return r.priority === 'KHAN_CAP';
    if (reportFilter === 'OPEN') {
      return r.status !== 'DA_XU_LY' && r.status !== 'DA_LOC_RAC' && r.status !== 'TIN_GIA_PHA_HOAI';
    }
    if (reportFilter === 'SUSPECT') {
      return (
        r.status === 'TIN_GIA_PHA_HOAI' ||
        r.priority === 'TIN_RAC' ||
        r.geoStatus === 'NGOAI_DIA_BAN'
      );
    }
    return true;
  });

  return (
    <View style={styles.root}>
      {/* Thanh thong tin can bo */}
      <View style={styles.officerBar}>
        <View style={{ flex: 1 }}>
          <Text style={styles.officerName}>{user.fullName}</Text>
          <Text style={styles.officerMeta}>{user.areaName}</Text>
        </View>
        <Pressable
          style={({ pressed }) => [styles.logoutBtn, pressed && { opacity: 0.75 }]}
          onPress={async () => {
            await logout();
            router.replace('/');
          }}
        >
          <Ionicons name="log-out-outline" size={16} color={COLORS.white} />
          <Text style={styles.logoutText}>Đăng xuất</Text>
        </Pressable>
      </View>

      {liveAlert ? (
        <Pressable style={styles.liveBanner} onPress={() => setLiveAlert(null)}>
          <Ionicons name="alert-circle" size={18} color={COLORS.white} />
          <Text style={styles.liveBannerText} numberOfLines={2}>
            {liveAlert}
          </Text>
          <Ionicons name="close" size={18} color={COLORS.white} />
        </Pressable>
      ) : null}

      <View style={styles.tabBar}>
        {[
          { key: 'reports' as TabKey, label: 'Tin báo', icon: 'notifications-outline' as const },
          { key: 'enterprises' as TabKey, label: 'DN KCN', icon: 'business-outline' as const },
          { key: 'legal' as TabKey, label: 'Luật', icon: 'book-outline' as const },
          { key: 'forms' as TabKey, label: 'Biên bản', icon: 'document-text-outline' as const },
          { key: 'field' as TabKey, label: 'Địa bàn', icon: 'map-outline' as const },
        ].map((t) => (
          <Pressable
            key={t.key}
            style={[styles.tabItem, tab === t.key && styles.tabItemActive]}
            onPress={() => setTab(t.key)}
          >
            <Ionicons
              name={t.icon}
              size={18}
              color={tab === t.key ? COLORS.primary : COLORS.textLight}
            />
            <Text style={[styles.tabText, tab === t.key && styles.tabTextActive]}>{t.label}</Text>
          </Pressable>
        ))}
      </View>

      {statusMsg ? (
        <Pressable style={styles.toast} onPress={() => setStatusMsg(null)}>
          <Text style={styles.toastText}>{statusMsg}</Text>
        </Pressable>
      ) : null}

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {tab === 'reports' ? (
          <View style={{ gap: 12 }}>
            <View style={styles.kpiRow}>
              <View style={styles.kpiCard}>
                <Text style={styles.kpiValue}>{openCount}</Text>
                <Text style={styles.kpiLabel}>Cần xử lý</Text>
              </View>
              <View style={[styles.kpiCard, urgentCount > 0 && { borderColor: COLORS.accent }]}>
                <Text style={[styles.kpiValue, { color: COLORS.accent }]}>{urgentCount}</Text>
                <Text style={styles.kpiLabel}>Khẩn cấp</Text>
              </View>
              <View style={styles.kpiCard}>
                <Text style={[styles.kpiValue, { color: COLORS.gold }]}>{suspectCount}</Text>
                <Text style={styles.kpiLabel}>Ngoài xã / Nghi giả</Text>
              </View>
            </View>

            <View style={styles.filterRow}>
              {[
                { key: 'ALL' as ReportFilter, label: 'Tất cả' },
                { key: 'KHAN_CAP' as ReportFilter, label: 'Khẩn cấp' },
                { key: 'OPEN' as ReportFilter, label: 'Chưa xong' },
                { key: 'SUSPECT' as ReportFilter, label: 'Ngoài xã / Nghi giả' },
              ].map((f) => (
                <Pressable
                  key={f.key}
                  style={[styles.filterPill, reportFilter === f.key && styles.filterPillActive]}
                  onPress={() => setReportFilter(f.key)}
                >
                  <Text
                    style={[
                      styles.filterPillText,
                      reportFilter === f.key && styles.filterPillTextActive,
                    ]}
                  >
                    {f.label}
                  </Text>
                </Pressable>
              ))}
              <Pressable style={styles.refreshIconBtn} onPress={loadDashboardData} hitSlop={8}>
                <Ionicons name="refresh" size={18} color={COLORS.primary} />
              </Pressable>
            </View>

            {selectedReport ? (
              <View style={styles.detailCard}>
                <View style={styles.rowBetween}>
                  <Text style={styles.detailCode}>{selectedReport.trackingCode}</Text>
                  <Pressable onPress={() => setSelectedReport(null)} hitSlop={8}>
                    <Ionicons name="close" size={20} color={COLORS.textMuted} />
                  </Pressable>
                </View>

                <Text style={styles.detailTitle}>{selectedReport.title}</Text>
                <Text style={styles.detailDesc}>{selectedReport.description}</Text>

                {/* Huy hieu tin cay & dia ban (chong tin gia ngoai tinh) */}
                <View style={styles.badgeRow}>
                  {(() => {
                    const g = formatGeoStatus(selectedReport.geoStatus, selectedReport.distanceKm);
                    const t = formatTrustScore(selectedReport.trustScore);
                    return (
                      <>
                        <View style={[styles.badge, { backgroundColor: g.bg }]}>
                          <Text style={[styles.badgeText, { color: g.color }]}>{g.label}</Text>
                        </View>
                        <View style={[styles.badge, { backgroundColor: t.bg }]}>
                          <Text style={[styles.badgeText, { color: t.color }]}>{t.label}</Text>
                        </View>
                      </>
                    );
                  })()}
                </View>

                {selectedReport.trustReason ? (
                  <Text style={styles.trustReasonText}>
                    Đánh giá nguồn tin: {selectedReport.trustReason}
                  </Text>
                ) : null}

                {selectedReport.locationAddress ? (
                  <Text style={styles.detailMeta}>
                    Vị trí ghi nhận: {selectedReport.locationAddress}
                  </Text>
                ) : null}

                <Text style={styles.detailMeta}>
                  {formatCategory(selectedReport.category)} · {selectedReport.areaName}
                </Text>
                <Text style={styles.detailMeta}>
                  Người báo tin: {selectedReport.reporterName} · {selectedReport.reporterPhone}
                </Text>

                {/* Anh hien truong da xoa EXIF */}
                {reportPhotoUrl ? (
                  <View style={styles.evidenceBox}>
                    <Text style={styles.aiHintTitle}>Ảnh hiện trường đính kèm</Text>
                    <Image
                      source={{ uri: reportPhotoUrl }}
                      style={styles.evidencePhoto}
                      resizeMode="cover"
                    />
                  </View>
                ) : null}

                <View style={styles.aiHintBox}>
                  <Text style={styles.aiHintTitle}>Gợi ý quy trình xử lý</Text>
                  <Text style={styles.aiHintText}>{selectedReport.aiSuggestedAction}</Text>
                </View>

                <TextInput
                  style={styles.input}
                  value={officerNoteInput}
                  onChangeText={setOfficerNoteInput}
                  placeholder="Ghi chú kết quả xác minh..."
                  placeholderTextColor={COLORS.textLight}
                />

                <View style={styles.detailActions}>
                  {selectedReport.latitude && selectedReport.longitude ? (
                    <Pressable
                      style={styles.secondaryBtn}
                      onPress={() =>
                        Linking.openURL(
                          `https://www.google.com/maps/dir/?api=1&destination=${selectedReport.latitude},${selectedReport.longitude}&travelmode=driving`
                        ).catch(() => {})
                      }
                    >
                      <Text style={styles.secondaryBtnText}>Chỉ đường Google Maps</Text>
                    </Pressable>
                  ) : null}
                  {!selectedReport.anonymous ? (
                    <Pressable
                      style={styles.secondaryBtn}
                      onPress={() => handleViewReport(selectedReport.id, true)}
                    >
                      <Text style={styles.secondaryBtnText}>Xem SĐT đầy đủ</Text>
                    </Pressable>
                  ) : null}
                  <Pressable
                    style={styles.goldBtn}
                    onPress={() => handleUpdateStatus(selectedReport.id, 'DANG_XAC_MINH')}
                  >
                    <Text style={styles.primaryBtnText}>Đang xác minh</Text>
                  </Pressable>
                  <Pressable
                    style={styles.successBtn}
                    onPress={() => handleUpdateStatus(selectedReport.id, 'DA_XU_LY')}
                  >
                    <Text style={styles.primaryBtnText}>Hoàn tất xử lý</Text>
                  </Pressable>
                  {user.role === 'CHI_HUY' ? (
                    <Pressable
                      style={styles.dangerBtn}
                      onPress={() => handleFlagFalse(selectedReport.id)}
                    >
                      <Text style={styles.primaryBtnText}>Đánh dấu tin giả & Chặn IP</Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            ) : null}

            {filteredReports.map((r) => {
              const pInfo = formatPriority(r.priority);
              const sInfo = formatStatus(r.status);
              const gInfo = formatGeoStatus(r.geoStatus, r.distanceKm);
              return (
                <Pressable
                  key={r.id}
                  style={({ pressed }) => [
                    styles.card,
                    r.priority === 'KHAN_CAP' && {
                      borderLeftWidth: 4,
                      borderLeftColor: COLORS.accent,
                    },
                    pressed && { opacity: 0.9 },
                  ]}
                  onPress={() => handleViewReport(r.id, false)}
                >
                  <View style={styles.rowBetween}>
                    <Text style={styles.reportCode}>{r.trackingCode}</Text>
                    <View style={styles.badgeRow}>
                      <View style={[styles.badge, { backgroundColor: pInfo.bg }]}>
                        <Text style={[styles.badgeText, { color: pInfo.color }]}>{pInfo.label}</Text>
                      </View>
                      <View style={[styles.badge, { backgroundColor: sInfo.bg }]}>
                        <Text style={[styles.badgeText, { color: sInfo.color }]}>{sInfo.label}</Text>
                      </View>
                    </View>
                  </View>
                  <Text style={styles.cardTitle}>{r.title}</Text>
                  <Text style={styles.cardSub}>{r.aiSummary}</Text>
                  <View style={styles.metaFooterRow}>
                    <Text style={styles.cardFooter}>
                      {r.areaName} · {formatTimeVi(r.createdAt)}
                    </Text>
                    {r.geoStatus === 'NGOAI_DIA_BAN' ? (
                      <View style={[styles.badge, { backgroundColor: gInfo.bg }]}>
                        <Text style={[styles.badgeText, { color: gInfo.color }]}>{gInfo.label}</Text>
                      </View>
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        {tab === 'enterprises' ? (
          <View style={{ gap: 12 }}>
            <View style={styles.rowBetween}>
              <Text style={styles.sectionTitle}>Sổ tay Doanh nghiệp KCN Bắc Đồng Phú</Text>
              {user.role === 'CHI_HUY' && Platform.OS === 'web' ? (
                <Pressable
                  style={styles.secondaryBtn}
                  onPress={handleImportEnterpriseExcel}
                  disabled={enterpriseUploading}
                >
                  <Text style={styles.secondaryBtnText}>
                    {enterpriseUploading ? 'Đang nạp...' : 'Nạp Excel (.xls)'}
                  </Text>
                </Pressable>
              ) : null}
            </View>

            {enterpriseData ? (
              <View style={styles.kpiRow}>
                <View style={styles.kpiCard}>
                  <Text style={styles.kpiValue}>{enterpriseData.stats.total}</Text>
                  <Text style={styles.kpiLabel}>Tổng DN</Text>
                </View>
                <View style={styles.kpiCard}>
                  <Text style={[styles.kpiValue, { color: COLORS.gold }]}>
                    {enterpriseData.stats.fdi}
                  </Text>
                  <Text style={styles.kpiLabel}>FDI Nước ngoài</Text>
                </View>
                <View style={styles.kpiCard}>
                  <Text style={[styles.kpiValue, { color: COLORS.success }]}>
                    {enterpriseData.stats.active}
                  </Text>
                  <Text style={styles.kpiLabel}>Đang hoạt động</Text>
                </View>
              </View>
            ) : null}

            <TextInput
              style={styles.input}
              value={enterpriseSearch}
              onChangeText={setEnterpriseSearch}
              placeholder="Tìm tên công ty, số lô (VD: Lô H10), quốc tịch (Trung Quốc, Đài Loan)..."
              placeholderTextColor={COLORS.textLight}
            />

            <View style={styles.filterRow}>
              {[
                { key: 'ALL' as const, label: 'Tất cả' },
                { key: 'KHU_A_TMDV' as const, label: 'Khu A TM-DV' },
                { key: 'KHU_A_SX' as const, label: 'Khu A SX' },
                { key: 'KHU_B' as const, label: 'Khu B' },
              ].map((z) => (
                <Pressable
                  key={z.key}
                  style={[styles.filterPill, enterpriseZone === z.key && styles.filterPillActive]}
                  onPress={() => setEnterpriseZone(z.key)}
                >
                  <Text
                    style={[
                      styles.filterPillText,
                      enterpriseZone === z.key && styles.filterPillTextActive,
                    ]}
                  >
                    {z.label}
                  </Text>
                </Pressable>
              ))}
              <Pressable
                style={[styles.filterPill, enterpriseFdiOnly && styles.filterPillActive]}
                onPress={() => setEnterpriseFdiOnly((v) => !v)}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    enterpriseFdiOnly && styles.filterPillTextActive,
                  ]}
                >
                  Chỉ FDI
                </Text>
              </Pressable>
            </View>

            {(enterpriseData?.items || [])
              .filter((e) => {
                if (enterpriseZone !== 'ALL' && e.zoneCode !== enterpriseZone) return false;
                if (enterpriseFdiOnly && !e.fdi) return false;
                const q = enterpriseSearch.trim().toLowerCase();
                if (!q) return true;
                return (
                  e.name.toLowerCase().includes(q) ||
                  e.lotLocation.toLowerCase().includes(q) ||
                  e.nationality.toLowerCase().includes(q) ||
                  e.industry.toLowerCase().includes(q)
                );
              })
              .map((e) => {
                const st = formatEnterpriseStatus(e.status);
                const revealed = unmaskedContacts[e.id];
                return (
                  <View key={e.id} style={styles.card}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.reportCode}>{e.zoneName}</Text>
                      <View style={styles.badgeRow}>
                        {e.fdi ? (
                          <View style={[styles.badge, { backgroundColor: COLORS.goldSoft }]}>
                            <Text style={[styles.badgeText, { color: COLORS.gold }]}>
                              FDI · {e.nationality}
                            </Text>
                          </View>
                        ) : null}
                        <View style={[styles.badge, { backgroundColor: st.bg }]}>
                          <Text style={[styles.badgeText, { color: st.color }]}>{st.label}</Text>
                        </View>
                      </View>
                    </View>
                    <Text style={styles.cardTitle}>{e.name}</Text>
                    <Text style={styles.cardSub}>
                      {e.lotLocation} · {e.industry}
                    </Text>
                    <Text style={styles.cardFooter}>
                      Liên hệ đại diện: {revealed || e.contactInfo}
                    </Text>
                    <View style={styles.detailActions}>
                      {e.hasContact && !revealed ? (
                        <Pressable
                          style={styles.secondaryBtn}
                          onPress={() => handleUnmaskEnterpriseContact(e)}
                        >
                          <Text style={styles.secondaryBtnText}>Xem SĐT đại diện</Text>
                        </Pressable>
                      ) : null}
                      <Pressable
                        style={styles.secondaryBtn}
                        onPress={() =>
                          Linking.openURL(
                            `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                              `${e.name} KCN Bắc Đồng Phú`
                            )}`
                          ).catch(() => {})
                        }
                      >
                        <Text style={styles.secondaryBtnText}>Google Maps</Text>
                      </Pressable>
                      <Pressable
                        style={styles.primaryBtn}
                        onPress={() => handleInspectEnterprise(e)}
                      >
                        <Text style={styles.primaryBtnText}>Lập phiếu kiểm tra</Text>
                      </Pressable>
                    </View>
                  </View>
                );
              })}
          </View>
        ) : null}

        {tab === 'legal' ? (
          <View style={{ gap: 12 }}>
            <Text style={styles.sectionTitle}>Tra cứu quy trình và pháp luật</Text>
            <View style={styles.chipsWrap}>
              {[
                'Khai báo tạm trú cho người nước ngoài theo Thông tư 87/2026/TT-BCA?',
                'Quy định người lao động nước ngoài theo Nghị định 393/2026/NĐ-CP?',
                'Mức phạt không khai báo tạm trú theo Nghị định 144/2021?',
                'Trình tự tiếp nhận tố giác tin báo tội phạm?',
              ].map((q) => (
                <Pressable key={q} style={styles.chip} onPress={() => handleAskLegal(q)}>
                  <Text style={styles.chipText}>{q}</Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              style={styles.input}
              value={legalQuery}
              onChangeText={setLegalQuery}
              placeholder="Nhập câu hỏi nghiệp vụ, điều khoản xử phạt..."
              placeholderTextColor={COLORS.textLight}
              multiline
            />
            <Pressable style={styles.primaryBtn} onPress={() => handleAskLegal()} disabled={legalLoading}>
              {legalLoading ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.primaryBtnText}>Tra cứu căn cứ pháp lý</Text>
              )}
            </Pressable>

            {legalAnswer ? (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Hướng dẫn nghiệp vụ</Text>
                <Text style={styles.answerBody}>
                  {(legalAnswer.answer || '')
                    .replace(/\*\*(.*?)\*\*/g, '$1')
                    .replace(/^\s*\*\s+/gm, '- ')
                    .replace(/\*\*/g, '')}
                </Text>
                {legalAnswer.checklist.length > 0 ? (
                  <View style={styles.stepBox}>
                    {legalAnswer.checklist.map((step, i) => (
                      <Text key={i} style={styles.stepItem}>
                        ✓ {step}
                      </Text>
                    ))}
                  </View>
                ) : null}
                {legalAnswer.citations.map((c, i) => (
                  <Text key={i} style={styles.citeLine}>
                    Căn cứ: {c.documentName} — {c.articleRef}
                  </Text>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}

        {tab === 'forms' ? (
          <View style={{ gap: 12 }}>
            <View style={styles.rowBetween}>
              <Text style={styles.sectionTitle}>Soạn thảo biên bản điện tử</Text>
              <Pressable style={styles.qrBtn} onPress={() => setQrTarget('form')}>
                <Ionicons name="qr-code-outline" size={16} color={COLORS.primary} />
                <Text style={styles.qrBtnText}>Quét QR CCCD</Text>
              </Pressable>
            </View>

            <View style={styles.chipsWrap}>
              {[
                { key: 'VPHC' as const, label: 'Biên bản VPHC' },
                { key: 'TO_GIAC' as const, label: 'Tiếp nhận tố giác' },
                { key: 'KIEM_TRA_CU_TRU' as const, label: 'Kiểm tra cư trú' },
              ].map((f) => (
                <Pressable
                  key={f.key}
                  style={[styles.chip, formType === f.key && styles.chipActive]}
                  onPress={() => {
                    setFormType(f.key);
                    setSelectedReason('');
                    setNarrative(buildSyncedNarrative(narrative, '', scannedCccd));
                  }}
                >
                  <Text style={[styles.chipText, formType === f.key && { color: COLORS.white }]}>
                    {f.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.label}>Lý do xử lý / Hành vi vi phạm</Text>
            <View style={styles.chipsWrap}>
              {REASON_PRESETS[formType].map((preset) => (
                <Pressable
                  key={preset.label}
                  style={[styles.chip, selectedReason === preset.label && styles.chipActive]}
                  onPress={() => handleSelectReasonPreset(preset)}
                >
                  <Text
                    style={[
                      styles.chipText,
                      selectedReason === preset.label && { color: COLORS.white },
                    ]}
                  >
                    {preset.label}
                  </Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              style={styles.input}
              value={selectedReason}
              onChangeText={handleReasonTextChange}
              placeholder="Chọn nhanh ở trên hoặc nhập lý do lập biên bản..."
              placeholderTextColor={COLORS.textLight}
            />

            <Text style={styles.label}>Tóm tắt diễn biến vụ việc</Text>
            <TextInput
              style={[styles.input, { minHeight: 96, textAlignVertical: 'top' }]}
              value={narrative}
              onChangeText={setNarrative}
              placeholder="Quét QR CCCD, chọn lý do xử lý hoặc nhập trực tiếp diễn biến vụ việc..."
              placeholderTextColor={COLORS.textLight}
              multiline
            />
            <Pressable style={styles.primaryBtn} onPress={handleExtractDraft} disabled={formLoading}>
              {formLoading ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.primaryBtnText}>Phân tích nội dung và áp điều khoản</Text>
              )}
            </Pressable>

            {formError ? (
              <View style={styles.formErrorBox}>
                <Ionicons name="alert-circle" size={16} color={COLORS.accent} />
                <Text style={styles.formErrorText}>{formError}</Text>
              </View>
            ) : null}

            {draft ? (
              <View style={styles.card}>
                <View style={styles.piiProofBox}>
                  <Ionicons name="shield-checkmark" size={18} color={COLORS.success} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.piiTitle}>{draft.piiMaskingProof}</Text>
                    {draft.maskedPromptSentToAi ? (
                      <Text style={styles.piiSub}>
                        Dữ liệu ẩn danh gửi AI: {draft.maskedPromptSentToAi}
                      </Text>
                    ) : null}
                  </View>
                </View>

                <Text style={styles.label}>Tiêu đề biên bản</Text>
                <TextInput
                  style={styles.input}
                  value={draft.formTitle}
                  onChangeText={(v) => setDraft({ ...draft, formTitle: v })}
                />
                <Text style={styles.label}>Họ và tên người liên quan</Text>
                <TextInput
                  style={styles.input}
                  value={draft.citizenName}
                  onChangeText={(v) => setDraft({ ...draft, citizenName: v })}
                />
                <Text style={styles.label}>Số CCCD</Text>
                <TextInput
                  style={styles.input}
                  value={draft.citizenCccd}
                  onChangeText={(v) => setDraft({ ...draft, citizenCccd: v })}
                />
                {draft.dateOfBirth || draft.permanentAddress ? (
                  <>
                    <Text style={styles.label}>Ngày sinh & Giới tính</Text>
                    <TextInput
                      style={styles.input}
                      value={`${draft.dateOfBirth || ''}${draft.gender ? ' · ' + draft.gender : ''}`}
                      onChangeText={(v) => setDraft({ ...draft, dateOfBirth: v })}
                    />
                    <Text style={styles.label}>Nơi thường trú</Text>
                    <TextInput
                      style={styles.input}
                      value={draft.permanentAddress || ''}
                      onChangeText={(v) => setDraft({ ...draft, permanentAddress: v })}
                    />
                  </>
                ) : null}
                <Text style={styles.label}>Lý do xử lý / Hành vi vi phạm</Text>
                <TextInput
                  style={styles.input}
                  value={draft.reason || ''}
                  onChangeText={(v) => setDraft({ ...draft, reason: v })}
                  multiline
                />
                <Text style={styles.label}>Địa điểm lập biên bản</Text>
                <TextInput
                  style={styles.input}
                  value={draft.location || ''}
                  onChangeText={(v) => setDraft({ ...draft, location: v })}
                />
                <Text style={styles.label}>Căn cứ pháp lý</Text>
                <TextInput
                  style={styles.input}
                  value={draft.legalBasis}
                  onChangeText={(v) => setDraft({ ...draft, legalBasis: v })}
                  multiline
                />
                <Text style={styles.label}>Khung phạt và biện pháp xử lý</Text>
                <TextInput
                  style={styles.input}
                  value={draft.expectedPenalty}
                  onChangeText={(v) => setDraft({ ...draft, expectedPenalty: v })}
                  multiline
                />
                <Text style={styles.label}>Ý kiến của người liên quan / vi phạm</Text>
                <TextInput
                  style={styles.input}
                  value={draft.citizenStatement || ''}
                  onChangeText={(v) => setDraft({ ...draft, citizenStatement: v })}
                  multiline
                />

                <Pressable style={styles.successBtn} onPress={handleDownloadDocx} disabled={formLoading}>
                  <Text style={styles.primaryBtnText}>Xuất biên bản Word</Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        ) : null}

        {tab === 'field' ? (
          <View style={{ gap: 14 }}>
            {/* Thanh chuyen muc con gon gang: Ban do | So cong tac | Bao mat (rieng Truong Don) */}
            <View style={styles.subTabBar}>
              <Pressable
                style={[styles.subTabBtn, fieldSubTab === 'map' && styles.subTabBtnActive]}
                onPress={() => setFieldSubTab('map')}
              >
                <Text style={[styles.subTabText, fieldSubTab === 'map' && styles.subTabTextActive]}>
                  Bản đồ
                </Text>
              </Pressable>
              <Pressable
                style={[styles.subTabBtn, fieldSubTab === 'logs' && styles.subTabBtnActive]}
                onPress={() => setFieldSubTab('logs')}
              >
                <Text style={[styles.subTabText, fieldSubTab === 'logs' && styles.subTabTextActive]}>
                  Sổ công tác
                </Text>
              </Pressable>
              {user.role === 'CHI_HUY' ? (
                <Pressable
                  style={[styles.subTabBtn, fieldSubTab === 'security' && styles.subTabBtnActive]}
                  onPress={() => setFieldSubTab('security')}
                >
                  <Text
                    style={[
                      styles.subTabText,
                      fieldSubTab === 'security' && styles.subTabTextActive,
                    ]}
                  >
                    Bảo mật & Log
                  </Text>
                </Pressable>
              ) : null}
            </View>

            {fieldSubTab === 'map' ? <HotspotMap hotspots={hotspots} /> : null}

            {fieldSubTab === 'logs' ? (
              <View style={{ gap: 14 }}>
                <View style={styles.card}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.sectionTitle}>Ghi nhận hiện trường</Text>
                    <Pressable style={styles.qrBtn} onPress={() => setQrTarget('field')}>
                      <Ionicons name="qr-code-outline" size={16} color={COLORS.primary} />
                      <Text style={styles.qrBtnText}>Quét QR CCCD</Text>
                    </Pressable>
                  </View>

                  {user.role === 'CHI_HUY' && hotspots.length > 0 ? (
                    <View style={styles.chipsWrap}>
                      {hotspots.map((h) => {
                        const active = (logAreaId ?? hotspots[0].areaId) === h.areaId;
                        return (
                          <Pressable
                            key={h.areaId}
                            style={[styles.chip, active && styles.chipActive]}
                            onPress={() => setLogAreaId(h.areaId)}
                          >
                            <Text style={[styles.chipText, active && { color: COLORS.white }]}>
                              {h.name}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  ) : null}

                  <View style={styles.chipsWrap}>
                    {[
                      { key: 'KIEM_TRA_CU_TRU' as const, label: 'Kiểm tra cư trú' },
                      { key: 'TUAN_TRA' as const, label: 'Tuần tra' },
                      { key: 'NHAC_LICH' as const, label: 'Nhắc lịch' },
                    ].map((lt) => (
                      <Pressable
                        key={lt.key}
                        style={[styles.chip, logType === lt.key && styles.chipActive]}
                        onPress={() => setLogType(lt.key)}
                      >
                        <Text style={[styles.chipText, logType === lt.key && { color: COLORS.white }]}>
                          {lt.label}
                        </Text>
                      </Pressable>
                    ))}
                  </View>

                  <TextInput
                    style={styles.input}
                    value={logTitle}
                    onChangeText={setLogTitle}
                    placeholder="Tiêu đề công tác tại địa bàn"
                    placeholderTextColor={COLORS.textLight}
                  />
                  <TextInput
                    style={[styles.input, { minHeight: 76, textAlignVertical: 'top' }]}
                    value={logNote}
                    onChangeText={setLogNote}
                    placeholder="Ghi nhận tình hình thực tế..."
                    placeholderTextColor={COLORS.textLight}
                    multiline
                  />
                  <View style={styles.fieldBtnRow}>
                    <Pressable style={styles.secondaryBtn} onPress={handleCaptureFieldGps}>
                      <Text style={styles.secondaryBtnText}>
                        {logCoords ? 'Đã định vị GPS' : 'Gắn vị trí hiện tại'}
                      </Text>
                    </Pressable>
                    <Pressable style={[styles.primaryBtn, { flex: 1 }]} onPress={handleAddFieldLog}>
                      <Text style={styles.primaryBtnText}>Lưu ghi nhận</Text>
                    </Pressable>
                  </View>
                </View>

                <Text style={styles.sectionTitle}>Lịch sử công tác địa bàn ({fieldLogs.length})</Text>
                {fieldLogs.map((l) => (
                  <View key={l.id} style={styles.card}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.reportCode}>{formatFieldLogType(l.logType)}</Text>
                      <Text style={styles.cardFooter}>{formatTimeVi(l.createdAt)}</Text>
                    </View>
                    <Text style={styles.cardTitle}>{l.title}</Text>
                    <Text style={styles.cardSub}>{l.note}</Text>
                    <Text style={styles.cardFooter}>
                      {l.officerName} · {l.areaName}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}

            {fieldSubTab === 'security' && user.role === 'CHI_HUY' ? (
              <View style={{ gap: 14 }}>
                <View style={styles.card}>
                  <Text style={styles.sectionTitle}>Nguồn bị tạm khóa do báo giả</Text>
                  {blockedIps.length === 0 ? (
                    <Text style={styles.cardSub}>Chưa có địa chỉ mạng nào bị tạm khóa.</Text>
                  ) : (
                    blockedIps.map((b) => (
                      <View key={b.id} style={styles.auditRow}>
                        <View style={styles.rowBetween}>
                          <Text style={styles.auditActor}>IP: {b.ipAddress}</Text>
                          <Pressable style={styles.secondaryBtn} onPress={() => handleUnblockIp(b.id)}>
                            <Text style={styles.secondaryBtnText}>Gỡ khóa</Text>
                          </Pressable>
                        </View>
                        <Text style={styles.auditDetail}>{b.reason}</Text>
                      </View>
                    ))
                  )}
                </View>

                <View style={styles.card}>
                  <Text style={styles.sectionTitle}>Nhật ký truy vết bảo mật</Text>
                  {auditLogs.slice(0, 20).map((a) => {
                    const act = formatAuditAction(a.action);
                    return (
                      <View key={a.id} style={styles.auditRow}>
                        <View style={styles.rowBetween}>
                          <View style={[styles.badge, { backgroundColor: act.bg }]}>
                            <Text style={[styles.badgeText, { color: act.color }]}>{act.label}</Text>
                          </View>
                          <Text style={styles.auditTime}>{formatTimeVi(a.createdAt)}</Text>
                        </View>
                        <Text style={styles.auditActor}>
                          Tài khoản: {a.actorUsername} · Đối tượng: {a.targetRef}
                        </Text>
                        <Text style={styles.auditDetail}>{a.detail}</Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            ) : null}
          </View>
        ) : null}
      </ScrollView>

      <CccdQrModal
        visible={qrTarget !== null}
        onClose={() => setQrTarget(null)}
        onParsed={handleCccdQrParsed}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  officerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryMid,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  officerName: { color: COLORS.white, fontWeight: '700', fontSize: 15 },
  officerMeta: { color: '#CBD5E1', fontSize: 12, marginTop: 1 },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 9,
  },
  logoutText: { color: COLORS.white, fontSize: 12.5, fontWeight: '600' },
  liveBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.accent,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  liveBannerText: { flex: 1, color: COLORS.white, fontSize: 13, fontWeight: '700' },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    gap: 3,
    borderBottomWidth: 2.5,
    borderBottomColor: 'transparent',
  },
  tabItemActive: { borderBottomColor: COLORS.primary },
  tabText: { fontSize: 11.5, fontWeight: '600', color: COLORS.textLight },
  tabTextActive: { color: COLORS.primary, fontWeight: '800' },
  toast: {
    backgroundColor: COLORS.primarySoft,
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  toastText: { color: COLORS.primary, fontSize: 13, fontWeight: '600', textAlign: 'center' },
  content: { padding: 14, paddingBottom: 40, maxWidth: 680, width: '100%', alignSelf: 'center' },
  kpiRow: { flexDirection: 'row', gap: 10 },
  kpiCard: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: 13,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW,
  },
  kpiValue: { fontSize: 21, fontWeight: '800', color: COLORS.primary },
  kpiLabel: { fontSize: 11.5, color: COLORS.textMuted, fontWeight: '600', marginTop: 2 },
  filterRow: { flexDirection: 'row', alignItems: 'center', gap: 7, flexWrap: 'wrap' },
  filterPill: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 20,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  filterPillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  filterPillText: { fontSize: 12, fontWeight: '600', color: COLORS.textMuted },
  filterPillTextActive: { color: COLORS.white },
  refreshIconBtn: {
    marginLeft: 'auto',
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  metaFooterRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  badgeRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  badge: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 20 },
  badgeText: { fontSize: 11.5, fontWeight: '700' },
  sectionTitle: { fontSize: 15.5, fontWeight: '800', color: COLORS.primary, marginBottom: 4 },
  qrBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 9,
  },
  qrBtnText: { fontSize: 12.5, fontWeight: '700', color: COLORS.primary },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 7,
    ...SHADOW,
  },
  reportCode: { fontSize: 12, fontWeight: '800', color: COLORS.primary },
  cardTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  cardSub: { fontSize: 13.5, color: COLORS.textMuted, lineHeight: 19 },
  cardFooter: { fontSize: 12, color: COLORS.textLight },
  detailCard: {
    backgroundColor: '#FFFDF5',
    borderRadius: 15,
    padding: 16,
    borderWidth: 1.5,
    borderColor: COLORS.gold,
    gap: 8,
  },
  detailCode: { fontSize: 12.5, fontWeight: '800', color: COLORS.gold },
  detailTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text },
  detailDesc: { fontSize: 14, color: COLORS.text, lineHeight: 20 },
  detailMeta: { fontSize: 13, color: COLORS.textMuted },
  trustReasonText: { fontSize: 12.5, color: COLORS.textMuted, fontStyle: 'italic' },
  evidenceBox: { gap: 6, marginTop: 2 },
  evidencePhoto: { width: '100%', height: 190, borderRadius: 11, backgroundColor: COLORS.surface },
  aiHintBox: { backgroundColor: COLORS.white, padding: 11, borderRadius: 10, borderWidth: 1, borderColor: COLORS.border },
  aiHintTitle: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  aiHintText: { fontSize: 13, color: COLORS.text, marginTop: 3, lineHeight: 19 },
  detailActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, width: '100%' },
  chip: {
    maxWidth: '100%',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: 13, fontWeight: '600', color: COLORS.primary, flexShrink: 1, lineHeight: 18 },
  subTabBar: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  subTabBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: 'center',
  },
  subTabBtnActive: {
    backgroundColor: COLORS.card,
    ...SHADOW,
  },
  subTabText: { fontSize: 13, fontWeight: '700', color: COLORS.textMuted },
  subTabTextActive: { color: COLORS.primary },
  formErrorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    backgroundColor: COLORS.accentSoft,
    padding: 11,
    borderRadius: 10,
  },
  formErrorText: { flex: 1, color: COLORS.accent, fontSize: 13, fontWeight: '600', lineHeight: 18 },
  label: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    padding: 11,
    fontSize: 16,
    color: COLORS.text,
  },
  primaryBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderRadius: 11,
    alignItems: 'center',
  },
  goldBtn: {
    backgroundColor: COLORS.gold,
    paddingVertical: 10,
    paddingHorizontal: 13,
    borderRadius: 9,
    alignItems: 'center',
  },
  successBtn: {
    backgroundColor: COLORS.success,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  dangerBtn: {
    backgroundColor: COLORS.accent,
    paddingVertical: 10,
    paddingHorizontal: 13,
    borderRadius: 9,
    alignItems: 'center',
  },
  secondaryBtn: {
    backgroundColor: COLORS.primarySoft,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 9,
    justifyContent: 'center',
  },
  secondaryBtnText: { color: COLORS.primary, fontWeight: '700', fontSize: 12.5 },
  primaryBtnText: { color: COLORS.white, fontWeight: '700', fontSize: 13.5 },
  fieldBtnRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  answerBody: { fontSize: 14, color: COLORS.text, lineHeight: 21 },
  stepBox: { backgroundColor: COLORS.successSoft, borderRadius: 10, padding: 11, gap: 5 },
  stepItem: { fontSize: 13.5, color: COLORS.success, fontWeight: '600', lineHeight: 19 },
  citeLine: { fontSize: 12, color: COLORS.textLight, fontStyle: 'italic' },
  piiProofBox: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: COLORS.successSoft,
    padding: 11,
    borderRadius: 10,
    marginBottom: 4,
  },
  piiTitle: { fontSize: 12.5, fontWeight: '700', color: COLORS.success },
  piiSub: { fontSize: 11.5, color: COLORS.textMuted, marginTop: 2, lineHeight: 16 },
  auditRow: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 10,
    marginTop: 6,
    gap: 4,
  },
  auditTime: { fontSize: 11.5, color: COLORS.textLight },
  auditActor: { fontSize: 12.5, fontWeight: '600', color: COLORS.text },
  auditDetail: { fontSize: 12, color: COLORS.textMuted },
});
