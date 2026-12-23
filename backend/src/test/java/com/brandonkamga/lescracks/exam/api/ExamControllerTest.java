package com.brandonkamga.lescracks.exam.api;

import com.brandonkamga.lescracks.exam.application.ExamCard;
import com.brandonkamga.lescracks.exam.application.ExamCatalogService;
import com.brandonkamga.lescracks.exam.application.ExamListing;
import com.brandonkamga.lescracks.exam.application.ExamPage;
import com.brandonkamga.lescracks.exam.domain.model.Block;
import com.brandonkamga.lescracks.exam.domain.model.BlockType;
import com.brandonkamga.lescracks.exam.domain.model.Exam;
import com.brandonkamga.lescracks.exam.domain.model.ExamContent;
import com.brandonkamga.lescracks.exam.domain.model.ExamRules;
import com.brandonkamga.lescracks.exam.domain.model.ExamVersion;
import com.brandonkamga.lescracks.exam.domain.model.Presentation;
import com.brandonkamga.lescracks.exam.domain.model.PublishedExam;
import com.brandonkamga.lescracks.exam.domain.model.Step;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;
import com.brandonkamga.lescracks.shared.paging.PageQuery;
import com.brandonkamga.lescracks.shared.paging.Paged;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(ExamController.class)
@AutoConfigureMockMvc(addFilters = false)
class ExamControllerTest {

    private static final Instant NOW = Instant.parse("2026-12-21T10:00:00Z");

    @Autowired private MockMvc mockMvc;

    @MockitoBean private ExamCatalogService catalog;

    private static PublishedExam published() {
        Block quiz = new Block("a", BlockType.QUIZ, "Laquelle ?", 10, List.of("oui", "non"), List.of(1), "", "", List.of(), false);
        Block short_ = new Block("b", BlockType.SHORT, "Quel commit ?", 5, List.of(), List.of(), "reponse_secrete", "", List.of(), false);
        ExamVersion version = ExamVersion.draft(4L, 2, NOW).toBuilder()
                .presentation(new Presentation("Un résumé", List.of("Trier des fichiers"), "Shell", "", "Linux", "ls", "/api/files/c.jpg"))
                .rules(new ExamRules(180, 70, 85, 7))
                .content(new ExamContent(List.of(new Step("Explorer", 8, List.of(quiz, short_)))))
                .build();
        return new PublishedExam(Exam.builder().id(4L).slug("linux").title("Linux").build(), version);
    }

    @Test
    @DisplayName("the list answers 200 with the cards, the themes and the tags, and passes the filters on")
    void list() throws Exception {
        var facet = new ExamListing.Facet(7L, "Système", "systeme", 1);
        when(catalog.searchExams(7L, 3L, new PageQuery(0, 12))).thenReturn(new ExamListing(
                new Paged<>(List.of(new ExamCard(published(), "Système", List.of("Shell"), 4)), 0, 12, 1), List.of(facet), List.of()));

        mockMvc.perform(get("/api/exams").param("categoryId", "7").param("tagId", "3"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.exams.content[0].slug").value("linux"))
                .andExpect(jsonPath("$.exams.content[0].summary").value("Un résumé"))
                .andExpect(jsonPath("$.exams.content[0].theme").value("Système"))
                .andExpect(jsonPath("$.exams.content[0].durationMinutes").value(180))
                .andExpect(jsonPath("$.exams.content[0].participants").value(4))
                .andExpect(jsonPath("$.themes[0].exams").value(1));
        verify(catalog).searchExams(7L, 3L, new PageQuery(0, 12));
    }

    @Test
    @DisplayName("the page of an exam shows its presentation, rules and steps, and never a block or an expected answer")
    void page() throws Exception {
        when(catalog.requireExam("linux")).thenReturn(new ExamPage(published(), "Système", List.of("Shell"), 4));

        String body = mockMvc.perform(get("/api/exams/linux"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Linux"))
                .andExpect(jsonPath("$.presentation.skills[0]").value("Trier des fichiers"))
                .andExpect(jsonPath("$.rules.passPercent").value(70))
                .andExpect(jsonPath("$.steps[0].title").value("Explorer"))
                .andExpect(jsonPath("$.steps[0].points").value(15))
                .andExpect(jsonPath("$.steps[0].minimumPoints").value(8))
                .andExpect(jsonPath("$.steps[0].questions").value(2))
                .andExpect(jsonPath("$.steps[0].typed").value(false))
                .andExpect(jsonPath("$.participants").value(4))
                .andReturn().getResponse().getContentAsString();

        assertThat(body).doesNotContain("reponse_secrete", "Laquelle", "blocks", "answerKey", "correct");
    }

    @Test
    @DisplayName("an exam that is not open answers 404")
    void unknown() throws Exception {
        when(catalog.requireExam("absent")).thenThrow(new NotFoundException("Examen", "slug", "absent"));

        mockMvc.perform(get("/api/exams/absent")).andExpect(status().isNotFound());
    }
}
