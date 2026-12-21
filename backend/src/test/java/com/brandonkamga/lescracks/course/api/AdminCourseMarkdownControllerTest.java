package com.brandonkamga.lescracks.course.api;

import com.brandonkamga.lescracks.course.application.CourseMarkdownService;
import com.brandonkamga.lescracks.course.application.CourseMarkdownService.ImportResult;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AdminCourseMarkdownController.class)
@AutoConfigureMockMvc(addFilters = false)
class AdminCourseMarkdownControllerTest {

    @Autowired private MockMvc mockMvc;

    @MockitoBean private CourseMarkdownService files;

    @Test
    @DisplayName("exporting answers the course as one Markdown text")
    void exports() throws Exception {
        when(files.requireMarkdown(3L)).thenReturn("# Git\n\n## Stash\n");

        mockMvc.perform(get("/api/courses/admin/3/markdown")).andExpect(status().isOk()).andExpect(jsonPath("$.markdown").value("# Git\n\n## Stash\n"));
    }

    @Test
    @DisplayName("importing sends the text to the service and answers what was created, rewritten and asked")
    void imports() throws Exception {
        when(files.importMarkdown(3L, "## Stash\nTexte")).thenReturn(new ImportResult(1, 2, 14));

        mockMvc.perform(post("/api/courses/admin/3/markdown").contentType(MediaType.APPLICATION_JSON).content("{\"markdown\":\"## Stash\\nTexte\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.created").value(1)).andExpect(jsonPath("$.updated").value(2)).andExpect(jsonPath("$.questions").value(14));
        verify(files).importMarkdown(3L, "## Stash\nTexte");
    }

    @Test
    @DisplayName("an empty file and a file the service refuses both come back as a 400")
    void refuses() throws Exception {
        mockMvc.perform(post("/api/courses/admin/3/markdown").contentType(MediaType.APPLICATION_JSON).content("{\"markdown\":\" \"}")).andExpect(status().isBadRequest());

        when(files.importMarkdown(3L, "x")).thenThrow(new BadRequestException("Leçon « A » : cassée."));
        mockMvc.perform(post("/api/courses/admin/3/markdown").contentType(MediaType.APPLICATION_JSON).content("{\"markdown\":\"x\"}")).andExpect(status().isBadRequest());
    }
}
