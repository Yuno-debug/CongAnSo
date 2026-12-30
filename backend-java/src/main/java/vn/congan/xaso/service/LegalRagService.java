package vn.congan.xaso.service;

import org.springframework.stereotype.Service;
import vn.congan.xaso.entity.LegalChunk;
import vn.congan.xaso.repository.LegalChunkRepository;

import java.text.Normalizer;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Dich vu RAG tra cuu phap luat & thu tuc hanh chinh cho Cong an cap xa.
 * Bat buoc trich dan nguon luat goc, chong bia dat (Hallucination Guardrail),
 * va luon an danh PII truoc khi gui sang LLM.
 */
@Service
public class LegalRagService {

    private final LegalChunkRepository legalChunkRepository;
    private final PiiMaskingService piiMaskingService;
    private final LlmClient llmClient;

    public LegalRagService(LegalChunkRepository legalChunkRepository,
                           PiiMaskingService piiMaskingService,
                           LlmClient llmClient) {
        this.legalChunkRepository = legalChunkRepository;
        this.piiMaskingService = piiMaskingService;
        this.llmClient = llmClient;
    }

    public RagAnswer ask(String question, boolean isOfficerMode) {
        // 1. An danh PII trong cau hoi truoc khi xu ly
        PiiMaskingService.MaskResult masked = piiMaskingService.mask(question);
        String safeQuestion = masked.maskedText();

        // 2. Truy xuat kho tri thuc phap luat theo vai tro
        List<LegalChunk.Audience> allowedAudiences = isOfficerMode
                ? List.of(LegalChunk.Audience.ALL, LegalChunk.Audience.OFFICER)
                : List.of(LegalChunk.Audience.ALL, LegalChunk.Audience.CITIZEN);
        List<LegalChunk> allChunks = legalChunkRepository.findByAudienceIn(allowedAudiences);

        List<ScoredChunk> ranked = rankChunks(safeQuestion, allChunks);
        List<LegalChunk> topChunks = ranked.stream()
                .filter(sc -> sc.score() >= 6.0)
                .limit(3)
                .map(ScoredChunk::chunk)
                .toList();

        // Guardrail: Neu khong tim thay can cu trong kho luat -> tu choi lich su, khong bia!
        if (topChunks.isEmpty()) {
            return new RagAnswer(
                    "Hiện tại câu hỏi của bạn chưa có căn cứ trực tiếp trong kho văn bản pháp luật Công an cấp xã đã nạp. "
                            + "Vui lòng nêu rõ hơn tên thủ tục/hành vi (ví dụ: đăng ký tạm trú, phạt không khai báo lưu trú, tiếp nhận tố giác tội phạm, VNeID) "
                            + "hoặc liên hệ trực ban Công an xã để được hướng dẫn chính xác.",
                    List.of(),
                    List.of(),
                    null,
                    null,
                    masked.buildProofSummary(),
                    llmClient.getActiveModelLabel(),
                    isOfficerMode ? "Gợi ý tham khảo từ Trợ lý AI – Cán bộ cần đối chiếu văn bản gốc trước khi áp dụng." : null
            );
        }

        LegalChunk primary = topChunks.get(0);
        List<Citation> citations = topChunks.stream()
                .map(c -> new Citation(c.getDocumentName(), c.getArticleRef()))
                .toList();

        List<String> checklist = primary.getChecklistItems() == null || primary.getChecklistItems().isBlank()
                ? List.of()
                : Arrays.stream(primary.getChecklistItems().split("\\|"))
                .map(String::trim)
                .filter(s -> !s.isBlank())
                .toList();

        // 3. Goi LLM neu dang bat che do OPENAI_COMPATIBLE hoac OLLAMA
        String contextText = topChunks.stream()
                .map(c -> "[" + c.getDocumentName() + " - " + c.getArticleRef() + "]\n" + c.getContent())
                .collect(Collectors.joining("\n\n---\n\n"));

        String systemPrompt = isOfficerMode
                ? "Bạn là Trợ lý ảo nghiệp vụ Đồn Công an KCN Bắc Đồng Phú. Chỉ trả lời dựa trên NGỮ CẢNH PHÁP LUẬT bên dưới, trình bày ngắn gọn theo từng bước (Bước 1, 2, 3), trích dẫn chính xác Điều/Khoản. Tuyệt đối KHÔNG dùng ký tự markdown (** , * , # , `), KHÔNG viết IN HOA toàn bộ từ để nhấn mạnh, chỉ dùng gạch đầu dòng '- ' bằng văn bản thuần."
                : "Bạn là Trợ lý ảo hỗ trợ Nhân dân và doanh nghiệp của Đồn Công an KCN Bắc Đồng Phú. Chỉ trả lời dựa trên NGỮ CẢNH bên dưới bằng tiếng Việt rõ ràng, lịch sự, dễ hiểu trên điện thoại. Tuyệt đối KHÔNG dùng ký tự markdown (** , * , # , `), KHÔNG viết IN HOA toàn bộ từ (như NGAY), chỉ trình bày văn bản thuần với dấu gạch đầu dòng '- '. Tuyệt đối không bịa đặt quy định.";

        String userPrompt = "NGỮ CẢNH PHÁP LUẬT:\n" + contextText + "\n\nCÂU HỎI: " + safeQuestion;

        String rawAnswer = llmClient.complete(systemPrompt, userPrompt)
                .orElseGet(() -> buildGroundedLocalAnswer(primary, topChunks, isOfficerMode));
        String answer = cleanAiMarkdown(rawAnswer);

        return new RagAnswer(
                answer,
                checklist,
                citations,
                primary.getFeeInfo(),
                primary.getProcessingTime(),
                masked.buildProofSummary(),
                llmClient.getActiveModelLabel(),
                isOfficerMode
                        ? "Gợi ý tham khảo từ Trợ lý AI – Cán bộ cần kiểm tra lại căn cứ pháp lý trước khi ký ban hành."
                        : "Thông tin mang tính hướng dẫn thủ tục hành chính cấp xã. Mang theo CCCD gắn chip/VNeID khi đến trụ sở."
        );
    }

    private String cleanAiMarkdown(String text) {
        if (text == null) return "";
        return text
                .replaceAll("\\*\\*(.*?)\\*\\*", "$1")
                .replaceAll("__(.*?)__", "$1")
                .replaceAll("(?m)^\\s*#{1,6}\\s*", "")
                .replaceAll("(?m)^\\s*\\*\\s+", "- ")
                .replace("`", "")
                .replace("**", "")
                .replaceAll("\\n{3,}", "\n\n")
                .trim();
    }

    private String buildGroundedLocalAnswer(LegalChunk primary, List<LegalChunk> topChunks, boolean isOfficerMode) {
        StringBuilder sb = new StringBuilder();
        if (isOfficerMode) {
            sb.append("Căn cứ áp dụng chính: ").append(primary.getDocumentName())
                    .append(" (").append(primary.getArticleRef()).append(").\n\n");
        } else {
            sb.append("Hướng dẫn thực hiện (").append(primary.getArticleRef()).append("):\n\n");
        }
        sb.append(primary.getContent());
        if (topChunks.size() > 1) {
            sb.append("\n\nTham khảo liên quan: ");
            sb.append(topChunks.stream().skip(1)
                    .map(c -> c.getDocumentName() + " - " + c.getArticleRef())
                    .collect(Collectors.joining("; ")));
        }
        return sb.toString();
    }

    private List<ScoredChunk> rankChunks(String query, List<LegalChunk> chunks) {
        String normalizedQuery = normalize(query);
        Set<String> queryBigrams = bigrams(normalizedQuery);
        Set<String> queryWords = new HashSet<>(Arrays.asList(normalizedQuery.split(" ")));

        List<ScoredChunk> scored = new ArrayList<>();
        for (LegalChunk chunk : chunks) {
            double score = 0;

            // 1. Khop chinh xac cum tu khoa nghiep vu (VD: "tam tru", "luu tru", "nghi dinh 144", "vneid", "ct07")
            if (chunk.getKeywords() != null) {
                for (String kw : chunk.getKeywords().split(",")) {
                    String nkw = normalize(kw);
                    if (nkw.length() < 3) continue;
                    if (nkw.contains(" ")) {
                        if (normalizedQuery.contains(nkw)) score += 8.0;
                    } else if (queryWords.contains(nkw)) {
                        score += 6.0;
                    }
                }
            }

            // 2. Khop bigram (cum 2 am tiet tieng Viet) de tranh nham don am tiet nhu "gia/bao/ngay"
            Set<String> docBigrams = bigrams(normalize(chunk.getDocumentName() + " " + chunk.getArticleRef()));
            Set<String> contentBigrams = bigrams(normalize(chunk.getContent()));
            for (String bg : queryBigrams) {
                if (docBigrams.contains(bg)) score += 4.0;
                if (contentBigrams.contains(bg)) score += 2.0;
            }

            scored.add(new ScoredChunk(chunk, score));
        }

        scored.sort(Comparator.comparingDouble(ScoredChunk::score).reversed());
        return scored;
    }

    private Set<String> bigrams(String normalized) {
        if (normalized == null || normalized.isBlank()) return Set.of();
        String[] words = normalized.split(" ");
        if (words.length < 2) return Set.of();
        Set<String> res = new HashSet<>();
        for (int i = 0; i < words.length - 1; i++) {
            res.add(words[i] + " " + words[i + 1]);
        }
        return res;
    }

    public static String normalize(String input) {
        if (input == null) return "";
        String lower = input.toLowerCase(Locale.ROOT).replace('đ', 'd');
        String decomposed = Normalizer.normalize(lower, Normalizer.Form.NFD);
        return decomposed.replaceAll("\\p{InCombiningDiacriticalMarks}+", "")
                .replaceAll("[^a-z0-9\\s]", " ")
                .replaceAll("\\s+", " ")
                .trim();
    }

    private Set<String> tokenize(String input) {
        String norm = normalize(input);
        if (norm.isBlank()) return Set.of();
        Set<String> stopWords = Set.of("la", "gi", "cua", "cho", "toi", "muon", "hoi", "ve", "can", "nhung", "thi", "co", "duoc", "khong", "the", "nao", "o", "tai", "va", "hay");
        return Arrays.stream(norm.split(" "))
                .filter(t -> !t.isBlank() && !stopWords.contains(t))
                .collect(Collectors.toSet());
    }

    private record ScoredChunk(LegalChunk chunk, double score) {}

    public record Citation(String documentName, String articleRef) {}

    public record RagAnswer(
            String answer,
            List<String> checklist,
            List<Citation> citations,
            String feeInfo,
            String processingTime,
            String piiMaskingProof,
            String aiModel,
            String disclaimer
    ) {}
}
