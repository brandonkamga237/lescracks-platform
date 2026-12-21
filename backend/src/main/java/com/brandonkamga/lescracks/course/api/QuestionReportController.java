package com.brandonkamga.lescracks.course.api;

import com.brandonkamga.lescracks.course.api.dto.ReportRequest;
import com.brandonkamga.lescracks.course.application.QuestionReportingService;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.security.Principal;

@RestController
@RequestMapping("/api/courses/questions")
public class QuestionReportController {

    private final QuestionReportingService reporting;

    public QuestionReportController(QuestionReportingService reporting) {
        this.reporting = reporting;
    }

    @PostMapping("/{id}/report")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void report(@PathVariable Long id, @Valid @RequestBody(required = false) ReportRequest request, Principal principal) {
        reporting.report(principal.getName(), id, request == null ? null : request.reason());
    }
}
