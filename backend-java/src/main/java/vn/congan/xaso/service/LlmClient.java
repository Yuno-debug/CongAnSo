package vn.congan.xaso.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Lop truu tuong goi AI (Model-Agnostic):
 *  - MOCK_LOCAL        : Chay ngay khong can API key (su dung kho RAG noi bo).
 *  - VERTEX_AI         : Goi Google Cloud Vertex AI Express Mode (key bat dau bang AQ.).
 *  - OPENAI_COMPATIBLE : Goi Gemini AI Studio (key AIza...) / OpenAI / vLLM noi bo.
 *  - OLLAMA            : Chay 100% On-Premise qua Ollama (qwen2.5:7b) khong ra Internet.
 */
@Service
public class LlmClient {

    private static final Logger log = LoggerFactory.getLogger(LlmClient.class);

    private final String mode;
    private final String baseUrl;
    private final String apiKey;
    private final String model;
    private final String ollamaBaseUrl;
    private final String ollamaModel;
    private final RestClient restClient;
    private final ObjectMapper objectMapper;

    public LlmClient(
            @Value("${app.ai.mode:MOCK_LOCAL}") String mode,
            @Value("${app.ai.base-url:https://generativelanguage.googleapis.com/v1beta/openai}") String baseUrl,
            @Value("${app.ai.api-key:}") String apiKey,
            @Value("${app.ai.model:gemini-3.5-flash-lite}") String model,
            @Value("${app.ai.ollama-base-url:http://localhost:11434}") String ollamaBaseUrl,
            @Value("${app.ai.ollama-model:qwen2.5:7b}") String ollamaModel,
            ObjectMapper objectMapper) {
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.mode = mode == null ? "MOCK_LOCAL" : mode.trim().toUpperCase();
        this.baseUrl = baseUrl;
        this.model = model;
        this.ollamaBaseUrl = ollamaBaseUrl;
        this.ollamaModel = ollamaModel;
        this.objectMapper = objectMapper;
        this.restClient = RestClient.builder().build();
    }

    public String getActiveMode() {
        return mode;
    }

    public String getActiveModelLabel() {
        return switch (mode) {
            case "VERTEX_AI" -> "Google Vertex AI (" + model + ")";
            case "OPENAI_COMPATIBLE" -> "Cloud/OpenAI-Compatible (" + model + ")";
            case "OLLAMA" -> "On-Premise Ollama (" + ollamaModel + ")";
            default -> "RAG Nội bộ (Mock Local - Sẵn sàng kết nối LLM)";
        };
    }

    /**
     * Goi LLM voi systemPrompt & userPrompt. Tra ve Optional.empty() khi o che do MOCK_LOCAL
     * hoac khi LLM ngoai tam gian doan (de he thong tu dong fallback muot ma).
     */
    public Optional<String> complete(String systemPrompt, String userPrompt) {
        if ("MOCK_LOCAL".equals(mode)) {
            return Optional.empty();
        }
        try {
            if ("VERTEX_AI".equals(mode) && !apiKey.isBlank()) {
                String endpoint = "https://aiplatform.googleapis.com/v1/publishers/google/models/"
                        + model + ":generateContent";
                Map<String, Object> body = Map.of(
                        "systemInstruction", Map.of("parts", List.of(Map.of("text", systemPrompt))),
                        "contents", List.of(Map.of(
                                "role", "user",
                                "parts", List.of(Map.of("text", userPrompt))
                        )),
                        "generationConfig", Map.of("temperature", 0.2)
                );
                String raw = restClient.post()
                        .uri(endpoint)
                        .header("x-goog-api-key", apiKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(body)
                        .retrieve()
                        .body(String.class);
                JsonNode root = objectMapper.readTree(raw);
                String content = root.path("candidates").path(0)
                        .path("content").path("parts").path(0).path("text").asText(null);
                return Optional.ofNullable(content).filter(s -> !s.isBlank());
            }

            if ("OLLAMA".equals(mode)) {
                Map<String, Object> body = Map.of(
                        "model", ollamaModel,
                        "stream", false,
                        "messages", List.of(
                                Map.of("role", "system", "content", systemPrompt),
                                Map.of("role", "user", "content", userPrompt)
                        )
                );
                String raw = restClient.post()
                        .uri(ollamaBaseUrl + "/api/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(body)
                        .retrieve()
                        .body(String.class);
                JsonNode root = objectMapper.readTree(raw);
                String content = root.path("message").path("content").asText(null);
                return Optional.ofNullable(content).filter(s -> !s.isBlank());
            }

            if ("OPENAI_COMPATIBLE".equals(mode) && !apiKey.isBlank()) {
                Map<String, Object> body = Map.of(
                        "model", model,
                        "temperature", 0.2,
                        "messages", List.of(
                                Map.of("role", "system", "content", systemPrompt),
                                Map.of("role", "user", "content", userPrompt)
                        )
                );
                String endpoint = baseUrl.endsWith("/") ? baseUrl + "chat/completions" : baseUrl + "/chat/completions";
                String raw = restClient.post()
                        .uri(endpoint)
                        .header("Authorization", "Bearer " + apiKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(body)
                        .retrieve()
                        .body(String.class);
                JsonNode root = objectMapper.readTree(raw);
                JsonNode usage = root.path("usage");
                if (!usage.isMissingNode()) {
                    log.info("Gemini/LLM Tokens used [{}]: input={}, output={}, total={}",
                            model,
                            usage.path("prompt_tokens").asInt(0),
                            usage.path("completion_tokens").asInt(0),
                            usage.path("total_tokens").asInt(0));
                }
                String content = root.path("choices").path(0).path("message").path("content").asText(null);
                return Optional.ofNullable(content).filter(s -> !s.isBlank());
            }
        } catch (Exception ex) {
            log.warn("Khong goi duoc LLM o che do {}, tu dong chuyen sang RAG noi bo: {}", mode, ex.getMessage());
        }
        return Optional.empty();
    }
}
