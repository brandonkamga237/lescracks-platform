package com.brandonkamga.lescracks.course.domain.model;

import com.brandonkamga.lescracks.shared.exception.BadRequestException;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * The two shapes of a lesson's text. The editor writes questions in full:
 *
 * <pre>
 * :::question key
 * Statement, in Markdown
 *
 * (x) the right answer      ← radio marks: one right answer
 * ( ) a wrong one           ← box marks `[x]` / `[ ]`: several may be right
 * > Why, in Markdown
 * :::
 * </pre>
 *
 * What is stored, and what a reader gets, holds only `::question[key]` in their place, so no right
 * answer travels with the page. Lines inside a code fence are never read as a block.
 */
public final class QuestionBlocks {

    public static final int MAX_PER_LESSON = 200;

    private static final Pattern OPEN = Pattern.compile("^:::question[ \\t]+([A-Za-z0-9_-]{1,40})[ \\t]*$");
    private static final Pattern REFERENCE = Pattern.compile("^::question\\[([A-Za-z0-9_-]{1,40})]\\s*$");
    private static final Pattern RADIO = Pattern.compile("^\\(([xX ])\\)[ \\t]+(\\S.*)$");
    private static final Pattern BOX = Pattern.compile("^\\[([xX ])][ \\t]+(\\S.*)$");
    private static final Pattern FENCE = Pattern.compile("^ {0,3}(```|~~~)");

    private QuestionBlocks() {
    }

    /** The text with its questions taken out, and the questions in the order they appear. */
    public record Split(String body, List<LessonQuestion> questions) {
    }

    public static Split split(String markdown) {
        List<String> lines = lines(markdown);
        List<String> kept = new ArrayList<>();
        List<LessonQuestion> questions = new ArrayList<>();
        Set<String> keys = new HashSet<>();
        boolean fenced = false;
        for (int at = 0; at < lines.size(); at++) {
            String line = lines.get(at);
            if (FENCE.matcher(line).find()) fenced = !fenced;
            Matcher open = fenced ? null : OPEN.matcher(line);
            if (open == null || !open.matches()) {
                kept.add(line);
                continue;
            }
            String key = open.group(1);
            if (!keys.add(key)) throw new BadRequestException("Deux questions portent le même repère « " + key + " ».");
            List<String> block = new ArrayList<>();
            boolean inner = false;
            boolean closed = false;
            for (at = at + 1; at < lines.size(); at++) {
                String inside = lines.get(at);
                if (FENCE.matcher(inside).find()) inner = !inner;
                if (!inner && inside.strip().equals(":::")) {
                    closed = true;
                    break;
                }
                block.add(inside);
            }
            if (!closed) throw new BadRequestException("La question « " + key + " » n’est pas refermée par une ligne « ::: ».");
            if (questions.size() >= MAX_PER_LESSON) throw new BadRequestException("Une leçon compte " + MAX_PER_LESSON + " questions au plus.");
            questions.add(question(key, questions.size(), block));
            kept.add("::question[" + key + "]");
        }
        return new Split(String.join("\n", kept), questions);
    }

    /** The full text an editor opens: each reference replaced by its question. A reference with no question is dropped. */
    public static String join(String body, List<LessonQuestion> questions) {
        Map<String, LessonQuestion> byKey = new LinkedHashMap<>();
        questions.forEach(question -> byKey.put(question.key(), question));
        List<String> out = new ArrayList<>();
        boolean fenced = false;
        for (String line : lines(body)) {
            if (FENCE.matcher(line).find()) fenced = !fenced;
            Matcher reference = fenced ? null : REFERENCE.matcher(line);
            if (reference == null || !reference.matches()) {
                out.add(line);
                continue;
            }
            LessonQuestion question = byKey.get(reference.group(1));
            if (question != null) out.add(render(question));
        }
        return String.join("\n", out);
    }

    private static LessonQuestion question(String key, int position, List<String> block) {
        List<String> lines = new ArrayList<>(block);
        List<String> explanation = new ArrayList<>();
        trimEnd(lines);
        while (!lines.isEmpty() && lines.get(lines.size() - 1).startsWith(">")) {
            explanation.add(0, lines.remove(lines.size() - 1).replaceFirst("^> ?", ""));
        }
        trimEnd(lines);
        List<QuestionOption> options = new ArrayList<>();
        QuestionForm form = null;
        while (!lines.isEmpty()) {
            String last = lines.get(lines.size() - 1);
            Matcher radio = RADIO.matcher(last);
            Matcher box = BOX.matcher(last);
            QuestionForm found = radio.matches() ? QuestionForm.SINGLE : box.matches() ? QuestionForm.MULTIPLE : null;
            if (found == null) break;
            if (form != null && form != found) throw new BadRequestException("La question « " + key + " » mélange les marques ( ) et [ ] : choisis-en une.");
            form = found;
            Matcher option = found == QuestionForm.SINGLE ? radio : box;
            options.add(0, new QuestionOption(option.group(2).strip(), !option.group(1).equals(" ")));
            lines.remove(lines.size() - 1);
        }
        if (form == null) throw new BadRequestException("La question « " + key + " » n’a pas de réponses : écris-les à la suite, « (x) bonne » et « ( ) mauvaise ».");
        try {
            return LessonQuestion.written(key, position, form, String.join("\n", lines), options, String.join("\n", explanation));
        } catch (BadRequestException problem) {
            throw new BadRequestException("Question « " + key + " » : " + problem.getMessage());
        }
    }

    private static String render(LessonQuestion question) {
        List<String> out = new ArrayList<>();
        out.add(":::question " + question.key());
        out.add(question.stem());
        out.add("");
        boolean radio = question.form() == QuestionForm.SINGLE;
        for (QuestionOption option : question.options()) {
            String mark = option.correct() ? "x" : " ";
            out.add((radio ? "(" + mark + ")" : "[" + mark + "]") + " " + option.text().replaceAll("\\s*\\n\\s*", " "));
        }
        for (String line : question.explanation().split("\n", -1)) out.add(line.isEmpty() ? ">" : "> " + line);
        out.add(":::");
        return String.join("\n", out);
    }

    private static List<String> lines(String text) {
        return new ArrayList<>(List.of((text == null ? "" : text).replace("\r\n", "\n").replace('\r', '\n').split("\n", -1)));
    }

    private static void trimEnd(List<String> lines) {
        while (!lines.isEmpty() && lines.get(lines.size() - 1).isBlank()) lines.remove(lines.size() - 1);
    }
}
