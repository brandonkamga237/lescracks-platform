package com.brandonkamga.lescracks.exam.api;

import com.brandonkamga.lescracks.exam.api.dto.ExamListingResponse;
import com.brandonkamga.lescracks.exam.api.dto.ExamPageResponse;
import com.brandonkamga.lescracks.exam.application.ExamCatalogService;
import com.brandonkamga.lescracks.shared.paging.PageQuery;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** The published exams, open to visitors. */
@RestController
@RequestMapping("/api/exams")
public class ExamController {

    private static final int MAX_PAGE_SIZE = 50;

    private final ExamCatalogService catalog;

    public ExamController(ExamCatalogService catalog) {
        this.catalog = catalog;
    }

    @GetMapping
    public ExamListingResponse search(@RequestParam(required = false) Long categoryId, @RequestParam(required = false) Long tagId,
                                      @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "12") int size) {
        return ExamListingResponse.of(catalog.searchExams(categoryId, tagId, new PageQuery(Math.max(0, page), Math.clamp(size, 1, MAX_PAGE_SIZE))));
    }

    @GetMapping("/{slug}")
    public ExamPageResponse exam(@PathVariable String slug) {
        return ExamPageResponse.of(catalog.requireExam(slug));
    }
}
