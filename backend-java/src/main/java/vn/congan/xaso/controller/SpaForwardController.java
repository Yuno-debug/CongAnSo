package vn.congan.xaso.controller;

import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * Ho tro chay Web PWA (Expo Router single-page app) truc tiep tren cung cong Spring Boot
 * de deploy 1 container / 1 link HTTPS duy nhat tren Render/Koyeb/VPS (khong loi CORS/Mixed Content).
 */
@Controller
public class SpaForwardController {

    @GetMapping({
            "/citizen",
            "/citizen/{*path}",
            "/officer",
            "/officer/{*path}"
    })
    public String forwardSpa(HttpServletResponse response) {
        response.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
        return "forward:/index.html";
    }
}
