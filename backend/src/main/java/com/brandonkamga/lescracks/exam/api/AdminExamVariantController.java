package com.brandonkamga.lescracks.exam.api;

import com.brandonkamga.lescracks.exam.api.dto.VariantsResponse;
import com.brandonkamga.lescracks.exam.application.ExamVariantService;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;
import com.brandonkamga.lescracks.storage.api.Uploads;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;

import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Map;

@RestController
@RequestMapping("/api/exams/admin/{examId}/variants")
@PreAuthorize("hasRole('ADMIN')")
public class AdminExamVariantController {

    private static final TypeReference<Map<String, String>> ANSWERS = new TypeReference<>() { };

    private final ExamVariantService variants;
    private final ObjectMapper json;

    public AdminExamVariantController(ExamVariantService variants, ObjectMapper json) {
        this.variants = variants;
        this.json = json;
    }

    @GetMapping
    public VariantsResponse overview(@PathVariable Long examId) {
        return VariantsResponse.of(variants.overview(examId));
    }

    /** The answers travel as one JSON text: {@code {"commit_bug": "a1b2c3d4e5"}}. */
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public VariantsResponse.Variant add(@PathVariable Long examId,
                                        @RequestParam String label,
                                        @RequestParam(required = false) String answers,
                                        @RequestPart(value = "file", required = false) MultipartFile file) {
        return VariantsResponse.of(variants.add(examId, label, Uploads.of(file), parse(answers)));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@PathVariable Long examId, @PathVariable Long id) {
        variants.remove(examId, id);
    }

    @GetMapping("/{id}/file")
    public void file(@PathVariable Long examId, @PathVariable Long id, HttpServletResponse response) throws IOException {
        ExamVariantService.VariantFile file = variants.file(examId, id);
        response.setHeader(HttpHeaders.CACHE_CONTROL, "private, no-store");
        response.setHeader(HttpHeaders.CONTENT_DISPOSITION,
                ContentDisposition.attachment().filename(file.name(), StandardCharsets.UTF_8).build().toString());
        response.setContentType(MediaType.APPLICATION_OCTET_STREAM_VALUE);
        response.setContentLengthLong(file.content().size());
        try (InputStream content = file.content().content(); var out = response.getOutputStream()) {
            content.transferTo(out);
        }
    }

    private Map<String, String> parse(String answers) {
        if (answers == null || answers.isBlank()) return Map.of();
        try {
            return json.readValue(answers, ANSWERS);
        } catch (JsonProcessingException unreadable) {
            throw new BadRequestException("Les réponses attendues doivent être un objet JSON de textes, par exemple {\"commit_bug\": \"a1b2c3d4e5\"}.");
        }
    }
}
