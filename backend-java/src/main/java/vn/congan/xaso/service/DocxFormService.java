package vn.congan.xaso.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.apache.poi.xwpf.usermodel.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Map;

/**
 * Trich xuat thong tin vu viec tu mo ta cua can bo (qua lop PII Masking)
 * va sinh file bien ban Word (.docx) chuan the thuc Nghi dinh 30/2020/ND-CP.
 */
@Service
public class DocxFormService {

    private final PiiMaskingService piiMaskingService;
    private final LlmClient llmClient;
    private final ObjectMapper objectMapper;
    private final String unitName;
    private final String provinceName;

    public DocxFormService(
            PiiMaskingService piiMaskingService,
            LlmClient llmClient,
            ObjectMapper objectMapper,
            @Value("${app.unit.name:ĐỒN CA KCN BẮC ĐỒNG PHÚ}") String unitName,
            @Value("${app.unit.province-name:CÔNG AN THÀNH PHỐ ĐỒNG NAI}") String provinceName) {
        this.piiMaskingService = piiMaskingService;
        this.llmClient = llmClient;
        this.objectMapper = objectMapper;
        this.unitName = unitName;
        this.provinceName = provinceName;
    }

    /**
     * Phan tich mo ta vu viec (da che PII truoc khi goi AI), sau do lap lai gia tri goc tai Backend.
     */
    public ExtractedFormDraft extractDraft(String rawNarrative, String formType) {
        PiiMaskingService.MaskResult masked = piiMaskingService.mask(rawNarrative);

        String defaultTitle = switch (formType == null ? "VPHC" : formType.toUpperCase()) {
            case "TO_GIAC" -> "BIÊN BẢN TIẾP NHẬN NGUỒN TIN VỀ TỘI PHẠM";
            case "KIEM_TRA_CU_TRU" -> "BIÊN BẢN KIỂM TRA CƯ TRÚ";
            default -> "BIÊN BẢN VI PHẠM HÀNH CHÍNH";
        };

        String personToken = findFirstToken(masked.tokenToOriginal(), "[HOTEN_");
        String cccdToken = findFirstToken(masked.tokenToOriginal(), "[CCCD_");
        String phoneToken = findFirstToken(masked.tokenToOriginal(), "[SDT_");

        String legalBasis = detectLegalBasis(rawNarrative, formType);
        String penalty = detectPenalty(rawNarrative, formType);
        String location = extractLocation(masked.maskedText());
        String violationSummary = masked.maskedText();

        // Neu bat LLM Cloud/Ollama -> dung AI trich xuat chuan hon tren ban DA AN DANH
        String systemPrompt = """
                Bạn là trợ lý soạn thảo biên bản của Đồn Công an KCN Bắc Đồng Phú. Dữ liệu đầu vào có thể chứa token ẩn danh như [HOTEN_1], [CCCD_1], [SDT_1].
                QUY TẮC BẮT BUỘC:
                - Nếu đầu vào KHÔNG có thông tin họ tên/CCCD/SĐT thì trả về chuỗi rỗng "" (tuyệt đối KHÔNG tự bịa ra [CCCD_1] hay [HOTEN_1]).
                - Chỉ giữ nguyên token nào THỰC SỰ xuất hiện trong đầu vào.
                - Không dùng ký tự markdown (** hoặc *).
                Trả về duy nhất JSON hợp lệ:
                {"formTitle":"...","citizenName":"","citizenCccd":"","citizenPhone":"","location":"...","summary":"tóm tắt hành vi trang trọng","legalBasis":"Điều, Khoản, Nghị định áp dụng","expectedPenalty":"khung phạt dự kiến"}
                """;
        var llmResp = llmClient.complete(systemPrompt, "Loại biểu mẫu: " + defaultTitle + "\nNội dung: " + masked.maskedText());
        if (llmResp.isPresent()) {
            try {
                String cleaned = llmResp.get().replaceAll("(?s)```json|```", "").trim();
                JsonNode node = objectMapper.readTree(cleaned);
                defaultTitle = node.path("formTitle").asText(defaultTitle);
                personToken = node.path("citizenName").asText(personToken);
                cccdToken = node.path("citizenCccd").asText(cccdToken);
                phoneToken = node.path("citizenPhone").asText(phoneToken);
                location = node.path("location").asText(location);
                violationSummary = node.path("summary").asText(violationSummary);
                legalBasis = node.path("legalBasis").asText(legalBasis);
                penalty = node.path("expectedPenalty").asText(penalty);
            } catch (Exception ignored) {
            }
        }

        // Lap lai du lieu that ngay trong RAM va xoa sach cac token gia neu LLM tu chen
        Map<String, String> map = masked.tokenToOriginal();
        return new ExtractedFormDraft(
                defaultTitle,
                cleanUnresolvedToken(piiMaskingService.unmask(personToken, map)),
                cleanUnresolvedToken(piiMaskingService.unmask(cccdToken, map)),
                cleanUnresolvedToken(piiMaskingService.unmask(phoneToken, map)),
                cleanUnresolvedToken(piiMaskingService.unmask(location, map)),
                cleanUnresolvedToken(piiMaskingService.unmask(violationSummary, map)),
                legalBasis,
                penalty,
                masked.maskedText(),
                masked.buildProofSummary()
        );
    }

    private String cleanUnresolvedToken(String val) {
        if (val == null) return "";
        String cleaned = val.replaceAll("\\[(?:HOTEN|CCCD|SDT)_\\d+\\]", "").trim();
        if (cleaned.equalsIgnoreCase("null") || cleaned.equalsIgnoreCase("không rõ") || cleaned.equalsIgnoreCase("chưa có")) {
            return "";
        }
        return cleaned;
    }

    public byte[] generateDocx(FormRenderRequest req, String officerFullName, String officerRank) throws IOException {
        try (XWPFDocument doc = new XWPFDocument(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            // 1. Quoc hieu & Ten don vi (bang 2 cot khong vien)
            XWPFTable headerTable = doc.createTable(1, 2);
            headerTable.removeBorders();
            headerTable.setWidth("100%");

            XWPFTableCell left = headerTable.getRow(0).getCell(0);
            setCellText(left, provinceName + "\n" + unitName + "\n-------", true, ParagraphAlignment.CENTER, 11);

            XWPFTableCell right = headerTable.getRow(0).getCell(1);
            setCellText(right, "CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM\nĐộc lập - Tự do - Hạnh phúc\n---------------", true, ParagraphAlignment.CENTER, 11);

            addBlankLine(doc);

            // 2. Tieu de bien ban
            XWPFParagraph titleP = doc.createParagraph();
            titleP.setAlignment(ParagraphAlignment.CENTER);
            XWPFRun titleRun = titleP.createRun();
            titleRun.setBold(true);
            titleRun.setFontFamily("Times New Roman");
            titleRun.setFontSize(14);
            titleRun.setText(req.formTitle() != null && !req.formTitle().isBlank() ? req.formTitle().toUpperCase() : "BIÊN BẢN LÀM VIỆC");

            String nowStr = LocalDateTime.now().format(DateTimeFormatter.ofPattern("HH 'giờ' mm 'phút, ngày' dd 'tháng' MM 'năm' yyyy"));
            addBodyParagraph(doc, "Hôm nay, vào hồi " + nowStr + ".", false);
            addBodyParagraph(doc, "Tại địa điểm: " + safe(req.location(), "Trụ sở " + unitName) + ".", false);
            addBodyParagraph(doc, "Chúng tôi gồm:", true);
            addBodyParagraph(doc, "1. Người lập biên bản: ............................................ – Chức vụ: " + safe(officerFullName, "Cán bộ") + " " + unitName + ".", false);
            addBodyParagraph(doc, "2. Ông/Bà có liên quan: " + safe(req.citizenName(), "............................................"), false);
            if (req.dateOfBirth() != null && !req.dateOfBirth().isBlank()) {
                addBodyParagraph(doc, "   - Ngày sinh: " + req.dateOfBirth() + (req.gender() != null && !req.gender().isBlank() ? "   |   Giới tính: " + req.gender() : ""), false);
            }
            addBodyParagraph(doc, "   - Số CCCD/Định danh cá nhân: " + safe(req.citizenCccd(), "...................................."), false);
            if (req.permanentAddress() != null && !req.permanentAddress().isBlank()) {
                addBodyParagraph(doc, "   - Nơi thường trú: " + req.permanentAddress(), false);
            }
            addBodyParagraph(doc, "   - Số điện thoại liên hệ: " + safe(req.citizenPhone(), "...................................."), false);

            addBodyParagraph(doc, "Tiến hành lập biên bản với nội dung sự việc như sau:", true);
            if (req.reason() != null && !req.reason().isBlank()) {
                addBodyParagraph(doc, "Lý do lập biên bản / Hành vi vi phạm:", true);
                addBodyParagraph(doc, req.reason(), false);
            }
            addBodyParagraph(doc, "Diễn biến, tóm tắt vụ việc:", true);
            addBodyParagraph(doc, safe(req.summary(), ""), false);

            if (req.legalBasis() != null && !req.legalBasis().isBlank()) {
                addBodyParagraph(doc, "Căn cứ pháp lý áp dụng:", true);
                addBodyParagraph(doc, req.legalBasis(), false);
            }
            if (req.expectedPenalty() != null && !req.expectedPenalty().isBlank()) {
                addBodyParagraph(doc, "Biện pháp xử lý / Khung phạt tham khảo:", true);
                addBodyParagraph(doc, req.expectedPenalty(), false);
            }
            if (req.citizenStatement() != null && !req.citizenStatement().isBlank()) {
                addBodyParagraph(doc, "Ý kiến trình bày của người liên quan / người vi phạm:", true);
                addBodyParagraph(doc, req.citizenStatement(), false);
            }

            addBodyParagraph(doc, "Biên bản được lập xong hồi ...... giờ ...... phút cùng ngày, đã đọc lại cho những người có tên trên cùng nghe, công nhận đúng sự thật và cùng ký tên xác nhận dưới đây.", false);
            addBlankLine(doc);

            // 3. Khu vuc ky ten
            XWPFTable signTable = doc.createTable(1, 2);
            signTable.removeBorders();
            signTable.setWidth("100%");
            setCellText(signTable.getRow(0).getCell(0), "NGƯỜI LIÊN QUAN / VI PHẠM\n(Ký, ghi rõ họ tên)\n\n\n\n" + safe(req.citizenName(), ""), true, ParagraphAlignment.CENTER, 11);
            setCellText(signTable.getRow(0).getCell(1), "NGƯỜI LẬP BIÊN BẢN\n(Ký, ghi rõ họ tên)\n\n\n\n", true, ParagraphAlignment.CENTER, 11);

            doc.write(out);
            return out.toByteArray();
        }
    }

    private void setCellText(XWPFTableCell cell, String multilineText, boolean bold, ParagraphAlignment align, int fontSize) {
        cell.removeParagraph(0);
        for (String line : multilineText.split("\n", -1)) {
            XWPFParagraph p = cell.addParagraph();
            p.setAlignment(align);
            p.setSpacingAfter(20);
            XWPFRun run = p.createRun();
            run.setFontFamily("Times New Roman");
            run.setFontSize(fontSize);
            run.setBold(bold);
            run.setText(line);
        }
    }

    private void addBodyParagraph(XWPFDocument doc, String text, boolean bold) {
        XWPFParagraph p = doc.createParagraph();
        p.setSpacingAfter(100);
        XWPFRun run = p.createRun();
        run.setFontFamily("Times New Roman");
        run.setFontSize(13);
        run.setBold(bold);
        run.setText(text);
    }

    private void addBlankLine(XWPFDocument doc) {
        doc.createParagraph();
    }

    private String findFirstToken(Map<String, String> map, String prefix) {
        return map.keySet().stream().filter(k -> k.startsWith(prefix)).findFirst().orElse("");
    }

    private String detectLegalBasis(String raw, String formType) {
        String norm = LegalRagService.normalize(raw);
        if (norm.contains("lao dong nuoc ngoai") || norm.contains("giay phep lao dong") || norm.contains("393")) {
            return "Mục 3 Chương XI (Điều 151 - 157) Bộ luật Lao động 2019 và Nghị định 393/2026/NĐ-CP quy định chi tiết về người lao động nước ngoài làm việc tại Việt Nam.";
        }
        if (norm.contains("nuoc ngoai") || norm.contains("ho chieu") || norm.contains("87/2026") || norm.contains("chuyen gia")) {
            return "Điều 33 Luật Nhập cảnh, xuất cảnh, quá cảnh, cư trú của người nước ngoài tại Việt Nam (sửa đổi 2019, 2023), Thông tư 87/2026/TT-BCA và Điều 18 Nghị định 144/2021/NĐ-CP.";
        }
        if ("TO_GIAC".equalsIgnoreCase(formType) || norm.contains("to giac") || norm.contains("lua dao") || norm.contains("trom")) {
            return "Điều 145, Điều 146 Bộ luật Tố tụng hình sự 2015 và Thông tư liên tịch 01/2017/TTLT-BCA-BQP-BTC-BNN&PTNT-VKSNDTC.";
        }
        if (norm.contains("tam tru") || norm.contains("luu tru") || norm.contains("cu tru") || norm.contains("nha tro")) {
            return "Điểm a, b Khoản 1 Điều 9 Nghị định 144/2021/NĐ-CP ngày 31/12/2021 của Chính phủ quy định xử phạt vi phạm hành chính trong lĩnh vực ANTT.";
        }
        if (norm.contains("gay roi") || norm.contains("danh nhau") || norm.contains("on ao") || norm.contains("karaoke")) {
            return "Điều 7 Nghị định 144/2021/NĐ-CP quy định xử phạt hành vi vi phạm quy định về trật tự công cộng.";
        }
        return "Nghị định 144/2021/NĐ-CP và Luật Xử lý vi phạm hành chính (sửa đổi, bổ sung 2020).";
    }

    private String detectPenalty(String raw, String formType) {
        String norm = LegalRagService.normalize(raw);
        if (norm.contains("lao dong nuoc ngoai") || norm.contains("giay phep lao dong") || norm.contains("393")) {
            return "Lập biên bản kiểm tra việc chấp hành Nghị định 393/2026/NĐ-CP, yêu cầu doanh nghiệp xuất trình Giấy phép lao động / xác nhận miễn GPLĐ và phối hợp Sở Nội vụ xử lý theo thẩm quyền.";
        }
        if (norm.contains("nuoc ngoai") || norm.contains("ho chieu") || norm.contains("87/2026")) {
            return "Phạt tiền từ 3.000.000 đồng đến 5.000.000 đồng đối với cá nhân (gấp 2 lần đối với tổ chức) theo Điều 18 Nghị định 144/2021/NĐ-CP; yêu cầu khai báo tạm trú ngay theo Thông tư 87/2026/TT-BCA.";
        }
        if ("TO_GIAC".equalsIgnoreCase(formType)) {
            return "Tiếp nhận, phân loại sơ bộ và chuyển Cơ quan Cảnh sát điều tra có thẩm quyền trong thời hạn luật định (không quá 24 giờ đối với trường hợp khẩn cấp/bắt quả tang).";
        }
        if (norm.contains("tam tru") || norm.contains("luu tru") || norm.contains("cu tru")) {
            return "Phạt tiền từ 500.000 đồng đến 1.000.000 đồng đối với cá nhân (mức phạt đối với tổ chức gấp 2 lần); yêu cầu thực hiện khai báo cư trú đúng quy định.";
        }
        if (norm.contains("gay roi") || norm.contains("danh nhau")) {
            return "Phạt tiền từ 1.000.000 đồng đến 2.000.000 đồng (hoặc cao hơn tùy mức độ); lập hồ sơ xác minh ban đầu.";
        }
        return "Áp dụng theo khung phạt tại Nghị định 144/2021/NĐ-CP thuộc thẩm quyền Trưởng Đồn Công an KCN.";
    }

    private String extractLocation(String text) {
        if (text == null) return "";
        int idx = text.toLowerCase().indexOf("tại ");
        if (idx >= 0) {
            String sub = text.substring(idx + 4).trim();
            int comma = sub.indexOf(',');
            int dot = sub.indexOf('.');
            int end = sub.length();
            if (comma > 0) end = Math.min(end, comma);
            if (dot > 0) end = Math.min(end, dot);
            return sub.substring(0, Math.min(end, 100)).trim();
        }
        return "KCN Bắc Đồng Phú, Phường Đồng Phú, Thành phố Đồng Nai";
    }

    private String safe(String v, String fallback) {
        return (v == null || v.isBlank()) ? fallback : v;
    }

    public record ExtractedFormDraft(
            String formTitle,
            String citizenName,
            String citizenCccd,
            String citizenPhone,
            String location,
            String summary,
            String legalBasis,
            String expectedPenalty,
            String maskedPromptSentToAi,
            String piiMaskingProof
    ) {}

    public record FormRenderRequest(
            String formTitle,
            String citizenName,
            String citizenCccd,
            String citizenPhone,
            String dateOfBirth,
            String gender,
            String permanentAddress,
            String location,
            String reason,
            String summary,
            String legalBasis,
            String expectedPenalty,
            String citizenStatement
    ) {}
}
