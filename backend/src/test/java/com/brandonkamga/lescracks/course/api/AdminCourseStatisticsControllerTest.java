package com.brandonkamga.lescracks.course.api;

import com.brandonkamga.lescracks.course.application.CourseStatistics;
import com.brandonkamga.lescracks.course.application.CourseStatisticsService;
import com.brandonkamga.lescracks.course.domain.model.Lesson;
import com.brandonkamga.lescracks.course.domain.model.LessonFigures;
import com.brandonkamga.lescracks.course.domain.model.LessonKind;
import com.brandonkamga.lescracks.course.domain.model.LessonQuestion;
import com.brandonkamga.lescracks.course.domain.model.QuestionFigures;
import com.brandonkamga.lescracks.course.domain.model.QuestionForm;
import com.brandonkamga.lescracks.course.domain.model.QuestionOption;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.List;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AdminCourseStatisticsController.class)
@AutoConfigureMockMvc(addFilters = false)
class AdminCourseStatisticsControllerTest {

    private static final Instant NOW = Instant.parse("2026-12-21T10:00:00Z");

    @Autowired private MockMvc mockMvc;
    @MockitoBean private CourseStatisticsService statistics;

    @Test
    @DisplayName("the team reads where members stop and which questions mislead them; a small sample gives no rate")
    void reads() throws Exception {
        Lesson lesson = new Lesson(5L, 1L, "stash", 0, LessonKind.READING, "Mettre de côté", NOW, NOW);
        LessonQuestion question = new LessonQuestion(9L, 5L, "stash1", 0, QuestionForm.SINGLE, "Que fait `git stash` ?",
                List.of(new QuestionOption("Rien", false), new QuestionOption("Il range", true)), "Le travail n’est pas perdu.");
        when(statistics.requireStatistics(1L)).thenReturn(new CourseStatistics(
                List.of(new CourseStatistics.LessonLine(lesson, new LessonFigures(5L, 10, 6))),
                List.of(new CourseStatistics.QuestionLine(lesson, question, new QuestionFigures(9L, 3, 1, 0, 2, 1), "Rien"))));

        mockMvc.perform(get("/api/courses/admin/1/statistics")).andExpect(status().isOk())
                .andExpect(jsonPath("$.lessons[0].dropped").value(4))
                .andExpect(jsonPath("$.questions[0].members").value(3))
                .andExpect(jsonPath("$.questions[0].successPercent").doesNotExist())
                .andExpect(jsonPath("$.questions[0].wrongOption").value("Rien"))
                .andExpect(jsonPath("$.questions[0].reports").value(1));
    }
}
