package vn.congan.xaso.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;
import vn.congan.xaso.entity.CitizenReport;

import java.util.List;

/**
 * AI tu dong sang loc tin rac, cham muc do khan cap (KHAN_CAP / CAN_XU_LY / TIN_RAC)
 * va goi y quy trinh xu ly ban dau cho Can bo Cong an xa.
 */
@Service
public class ReportTriageService {

    private static final List<String> URGENT_KEYWORDS = List.of(
            "danh nhau", "dam chem", "hung khi", "dao", "sung", "cuop", "chay no",
            "hoa hoan", "giet", "hanh hung", "bat coc", "ma tuy", "de doa tinh mang",
            "tai nan nghiem trong", "gay roi", "bao luc"
    );

    private static final List<String> SPAM_KEYWORDS = List.of(
            "ban sim", "cho vay lai", "quang cao", "trung thuong", "tuyen ctv",
            "nha cai", "ca cuoc", "giam gia soc", "spam", "test thu cho vui"
    );

    private final PiiMaskingService piiMaskingService;
    private final LlmClient llmClient;
    private final ObjectMapper objectMapper;

    public ReportTriageService(PiiMaskingService piiMaskingService, LlmClient llmClient, ObjectMapper objectMapper) {
        this.piiMaskingService = piiMaskingService;
        this.llmClient = llmClient;
        this.objectMapper = objectMapper;
    }

    public TriageResult classify(String title, String description, String category) {
        String combined = (title == null ? "" : title) + ". " + (description == null ? "" : description);
        String safeText = piiMaskingService.mask(combined).maskedText();

        // Thu goi LLM truoc neu dang bat che do Cloud/Ollama
        String systemPrompt = """
                Bạn là AI phân loại tin báo an ninh trật tự của Công an cấp xã.
                Chỉ trả về duy nhất JSON hợp lệ (không markdown) với các khóa:
                {"priority":"KHAN_CAP|CAN_XU_LY|TIN_RAC","summary":"tóm tắt 1 câu <= 25 từ","suggestedAction":"gợi ý hành động ban đầu cho CSKV <= 35 từ"}
                """;
        var llmResp = llmClient.complete(systemPrompt, "Loại: " + category + "\nNội dung: " + safeText);
        if (llmResp.isPresent()) {
            try {
                String cleaned = llmResp.get().replaceAll("(?s)```json|```", "").trim();
                JsonNode node = objectMapper.readTree(cleaned);
                CitizenReport.Priority priority = CitizenReport.Priority.valueOf(node.path("priority").asText("CAN_XU_LY"));
                String summary = node.path("summary").asText(title);
                String action = node.path("suggestedAction").asText("Xác minh tin báo theo quy trình.");
                return new TriageResult(priority, summary, action);
            } catch (Exception ignored) {
                // Fallback xuong rule ben duoi
            }
        }

        // Rule phan loai thong minh (chay ngay ca khi offline)
        String norm = LegalRagService.normalize(combined);
        for (String kw : SPAM_KEYWORDS) {
            if (norm.contains(kw)) {
                return new TriageResult(
                        CitizenReport.Priority.TIN_RAC,
                        "Phát hiện dấu hiệu tin rác / quảng cáo không thuộc thẩm quyền ANTT.",
                        "Đánh dấu lọc rác tự động, lưu nhật ký theo dõi chống spam."
                );
            }
        }

        for (String kw : URGENT_KEYWORDS) {
            if (norm.contains(kw)) {
                return new TriageResult(
                        CitizenReport.Priority.KHAN_CAP,
                        "Cảnh báo khẩn cấp ANTT: " + truncate(title, 90),
                        "Báo cáo ngay Chỉ huy xã, cử tổ tuần tra/CSKV xuống hiện trường bảo vệ hiện trường và lập biên bản ban đầu."
                );
            }
        }

        String defaultAction = switch (category == null ? "" : category.toUpperCase()) {
            case "CU_TRU" -> "Phân công CSKV phụ trách địa bàn kiểm tra thực tế nhân hộ khẩu, đối chiếu cơ sở dữ liệu cư trú.";
            case "LUA_DAO" -> "Liên hệ hướng dẫn công dân bảo toàn chứng cứ (sao kê, tin nhắn) và lập biên bản tiếp nhận tố giác theo TTLT 01/2017.";
            default -> "Chuyển CSKV phụ trách khu vực xác minh sơ bộ trong ngày và cập nhật kết quả lên hệ thống.";
        };

        return new TriageResult(
                CitizenReport.Priority.CAN_XU_LY,
                "Tin báo " + (category == null ? "ANTT" : category) + ": " + truncate(title, 90),
                defaultAction
        );
    }

    private String truncate(String s, int max) {
        if (s == null) return "";
        return s.length() <= max ? s : s.substring(0, max) + "...";
    }

    public record TriageResult(CitizenReport.Priority priority, String summary, String suggestedAction) {}
}
