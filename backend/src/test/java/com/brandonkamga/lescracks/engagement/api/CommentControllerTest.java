package com.brandonkamga.lescracks.engagement.api;

import com.brandonkamga.lescracks.engagement.application.CommentService;
import com.brandonkamga.lescracks.engagement.domain.model.Target;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Comments on lessons reach the same service as comments on articles, with the lesson as target. */
@WebMvcTest(CommentController.class)
@AutoConfigureMockMvc(addFilters = false)
class CommentControllerTest {

    @Autowired private MockMvc mockMvc;
    @MockitoBean private CommentService comments;

    @Test
    @DisplayName("the comments of a lesson are listed from the lesson target")
    void listsTheThreadsOfALesson() throws Exception {
        when(comments.listThreads(Target.lesson(4L))).thenReturn(List.of());

        mockMvc.perform(get("/api/lessons/4/comments")).andExpect(status().isOk()).andExpect(jsonPath("$").isEmpty());

        verify(comments).listThreads(Target.lesson(4L));
    }

    @Test
    @DisplayName("a comment on a lesson is posted against the lesson target, as the signed-in member")
    void postsOnALesson() throws Exception {
        when(comments.post(eq("membre@example.test"), eq(Target.lesson(4L)), any())).thenThrow(new IllegalStateException("reached"));

        try {
            mockMvc.perform(post("/api/lessons/4/comments").principal(() -> "membre@example.test").contentType(MediaType.APPLICATION_JSON)
                    .content("{\"body\":\"Merci pour cette leçon\"}"));
        } catch (Exception expected) {
            // The mock stops the call once it has been reached: only the target matters here.
        }

        verify(comments).post(eq("membre@example.test"), eq(Target.lesson(4L)), any());
    }
}
