package com.brandonkamga.lescracks.stats.application;

import com.brandonkamga.lescracks.account.application.AccountStatistics;
import com.brandonkamga.lescracks.content.application.ContentStatistics;
import com.brandonkamga.lescracks.course.application.CourseListing;
import com.brandonkamga.lescracks.course.application.CourseReadingService;
import com.brandonkamga.lescracks.exam.application.ExamCatalogService;
import com.brandonkamga.lescracks.exam.application.ExamListing;
import com.brandonkamga.lescracks.shared.paging.Paged;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PublicFiguresServiceTest {

    @Mock private AccountStatistics accounts;
    @Mock private ContentStatistics content;
    @Mock private CourseReadingService courses;
    @Mock private ExamCatalogService exams;

    @BeforeEach
    void somePublishedWork() {
        when(courses.searchCourses(isNull(), isNull(), isNull(), any(), isNull())).thenReturn(new CourseListing(new Paged<>(List.of(), 0, 1, 3), List.of(), List.of()));
        when(exams.searchExams(isNull(), isNull(), any())).thenReturn(new ExamListing(new Paged<>(List.of(), 0, 1, 2), List.of(), List.of()));
    }

    private PublicFigures figures() {
        return new PublicFiguresServiceImpl(accounts, content, courses, exams).findFigures();
    }

    @Test
    @DisplayName("active members are rounded down to the ten, and only published work is counted")
    void counts() {
        when(accounts.membersByStatus()).thenReturn(Map.of("ACTIVE", 43L, "BANNED", 20L));
        when(content.articlesByStatus()).thenReturn(Map.of("PUBLISHED", 6L, "DRAFT", 9L));

        assertThat(figures()).isEqualTo(new PublicFigures(40, 6, 3, 2));
    }

    @Test
    @DisplayName("a school that has just opened counts zero, not an error")
    void empty() {
        when(accounts.membersByStatus()).thenReturn(Map.of());
        when(content.articlesByStatus()).thenReturn(Map.of());

        assertThat(figures()).isEqualTo(new PublicFigures(0, 0, 3, 2));
    }
}
