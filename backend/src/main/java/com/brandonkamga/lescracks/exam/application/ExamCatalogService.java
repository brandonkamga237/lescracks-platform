package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.shared.paging.PageQuery;

/** What a visitor or a member reads about the exams that are open. */
public interface ExamCatalogService {

    ExamListing searchExams(Long categoryId, Long tagId, PageQuery page);

    ExamPage requireExam(String slug);
}
