package com.brandonkamga.lescracks.seo.api;

import com.brandonkamga.lescracks.content.application.ArticleCatalog;
import com.brandonkamga.lescracks.course.application.CourseOverview;
import com.brandonkamga.lescracks.course.application.CourseReadingService;
import com.brandonkamga.lescracks.course.application.LessonReading;
import com.brandonkamga.lescracks.course.domain.model.Course;
import com.brandonkamga.lescracks.course.domain.model.CourseStatus;
import com.brandonkamga.lescracks.course.domain.model.Lesson;
import com.brandonkamga.lescracks.course.domain.model.LessonSize;
import com.brandonkamga.lescracks.course.domain.model.LessonContent;
import com.brandonkamga.lescracks.content.application.ArticleView;
import com.brandonkamga.lescracks.content.application.TutorialService;
import com.brandonkamga.lescracks.content.application.TutorialView;
import com.brandonkamga.lescracks.content.domain.model.Tutorial;
import com.brandonkamga.lescracks.content.domain.model.TutorialStatus;
import com.brandonkamga.lescracks.content.domain.model.Article;
import com.brandonkamga.lescracks.content.domain.model.ArticleStatus;
import com.brandonkamga.lescracks.engagement.domain.model.Counts;
import com.brandonkamga.lescracks.exam.application.ExamCatalogService;
import com.brandonkamga.lescracks.exam.application.ExamPage;
import com.brandonkamga.lescracks.exam.domain.model.Exam;
import com.brandonkamga.lescracks.exam.domain.model.ExamContent;
import com.brandonkamga.lescracks.exam.domain.model.ExamRules;
import com.brandonkamga.lescracks.exam.domain.model.ExamVersion;
import com.brandonkamga.lescracks.exam.domain.model.Presentation;
import com.brandonkamga.lescracks.exam.domain.model.PublishedExam;
import com.brandonkamga.lescracks.exam.domain.model.Step;
import com.brandonkamga.lescracks.event.application.EventCatalog;
import com.brandonkamga.lescracks.event.application.EventView;
import com.brandonkamga.lescracks.event.domain.model.Event;
import com.brandonkamga.lescracks.event.domain.model.EventFormat;
import com.brandonkamga.lescracks.event.domain.model.EventStatus;
import com.brandonkamga.lescracks.event.domain.model.EventType;
import com.brandonkamga.lescracks.recognition.application.CertificateVerifier;
import com.brandonkamga.lescracks.recognition.application.VerifiedCertificate;
import com.brandonkamga.lescracks.recognition.domain.model.Certificate;
import com.brandonkamga.lescracks.shared.paging.Paged;
import com.brandonkamga.lescracks.taxonomy.domain.model.Category;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.List;

import static org.hamcrest.Matchers.allOf;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(SeoController.class)
@AutoConfigureMockMvc(addFilters = false)
class SeoControllerTest {

    @Autowired private MockMvc mockMvc;

    @MockitoBean private ArticleCatalog articles;
    @MockitoBean private EventCatalog events;
    @MockitoBean private TutorialService tutorials;
    @MockitoBean private CourseReadingService courses;
    @MockitoBean private ExamCatalogService exams;
    @MockitoBean private CertificateVerifier certificates;

    @Test
    @DisplayName("the home page a crawler gets carries the brand, the favicon, the main sections and the site's identity")
    void homeSnapshotIsComplete() throws Exception {
        when(articles.search(any(), any(), any(), any())).thenReturn(new Paged<>(List.of(), 0, 50, 0));
        when(tutorials.listPublished()).thenReturn(List.of());
        when(events.search(any(), any(), any())).thenReturn(new Paged<>(List.of(), 0, 50, 0));

        mockMvc.perform(get("/seo/pages/home"))
                .andExpect(status().isOk())
                .andExpect(content().string(allOf(
                        containsString("<title>LesCracks · The School of AI-Driven Engineering</title>"),
                        containsString("href=\"/favicon-96x96.png\""),
                        containsString(">Tutoriels</a></h2>"),
                        not(containsString("CrackLab")),
                        containsString(">Blog</a></h2>"),
                        containsString(">Cours</a></h2>"),
                        containsString("\"@type\":\"WebSite\""),
                        containsString("\"alternateName\":[\"Les Cracks\",\"lescracks\"]"),
                        containsString("/icon-512.png"))));
    }

    @Test
    @DisplayName("an article snapshot lives under /blog, with the blog in its breadcrumb")
    void articleSnapshotUnderBlog() throws Exception {
        Article article = Article.builder().id(4L).slug("singleton-java").title("Le Singleton").description("Un pattern")
                .coverImage("/api/files/c.png").status(ArticleStatus.PUBLISHED).categoryId(2L).readingMinutes(4)
                .plainText("Une seule instance.\n\nPartagée par tous.")
                .createdAt(Instant.parse("2026-10-01T00:00:00Z")).updatedAt(Instant.parse("2026-10-01T00:00:00Z")).build();
        when(articles.requirePublished("singleton-java")).thenReturn(new ArticleView(article,
                Category.builder().id(2L).name("Backend").build(), List.of("Java"), Counts.NONE));

        mockMvc.perform(get("/seo/blog/singleton-java"))
                .andExpect(status().isOk())
                .andExpect(content().string(allOf(
                        containsString("/blog/singleton-java\""),
                        containsString(">Blog</a>"),
                        containsString("Backend"),
                        containsString("Partagée par tous."),
                        containsString("\"@type\":\"Article\""))));
    }

    @Test
    @DisplayName("an article snapshot keeps the headings, code, lists, links and pictures, and escapes them")
    void articleSnapshotKeepsTheStructure() throws Exception {
        JsonNode body = new ObjectMapper().readTree("""
                [{"type":"heading","level":2,"text":"Une seule instance"},
                 {"type":"paragraph","text":"Voir **la doc** de [Java](https://dev.java) et `getInstance()`."},
                 {"type":"code","language":"java","text":"List<String> a;"},
                 {"type":"list","ordered":true,"items":[{"text":"Premier"}]},
                 {"type":"image","url":"/api/files/s.png","alt":"Schéma","caption":"Le flux"},
                 {"type":"paragraph","text":"<script>x()</script> [piège](javascript:alert)"}]
                """);
        Article article = Article.builder().id(4L).slug("singleton-java").title("Le Singleton").description("Un pattern")
                .status(ArticleStatus.PUBLISHED).body(body).build();
        when(articles.requirePublished("singleton-java")).thenReturn(new ArticleView(article, null, List.of(), Counts.NONE));

        mockMvc.perform(get("/seo/blog/singleton-java"))
                .andExpect(status().isOk())
                .andExpect(content().string(allOf(
                        containsString("<h2>Une seule instance</h2>"),
                        containsString("<strong>la doc</strong> de <a href=\"https://dev.java\">Java</a> et <code>getInstance()</code>"),
                        containsString("<pre><code>List&lt;String&gt; a;</code></pre>"),
                        containsString("<ol><li>Premier</li></ol>"),
                        containsString("<img src=\"/api/files/s.png\" alt=\"Schéma\">"),
                        containsString("<figcaption>Le flux</figcaption>"),
                        not(containsString("<script>x()")),
                        not(containsString("href=\"javascript:")))));
    }

    @Test
    @DisplayName("an event snapshot carries its canonical page, its facts and an Event in JSON-LD")
    void eventSnapshot() throws Exception {
        Event event = Event.builder().id(7L).slug("hackathon-001").title("Hackathon 001").description("Trois semaines pour construire.")
                .type(EventType.HACKATHON).format(EventFormat.ONLINE).status(EventStatus.PUBLISHED)
                .startDate(Instant.parse("2026-11-01T09:00:00Z")).build();
        when(events.requirePublished("7")).thenReturn(new EventView(event, Counts.NONE));

        mockMvc.perform(get("/seo/rendez-vous/7"))
                .andExpect(status().isOk())
                .andExpect(content().string(allOf(
                        containsString("/rendez-vous/hackathon-001\""),
                        containsString("Trois semaines pour construire."),
                        containsString("\"@type\":\"Event\""))));
    }

    @Test
    @DisplayName("a tutorial snapshot shows the chosen cover and describes the video to search engines")
    void tutorialSnapshot() throws Exception {
        Tutorial tutorial = Tutorial.builder().id(3L).slug("docker-pas-a-pas").categoryId(2L).title("Docker pas à pas")
                .description("Ton premier conteneur.").youtubeUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ")
                .coverImage("/api/files/docker.png").status(TutorialStatus.PUBLISHED)
                .publishedAt(Instant.parse("2026-12-01T00:00:00Z")).build();
        when(tutorials.requirePublished("docker-pas-a-pas")).thenReturn(new TutorialView(tutorial,
                Category.builder().id(2L).name("DevOps").build(), List.of("Docker")));

        mockMvc.perform(get("/seo/tutoriels/docker-pas-a-pas"))
                .andExpect(status().isOk())
                .andExpect(content().string(allOf(
                        containsString("<title>Docker pas à pas · LesCracks</title>"),
                        containsString("/api/files/docker.png"),
                        containsString("/tutoriels/docker-pas-a-pas"),
                        containsString("\"@type\":\"VideoObject\""),
                        containsString("https://www.youtube.com/embed/dQw4w9WgXcQ"),
                        containsString("DevOps"))));
    }

    private static Course git() {
        return Course.builder().id(1L).slug("git").title("Git, les bases").summary("Sauvegarder son travail et revenir en arrière.")
                .prerequisites("Un terminal").status(CourseStatus.PUBLISHED).publishedAt(Instant.parse("2026-12-21T10:00:00Z"))
                .createdAt(Instant.parse("2026-12-20T10:00:00Z")).updatedAt(Instant.parse("2026-12-21T10:00:00Z")).build();
    }

    private static Lesson stash() {
        Instant now = Instant.parse("2026-12-21T10:00:00Z");
        return new Lesson(5L, 1L, "stash", 0, "Mettre de côté", now, now);
    }

    @Test
    @DisplayName("a course snapshot describes the course to search engines and lists its lessons")
    void courseSnapshot() throws Exception {
        when(courses.requireCourse("git", null)).thenReturn(new CourseOverview(git(), "Outils", List.of("Git"),
                List.of(new CourseOverview.Line(stash(), false, new LessonSize(5L, 0, 0))), null, null));

        mockMvc.perform(get("/seo/cours/git"))
                .andExpect(status().isOk())
                .andExpect(content().string(allOf(
                        containsString("<title>Git, les bases · LesCracks</title>"),
                        containsString("\"@type\":\"Course\""),
                        containsString("/cours/git/stash"),
                        containsString("Mettre de côté"),
                        containsString("Un terminal"))));
    }

    @Test
    @DisplayName("a lesson snapshot carries the text of the lesson, never its questions")
    void lessonSnapshot() throws Exception {
        LessonContent content = new LessonContent(5L, "", "## Ranger\n\nLe stash met de côté.\n\n::question[stash1]\n");
        when(courses.requireLesson("git", "stash", null)).thenReturn(new LessonReading(git(), stash(), content, List.of(), java.util.Set.of(), false, null, null));

        mockMvc.perform(get("/seo/cours/git/stash"))
                .andExpect(status().isOk())
                .andExpect(content().string(allOf(
                        containsString("<h2>Ranger</h2>"),
                        containsString("Le stash met de côté."),
                        containsString("\"@type\":\"LearningResource\""),
                        not(containsString("stash1")))));
    }

    private ExamPage linuxExam() {
        Exam exam = Exam.builder().id(3L).slug("linux").title("Linux").build();
        ExamVersion version = ExamVersion.builder().examId(3L).number(1)
                .presentation(new Presentation("Explorer un système et le réparer.", List.of("Trier des journaux", "Réparer un service"), "Un terminal", "", "", "", ""))
                .rules(new ExamRules(180, 70, 85, 7))
                .content(new ExamContent(List.of(new Step("Explorer", 0, List.of())))).build();
        return new ExamPage(new PublishedExam(exam, version), "Systèmes", List.of("Linux"));
    }

    @Test
    @DisplayName("an exam snapshot describes what is asked and how long it lasts, never a question")
    void examSnapshot() throws Exception {
        when(exams.requireExam("linux")).thenReturn(linuxExam());

        mockMvc.perform(get("/seo/examens/linux"))
                .andExpect(status().isOk())
                .andExpect(content().string(allOf(
                        containsString("<title>Linux · Examen · LesCracks</title>"),
                        containsString("/examens/linux\""),
                        containsString("180 minutes"),
                        containsString("Trier des journaux ; Réparer un service"),
                        containsString("\"learningResourceType\":\"Examen\""),
                        containsString("\"timeRequired\":\"PT180M\""))));
    }

    @Test
    @DisplayName("the shared link of a certificate shows a name and an exam, and asks crawlers not to index it")
    void attestationSnapshot() throws Exception {
        Certificate certificate = Certificate.examPassed("ABCDEFGHJK", 7L, "Awa Diallo", 3L, 11L, "Linux", false, Instant.now());
        when(certificates.findVerified("ABCDEFGHJK")).thenReturn(new VerifiedCertificate(certificate, null, false));

        mockMvc.perform(get("/seo/attestations/ABCDEFGHJK"))
                .andExpect(status().isOk())
                .andExpect(content().string(allOf(
                        containsString("Awa Diallo : a réussi l’examen « Linux »"),
                        containsString("content=\"noindex, nofollow\""),
                        containsString("ABCDEFGHJK"))));
    }

    @Test
    @DisplayName("an expired certificate says so instead of praising its holder")
    void expiredAttestationSnapshot() throws Exception {
        Certificate certificate = Certificate.examPassed("ABCDEFGHJK", 7L, "Awa Diallo", 3L, 11L, "Linux", false, Instant.now());
        when(certificates.findVerified("ABCDEFGHJK")).thenReturn(new VerifiedCertificate(certificate, null, true));

        mockMvc.perform(get("/seo/attestations/ABCDEFGHJK"))
                .andExpect(content().string(allOf(containsString("(expiré)"), not(containsString("a réussi")))));
    }
}
