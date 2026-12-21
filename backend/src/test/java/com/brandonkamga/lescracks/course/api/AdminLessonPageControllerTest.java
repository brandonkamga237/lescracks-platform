package com.brandonkamga.lescracks.course.api;

import com.brandonkamga.lescracks.course.application.LessonPage;
import com.brandonkamga.lescracks.course.application.LessonPageDraft;
import com.brandonkamga.lescracks.course.application.LessonPageService;
import com.brandonkamga.lescracks.course.domain.model.Lesson;
import com.brandonkamga.lescracks.course.domain.model.LessonContent;
import com.brandonkamga.lescracks.course.domain.model.LessonKind;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;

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

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AdminLessonPageController.class)
@AutoConfigureMockMvc(addFilters = false)
class AdminLessonPageControllerTest {

    private static final Instant NOW = Instant.parse("2026-12-21T10:00:00Z");

    @Autowired private MockMvc mockMvc;

    @MockitoBean private LessonPageService pages;

    private static LessonPage page() {
        return new LessonPage(new Lesson(5L, 3L, "stash", 0, LessonKind.VIDEO, "Mettre de côté", NOW, NOW),
                new LessonContent(5L, "https://youtu.be/dQw4w9WgXcQ", "Ranger", "Du texte"));
    }

    @Test
    @DisplayName("the page of a lesson answers its title, type, video, objective and body")
    void opens() throws Exception {
        when(pages.requirePage(3L, 5L)).thenReturn(page());

        mockMvc.perform(get("/api/courses/admin/3/lessons/5/page"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.lesson.kind").value("VIDEO"))
                .andExpect(jsonPath("$.videoUrl").value("https://youtu.be/dQw4w9WgXcQ"))
                .andExpect(jsonPath("$.objective").value("Ranger"))
                .andExpect(jsonPath("$.body").value("Du texte"));
    }

    @Test
    @DisplayName("saving sends the three fields to the service and answers the page as kept")
    void saves() throws Exception {
        when(pages.savePage(any(), any(), any())).thenReturn(page());

        mockMvc.perform(put("/api/courses/admin/3/lessons/5/page").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"videoUrl\":\"https://youtu.be/dQw4w9WgXcQ\",\"objective\":\"Ranger\",\"body\":\"Du texte\"}"))
                .andExpect(status().isOk());

        ArgumentCaptor<LessonPageDraft> draft = ArgumentCaptor.forClass(LessonPageDraft.class);
        verify(pages).savePage(org.mockito.ArgumentMatchers.eq(3L), org.mockito.ArgumentMatchers.eq(5L), draft.capture());
        assertThat(draft.getValue()).isEqualTo(new LessonPageDraft("https://youtu.be/dQw4w9WgXcQ", "Ranger", "Du texte"));
    }

    @Test
    @DisplayName("a rule of the page that is broken comes back as a 400 with its message, and a body past the limit is refused")
    void refused() throws Exception {
        when(pages.savePage(any(), any(), any())).thenThrow(new BadRequestException("Question « a » : Explique la bonne réponse : c’est ce qui fait apprendre."));

        mockMvc.perform(put("/api/courses/admin/3/lessons/5/page").contentType(MediaType.APPLICATION_JSON).content("{\"body\":\"x\"}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(put("/api/courses/admin/3/lessons/5/page").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"body\":\"" + "x".repeat(LessonContent.MAX_BODY + 1) + "\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("pasted questions go to the service and the page comes back as kept; an empty paste is refused")
    void addsQuestions() throws Exception {
        when(pages.addToPage(any(), any(), any())).thenReturn(page());

        mockMvc.perform(post("/api/courses/admin/3/lessons/5/page/questions").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"text\":\"? Q ?\\n- a\\n+ b\\n> c\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.body").value("Du texte"));
        verify(pages).addToPage(3L, 5L, "? Q ?\n- a\n+ b\n> c");

        mockMvc.perform(post("/api/courses/admin/3/lessons/5/page/questions").contentType(MediaType.APPLICATION_JSON).content("{\"text\":\"  \"}"))
                .andExpect(status().isBadRequest());
    }
}
