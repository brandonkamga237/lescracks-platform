package com.brandonkamga.lescracks.exam.api;

import com.brandonkamga.lescracks.exam.api.dto.AttemptLineResponse;
import com.brandonkamga.lescracks.exam.api.dto.AttemptReviewResponse;
import com.brandonkamga.lescracks.exam.api.dto.ExamResultBody;
import com.brandonkamga.lescracks.exam.api.dto.GradeRequest;
import com.brandonkamga.lescracks.exam.application.ExamFilesService;
import com.brandonkamga.lescracks.exam.application.ExamGradingService;
import com.brandonkamga.lescracks.exam.application.ExamIncidentService;

import com.fasterxml.jackson.databind.ObjectMapper;

import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.List;

/** The attempts of an exam: read, grade, publish. The team only. */
@RestController
@RequestMapping("/api/exams/admin/{examId}/attempts")
@PreAuthorize("hasRole('ADMIN')")
public class AdminExamAttemptController {

    private final ExamGradingService grading;
    private final ExamIncidentService incidents;
    private final ExamFilesService files;
    private final ObjectMapper json;

    public AdminExamAttemptController(ExamGradingService grading, ExamIncidentService incidents, ExamFilesService files, ObjectMapper json) {
        this.grading = grading;
        this.incidents = incidents;
        this.files = files;
        this.json = json;
    }

    @GetMapping
    public List<AttemptLineResponse> list(@PathVariable Long examId) {
        return grading.listAttempts(examId).stream().map(AttemptLineResponse::of).toList();
    }

    @GetMapping("/{id}")
    public AttemptReviewResponse attempt(@PathVariable Long examId, @PathVariable Long id) {
        return AttemptReviewResponse.of(grading.requireAttempt(examId, id), json);
    }

    @PutMapping("/{id}/grades/{blockId}")
    public AttemptReviewResponse grade(@PathVariable Long examId, @PathVariable Long id, @PathVariable String blockId, @Valid @RequestBody GradeRequest request) {
        grading.grade(examId, id, blockId, request.points(), request.comment());
        return AttemptReviewResponse.of(grading.requireAttempt(examId, id), json);
    }

    @PostMapping("/{id}/result")
    public ExamResultBody publish(@PathVariable Long examId, @PathVariable Long id) {
        return ExamResultBody.of(grading.publish(examId, id));
    }

    @PostMapping("/{id}/cancel")
    public AttemptReviewResponse cancel(@PathVariable Long examId, @PathVariable Long id) {
        incidents.cancelAttempt(examId, id);
        return AttemptReviewResponse.of(grading.requireAttempt(examId, id), json);
    }

    /** Sets the question aside for everyone who sat the same version. */
    @PostMapping("/{id}/questions/{blockId}/withdraw")
    public AttemptReviewResponse withdraw(@PathVariable Long examId, @PathVariable Long id, @PathVariable String blockId) {
        incidents.withdrawQuestion(examId, id, blockId);
        return AttemptReviewResponse.of(grading.requireAttempt(examId, id), json);
    }

    @GetMapping("/{id}/deposits/{blockId}")
    public void deposit(@PathVariable Long examId, @PathVariable Long id, @PathVariable String blockId, HttpServletResponse response) throws IOException {
        ExamFilesService.WorkFile file = files.deposit(examId, id, blockId);
        response.setHeader(HttpHeaders.CACHE_CONTROL, "private, no-store");
        response.setHeader(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(file.name(), StandardCharsets.UTF_8).build().toString());
        response.setContentType(MediaType.APPLICATION_OCTET_STREAM_VALUE);
        response.setContentLengthLong(file.content().size());
        try (InputStream content = file.content().content(); var out = response.getOutputStream()) {
            content.transferTo(out);
        }
    }
}
