package vn.congan.xaso.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Chong spam/flood tren cong nguoi dan (/api/public/**) theo IP.
 */
@Component
public class RateLimitFilter extends OncePerRequestFilter {

    private static final int MAX_REQUESTS_PER_MINUTE = 60;
    private final Map<String, WindowCounter> counters = new ConcurrentHashMap<>();

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        if (request.getRequestURI().startsWith("/api/public/")) {
            String ip = extractClientIp(request);
            long minuteBucket = Instant.now().getEpochSecond() / 60;
            WindowCounter counter = counters.compute(ip, (k, existing) -> {
                if (existing == null || existing.minuteBucket != minuteBucket) {
                    return new WindowCounter(minuteBucket, new AtomicInteger(1));
                }
                existing.count.incrementAndGet();
                return existing;
            });
            if (counter.count.get() > MAX_REQUESTS_PER_MINUTE) {
                response.setStatus(429);
                response.setContentType("application/json;charset=UTF-8");
                response.getWriter().write("{\"error\":\"Bạn gửi yêu cầu quá nhanh. Vui lòng thử lại sau 1 phút.\"}");
                return;
            }
        }
        filterChain.doFilter(request, response);
    }

    public static String extractClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }

    private record WindowCounter(long minuteBucket, AtomicInteger count) {}
}
