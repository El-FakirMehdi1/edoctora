package com.tppartdeux.edoctorat.service.candidat;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.FileNotFoundException;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.*;

class CandidatPhotoTest {
    @Test
    void photoSurvivesLaunchDirectoryChange(@TempDir Path root) throws IOException {
        Path module = Files.createDirectory(root.resolve("back-end"));
        Files.createFile(module.resolve("pom.xml"));
        String name = "candidat-7-photo-test.png";
        Path legacy = Files.createDirectories(root.resolve("uploads/candidats"));
        Files.createFile(legacy.resolve(name));
        assertEquals(legacy, CandidatFileService.storedPhotoDirectory(module, name));

        Path uploads = Files.createDirectories(CandidatFileService.photoDirectory(root));
        Files.createFile(uploads.resolve(name));
        assertEquals(module.resolve("uploads/candidats"), uploads);
        assertEquals(uploads, CandidatFileService.photoDirectory(module));
        assertEquals(uploads, CandidatFileService.storedPhotoDirectory(module, name));
        assertEquals(uploads, CandidatFileService.storedPhotoDirectory(root, name));
        assertThrows(FileNotFoundException.class,
                () -> CandidatFileService.storedPhotoDirectory(module, "../" + name));
    }
}
