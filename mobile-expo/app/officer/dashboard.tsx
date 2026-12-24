import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/context/AuthContext';
import {
  api,
  AuditLogItem,
  ExtractedFormDraft,
  FieldLogItem,
  getApiBaseUrl,
  HotspotItem,
  RagAnswer,
  ReportItem,
} from '@/lib/api';
import { downloadAndOpenDocx } from '@/lib/download';
import {
  formatAuditAction,
  formatCategory,
  formatFieldLogType,
  formatPriority,
  formatStatus,
  formatTimeVi,
} from '@/lib/labels';
import { HotspotMap } from '@/components/HotspotMap';
import { COLORS, SHADOW } from '@/theme';

type TabKey = 'reports' | 'legal' | 'forms' | 'field';
type ReportFilter = 'ALL' | 'KHAN_CAP' | 'OPEN' | 'DA_XU_LY';

export default function OfficerDashboardScreen() {
  const router = useRouter();
  const { user, token, logout } = useAuth();
  const [tab, setTab] = useState<TabKey>('reports');
  const [reportFilter, setReportFilter] = useState<ReportFilter>('ALL');
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [hotspots, setHotspots] = useState<HotspotItem[]>([]);
  const [fieldLogs, setFieldLogs] = useState<FieldLogItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [selectedReport, setSelectedReport] = useState<ReportItem | null>(null);
  const [officerNoteInput, setOfficerNoteInput] = useState('');
  const [liveAlert, setLiveAlert] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Tab Tra cuu luat
  const [legalQuery, setLegalQuery] = useState('');
  const [legalAnswer, setLegalAnswer] = useState<RagAnswer | null>(null);
  const [legalLoading, setLegalLoading] = useState(false);

  // Tab Tao Bien ban Word
  const [formType, setFormType] = useState<'VPHC' | 'TO_GIAC' | 'KIEM_TRA_CU_TRU'>('VPHC');
  const [narrative, setNarrative] = useState(
    'Kiểm tra nhà trọ tại Khu phố 1 phát hiện ông Trần Văn Hùng, CCCD 079091009988, SĐT 0912345678 không đăng ký tạm trú quá 30 ngày.'
  );
  const [draft, setDraft] = useState<ExtractedFormDraft | null>(null);
  const [formLoading, setFormLoading] = useState(false);

  // Tab Ghi nhan hien truong
  const [logType, setLogType] = useState<'KIEM_TRA_CU_TRU' | 'TUAN_TRA' | 'NHAC_LICH'>('KIEM_TRA_CU_TRU');
  const [logTitle, setLogTitle] = useState('');
  const [logNote, setLogNote] = useState('');
  const [logCoords, setLogCoords] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    if (!token) {
      router.replace('/officer/login');
      return;
    }
    loadDashboardData();

    // Kenh canh bao thoi gian thuc (SSE tren Web, tu dong cap nhat nhe tren Native)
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
  }, [token]);

  const loadDashboardData = async () => {
    if (!token) return;
    try {
      const [repList, hsList, logs] = await Promise.all([
        api.getOfficerReports(token),
        api.getHotspots(token),
        api.getFieldLogs(token),
      ]);
      setReports(repList);
      setHotspots(hsList);
      setFieldLogs(logs);
      if (user?.role === 'CHI_HUY') {
        const audits = await api.getAuditLogs(token);
        setAuditLogs(audits);
      }
    } catch (e: unknown) {
      setStatusMsg(e instanceof Error ? e.message : 'Lỗi tải dữ liệu.');
    }
  };

  const handleViewReport = async (id: number, unmask = false) => {
    if (!token) return;
    try {
      const detail = await api.getReportDetail(id, unmask, token);
      setSelectedReport(detail);
      setOfficerNoteInput(detail.officerNote || '');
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

  const handleExtractDraft = async () => {
    if (!token || !narrative.trim()) return;
    setFormLoading(true);
    setStatusMsg(null);
    try {
      const res = await api.extractForm(narrative, formType, token);
      setDraft(res);
    } catch (e: unknown) {
      setStatusMsg(e instanceof Error ? e.message : 'Lỗi phân tích nội dung.');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDownloadDocx = async () => {
    if (!token || !draft) return;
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
      setStatusMsg(e instanceof Error ? e.message : 'Lỗi tải file biên bản.');
    } finally {
      setFormLoading(false);
    }
  };

  const handleCaptureFieldGps = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      const pos = await Location.getCurrentPositionAsync({});
      setLogCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
    } catch {}
  };

  const handleAddFieldLog = async () => {
    if (!token || !logTitle.trim() || !logNote.trim()) return;
    await api.createFieldLog(
      {
        areaId: user?.areaId ?? hotspots[0]?.areaId ?? 1,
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

  const urgentCount = reports.filter((r) => r.priority === 'KHAN_CAP' && r.status !== 'DA_XU_LY').length;
  const openCount = reports.filter((r) => r.status !== 'DA_XU_LY' && r.status !== 'DA_LOC_RAC').length;

  const filteredReports = reports.filter((r) => {
    if (reportFilter === 'KHAN_CAP') return r.priority === 'KHAN_CAP';
    if (reportFilter === 'OPEN') return r.status !== 'DA_XU_LY' && r.status !== 'DA_LOC_RAC';
    if (reportFilter === 'DA_XU_LY') return r.status === 'DA_XU_LY';
    return true;
  });

  return (
    <View style={styles.root}>
      {/* Thanh thong tin can bo */}
      <View style={styles.officerBar}>
        <View style={{ flex: 1 }}>
          <Text style={styles.officerName}>{user.fullName}</Text>
          <Text style={styles.officerMeta}>
            {user.rankTitle} · {user.areaName}
          </Text>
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

      {/* Canh bao khan cap thoi gian thuc */}
      {liveAlert ? (
        <Pressable style={styles.liveBanner} onPress={() => setLiveAlert(null)}>
          <Ionicons name="alert-circle" size={18} color={COLORS.white} />
          <Text style={styles.liveBannerText} numberOfLines={2}>
            {liveAlert}
          </Text>
          <Ionicons name="close" size={18} color={COLORS.white} />
        </Pressable>
      ) : null}

      {/* Thanh tab chuc nang */}
      <View style={styles.tabBar}>
        {[
          { key: 'reports' as TabKey, label: 'Tin báo', icon: 'notifications-outline' as const },
          { key: 'legal' as TabKey, label: 'Tra cứu luật', icon: 'book-outline' as const },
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

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {tab === 'reports' ? (
          <View style={{ gap: 12 }}>
            {/* The tong hop nhanh */}
            <View style={styles.kpiRow}>
              <View style={styles.kpiCard}>
                <Text style={styles.kpiValue}>{reports.length}</Text>
                <Text style={styles.kpiLabel}>Tổng tin báo</Text>
              </View>
              <View style={[styles.kpiCard, urgentCount > 0 && { borderColor: COLORS.accent }]}>
                <Text style={[styles.kpiValue, { color: COLORS.accent }]}>{urgentCount}</Text>
                <Text style={styles.kpiLabel}>Khẩn cấp</Text>
              </View>
              <View style={styles.kpiCard}>
                <Text style={[styles.kpiValue, { color: COLORS.gold }]}>{openCount}</Text>
                <Text style={styles.kpiLabel}>Đang xử lý</Text>
              </View>
            </View>

            {/* Bo loc tin bao */}
            <View style={styles.filterRow}>
              {[
                { key: 'ALL' as ReportFilter, label: 'Tất cả' },
                { key: 'KHAN_CAP' as ReportFilter, label: 'Khẩn cấp' },
                { key: 'OPEN' as ReportFilter, label: 'Chưa xong' },
                { key: 'DA_XU_LY' as ReportFilter, label: 'Đã xử lý' },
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

            {/* Chi tiet tin bao dang chon */}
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
                <Text style={styles.detailMeta}>
                  {formatCategory(selectedReport.category)} · {selectedReport.areaName}
                </Text>
                <Text style={styles.detailMeta}>
                  Người báo tin: {selectedReport.reporterName} · {selectedReport.reporterPhone}
                </Text>

                <View style={styles.aiHintBox}>
                  <Text style={styles.aiHintTitle}>Gợi ý quy trình xử lý</Text>
                  <Text style={styles.aiHintText}>{selectedReport.aiSuggestedAction}</Text>
                </View>

                <TextInput
                  style={styles.input}
                  value={officerNoteInput}
                  onChangeText={setOfficerNoteInput}
                  placeholder="Ghi chú kết quả xác minh gửi công dân..."
                  placeholderTextColor={COLORS.textLight}
                />

                <View style={styles.detailActions}>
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
                </View>
              </View>
            ) : null}

            {filteredReports.map((r) => {
              const pInfo = formatPriority(r.priority);
              const sInfo = formatStatus(r.status);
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
                  <Text style={styles.cardFooter}>
                    {r.areaName} · {formatTimeVi(r.createdAt)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        {tab === 'legal' ? (
          <View style={{ gap: 12 }}>
            <Text style={styles.sectionTitle}>Tra cứu quy trình và pháp luật</Text>
            <View style={styles.chipsWrap}>
              {[
                'Mức phạt không đăng ký tạm trú theo Nghị định 144?',
                'Trình tự tiếp nhận tố giác tin báo tội phạm?',
                'Xử lý ban đầu vụ việc gây rối trật tự công cộng?',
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
                <Text style={styles.answerBody}>{legalAnswer.answer}</Text>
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
            <Text style={styles.sectionTitle}>Soạn thảo biên bản điện tử</Text>
            <View style={styles.chipsWrap}>
              {[
                { key: 'VPHC' as const, label: 'Biên bản VPHC' },
                { key: 'TO_GIAC' as const, label: 'Tiếp nhận tố giác' },
                { key: 'KIEM_TRA_CU_TRU' as const, label: 'Kiểm tra cư trú' },
              ].map((f) => (
                <Pressable
                  key={f.key}
                  style={[styles.chip, formType === f.key && styles.chipActive]}
                  onPress={() => setFormType(f.key)}
                >
                  <Text style={[styles.chipText, formType === f.key && { color: COLORS.white }]}>
                    {f.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.label}>Tóm tắt nội dung vụ việc</Text>
            <TextInput
              style={[styles.input, { minHeight: 96, textAlignVertical: 'top' }]}
              value={narrative}
              onChangeText={setNarrative}
              placeholder="Nhập diễn biến vụ việc, thông tin người liên quan..."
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

            {draft ? (
              <View style={styles.card}>
                <View style={styles.piiProofBox}>
                  <Ionicons name="shield-checkmark" size={18} color={COLORS.success} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.piiTitle}>{draft.piiMaskingProof}</Text>
                    <Text style={styles.piiSub}>
                      Dữ liệu đã ẩn danh trước khi gửi AI: {draft.maskedPromptSentToAi}
                    </Text>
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

                <Pressable style={styles.successBtn} onPress={handleDownloadDocx} disabled={formLoading}>
                  <Text style={styles.primaryBtnText}>Xuất biên bản Word</Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        ) : null}

        {tab === 'field' ? (
          <View style={{ gap: 16 }}>
            <HotspotMap hotspots={hotspots} />

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Ghi nhận hiện trường</Text>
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
                style={[styles.input, { minHeight: 72, textAlignVertical: 'top' }]}
                value={logNote}
                onChangeText={setLogNote}
                placeholder="Ghi nhận tình hình thực tế..."
                placeholderTextColor={COLORS.textLight}
                multiline
              />
              <View style={styles.fieldBtnRow}>
                <Pressable style={styles.secondaryBtn} onPress={handleCaptureFieldGps}>
                  <Text style={styles.secondaryBtnText}>
                    {logCoords ? 'Đã gắn tọa độ' : 'Gắn vị trí hiện tại'}
                  </Text>
                </Pressable>
                <Pressable style={[styles.primaryBtn, { flex: 1 }]} onPress={handleAddFieldLog}>
                  <Text style={styles.primaryBtnText}>Lưu ghi nhận</Text>
                </Pressable>
              </View>
            </View>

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

            {user.role === 'CHI_HUY' ? (
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>Nhật ký truy vết bảo mật</Text>
                {auditLogs.slice(0, 15).map((a) => {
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
            ) : null}
          </View>
        ) : null}
      </ScrollView>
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
  kpiLabel: { fontSize: 12, color: COLORS.textMuted, fontWeight: '600', marginTop: 2 },
  filterRow: { flexDirection: 'row', alignItems: 'center', gap: 7, flexWrap: 'wrap' },
  filterPill: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  filterPillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  filterPillText: { fontSize: 12.5, fontWeight: '600', color: COLORS.textMuted },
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
  badgeRow: { flexDirection: 'row', gap: 6 },
  badge: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 20 },
  badgeText: { fontSize: 11.5, fontWeight: '700' },
  sectionTitle: { fontSize: 15.5, fontWeight: '800', color: COLORS.primary, marginBottom: 4 },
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
  aiHintBox: { backgroundColor: COLORS.white, padding: 11, borderRadius: 10, borderWidth: 1, borderColor: COLORS.border },
  aiHintTitle: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  aiHintText: { fontSize: 13, color: COLORS.text, marginTop: 3, lineHeight: 19 },
  detailActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 20,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: 12.5, fontWeight: '600', color: COLORS.primary },
  label: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    padding: 11,
    fontSize: 14,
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
