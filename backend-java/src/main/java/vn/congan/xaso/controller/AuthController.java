package vn.congan.xaso.controller;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import vn.congan.xaso.entity.OfficerUser;
import vn.congan.xaso.repository.OfficerUserRepository;
import vn.congan.xaso.security.JwtService;
import vn.congan.xaso.service.AuditLogService;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final OfficerUserRepository officerUserRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuditLogService auditLogService;

    public AuthController(OfficerUserRepository officerUserRepository,
                          PasswordEncoder passwordEncoder,
                          JwtService jwtService,
                          AuditLogService auditLogService) {
        this.officerUserRepository = officerUserRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.auditLogService = auditLogService;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest req, HttpServletRequest httpReq) {
        OfficerUser user = officerUserRepository.findByUsername(req.username().trim().toLowerCase())
                .orElse(null);
        if (user == null || !user.isActive() || !passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            auditLogService.record(req.username(), "UNKNOWN", "LOGIN_FAILED", "auth",
                    "Sai tên đăng nhập hoặc mật khẩu", httpReq);
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Tên đăng nhập hoặc mật khẩu không đúng."));
        }

        // Kiem tra ma 2FA OTP (Demo: 123456)
        if (!user.getDemoOtpCode().equals(req.otp().trim())) {
            auditLogService.record(user.getUsername(), user.getRole().name(), "LOGIN_2FA_FAILED", "auth",
                    "Sai mã xác thực 2FA OTP", httpReq);
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Mã xác thực 2FA (OTP) không chính xác. (Demo OTP: 123456)"));
        }

        String token = jwtService.generateToken(user);
        auditLogService.record(user.getUsername(), user.getRole().name(), "LOGIN_SUCCESS",
                "user:" + user.getId(), "Đăng nhập thành công với 2FA", httpReq);

        Map<String, Object> profile = new LinkedHashMap<>();
        profile.put("id", user.getId());
        profile.put("username", user.getUsername());
        profile.put("fullName", user.getFullName());
        profile.put("rankTitle", user.getRankTitle());
        profile.put("role", user.getRole().name());
        profile.put("areaId", user.getAssignedArea() != null ? user.getAssignedArea().getId() : null);
        profile.put("areaName", user.getAssignedArea() != null ? user.getAssignedArea().getName() : "Toàn địa bàn xã");

        return ResponseEntity.ok(Map.of("token", token, "user", profile));
    }

    public record LoginRequest(
            @NotBlank(message = "Vui lòng nhập tên đăng nhập") String username,
            @NotBlank(message = "Vui lòng nhập mật khẩu") String password,
            @NotBlank(message = "Vui lòng nhập mã xác thực 2FA OTP") String otp
    ) {}
}
