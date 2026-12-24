package vn.congan.xaso.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Set;
import java.util.UUID;

/**
 * Bao ve nguoi to giac: kiem tra dinh dang anh hop le va ve lai (re-encode)
 * de xoa sach sieu du lieu EXIF (thong tin may, toa do GPS an trong anh).
 */
@Service
public class ImageSanitizerService {

    private static final Set<String> ALLOWED_TYPES = Set.of("image/jpeg", "image/jpg", "image/png", "image/webp");
    private final Path uploadDir;

    public ImageSanitizerService(@Value("${app.storage.upload-dir:./data/uploads}") String uploadDir) throws IOException {
        this.uploadDir = Path.of(uploadDir).toAbsolutePath().normalize();
        Files.createDirectories(this.uploadDir);
    }

    public String saveSanitizedImage(MultipartFile file) throws IOException {
        if (file == null || file.isEmpty()) {
            return null;
        }
        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_TYPES.contains(contentType.toLowerCase())) {
            throw new IllegalArgumentException("Chỉ chấp nhận tệp ảnh JPG, PNG hoặc WEBP.");
        }

        BufferedImage source = ImageIO.read(file.getInputStream());
        if (source == null) {
            throw new IllegalArgumentException("Tệp tải lên không phải hình ảnh hợp lệ.");
        }

        // Ve lai anh RGB sach de xoa toan bo EXIF / ICC / GPS metadata an
        BufferedImage clean = new BufferedImage(source.getWidth(), source.getHeight(), BufferedImage.TYPE_INT_RGB);
        Graphics2D g = clean.createGraphics();
        g.setColor(Color.WHITE);
        g.fillRect(0, 0, source.getWidth(), source.getHeight());
        g.drawImage(source, 0, 0, null);
        g.dispose();

        String filename = UUID.randomUUID() + ".jpg";
        Path target = uploadDir.resolve(filename);
        ImageIO.write(clean, "jpg", target.toFile());
        return filename;
    }

    public byte[] loadSanitizedImage(String filename) throws IOException {
        if (filename == null || filename.isBlank() || filename.contains("..") || filename.contains("/") || filename.contains("\\")) {
            return null;
        }
        Path target = uploadDir.resolve(filename).normalize();
        if (!target.startsWith(uploadDir) || !Files.exists(target)) {
            return null;
        }
        return Files.readAllBytes(target);
    }
}
