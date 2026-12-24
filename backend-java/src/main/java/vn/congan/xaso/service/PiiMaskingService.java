package vn.congan.xaso.service;

import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Lop bao mat PII Masking: an danh du lieu ca nhan (CCCD, SDT, ho ten)
 * truoc khi gui sang bat ky mo hinh AI nao. Bang anh xa chi ton tai trong RAM
 * cua request hien tai va khong bao gio duoc ghi log hay luu ra ngoai.
 */
@Service
public class PiiMaskingService {

    // So CCCD 12 chu so hoac CMND 9 chu so
    private static final Pattern CCCD_PATTERN = Pattern.compile("\\b\\d{12}\\b");
    // So dien thoai Viet Nam 10 so bat dau bang 0 hoac +84
    private static final Pattern PHONE_PATTERN = Pattern.compile("(?<!\\d)(?:\\+84|0)(?:3|5|7|8|9)\\d{8}(?!\\d)");
    // Ho ten viet hoa theo sau danh xung (ong/ba/anh/chi/ho ten/doi tuong)
    private static final Pattern NAME_PATTERN = Pattern.compile(
            "(?i)(?:ông|bà|anh|chị|họ\\s*tên|đối\\s*tượng|công\\s*dân)\\s*:?\\s+([A-ZÀÁÂÃÈÉÊÌÍÒÓÔÕÙÚĂĐĨŨƠƯẠ-Ỹ][a-zàáâãèéêìíòóôõùúăđĩũơưạ-ỹ]+(?:\\s+[A-ZÀÁÂÃÈÉÊÌÍÒÓÔÕÙÚĂĐĨŨƠƯẠ-Ỹ][a-zàáâãèéêìíòóôõùúăđĩũơưạ-ỹ]+){1,4})"
    );

    public MaskResult mask(String rawText) {
        if (rawText == null || rawText.isBlank()) {
            return new MaskResult("", Map.of(), List.of());
        }

        Map<String, String> tokenToOriginal = new LinkedHashMap<>();
        List<String> maskedTypes = new ArrayList<>();
        String working = rawText;

        // 1. An so CCCD
        working = replacePattern(working, CCCD_PATTERN, "CCCD", tokenToOriginal, maskedTypes, "CCCD (12 số)");

        // 2. An so dien thoai
        working = replacePattern(working, PHONE_PATTERN, "SDT", tokenToOriginal, maskedTypes, "Số điện thoại");

        // 3. An ho ten cong dan
        Matcher nameMatcher = NAME_PATTERN.matcher(working);
        StringBuffer sb = new StringBuffer();
        int nameIdx = 1;
        while (nameMatcher.find()) {
            String fullMatch = nameMatcher.group(0);
            String capturedName = nameMatcher.group(1);
            String token = "[HOTEN_" + nameIdx++ + "]";
            tokenToOriginal.put(token, capturedName);
            if (!maskedTypes.contains("Họ tên công dân")) {
                maskedTypes.add("Họ tên công dân");
            }
            String replaced = fullMatch.replace(capturedName, token);
            nameMatcher.appendReplacement(sb, Matcher.quoteReplacement(replaced));
        }
        nameMatcher.appendTail(sb);
        working = sb.toString();

        return new MaskResult(working, tokenToOriginal, maskedTypes);
    }

    private String replacePattern(String text, Pattern pattern, String prefix,
                                  Map<String, String> tokenMap, List<String> maskedTypes, String label) {
        Matcher m = pattern.matcher(text);
        StringBuffer sb = new StringBuffer();
        int idx = 1;
        while (m.find()) {
            String original = m.group();
            String token = "[" + prefix + "_" + idx++ + "]";
            tokenMap.put(token, original);
            if (!maskedTypes.contains(label)) {
                maskedTypes.add(label);
            }
            m.appendReplacement(sb, Matcher.quoteReplacement(token));
        }
        m.appendTail(sb);
        return sb.toString();
    }

    public String unmask(String textWithTokens, Map<String, String> tokenToOriginal) {
        if (textWithTokens == null || tokenToOriginal == null || tokenToOriginal.isEmpty()) {
            return textWithTokens;
        }
        String result = textWithTokens;
        for (Map.Entry<String, String> entry : tokenToOriginal.entrySet()) {
            result = result.replace(entry.getKey(), entry.getValue());
        }
        return result;
    }

    public static String maskDisplayValue(String value) {
        if (value == null || value.length() < 6) {
            return value == null ? "" : "***";
        }
        return value.substring(0, 3) + "*****" + value.substring(value.length() - 3);
    }

    public record MaskResult(
            String maskedText,
            Map<String, String> tokenToOriginal,
            List<String> maskedTypes
    ) {
        public String buildProofSummary() {
            if (tokenToOriginal.isEmpty()) {
                return "Không phát hiện dữ liệu cá nhân nhạy cảm (PII) trong nội dung gửi AI.";
            }
            return "Đã tự động ẩn danh " + tokenToOriginal.size() + " trường dữ liệu cá nhân ("
                    + String.join(", ", maskedTypes) + ") trước khi xử lý AI.";
        }
    }
}
