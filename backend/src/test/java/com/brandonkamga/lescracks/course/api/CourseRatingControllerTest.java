package com.brandonkamga.lescracks.course.api;

import com.brandonkamga.lescracks.course.application.CourseRatingService;
import com.brandonkamga.lescracks.course.application.CourseReception;
import com.brandonkamga.lescracks.course.application.CourseReceptionService;
import com.brandonkamga.lescracks.course.application.MyRating;
import com.brandonkamga.lescracks.course.domain.model.CourseRating;
import com.brandonkamga.lescracks.course.domain.model.FeedbackSearch;
import com.brandonkamga.lescracks.course.domain.model.RatingFigures;
import com.brandonkamga.lescracks.engagement.application.Readership;
import com.brandonkamga.lescracks.shared.paging.PageQuery;
import com.brandonkamga.lescracks.shared.paging.Paged;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.security.Principal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest({CourseRatingController.class, AdminCourseReceptionController.class})
@AutoConfigureMockMvc(addFilters = false)
class CourseRatingControllerTest {

    private static final Principal AWA = () -> "awa@example.com";

    @Autowired private MockMvc mockMvc;
    @MockitoBean private CourseRatingService ratings;
    @MockitoBean private CourseReceptionService reception;

    @Test
    @DisplayName("a member rates a course and reads their rating back; more than five stars never reach the service")
    void rates() throws Exception {
        when(ratings.rate("git", 4, "Clair", "awa@example.com")).thenReturn(new MyRating(true, 4, "Clair"));

        mockMvc.perform(put("/api/courses/git/rating").principal(AWA).contentType(MediaType.APPLICATION_JSON).content("{\"stars\":4,\"comment\":\"Clair\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.stars").value(4)).andExpect(jsonPath("$.open").value(true));
        mockMvc.perform(put("/api/courses/git/rating").principal(AWA).contentType(MediaType.APPLICATION_JSON).content("{\"stars\":6}"))
                .andExpect(status().isBadRequest());

        verify(ratings, never()).rate(any(), org.mockito.ArgumentMatchers.eq(6), any(), any());
    }

    @Test
    @DisplayName("the team reads the readers, the five counts of stars in order, and the comments page by page")
    void teamReads() throws Exception {
        when(reception.requireReception(1L)).thenReturn(new CourseReception(new Readership(12, 5, List.of(new Readership.Day(LocalDate.parse("2026-12-26"), 12))),
                5, 2, new RatingFigures(4.5, 2), Map.of(5, 1, 4, 1)));
        when(reception.searchFeedback(new FeedbackSearch(1L, 4, true), new PageQuery(0, 20))).thenReturn(new Paged<>(List.of(
                new CourseReception.Feedback(new CourseRating(1L, 7L, 4, "Clair", Instant.parse("2026-12-27T10:00:00Z")), "Git", "Awa T", "awa@example.com")), 0, 20, 1));
        when(reception.listFigures()).thenReturn(List.of(new CourseReception.Line(1L, 12, RatingFigures.NONE)));

        mockMvc.perform(get("/api/courses/admin/1/reception")).andExpect(status().isOk())
                .andExpect(jsonPath("$.readers").value(12)).andExpect(jsonPath("$.newcomers[0].date").value("2026-12-26"))
                .andExpect(jsonPath("$.stars[0]").value(0)).andExpect(jsonPath("$.stars[4]").value(1));
        mockMvc.perform(get("/api/courses/admin/feedback").param("courseId", "1").param("stars", "4").param("commented", "true")).andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].courseTitle").value("Git")).andExpect(jsonPath("$.content[0].memberName").value("Awa T"));
        mockMvc.perform(get("/api/courses/admin/figures")).andExpect(status().isOk())
                .andExpect(jsonPath("$[0].readers").value(12)).andExpect(jsonPath("$[0].rating.average").doesNotExist());
    }
}
