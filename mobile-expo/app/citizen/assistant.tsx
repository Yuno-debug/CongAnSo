import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api, RagAnswer } from '@/lib/api';
import { COLORS, SHADOW } from '@/theme';

const DEFAULT_QUESTIONS = [
  'Khai báo tạm trú cho người nước ngoài theo Thông tư 87/2026 trong bao lâu?',
  'Quy định giấy phép lao động cho người nước ngoài theo Nghị định 393/2026?',
  'Đăng ký tạm trú cho công nhân ở trọ cần những giấy tờ gì?',
  'Chủ nhà trọ thông báo lưu trú như thế nào?',
];

interface ChatTurn {
  id: number;
  question: string;
  answer: RagAnswer;
}

function cleanDisplayText(raw: string): string {
  return (raw || '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/^\s*\*\s+/gm, '- ')
    .replace(/\*\*/g, '')
    .trim();
}

export default function CitizenAssistantScreen() {
  const [quickList, setQuickList] = useState<string[]>(DEFAULT_QUESTIONS);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<ChatTurn[]>([]);

  useEffect(() => {
    api.getPublicQuickQuestions().then(setQuickList).catch(() => {});
  }, []);

  const handleAsk = async (textToAsk?: string) => {
    const q = (textToAsk ?? question).trim();
    if (!q || loading) return;
    setQuestion('');
    setLoading(true);
    setError(null);
    try {
      const ans = await api.askCitizenAi(q);
      setHistory((prev) => [{ id: Date.now(), question: q, answer: ans }, ...prev]);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Không kết nối được máy chủ.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 88 : 0}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.introCard}>
          <Ionicons name="sparkles" size={20} color={COLORS.primary} />
          <Text style={styles.introText}>
            Đặt câu hỏi về thủ tục cư trú, tạm trú người nước ngoài, giấy phép lao động hoặc chọn nhanh câu hỏi bên dưới.
          </Text>
        </View>

        <Text style={styles.label}>Câu hỏi thường gặp</Text>
        <View style={styles.chipsList}>
          {quickList.map((q) => (
            <Pressable
              key={q}
              style={({ pressed }) => [styles.chip, pressed && { opacity: 0.8 }]}
              onPress={() => handleAsk(q)}
            >
              <Ionicons name="help-circle-outline" size={16} color={COLORS.primary} style={{ marginTop: 1 }} />
              <Text style={styles.chipText}>{q}</Text>
            </Pressable>
          ))}
        </View>

        {loading ? (
          <View style={styles.loadingCard}>
            <ActivityIndicator color={COLORS.primary} />
            <Text style={styles.loadingText}>Đang tra cứu quy định pháp luật...</Text>
          </View>
        ) : null}

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        {history.map((turn) => (
          <View key={turn.id} style={styles.turnBlock}>
            <View style={styles.userBubble}>
              <Text style={styles.userBubbleText}>{turn.question}</Text>
            </View>

            <View style={styles.answerCard}>
              <View style={styles.answerHeader}>
                <Ionicons name="shield-checkmark" size={17} color={COLORS.primary} />
                <Text style={styles.answerHeaderText}>Trợ lý Đồn CA KCN Bắc Đồng Phú</Text>
              </View>

              <Text style={styles.answerText}>{cleanDisplayText(turn.answer.answer)}</Text>

              {turn.answer.checklist && turn.answer.checklist.length > 0 ? (
                <View style={styles.checklistBox}>
                  <Text style={styles.subHeading}>Giấy tờ cần chuẩn bị</Text>
                  {turn.answer.checklist.map((item, idx) => (
                    <View key={idx} style={styles.checkRow}>
                      <Ionicons name="checkmark-circle" size={17} color={COLORS.success} />
                      <Text style={styles.checkItem}>{item}</Text>
                    </View>
                  ))}
                </View>
              ) : null}

              {turn.answer.feeInfo || turn.answer.processingTime ? (
                <View style={styles.metaGrid}>
                  {turn.answer.feeInfo ? (
                    <View style={styles.metaCard}>
                      <Text style={styles.metaLabel}>Lệ phí</Text>
                      <Text style={styles.metaValue}>{turn.answer.feeInfo}</Text>
                    </View>
                  ) : null}
                  {turn.answer.processingTime ? (
                    <View style={styles.metaCard}>
                      <Text style={styles.metaLabel}>Thời gian giải quyết</Text>
                      <Text style={styles.metaValue}>{turn.answer.processingTime}</Text>
                    </View>
                  ) : null}
                </View>
              ) : null}

              {turn.answer.citations && turn.answer.citations.length > 0 ? (
                <View style={styles.citationBox}>
                  <Text style={styles.citationTitle}>Căn cứ pháp lý</Text>
                  {turn.answer.citations.map((c, idx) => (
                    <Text key={idx} style={styles.citationItem}>
                      • {c.documentName} — {c.articleRef}
                    </Text>
                  ))}
                </View>
              ) : null}
            </View>
          </View>
        ))}
      </ScrollView>

      <View style={styles.composerBar}>
        <View style={styles.composerInner}>
          <TextInput
            style={styles.input}
            value={question}
            onChangeText={setQuestion}
            placeholder="Nhập câu hỏi thủ tục hành chính..."
            placeholderTextColor={COLORS.textLight}
            multiline
            onSubmitEditing={() => handleAsk()}
          />
          <Pressable
            style={({ pressed }) => [
              styles.sendBtn,
              (!question.trim() || loading) && { opacity: 0.5 },
              pressed && { opacity: 0.85 },
            ]}
            onPress={() => handleAsk()}
            disabled={!question.trim() || loading}
          >
            <Ionicons name="send" size={19} color={COLORS.white} />
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg, width: '100%', overflow: 'hidden' },
  container: { padding: 16, paddingBottom: 24, maxWidth: 640, width: '100%', alignSelf: 'center' },
  introCard: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: COLORS.primarySoft,
    padding: 13,
    borderRadius: 12,
    marginBottom: 14,
  },
  introText: { flex: 1, fontSize: 13, color: COLORS.primary, lineHeight: 19 },
  label: { fontSize: 13, fontWeight: '700', color: COLORS.textMuted, marginBottom: 8, textTransform: 'uppercase' },
  chipsList: { gap: 8, marginBottom: 16, width: '100%' },
  chip: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    width: '100%',
    maxWidth: '100%',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  chipText: { flex: 1, flexShrink: 1, fontSize: 13.5, color: COLORS.primary, fontWeight: '600', lineHeight: 19 },
  loadingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.card,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  loadingText: { fontSize: 13.5, color: COLORS.textMuted, fontWeight: '600' },
  errorText: { color: COLORS.accent, marginBottom: 12, fontSize: 13.5, fontWeight: '600' },
  turnBlock: { gap: 8, marginBottom: 16, width: '100%' },
  userBubble: {
    alignSelf: 'flex-end',
    maxWidth: '88%',
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    borderBottomRightRadius: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  userBubbleText: { color: COLORS.white, fontSize: 14.5, lineHeight: 20 },
  answerCard: {
    width: '100%',
    backgroundColor: COLORS.card,
    borderRadius: 15,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW,
  },
  answerHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  answerHeaderText: { flex: 1, fontSize: 14, fontWeight: '700', color: COLORS.primary },
  answerText: { fontSize: 14.5, color: COLORS.text, lineHeight: 22 },
  checklistBox: {
    marginTop: 14,
    backgroundColor: COLORS.successSoft,
    borderRadius: 11,
    padding: 12,
    gap: 7,
  },
  subHeading: { fontSize: 13.5, fontWeight: '700', color: COLORS.success },
  checkRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  checkItem: { flex: 1, fontSize: 13.5, color: COLORS.text, lineHeight: 19 },
  metaGrid: { flexDirection: 'row', gap: 10, marginTop: 12 },
  metaCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  metaLabel: { fontSize: 11.5, color: COLORS.textMuted, fontWeight: '600' },
  metaValue: { fontSize: 13, color: COLORS.text, fontWeight: '700', marginTop: 3 },
  citationBox: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  citationTitle: { fontSize: 12, fontWeight: '700', color: COLORS.textMuted, marginBottom: 4 },
  citationItem: { fontSize: 12.5, color: COLORS.textLight, lineHeight: 18 },
  composerBar: {
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    width: '100%',
  },
  composerInner: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    maxHeight: 100,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: COLORS.text,
  },
  sendBtn: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
