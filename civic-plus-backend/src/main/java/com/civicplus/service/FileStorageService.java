package com.civicplus.service;

import com.civicplus.exception.BadRequestException;
import com.civicplus.exception.ResourceNotFoundException;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class FileStorageService {

    private static final Logger log = LoggerFactory.getLogger(FileStorageService.class);
    private static final long MAX_FILE_SIZE_BYTES = 5L * 1024 * 1024;
    private static final Set<String> ALLOWED_EXTENSIONS = Set.of("jpg", "jpeg", "png", "webp");
    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of("image/jpeg", "image/jpg", "image/png", "image/webp");
    private static final Pattern SAFE_FILENAME = Pattern.compile("^[a-zA-Z0-9_-]+\\.(jpg|jpeg|png|webp)$");

    private final Path uploadDir;

    public FileStorageService(@Value("${civicplus.upload.dir:./uploads}") String uploadDirProperty) {
        this.uploadDir = Paths.get(uploadDirProperty).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.uploadDir);
        } catch (IOException ex) {
            throw new IllegalStateException("Could not initialize upload directory: " + this.uploadDir, ex);
        }
    }

    public String storeImage(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("An image photograph is required.");
        }
        if (file.getSize() > MAX_FILE_SIZE_BYTES) {
            throw new BadRequestException("Image file must be 5 MB or smaller.");
        }

        String originalName = file.getOriginalFilename();
        if (originalName == null || originalName.isBlank()) {
            throw new BadRequestException("Uploaded image must have a valid filename.");
        }

        String extension = extractExtension(originalName);
        if (!ALLOWED_EXTENSIONS.contains(extension)) {
            throw new BadRequestException("Only JPG, JPEG, PNG, and WEBP images are allowed.");
        }

        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_CONTENT_TYPES.contains(contentType.toLowerCase(Locale.ROOT))) {
            throw new BadRequestException("Invalid image MIME type. Only JPEG, PNG, and WEBP are allowed.");
        }

        String detectedFormat = detectImageFormat(file);
        if (detectedFormat == null || !matchesExtension(detectedFormat, extension)) {
            throw new BadRequestException("Uploaded file content does not match a valid JPG, PNG, or WEBP image.");
        }

        String storedFilename = UUID.randomUUID().toString().replace("-", "") + "." + detectedFormat;
        Path targetPath = this.uploadDir.resolve(storedFilename).normalize();
        if (!targetPath.startsWith(this.uploadDir)) {
            throw new BadRequestException("Invalid file path.");
        }

        try (InputStream in = file.getInputStream()) {
            Files.copy(in, targetPath, StandardCopyOption.REPLACE_EXISTING);
            return storedFilename;
        } catch (IOException ex) {
            log.error("Failed to store uploaded image", ex);
            throw new IllegalStateException("Failed to save uploaded image. Please try again.");
        }
    }

    public void deleteQuietly(String filename) {
        if (filename == null || filename.isBlank() || !SAFE_FILENAME.matcher(filename).matches()) {
            return;
        }
        try {
            Path targetPath = this.uploadDir.resolve(filename).normalize();
            if (targetPath.startsWith(this.uploadDir)) {
                Files.deleteIfExists(targetPath);
            }
        } catch (IOException ex) {
            log.warn("Could not clean up uploaded file: {}", filename);
        }
    }

    public StoredImage loadImage(String filename) {
        if (filename == null || !SAFE_FILENAME.matcher(filename).matches()) {
            throw new ResourceNotFoundException("Report image not found.");
        }
        Path targetPath = this.uploadDir.resolve(filename).normalize();
        if (!targetPath.startsWith(this.uploadDir) || !Files.exists(targetPath) || !Files.isRegularFile(targetPath)) {
            throw new ResourceNotFoundException("Report image file is not available.");
        }
        try {
            Resource resource = new UrlResource(targetPath.toUri());
            MediaType mediaType = resolveMediaType(filename);
            return new StoredImage(resource, mediaType, filename);
        } catch (IOException ex) {
            throw new ResourceNotFoundException("Report image could not be read.");
        }
    }

    private String extractExtension(String filename) {
        String baseName = Paths.get(filename).getFileName().toString();
        int dotIndex = baseName.lastIndexOf('.');
        if (dotIndex < 0 || dotIndex == baseName.length() - 1) {
            return "";
        }
        return baseName.substring(dotIndex + 1).toLowerCase(Locale.ROOT);
    }

    private String detectImageFormat(MultipartFile file) {
        byte[] header = new byte[12];
        try (InputStream in = file.getInputStream()) {
            int read = in.read(header);
            if (read >= 3 && (header[0] & 0xFF) == 0xFF && (header[1] & 0xFF) == 0xD8 && (header[2] & 0xFF) == 0xFF) {
                return "jpg";
            }
            if (read >= 8
                    && (header[0] & 0xFF) == 0x89
                    && header[1] == 0x50
                    && header[2] == 0x4E
                    && header[3] == 0x47
                    && header[4] == 0x0D
                    && header[5] == 0x0A
                    && header[6] == 0x1A
                    && header[7] == 0x0A) {
                return "png";
            }
            if (read >= 12
                    && header[0] == 'R' && header[1] == 'I' && header[2] == 'F' && header[3] == 'F'
                    && header[8] == 'W' && header[9] == 'E' && header[10] == 'B' && header[11] == 'P') {
                return "webp";
            }
            return null;
        } catch (IOException ex) {
            return null;
        }
    }

    private boolean matchesExtension(String detectedFormat, String extension) {
        if ("jpg".equals(detectedFormat)) {
            return "jpg".equals(extension) || "jpeg".equals(extension);
        }
        return detectedFormat.equals(extension);
    }

    private MediaType resolveMediaType(String filename) {
        String lower = filename.toLowerCase(Locale.ROOT);
        if (lower.endsWith(".png")) {
            return MediaType.IMAGE_PNG;
        }
        if (lower.endsWith(".webp")) {
            return MediaType.parseMediaType("image/webp");
        }
        return MediaType.IMAGE_JPEG;
    }

    public record StoredImage(Resource resource, MediaType mediaType, String filename) {}
}
