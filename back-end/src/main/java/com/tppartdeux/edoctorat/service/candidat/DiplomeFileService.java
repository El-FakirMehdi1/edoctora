package com.tppartdeux.edoctorat.service.candidat;

import com.tppartdeux.edoctorat.model.candidat.Annexe;
import com.tppartdeux.edoctorat.model.candidat.Diplome;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.FileNotFoundException;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Locale;
import java.util.NoSuchElementException;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class DiplomeFileService {

    private static final long MAX_FILE_SIZE = 4 * 1024 * 1024;
    private static final String DIPLOME = "DIPLOME";
    private static final String RELEVE = "RELEVE";

    private final DiplomeService diplomeService;
    private final AnnexeService annexeService;

    public Annexe saveFile(String token, Long diplomeId, String type, MultipartFile file) throws IOException {
        String annexeType = normalizeType(type);
        validateFile(file);

        Diplome diplome = diplomeService.findOwnedByCurrentCandidat(token, diplomeId);
        String originalName = getSafeOriginalName(file.getOriginalFilename());
        String fileName = "diplome-" + diplomeId + "-" + annexeType.toLowerCase(Locale.ROOT)
                + "-" + UUID.randomUUID() + ".pdf";
        Path directory = getUploadDirectory();
        Files.createDirectories(directory);
        Path destination = directory.resolve(fileName).normalize();
        file.transferTo(destination);

        try {
            return annexeService.saveFileForDiplome(diplome, annexeType, originalName, fileName);
        } catch (RuntimeException e) {
            Files.deleteIfExists(destination);
            throw e;
        }
    }

    public Resource getFile(String token, Long diplomeId, String type) throws IOException {
        return document(diplomeService.findOwnedByCurrentCandidat(token, diplomeId), type);
    }

    public Resource document(Diplome diplome, String type) throws IOException {
        String annexeType = normalizeType(type);
        Annexe annexe = annexeService.findByDiplomeAndTypeAnnexe(diplome, annexeType)
                .orElseThrow(() -> new NoSuchElementException("Diplome document not found"));

        Path directory = getUploadDirectory();
        Path filePath = directory.resolve(annexe.getPathFile()).normalize();
        if (!filePath.startsWith(directory) || !Files.isRegularFile(filePath, java.nio.file.LinkOption.NOFOLLOW_LINKS)) {
            throw new FileNotFoundException("Saved diplome document was not found");
        }
        return new FileSystemResource(filePath);
    }

    private void validateFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("A PDF file is required");
        }
        if (file.getSize() > MAX_FILE_SIZE) {
            throw new IllegalArgumentException("File exceeds the 4 MB limit");
        }
        ControleDocument.verifier(file, "pdf");
        String originalName = file.getOriginalFilename();
        if (originalName == null || !originalName.toLowerCase(Locale.ROOT).endsWith(".pdf")) {
            throw new IllegalArgumentException("File must be a PDF");
        }
    }

    private String normalizeType(String type) {
        if (type == null) {
            throw new IllegalArgumentException("Document type is required");
        }
        String normalizedType = type.toUpperCase(Locale.ROOT);
        if (!DIPLOME.equals(normalizedType) && !RELEVE.equals(normalizedType)) {
            throw new IllegalArgumentException("Unsupported diplome document type");
        }
        return normalizedType;
    }

    private String getSafeOriginalName(String originalName) {
        String safeName = originalName.replace('\\', '/');
        safeName = safeName.substring(safeName.lastIndexOf('/') + 1);
        if (safeName.length() > 255) {
            throw new IllegalArgumentException("Filename exceeds the 255 character limit");
        }
        return safeName;
    }

    private Path getUploadDirectory() {
        return Paths.get(System.getProperty("user.dir"), "uploads", "diplomes")
                .toAbsolutePath()
                .normalize();
    }
}