package com.brandonkamga.lescracks.exam.api;

import com.brandonkamga.lescracks.exam.api.dto.AdminRegistrationResponse;
import com.brandonkamga.lescracks.exam.application.ExamAccessService;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** The people signed up for an exam, and the team's answer to each. */
@RestController
@RequestMapping("/api/exams/admin/{examId}/registrations")
@PreAuthorize("hasRole('ADMIN')")
public class AdminExamRegistrationController {

    private final ExamAccessService access;

    public AdminExamRegistrationController(ExamAccessService access) {
        this.access = access;
    }

    @GetMapping
    public List<AdminRegistrationResponse> list(@PathVariable Long examId) {
        return access.listRegistrations(examId).stream().map(AdminRegistrationResponse::of).toList();
    }

    @PostMapping("/{id}/open")
    public AdminRegistrationResponse open(@PathVariable Long examId, @PathVariable Long id) {
        return AdminRegistrationResponse.of(access.openAccess(examId, id));
    }

    @PostMapping("/{id}/refuse")
    public AdminRegistrationResponse refuse(@PathVariable Long examId, @PathVariable Long id) {
        return AdminRegistrationResponse.of(access.refuse(examId, id));
    }
}
