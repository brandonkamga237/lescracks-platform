package com.brandonkamga.lescracks.seo.api;

import com.brandonkamga.lescracks.course.application.CourseOverview;
import com.brandonkamga.lescracks.course.application.CourseReadingService;
import com.brandonkamga.lescracks.course.application.LessonReading;
import com.brandonkamga.lescracks.course.domain.model.Course;
import com.brandonkamga.lescracks.course.domain.model.Lesson;
import com.brandonkamga.lescracks.exam.application.ExamCatalogService;
import com.brandonkamga.lescracks.exam.application.ExamPage;
import com.brandonkamga.lescracks.event.application.EventCatalog;
import com.brandonkamga.lescracks.event.domain.model.Event;
import com.brandonkamga.lescracks.event.domain.model.EventFormat;
import com.brandonkamga.lescracks.event.domain.model.EventStatus;
import com.brandonkamga.lescracks.content.application.ArticleCatalog;
import com.brandonkamga.lescracks.content.application.ArticleView;
import com.brandonkamga.lescracks.content.application.TutorialService;
import com.brandonkamga.lescracks.content.application.TutorialView;
import com.brandonkamga.lescracks.content.domain.model.Tutorial;
import com.brandonkamga.lescracks.content.domain.model.Article;
import com.brandonkamga.lescracks.recognition.application.CertificateVerifier;
import com.brandonkamga.lescracks.recognition.application.VerifiedCertificate;
import com.brandonkamga.lescracks.recognition.domain.model.CertificateKind;
import com.brandonkamga.lescracks.recognition.domain.model.CertificateStatus;
import com.brandonkamga.lescracks.shared.paging.PageQuery;
import com.brandonkamga.lescracks.shared.util.PlainText;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/seo")
public class SeoController {

    private static final DateTimeFormatter ISO = DateTimeFormatter.ISO_OFFSET_DATE_TIME;
    private static final String PREVIEW_IMAGE = "/preview.jpg";
    private static final int PREVIEW_WIDTH = 1296;
    private static final int PREVIEW_HEIGHT = 614;

    private final ArticleCatalog articles;
    private final EventCatalog events;
    private final TutorialService tutorials;
    private final CourseReadingService courses;
    private final ExamCatalogService exams;
    private final CertificateVerifier certificates;
    private final ObjectMapper objectMapper;

    private final Map<String, PageMeta> pageMeta = Map.of(
            "home", new PageMeta("LesCracks · The School of AI-Driven Engineering",
                    "LesCracks, The School of AI-Driven Engineering : articles, tutoriels et rendez-vous pour maîtriser les fondamentaux, travailler avec l’IA et construire avec elle.",
                    "/", "LesCracks : maîtriser les fondamentaux, construire avec l’IA"),
            "a-propos", new PageMeta("À propos · LesCracks",
                    "Ce que fait LesCracks : un blog tech, des tutoriels vidéo, des cours à venir, des rendez-vous réguliers et une communauté qui apprend en faisant.",
                    "/a-propos", "Ce que nous faisons"),
            "conditions-utilisation", new PageMeta("Conditions d’utilisation · LesCracks",
                    "Les conditions d’utilisation de la plateforme LesCracks.",
                    "/conditions-utilisation", "Conditions d’utilisation"),
            "politique-confidentialite", new PageMeta("Politique de confidentialité · LesCracks",
                    "Comment LesCracks protège et utilise tes données personnelles.",
                    "/politique-confidentialite", "Politique de confidentialité"),
            "rendez-vous", new PageMeta("Rendez-vous tech · LesCracks",
                    "Bootcamps, ateliers, webinaires et conférences : découvre les rendez-vous LesCracks pour apprendre et pratiquer ensemble.",
                    "/rendez-vous", "Rendez-vous"),
            "blog", new PageMeta("Blog · LesCracks",
                    "Les articles LesCracks : retours d’expérience, notions expliquées et bonnes pratiques pour progresser en tech.",
                    "/blog", "Blog"),
            "cours", new PageMeta("Cours · LesCracks",
                    "Les cours LesCracks : des parcours complets, étape par étape, pour passer à la pratique en tech.",
                    "/cours", "Cours"),
            "examens", new PageMeta("Examens · LesCracks",
                    "Les examens LesCracks : une épreuve chronométrée, corrigée par l’équipe, qui mène à un certificat que chacun peut vérifier.",
                    "/examens", "Examens"),
            "tutoriels", new PageMeta("Tutoriels tech en vidéo · LesCracks",
                    "Les tutoriels vidéo LesCracks, classés par catégorie et par tag, pour apprendre la tech en pratiquant.",
                    "/tutoriels", "Tutoriels")
    );

    public SeoController(ArticleCatalog articles, EventCatalog events, TutorialService tutorials, CourseReadingService courses,
                         ExamCatalogService exams, CertificateVerifier certificates, ObjectMapper objectMapper) {
        this.articles = articles;
        this.events = events;
        this.tutorials = tutorials;
        this.courses = courses;
        this.exams = exams;
        this.certificates = certificates;
        this.objectMapper = objectMapper;
    }

    @GetMapping(value = "/blog/{slug}", produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<String> resource(@PathVariable String slug, HttpServletRequest request) {
        return ResponseEntity.ok(buildResourceDetail(slug, request));
    }

    @GetMapping(value = "/rendez-vous/{slug}", produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<String> event(@PathVariable String slug, HttpServletRequest request) {
        Event event = events.requirePublished(slug).event();
        String canonical = canonical(request, event.path());
        SeoHtml html = new SeoHtml(event.getTitle() + " · LesCracks", PlainText.excerpt(event.getDescription(), 160), canonical)
                .type("website")
                .image(absolute(request, event.getCoverImage()), event.getTitle(), null, null);

        html.breadcrumbs(List.of(
                new SeoHtml.Link(canonical(request, "/"), "Accueil"),
                new SeoHtml.Link(canonical(request, "/rendez-vous"), "Rendez-vous"),
                new SeoHtml.Link(canonical, event.getTitle())
        ));

        html.fact("Type", formatEventType(event.getType()));
        html.fact("Format", formatEventFormat(event.getFormat()));
        if (event.getStartDate() != null) {
            html.fact("Début", ISO.format(event.getStartDate().atOffset(ZoneOffset.UTC)));
        }
        if (event.getEndDate() != null) {
            html.fact("Fin", ISO.format(event.getEndDate().atOffset(ZoneOffset.UTC)));
        }
        if (event.getLocation() != null && !event.getLocation().isBlank()) {
            html.fact("Lieu", event.getLocation());
        }
        html.paragraph(PlainText.of(event.getDescription()));

        Map<String, Object> location = buildEventLocation(event);
        Map<String, Object> jsonLd = new LinkedHashMap<>();
        jsonLd.put("@context", "https://schema.org");
        jsonLd.put("@type", "Event");
        jsonLd.put("name", event.getTitle());
        jsonLd.put("description", PlainText.excerpt(event.getDescription(), 500));
        jsonLd.put("url", canonical);
        jsonLd.put("image", absolute(request, event.getCoverImage()));
        jsonLd.put("startDate", ISO.format(event.getStartDate().atOffset(ZoneOffset.UTC)));
        if (event.getEndDate() != null) {
            jsonLd.put("endDate", ISO.format(event.getEndDate().atOffset(ZoneOffset.UTC)));
        }
        jsonLd.put("eventAttendanceMode", attendanceMode(event.getFormat()));
        jsonLd.put("eventStatus", eventStatus(event.getStatus()));
        if (location != null) {
            jsonLd.put("location", location);
        }
        jsonLd.put("organizer", Map.of("@type", "Organization", "name", "LesCracks", "url", baseUrl(request)));
        html.jsonLd(writeJson(jsonLd));

        html.jsonLd(writeJson(breadcrumbJsonLd(request, List.of(
                Map.of("name", "Accueil", "item", baseUrl(request) + "/"),
                Map.of("name", "Rendez-vous", "item", baseUrl(request) + "/rendez-vous"),
                Map.of("name", event.getTitle(), "item", canonical)
        ))));

        return ResponseEntity.ok(html.render());
    }

    @GetMapping(value = "/tutoriels/{slug}", produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<String> tutorial(@PathVariable String slug, HttpServletRequest request) {
        TutorialView view = tutorials.requirePublished(slug);
        Tutorial tutorial = view.tutorial();
        String canonical = canonical(request, tutorial.path());
        String description = PlainText.excerpt(tutorial.getDescription(), 160);
        String cover = absolute(request, tutorial.getCoverImage() != null ? tutorial.getCoverImage()
                : tutorial.videoId().map(id -> "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg").orElse(null));
        SeoHtml html = new SeoHtml(tutorial.getTitle() + " · LesCracks", description, canonical)
                .image(cover, tutorial.getTitle(), null, null);

        html.breadcrumbs(List.of(
                new SeoHtml.Link(canonical(request, "/"), "Accueil"),
                new SeoHtml.Link(canonical(request, "/tutoriels"), "Tutoriels"),
                new SeoHtml.Link(canonical, tutorial.getTitle())
        ));
        html.heading(tutorial.getTitle());
        html.fact("Catégorie", view.category() == null ? null : view.category().getName());
        html.fact("Durée", tutorial.getDurationMinutes() == null ? null : tutorial.getDurationMinutes() + " min");
        html.paragraph(tutorial.getDescription());
        html.links("La vidéo", List.of(new SeoHtml.Link(tutorial.getYoutubeUrl(), "Regarder sur YouTube")));

        Instant published = tutorial.getPublishedAt() != null ? tutorial.getPublishedAt() : tutorial.getCreatedAt();
        Map<String, Object> jsonLd = new LinkedHashMap<>();
        jsonLd.put("@context", "https://schema.org");
        jsonLd.put("@type", "VideoObject");
        jsonLd.put("name", tutorial.getTitle());
        jsonLd.put("description", PlainText.excerpt(tutorial.getDescription(), 500));
        jsonLd.put("thumbnailUrl", cover);
        jsonLd.put("uploadDate", ISO.format(published.atOffset(ZoneOffset.UTC)));
        jsonLd.put("url", canonical);
        tutorial.videoId().ifPresent(id -> jsonLd.put("embedUrl", "https://www.youtube.com/embed/" + id));
        html.jsonLd(writeJson(jsonLd));

        html.jsonLd(writeJson(breadcrumbJsonLd(request, List.of(
                Map.of("name", "Accueil", "item", baseUrl(request) + "/"),
                Map.of("name", "Tutoriels", "item", baseUrl(request) + "/tutoriels"),
                Map.of("name", tutorial.getTitle(), "item", canonical)
        ))));

        return ResponseEntity.ok(html.render());
    }

    @GetMapping(value = "/cours/{slug}", produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<String> course(@PathVariable String slug, HttpServletRequest request) {
        CourseOverview overview = courses.requireCourse(slug, null);
        Course course = overview.course();
        String canonical = canonical(request, course.path());
        String cover = absolute(request, course.getCoverImage());
        SeoHtml html = new SeoHtml(course.getTitle() + " · LesCracks", PlainText.excerpt(course.getSummary(), 160), canonical)
                .image(cover, course.getTitle(), null, null);

        html.breadcrumbs(List.of(
                new SeoHtml.Link(canonical(request, "/"), "Accueil"),
                new SeoHtml.Link(canonical(request, "/cours"), "Cours"),
                new SeoHtml.Link(canonical, course.getTitle())
        ));
        html.heading(course.getTitle());
        html.fact("Thème", overview.theme());
        html.fact("Leçons", String.valueOf(overview.lessons().size()));
        html.paragraph(course.getSummary());
        if (course.getPrerequisites() != null && !course.getPrerequisites().isBlank()) {
            html.paragraph("Pour suivre ce cours : " + course.getPrerequisites());
        }
        html.links("Les leçons", overview.lessons().stream()
                .map(line -> new SeoHtml.Link(canonical(request, lessonPath(course, line.lesson())), line.lesson().title())).toList());

        Map<String, Object> jsonLd = new LinkedHashMap<>();
        jsonLd.put("@context", "https://schema.org");
        jsonLd.put("@type", "Course");
        jsonLd.put("name", course.getTitle());
        jsonLd.put("description", PlainText.excerpt(course.getSummary(), 500));
        jsonLd.put("url", canonical);
        jsonLd.put("image", cover);
        jsonLd.put("inLanguage", "fr");
        jsonLd.put("provider", Map.of("@type", "Organization", "name", "LesCracks", "url", baseUrl(request)));
        if (course.getPublishedAt() != null) {
            jsonLd.put("datePublished", ISO.format(course.getPublishedAt().atOffset(ZoneOffset.UTC)));
        }
        jsonLd.put("hasPart", overview.lessons().stream().map(line -> Map.of("@type", "LearningResource", "name", line.lesson().title(),
                "url", canonical(request, lessonPath(course, line.lesson())))).toList());
        html.jsonLd(writeJson(jsonLd));

        html.jsonLd(writeJson(breadcrumbJsonLd(request, List.of(
                Map.of("name", "Accueil", "item", baseUrl(request) + "/"),
                Map.of("name", "Cours", "item", baseUrl(request) + "/cours"),
                Map.of("name", course.getTitle(), "item", canonical)
        ))));
        return ResponseEntity.ok(html.render());
    }

    @GetMapping(value = "/cours/{slug}/{lessonSlug}", produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<String> lesson(@PathVariable String slug, @PathVariable String lessonSlug, HttpServletRequest request) {
        LessonReading reading = courses.requireLesson(slug, lessonSlug, null);
        Course course = reading.course();
        Lesson lesson = reading.lesson();
        String canonical = canonical(request, lessonPath(course, lesson));
        String excerpt = SnapshotMarkdown.excerpt(reading.content().body(), 160);
        SeoHtml html = new SeoHtml(lesson.title() + " · " + course.getTitle() + " · LesCracks", excerpt.isEmpty() ? PlainText.excerpt(course.getSummary(), 160) : excerpt, canonical)
                .image(absolute(request, course.getCoverImage()), course.getTitle(), null, null);

        html.breadcrumbs(List.of(
                new SeoHtml.Link(canonical(request, "/"), "Accueil"),
                new SeoHtml.Link(canonical(request, "/cours"), "Cours"),
                new SeoHtml.Link(canonical(request, course.path()), course.getTitle()),
                new SeoHtml.Link(canonical, lesson.title())
        ));
        html.heading(lesson.title());
        html.fact("Cours", course.getTitle());
        String objective = reading.content().objective();
        if (objective != null && !objective.isBlank()) html.fact("Objectif", objective);
        String rendered = SnapshotMarkdown.of(reading.content().body());
        if (!rendered.isEmpty()) html.article(rendered);

        Map<String, Object> jsonLd = new LinkedHashMap<>();
        jsonLd.put("@context", "https://schema.org");
        jsonLd.put("@type", "LearningResource");
        jsonLd.put("name", lesson.title());
        jsonLd.put("description", excerpt);
        jsonLd.put("url", canonical);
        jsonLd.put("inLanguage", "fr");
        jsonLd.put("learningResourceType", "Leçon");
        jsonLd.put("isPartOf", Map.of("@type", "Course", "name", course.getTitle(), "url", canonical(request, course.path())));
        jsonLd.put("provider", Map.of("@type", "Organization", "name", "LesCracks", "url", baseUrl(request)));
        html.jsonLd(writeJson(jsonLd));

        html.jsonLd(writeJson(breadcrumbJsonLd(request, List.of(
                Map.of("name", "Accueil", "item", baseUrl(request) + "/"),
                Map.of("name", "Cours", "item", baseUrl(request) + "/cours"),
                Map.of("name", course.getTitle(), "item", canonical(request, course.path())),
                Map.of("name", lesson.title(), "item", canonical)
        ))));
        return ResponseEntity.ok(html.render());
    }

    @GetMapping(value = "/examens/{slug}", produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<String> exam(@PathVariable String slug, HttpServletRequest request) {
        ExamPage page = exams.requireExam(slug);
        var exam = page.exam().exam();
        var presentation = page.exam().version().getPresentation();
        var rules = page.exam().version().getRules();
        String canonical = canonical(request, "/examens/" + exam.getSlug());
        String cover = absolute(request, presentation.cover().isEmpty() ? null : presentation.cover());
        SeoHtml html = new SeoHtml(exam.getTitle() + " · Examen · LesCracks", PlainText.excerpt(presentation.summary(), 160), canonical)
                .image(cover, exam.getTitle(), null, null);

        html.breadcrumbs(List.of(
                new SeoHtml.Link(canonical(request, "/"), "Accueil"),
                new SeoHtml.Link(canonical(request, "/examens"), "Examens"),
                new SeoHtml.Link(canonical, exam.getTitle())
        ));
        html.heading(exam.getTitle());
        html.fact("Thème", page.theme());
        html.fact("Durée", rules.durationMinutes() + " minutes");
        html.fact("Seuil de réussite", rules.passPercent() + " %");
        html.paragraph(presentation.summary());
        if (!presentation.prerequisites().isEmpty()) html.paragraph("Pour s’y présenter : " + presentation.prerequisites());
        if (!presentation.skills().isEmpty()) html.paragraph("Compétences évaluées : " + String.join(" ; ", presentation.skills()) + ".");
        html.links("Les étapes", page.exam().version().getContent().steps().stream()
                .map(step -> new SeoHtml.Link(canonical, step.title())).toList());

        Map<String, Object> jsonLd = new LinkedHashMap<>();
        jsonLd.put("@context", "https://schema.org");
        jsonLd.put("@type", "LearningResource");
        jsonLd.put("name", exam.getTitle());
        jsonLd.put("description", PlainText.excerpt(presentation.summary(), 500));
        jsonLd.put("url", canonical);
        jsonLd.put("image", cover);
        jsonLd.put("inLanguage", "fr");
        jsonLd.put("learningResourceType", "Examen");
        jsonLd.put("teaches", presentation.skills());
        jsonLd.put("timeRequired", "PT" + rules.durationMinutes() + "M");
        jsonLd.put("provider", Map.of("@type", "Organization", "name", "LesCracks", "url", baseUrl(request)));
        html.jsonLd(writeJson(jsonLd));

        html.jsonLd(writeJson(breadcrumbJsonLd(request, List.of(
                Map.of("name", "Accueil", "item", baseUrl(request) + "/"),
                Map.of("name", "Examens", "item", baseUrl(request) + "/examens"),
                Map.of("name", exam.getTitle(), "item", canonical)
        ))));
        return ResponseEntity.ok(html.render());
    }

    /**
     * What a link to a certificate shows when it is shared: a name, an exam, a verdict. Never indexed:
     * the page belongs to the person who earned it, and is only read by those they send it to.
     */
    @GetMapping(value = "/attestations/{code}", produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<String> attestation(@PathVariable String code, HttpServletRequest request) {
        VerifiedCertificate verified = certificates.findVerified(code);
        var certificate = verified.certificate();
        boolean valid = !verified.expired() && certificate.getStatus() != CertificateStatus.REVOKED;
        String noun = certificate.getKind() == CertificateKind.EXAM ? "Certificat" : "Attestation";
        String canonical = canonical(request, "/attestations/" + certificate.getCode());
        String title = valid ? certificate.getHolderName() + " : " + certificate.getTitle()
                : noun + " de " + certificate.getHolderName() + (verified.expired() ? " (expiré)" : " (révoqué)");
        SeoHtml html = new SeoHtml(title + " · LesCracks", valid ? "Vérifiable sur LesCracks avec le code " + certificate.getCode() + "." : "Ce document n’est plus valable.", canonical)
                .image(absolute(request, PREVIEW_IMAGE), "LesCracks", PREVIEW_WIDTH, PREVIEW_HEIGHT);
        html.metaName("robots", "noindex, nofollow");
        html.heading(title);
        html.paragraph(valid ? "Code de vérification : " + certificate.getCode() : "Ce document n’est plus valable.");
        return ResponseEntity.ok(html.render());
    }

    private static String lessonPath(Course course, Lesson lesson) {
        return course.path() + "/" + lesson.slug();
    }

    @GetMapping(value = "/pages/{page}", produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<String> page(@PathVariable String page, HttpServletRequest request) {
        PageMeta meta = pageMeta.get(page);
        if (meta == null) {
            throw new NotFoundException("Page", "page", page);
        }

        String canonical = canonical(request, meta.path());
        SeoHtml html = new SeoHtml(meta.title(), meta.description(), canonical)
                .image(absolute(request, PREVIEW_IMAGE), "LesCracks", PREVIEW_WIDTH, PREVIEW_HEIGHT);

        html.heading(meta.h1());
        html.paragraph(meta.description());

        List<SeoHtml.Link> nav = List.of(
                new SeoHtml.Link(canonical(request, "/"), "Accueil"),
                new SeoHtml.Link(canonical(request, "/blog"), "Blog"),
                new SeoHtml.Link(canonical(request, "/cours"), "Cours"),
                new SeoHtml.Link(canonical(request, "/examens"), "Examens"),
                new SeoHtml.Link(canonical(request, "/rendez-vous"), "Rendez-vous"),
                new SeoHtml.Link(canonical(request, "/tutoriels"), "Tutoriels"),
                new SeoHtml.Link(canonical(request, "/a-propos"), "À propos")
        );
        html.navigation("Navigation principale", nav);

        if ("home".equals(page)) {
            html.section("Blog", canonical(request, "/blog"), "Des articles pour comprendre une notion, éviter un piège ou apprendre d’un retour d’expérience.");
            html.section("Cours", canonical(request, "/cours"), "Des parcours complets, étape par étape, pour passer à la pratique.");
            html.section("Rendez-vous", canonical(request, "/rendez-vous"), "Ateliers, bootcamps, webinaires et conférences pour pratiquer avec d’autres, en ligne ou sur place.");
            html.section("Tutoriels", canonical(request, "/tutoriels"), "Des tutoriels vidéo pour refaire chaque étape et comprendre en pratiquant.");
            html.section("À propos", canonical(request, "/a-propos"), "Qui est derrière LesCracks, ce que nous faisons et pourquoi.");
            addResourceLinks(html, request);
            addEventLinks(html, request);
        }

        if ("rendez-vous".equals(page)) {
            addEventLinks(html, request);
        } else if ("blog".equals(page)) {
            addResourceLinks(html, request);
        } else if ("tutoriels".equals(page)) {
            addTutorialLinks(html, request);
        } else if ("cours".equals(page)) {
            addCourseLinks(html, request);
        } else if ("examens".equals(page)) {
            addExamLinks(html, request);
        }

        if ("home".equals(page)) {
            html.jsonLd(writeJson(siteIdentityJsonLd(request)));
        }
        html.jsonLd(writeJson(itemListJsonLd(request, nav)));
        html.jsonLd(writeJson(breadcrumbJsonLd(request, List.of(Map.of("name", meta.h1(), "item", canonical)))));

        return ResponseEntity.ok(html.render());
    }

    private String buildResourceDetail(String slug, HttpServletRequest request) {
        ArticleView view = articles.requirePublished(slug);
        Article article = view.article();
        String canonical = canonical(request, article.path());
        SeoHtml html = new SeoHtml(article.getTitle() + " · LesCracks", article.getDescription(), canonical)
                .image(absolute(request, article.getCoverImage()), article.getTitle(), null, null);

        html.breadcrumbs(List.of(
                new SeoHtml.Link(canonical(request, "/"), "Accueil"),
                new SeoHtml.Link(canonical(request, "/blog"), "Blog"),
                new SeoHtml.Link(canonical, article.getTitle())
        ));

        html.heading(article.getTitle());
        html.paragraph(article.getDescription());

        List<Map<String, Object>> breadcrumbItems = List.of(
                Map.of("name", "Accueil", "item", baseUrl(request) + "/"),
                Map.of("name", "Blog", "item", baseUrl(request) + "/blog"),
                Map.of("name", article.getTitle(), "item", canonical)
        );

        html.type("article");
        html.fact("Catégorie", view.category() == null ? null : view.category().getName());
        html.fact("Temps de lecture", article.getReadingMinutes() + " min");

        String rendered = SnapshotBody.of(article.getBody(), baseUrl(request));
        if (rendered.isEmpty()) {
            html.paragraph(article.getPlainText());
        } else {
            html.article(rendered);
        }

        Map<String, Object> jsonLd = new LinkedHashMap<>();
        jsonLd.put("@context", "https://schema.org");
        jsonLd.put("@type", "Article");
        jsonLd.put("headline", article.getTitle());
        jsonLd.put("description", article.getDescription());
        jsonLd.put("image", absolute(request, article.getCoverImage()));
        jsonLd.put("url", canonical);
        Instant published = article.getPublishedAt() != null ? article.getPublishedAt() : article.getCreatedAt();
        jsonLd.put("datePublished", ISO.format(published.atOffset(ZoneOffset.UTC)));
        jsonLd.put("dateModified", ISO.format(article.getUpdatedAt().atOffset(ZoneOffset.UTC)));
        jsonLd.put("author", Map.of("@type", "Organization", "name", "LesCracks"));
        html.jsonLd(writeJson(jsonLd));

        html.jsonLd(writeJson(breadcrumbJsonLd(request, breadcrumbItems)));
        return html.render();
    }

    private void addEventLinks(SeoHtml html, HttpServletRequest request) {
        var published = events.search(null, null, new PageQuery(0, 50)).items();
        if (published.isEmpty()) {
            html.paragraph("Aucun rendez-vous publié pour le moment.");
            return;
        }

        List<SeoHtml.Link> links = new ArrayList<>();
        published.forEach(view -> links.add(new SeoHtml.Link(canonical(request, view.event().path()), view.event().getTitle())));
        html.links("Prochains rendez-vous", links);
    }

    private void addCourseLinks(SeoHtml html, HttpServletRequest request) {
        var published = courses.searchCourses(null, null, new PageQuery(0, 50), null).courses().items();
        if (published.isEmpty()) return;

        List<SeoHtml.Link> links = new ArrayList<>();
        published.forEach(card -> links.add(new SeoHtml.Link(canonical(request, card.course().path()), card.course().getTitle())));
        html.links("Les cours", links);
    }

    private void addExamLinks(SeoHtml html, HttpServletRequest request) {
        var published = exams.searchExams(null, null, new PageQuery(0, 50)).exams().items();
        if (published.isEmpty()) return;

        List<SeoHtml.Link> links = new ArrayList<>();
        published.forEach(card -> links.add(new SeoHtml.Link(canonical(request, "/examens/" + card.exam().exam().getSlug()), card.exam().exam().getTitle())));
        html.links("Les examens", links);
    }

    private void addTutorialLinks(SeoHtml html, HttpServletRequest request) {
        var published = tutorials.listPublished();
        if (published.isEmpty()) {
            html.paragraph("Les premiers tutoriels arrivent.");
            return;
        }

        List<SeoHtml.Link> links = new ArrayList<>();
        published.forEach(tutorial -> links.add(new SeoHtml.Link(canonical(request, tutorial.path()), tutorial.getTitle())));
        html.links("Tous les tutoriels", links);
    }

    private void addResourceLinks(SeoHtml html, HttpServletRequest request) {
        var published = articles.search(null, null, null, new PageQuery(0, 50)).items();
        if (published.isEmpty()) {
            html.paragraph("Aucun article publié pour le moment.");
            return;
        }

        List<SeoHtml.Link> links = new ArrayList<>();
        published.forEach(view -> links.add(new SeoHtml.Link(canonical(request, view.article().path()), view.article().getTitle())));
        html.links("Articles récents", links);
    }

    /** Who the site is and what it is called: the name and logo Google shows for a brand search. */
    private Map<String, Object> siteIdentityJsonLd(HttpServletRequest request) {
        String base = baseUrl(request);
        Map<String, Object> organization = new LinkedHashMap<>();
        organization.put("@type", "EducationalOrganization");
        organization.put("@id", base + "/#organization");
        organization.put("name", "LesCracks");
        organization.put("alternateName", List.of("Les Cracks", "lescracks"));
        organization.put("url", base + "/");
        organization.put("logo", Map.of("@type", "ImageObject", "url", base + "/icon-512.png", "width", 512, "height", 512));
        organization.put("image", base + PREVIEW_IMAGE);
        organization.put("address", Map.of("@type", "PostalAddress", "addressCountry", "CM", "addressLocality", "Yaoundé"));
        organization.put("founder", Map.of("@type", "Person", "name", "Brandon Kamga"));
        organization.put("sameAs", List.of("https://www.linkedin.com/company/lescracks", "https://github.com/lescracks", "https://www.youtube.com/@lescracks"));

        Map<String, Object> website = new LinkedHashMap<>();
        website.put("@type", "WebSite");
        website.put("@id", base + "/#website");
        website.put("name", "LesCracks");
        website.put("alternateName", List.of("Les Cracks", "lescracks"));
        website.put("url", base + "/");
        website.put("inLanguage", "fr");
        website.put("publisher", Map.of("@id", base + "/#organization"));

        Map<String, Object> graph = new LinkedHashMap<>();
        graph.put("@context", "https://schema.org");
        graph.put("@graph", List.of(organization, website));
        return graph;
    }

    private Map<String, Object> itemListJsonLd(HttpServletRequest request, List<SeoHtml.Link> links) {
        List<Map<String, Object>> items = new ArrayList<>();
        for (int i = 0; i < links.size(); i++) {
            SeoHtml.Link link = links.get(i);
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("@type", "ListItem");
            item.put("position", i + 1);
            item.put("name", link.label());
            item.put("item", absolute(request, link.href()));
            items.add(item);
        }

        Map<String, Object> list = new LinkedHashMap<>();
        list.put("@context", "https://schema.org");
        list.put("@type", "ItemList");
        list.put("itemListElement", items);
        return list;
    }

    private Map<String, Object> breadcrumbJsonLd(HttpServletRequest request, List<Map<String, Object>> crumbs) {
        List<Map<String, Object>> items = new ArrayList<>();
        for (int i = 0; i < crumbs.size(); i++) {
            Map<String, Object> crumb = crumbs.get(i);
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("@type", "ListItem");
            item.put("position", i + 1);
            item.put("name", crumb.get("name"));
            item.put("item", crumb.get("item"));
            items.add(item);
        }

        Map<String, Object> breadcrumb = new LinkedHashMap<>();
        breadcrumb.put("@context", "https://schema.org");
        breadcrumb.put("@type", "BreadcrumbList");
        breadcrumb.put("itemListElement", items);
        return breadcrumb;
    }

    private Map<String, Object> buildEventLocation(Event event) {
        String slug = event.getSlug() != null ? event.getSlug() : String.valueOf(event.getId());
        if (event.getFormat() == EventFormat.ONLINE) {
            return Map.of("@type", "VirtualLocation", "url", event.getLocation() != null ? event.getLocation() : "https://lescracks.com/rendez-vous/" + slug);
        }
        if (event.getLocation() != null && !event.getLocation().isBlank()) {
            return Map.of("@type", "Place", "name", event.getLocation());
        }
        return null;
    }

    private String attendanceMode(EventFormat format) {
        return switch (format) {
            case ONLINE -> "https://schema.org/OnlineEventAttendanceMode";
            case HYBRID -> "https://schema.org/MixedEventAttendanceMode";
            default -> "https://schema.org/OfflineEventAttendanceMode";
        };
    }

    private String eventStatus(EventStatus status) {
        return status == EventStatus.CANCELLED
                ? "https://schema.org/EventCancelled"
                : "https://schema.org/EventScheduled";
    }

    private String formatEventType(com.brandonkamga.lescracks.event.domain.model.EventType type) {
        return switch (type) {
            case BOOTCAMP -> "Bootcamp";
            case WORKSHOP -> "Atelier";
            case WEBINAR -> "Webinaire";
            case CONFERENCE -> "Conférence";
            case HACKATHON -> "Hackathon";
        };
    }

    private String formatEventFormat(EventFormat format) {
        return switch (format) {
            case ONLINE -> "En ligne";
            case OFFLINE -> "Sur place";
            case HYBRID -> "Hybride";
        };
    }

    private String canonical(HttpServletRequest request, String path) {
        return baseUrl(request) + path;
    }

    private String baseUrl(HttpServletRequest request) {
        String scheme = request.getScheme();
        String host = request.getServerName();
        int port = request.getServerPort();
        if (("http".equals(scheme) && port == 80) || ("https".equals(scheme) && port == 443)) {
            return scheme + "://" + host;
        }
        return scheme + "://" + host + ":" + port;
    }

    private String absolute(HttpServletRequest request, String pathOrUrl) {
        if (pathOrUrl == null || pathOrUrl.isBlank()) {
            return baseUrl(request) + PREVIEW_IMAGE;
        }
        if (pathOrUrl.startsWith("http://") || pathOrUrl.startsWith("https://")) {
            return pathOrUrl;
        }
        if (pathOrUrl.startsWith("/")) {
            return baseUrl(request) + pathOrUrl;
        }
        return baseUrl(request) + "/" + pathOrUrl;
    }

    private String writeJson(Map<String, Object> value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (Exception e) {
            throw new IllegalStateException("Cannot render JSON-LD", e);
        }
    }

    private record PageMeta(String title, String description, String path, String h1) {
    }
}
