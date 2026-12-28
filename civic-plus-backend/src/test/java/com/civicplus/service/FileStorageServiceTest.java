package com.civicplus.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.civicplus.exception.BadRequestException;
import com.civicplus.exception.ResourceNotFoundException;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;

class FileStorageServiceTest {

    // Minimal valid JPEG signature bytes
    private static final byte[] VALID_JPEG_BYTES = new byte[] {
        (byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0,
        0x00, 0x10, 'J', 'F', 'I', 'F', 0x00, 0x01
    };

    // Minimal valid WEBP signature bytes (RIFF + 4-byte size + WEBP)
    private static final byte[] VALID_WEBP_BYTES = new byte[] {
        'R', 'I', 'F', 'F',
        0x24, 0x00, 0x00, 0x00,
        'W', 'E', 'B', 'P',
        'V', 'P', '8', ' '
    };

    @TempDir
    Path tempDir;

    @Test
    void rejectsFileLargerThan5Mb() {
        FileStorageService service = new FileStorageService(tempDir.toString());
        byte[] oversized = new byte[(5 * 1024 * 1024) + 1];
        oversized[0] = (byte) 0xFF;
        oversized[1] = (byte) 0xD8;
        oversized[2] = (byte) 0xFF;

        MockMultipartFile file = new MockMultipartFile("image", "huge.jpg", "image/jpeg", oversized);
        BadRequestException ex = assertThrows(BadRequestException.class, () -> service.storeImage(file));
        assertTrue(ex.getMessage().contains("5 MB"));
    }

    @Test
    void rejectsDisallowedExtensionAndMimeType() {
        FileStorageService service = new FileStorageService(tempDir.toString());

        MockMultipartFile badExt = new MockMultipartFile("image", "script.exe", "image/jpeg", VALID_JPEG_BYTES);
        assertThrows(BadRequestException.class, () -> service.storeImage(badExt));

        MockMultipartFile badMime = new MockMultipartFile("image", "photo.jpg", "image/gif", VALID_JPEG_BYTES);
        assertThrows(BadRequestException.class, () -> service.storeImage(badMime));

        MockMultipartFile htmlDisguised = new MockMultipartFile(
                "image", "evil.html", "text/html", "<html><body>xss</body></html>".getBytes());
        assertThrows(BadRequestException.class, () -> service.storeImage(htmlDisguised));
    }

    @Test
    void storesAndLoadsValidJpegAndWebpImages() {
        FileStorageService service = new FileStorageService(tempDir.toString());

        MockMultipartFile jpeg = new MockMultipartFile("image", "cat.jpeg", "image/jpeg", VALID_JPEG_BYTES);
        String storedJpg = service.storeImage(jpeg);
        assertTrue(storedJpg.endsWith(".jpg"));
        assertTrue(Files.exists(tempDir.resolve(storedJpg)));

        FileStorageService.StoredImage loadedJpg = service.loadImage(storedJpg);
        assertEquals(MediaType.IMAGE_JPEG, loadedJpg.mediaType());
        assertTrue(loadedJpg.resource().exists());

        MockMultipartFile webp = new MockMultipartFile("image", "road.webp", "image/webp", VALID_WEBP_BYTES);
        String storedWebp = service.storeImage(webp);
        assertTrue(storedWebp.endsWith(".webp"));
        assertTrue(Files.exists(tempDir.resolve(storedWebp)));

        FileStorageService.StoredImage loadedWebp = service.loadImage(storedWebp);
        assertEquals(MediaType.parseMediaType("image/webp"), loadedWebp.mediaType());
        assertTrue(loadedWebp.resource().exists());
    }

    @Test
    void rejectsPathTraversalOnLoadAndSanitizesOnStore() {
        FileStorageService service = new FileStorageService(tempDir.toString());

        assertThrows(ResourceNotFoundException.class, () -> service.loadImage("../application.properties"));
        assertThrows(ResourceNotFoundException.class, () -> service.loadImage("..\\secret.jpg"));
        assertThrows(ResourceNotFoundException.class, () -> service.loadImage("../../etc/passwd"));
        assertThrows(ResourceNotFoundException.class, () -> service.loadImage("sub/photo.jpg"));

        // Even if original filename contains traversal segments, stored filename is a safe UUID
        MockMultipartFile traversalName = new MockMultipartFile(
                "image", "../../dog.jpg", "image/jpeg", VALID_JPEG_BYTES);
        String stored = service.storeImage(traversalName);
        assertFalse(stored.contains(".."));
        assertFalse(stored.contains("/"));
        assertFalse(stored.contains("\\"));
        assertTrue(Files.exists(tempDir.resolve(stored)));
    }

    @Test
    void deleteQuietlyRemovesStoredFileAndIgnoresInvalidNames() {
        FileStorageService service = new FileStorageService(tempDir.toString());

        MockMultipartFile jpeg = new MockMultipartFile("image", "temp.jpg", "image/jpeg", VALID_JPEG_BYTES);
        String stored = service.storeImage(jpeg);
        Path target = tempDir.resolve(stored);
        assertTrue(Files.exists(target));

        service.deleteQuietly(stored);
        assertFalse(Files.exists(target));

        // Should never throw for traversal, null, or missing filenames
        service.deleteQuietly("../outside.jpg");
        service.deleteQuietly("missingfile.jpg");
        service.deleteQuietly(null);
        service.deleteQuietly("");
    }
}
