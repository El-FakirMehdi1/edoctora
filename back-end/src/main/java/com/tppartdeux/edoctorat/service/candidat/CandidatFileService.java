package com.tppartdeux.edoctorat.service.candidat;

import com.tppartdeux.edoctorat.model.auth.User;
import com.tppartdeux.edoctorat.model.candidat.Candidat;
import com.tppartdeux.edoctorat.repository.candidat.CandidatRepository;
import com.tppartdeux.edoctorat.security.JwtTokenService;
import com.tppartdeux.edoctorat.service.auth.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.FileNotFoundException;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Locale;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class CandidatFileService {

    private static final long MAX_FILE_SIZE = 1_000_000;

    private final CandidatRepository candidatRepository;
    private final UserService userService;
    private final JwtTokenService jwtTokenService;

    @Transactional
    public Candidat saveFile(String token, String type, MultipartFile file) throws IOException {
        validateFile(type, file);
        Candidat candidat = getCurrentCandidat(token);
        String extension = getExtension(file.getOriginalFilename());
        String fileName = "candidat-" + candidat.getId() + "-" + type + "-" + UUID.randomUUID() + "." + extension;
        Path directory = getUploadDirectory();
        Files.createDirectories(directory);
        Path destination = directory.resolve(fileName).normalize();
        file.transferTo(destination);

        if ("photo".equals(type)) {
            candidat.setPathPhoto(fileName);
        } else {
            candidat.setPathCv(fileName);
        }
        return candidatRepository.save(candidat);
    }

    @Transactional(readOnly = true)
    public Resource getFile(String token, String type) throws IOException {
        return document(getCurrentCandidat(token), type);
    }

    public Resource document(Candidat candidat, String type) throws IOException {
        validateType(type);
        String fileName = "photo".equals(type) ? candidat.getPathPhoto() : candidat.getPathCv();
        if (fileName == null || fileName.isBlank()) {
            throw new FileNotFoundException("No " + type + " is saved for this candidat");
        }

        Path directory = getUploadDirectory();
        Path filePath = directory.resolve(fileName).normalize();
        if (!filePath.startsWith(directory) || !Files.isRegularFile(filePath, java.nio.file.LinkOption.NOFOLLOW_LINKS)) {
            throw new FileNotFoundException("Saved candidat file was not found");
        }
        return new FileSystemResource(filePath);
    }

    private Candidat getCurrentCandidat(String token) {
        String username = jwtTokenService.getUsernameFromToken(token);
        User user = userService.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        return candidatRepository.findByUser(user)
                .orElseThrow(() -> new IllegalArgumentException("Candidat profile not found"));
    }

    private void validateFile(String type, MultipartFile file) {
        validateType(type);
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("A file is required");
        }
        if (file.getSize() > MAX_FILE_SIZE) {
            throw new IllegalArgumentException("File exceeds the 1 MB limit");
        }

        String extension = getExtension(file.getOriginalFilename());
        ControleDocument.verifier(file, extension);
        if ("cv".equals(type) && !"pdf".equals(extension)) {
            throw new IllegalArgumentException("CV must be a PDF file");
        }
        if ("photo".equals(type) && !extension.matches("png|jpg|jpeg|bmp")) {
            throw new IllegalArgumentException("Photo must be PNG, JPEG or BMP");
        }
    }

    private void validateType(String type) {
        if (!"photo".equals(type) && !"cv".equals(type)) {
            throw new IllegalArgumentException("Unsupported candidat file type");
        }
    }

    private String getExtension(String originalFilename) {
        if (originalFilename == null || !originalFilename.contains(".")) {
            throw new IllegalArgumentException("File must have an extension");
        }
        return originalFilename.substring(originalFilename.lastIndexOf('.') + 1)
                .toLowerCase(Locale.ROOT);
    }

    private Path getUploadDirectory() {
        return Paths.get(System.getProperty("user.dir"), "uploads", "candidats")
                .toAbsolutePath()
                .normalize();
    }
}