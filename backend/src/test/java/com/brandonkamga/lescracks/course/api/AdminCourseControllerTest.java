package com.brandonkamga.lescracks.course.api;

import com.brandonkamga.lescracks.course.application.CourseAuthoringService;
import com.brandonkamga.lescracks.course.application.CourseDetail;
import com.brandonkamga.lescracks.course.application.CourseDraft;
import com.brandonkamga.lescracks.course.application.CourseRow;
import com.brandonkamga.lescracks.course.domain.model.Course;
import com.brandonkamga.lescracks.course.domain.model.Lesson;
import com.brandonkamga.lescracks.course.domain.model.LessonKind;
import com.brandonkamga.lescracks.shared.paging.PageQuery;
import com.brandonkamga.lescracks.shared.paging.Paged;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AdminCourseController.class)
@AutoConfigureMockMvc(addFilters = false)
class AdminCourseControllerTest {

    private static final Instant NOW = Instant.parse("2026-12-21T10:00:00Z");

    @Autowired private MockMvc mockMvc;

    @MockitoBean private CourseAuthoringService courses;

    private static Lesson lesson() {
        return new Lesson(5L, 3L, "premier-pas", 0, LessonKind.READING, "Premier pas", NOW, NOW);
    }

    private static CourseDetail detail() {
        Course course = Course.builder().id(3L).slug("git").title("Git").summary("Résumé").categoryId(7L).tagIds(new HashSet<>(Set.of(9L, 2L)))
                .createdAt(NOW).updatedAt(NOW).build();
        return new CourseDetail(course, List.of(lesson()));
    }

    @Test
    @DisplayName("the list answers a page of rows with the theme and the lesson count")
    void list() throws Exception {
        Course course = Course.builder().id(3L).slug("git").title("Git").createdAt(NOW).updatedAt(NOW).build();
        when(courses.listCourses(any())).thenReturn(new Paged<>(List.of(new CourseRow(course, "Outils", 4)), 0, 50, 1));

        mockMvc.perform(get("/api/courses/admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].theme").value("Outils"))
                .andExpect(jsonPath("$.content[0].lessons").value(4))
                .andExpect(jsonPath("$.totalElements").value(1));
        ArgumentCaptor<PageQuery> page = ArgumentCaptor.forClass(PageQuery.class);
        verify(courses).listCourses(page.capture());
        assertThat(page.getValue()).isEqualTo(new PageQuery(0, 50));
    }

    @Test
    @DisplayName("creating answers 201 with the draft and its lessons")
    void create() throws Exception {
        when(courses.create("Git")).thenReturn(detail());

        mockMvc.perform(post("/api/courses/admin").contentType(MediaType.APPLICATION_JSON).content("{\"title\":\"Git\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.slug").value("git"))
                .andExpect(jsonPath("$.status").value("DRAFT"))
                .andExpect(jsonPath("$.tagIds[0]").value(2))
                .andExpect(jsonPath("$.lessons[0].kind").value("READING"));
    }

    @Test
    @DisplayName("a missing title is refused before the use case, with the message to show")
    void titleRequired() throws Exception {
        mockMvc.perform(post("/api/courses/admin").contentType(MediaType.APPLICATION_JSON).content("{\"title\":\" \"}"))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(courses);
    }

    @Test
    @DisplayName("updating hands the written fields to the use case as a draft")
    void update() throws Exception {
        when(courses.update(eq(3L), any())).thenReturn(detail());

        mockMvc.perform(put("/api/courses/admin/3").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Git\",\"summary\":\"Résumé\",\"prerequisites\":\"\",\"categoryId\":7,\"tagIds\":[2,9],\"nextCourseId\":4}"))
                .andExpect(status().isOk());

        ArgumentCaptor<CourseDraft> draft = ArgumentCaptor.forClass(CourseDraft.class);
        verify(courses).update(eq(3L), draft.capture());
        assertThat(draft.getValue().categoryId()).isEqualTo(7L);
        assertThat(draft.getValue().tagIds()).containsExactly(2L, 9L);
        assertThat(draft.getValue().nextCourseId()).isEqualTo(4L);
    }

    @Test
    @DisplayName("publishing, unpublishing and deleting reach the use case")
    void lifecycle() throws Exception {
        when(courses.publish(3L)).thenReturn(detail());
        when(courses.unpublish(3L)).thenReturn(detail());

        mockMvc.perform(post("/api/courses/admin/3/publish")).andExpect(status().isOk());
        mockMvc.perform(post("/api/courses/admin/3/unpublish")).andExpect(status().isOk());
        mockMvc.perform(delete("/api/courses/admin/3")).andExpect(status().isNoContent());

        verify(courses).delete(3L);
    }

    @Test
    @DisplayName("a lesson is added with a title and a type, and a type that does not exist is refused")
    void addLesson() throws Exception {
        when(courses.addLesson(3L, "Premier pas", LessonKind.READING)).thenReturn(lesson());

        mockMvc.perform(post("/api/courses/admin/3/lessons").contentType(MediaType.APPLICATION_JSON).content("{\"title\":\"Premier pas\",\"kind\":\"READING\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.slug").value("premier-pas"));
        mockMvc.perform(post("/api/courses/admin/3/lessons").contentType(MediaType.APPLICATION_JSON).content("{\"title\":\"x\",\"kind\":\"QUIZ\"}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/courses/admin/3/lessons").contentType(MediaType.APPLICATION_JSON).content("{\"title\":\"x\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("the order is a list of lesson ids and answers the lessons as arranged")
    void reorder() throws Exception {
        when(courses.reorderLessons(3L, List.of(6L, 5L))).thenReturn(List.of(lesson()));

        mockMvc.perform(put("/api/courses/admin/3/lessons/order").contentType(MediaType.APPLICATION_JSON).content("{\"ids\":[6,5]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(5));
    }

    @Test
    @DisplayName("a lesson is edited and removed by its own address")
    void lessonEditAndRemove() throws Exception {
        when(courses.updateLesson(3L, 5L, "Se lancer", LessonKind.EXERCISE)).thenReturn(lesson());

        mockMvc.perform(put("/api/courses/admin/3/lessons/5").contentType(MediaType.APPLICATION_JSON).content("{\"title\":\"Se lancer\",\"kind\":\"EXERCISE\"}"))
                .andExpect(status().isOk());
        mockMvc.perform(delete("/api/courses/admin/3/lessons/5")).andExpect(status().isNoContent());

        verify(courses).removeLesson(3L, 5L);
    }
}
