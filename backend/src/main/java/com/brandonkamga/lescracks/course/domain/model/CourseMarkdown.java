package com.brandonkamga.lescracks.course.domain.model;

import com.brandonkamga.lescracks.shared.exception.BadRequestException;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * A whole course as one Markdown file: an optional `# Title`, then one `## Title` per lesson
 * followed by its text. The same file is what the team exports and imports back.
 */
public final class CourseMarkdown {

    private static final Pattern LESSON = Pattern.compile("^##[ \\t]+(\\S.*)$");
    private static final Pattern COURSE = Pattern.compile("^#[ \\t]+(\\S.*)$");
    private static final Pattern FENCE = Pattern.compile("^ {0,3}(```|~~~)");

    private CourseMarkdown() {
    }

    public record Section(String title, String body) {
    }

    public static List<Section> read(String markdown) {
        List<Section> sections = new ArrayList<>();
        String title = null;
        List<String> body = new ArrayList<>();
        Set<String> titles = new HashSet<>();
        boolean fenced = false;
        for (String line : (markdown == null ? "" : markdown).replace("\r\n", "\n").replace('\r', '\n').split("\n", -1)) {
            if (FENCE.matcher(line).find()) fenced = !fenced;
            Matcher lesson = fenced ? null : LESSON.matcher(line);
            if (lesson != null && lesson.matches()) {
                if (title != null) sections.add(section(title, body, titles));
                title = lesson.group(1).strip();
                body = new ArrayList<>();
            } else if (title != null) {
                body.add(line);
            } else if (!line.isBlank() && !(COURSE.matcher(line).matches() && !fenced)) {
                throw new BadRequestException("Le texte placé avant la première leçon n’appartient à aucune leçon : ouvre chaque leçon par une ligne « ## Titre ».");
            }
        }
        if (title != null) sections.add(section(title, body, titles));
        if (sections.isEmpty()) throw new BadRequestException("Le fichier ne contient aucune leçon : ouvre chaque leçon par une ligne « ## Titre ».");
        return sections;
    }

    /** What the team downloads: the course title, then each lesson with its questions written in full. */
    public static String write(String courseTitle, List<Section> sections) {
        StringBuilder out = new StringBuilder("# ").append(courseTitle.strip()).append("\n");
        for (Section section : sections) {
            out.append("\n## ").append(section.title()).append("\n");
            if (!section.body().isBlank()) out.append("\n").append(section.body().strip()).append("\n");
        }
        return out.toString();
    }

    /** Two lessons are the same lesson when only their case or spacing differs. */
    public static String sameLesson(String title) {
        return title.strip().replaceAll("\\s+", " ").toLowerCase(Locale.ROOT);
    }

    private static Section section(String title, List<String> body, Set<String> titles) {
        Lesson.requireTitle(title);
        if (!titles.add(sameLesson(title))) throw new BadRequestException("Deux leçons portent le titre « " + title + " » : donne-leur des titres différents.");
        return new Section(title, String.join("\n", body).strip());
    }
}
