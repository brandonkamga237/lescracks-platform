package com.brandonkamga.lescracks.exam.api;

import com.brandonkamga.lescracks.exam.api.dto.ExamClassificationRequest;
import com.brandonkamga.lescracks.exam.api.dto.ExamCreateRequest;
import com.brandonkamga.lescracks.exam.api.dto.ExamRequest;
import com.brandonkamga.lescracks.exam.api.dto.ExamResponse;
import com.brandonkamga.lescracks.exam.api.dto.ExamSummaryResponse;
import com.brandonkamga.lescracks.exam.application.ExamAuthoringService;
import com.brandonkamga.lescracks.exam.application.ExamRemovalService;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/exams/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminExamController {

    private final ExamAuthoringService exams;
    private final ExamRemovalService removal;

    public AdminExamController(ExamAuthoringService exams, ExamRemovalService removal) {
        this.exams = exams;
        this.removal = removal;
    }

    @GetMapping
    public List<ExamSummaryResponse> list() {
        return exams.list().stream().map(ExamSummaryResponse::of).toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ExamResponse create(@Valid @RequestBody ExamCreateRequest request) {
        return ExamResponse.of(exams.create(request.title()));
    }

    @GetMapping("/{id}")
    public ExamResponse get(@PathVariable Long id) {
        return ExamResponse.of(exams.require(id));
    }

    @PutMapping("/{id}")
    public ExamResponse save(@PathVariable Long id, @Valid @RequestBody ExamRequest request) {
        return ExamResponse.of(exams.save(id, request.toDraft()));
    }

    @PutMapping("/{id}/classification")
    public ExamResponse classify(@PathVariable Long id, @Valid @RequestBody ExamClassificationRequest request) {
        return ExamResponse.of(exams.classify(id, request.categoryId(), request.tagIds()));
    }

    @PostMapping("/{id}/publish")
    public ExamResponse publish(@PathVariable Long id) {
        return ExamResponse.of(exams.publish(id));
    }

    @PostMapping("/{id}/retire")
    public ExamResponse retire(@PathVariable Long id) {
        return ExamResponse.of(exams.retire(id));
    }

    @PostMapping("/{id}/reopen")
    public ExamResponse reopen(@PathVariable Long id) {
        return ExamResponse.of(exams.reopen(id));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        removal.remove(id);
    }
}
