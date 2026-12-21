package com.brandonkamga.lescracks.course.domain.model;

import com.brandonkamga.lescracks.shared.exception.BadRequestException;

import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Supplier;
import java.util.regex.Pattern;

/**
 * The quick way to write hundreds of questions: a list where a line starts with its role.
 *
 * <pre>
 * ? Que fait `git stash` ?
 * - Supprime les modifications        ← a wrong answer
 * + Les met de côté, sans commit      ← a right one; several make a multiple-choice question
 * > Le travail n’est pas perdu.       ← the explanation
 * </pre>
 *
 * It is turned into the blocks of {@link QuestionBlocks}; every other line, and every line inside
 * a code fence or an existing block, stays as written. A question whose statement is already known
 * keeps its key, so what members did on it stays.
 */
public final class QuestionList {

    private static final Pattern ASK = Pattern.compile("^\\?[ \\t]+(\\S.*)$");
    private static final Pattern WRONG = Pattern.compile("^-[ \\t]+(\\S.*)$");
    private static final Pattern RIGHT = Pattern.compile("^\\+[ \\t]+(\\S.*)$");
    private static final Pattern FENCE = Pattern.compile("^ {0,3}(```|~~~)");
    private static final Pattern BLOCK_OPEN = Pattern.compile("^:::question[ \\t]+\\S+[ \\t]*$");
    private static final String ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";
    private static final SecureRandom RANDOM = new SecureRandom();

    private QuestionList() {
    }

    public static String toBlocks(String text, Map<String, String> keysByStatement) {
        return toBlocks(text, keysByStatement, QuestionList::newKey);
    }

    public static String toBlocks(String text, Map<String, String> keysByStatement, Supplier<String> newKey) {
        List<String> lines = List.of((text == null ? "" : text).replace("\r\n", "\n").replace('\r', '\n').split("\n", -1));
        List<String> out = new ArrayList<>();
        Set<String> used = new HashSet<>();
        int written = 0;
        boolean fenced = false;
        boolean inBlock = false;
        for (int at = 0; at < lines.size(); at++) {
            String line = lines.get(at);
            if (FENCE.matcher(line).find()) fenced = !fenced;
            if (!fenced && BLOCK_OPEN.matcher(line).matches()) inBlock = true;
            else if (!fenced && inBlock && line.strip().equals(":::")) inBlock = false;
            var ask = ASK.matcher(line);
            if (fenced || inBlock || !ask.matches()) {
                out.add(line);
                continue;
            }
            int end = at;
            List<String> statement = new ArrayList<>(List.of(ask.group(1)));
            List<QuestionOption> options = new ArrayList<>();
            List<String> explanation = new ArrayList<>();
            boolean inStatement = true;
            boolean inFence = false;
            for (int next = at + 1; next < lines.size(); next++) {
                String inside = lines.get(next);
                if (inStatement) {
                    if (FENCE.matcher(inside).find()) inFence = !inFence;
                    boolean wrong = !inFence && WRONG.matcher(inside).matches();
                    boolean right = !inFence && RIGHT.matcher(inside).matches();
                    if (wrong || right) {
                        inStatement = false;
                    } else if (!inFence && ASK.matcher(inside).matches()) {
                        break;
                    } else {
                        statement.add(inside);
                        end = next;
                        continue;
                    }
                }
                if (inside.isBlank()) continue;
                var wrong = WRONG.matcher(inside);
                var right = RIGHT.matcher(inside);
                if (explanation.isEmpty() && (wrong.matches() || right.matches())) {
                    options.add(new QuestionOption((wrong.matches() ? wrong : right).group(1).strip(), right.matches()));
                } else if (inside.startsWith(">")) {
                    explanation.add(inside.replaceFirst("^> ?", ""));
                } else {
                    break;
                }
                end = next;
            }
            while (!statement.isEmpty() && statement.get(statement.size() - 1).isBlank()) statement.remove(statement.size() - 1);
            String stem = String.join("\n", statement).strip();
            long rightCount = options.stream().filter(QuestionOption::correct).count();
            String key = keysByStatement.get(stem);
            if (key == null || !used.add(key)) {
                key = newKey.get();
                used.add(key);
            }
            LessonQuestion question;
            try {
                question = LessonQuestion.written(key, written++, rightCount > 1 ? QuestionForm.MULTIPLE : QuestionForm.SINGLE, stem, options, String.join("\n", explanation));
            } catch (BadRequestException problem) {
                throw new BadRequestException("Question « " + preview(stem) + " » : " + problem.getMessage());
            }
            out.add(QuestionBlocks.render(question));
            at = end;
        }
        return String.join("\n", out);
    }

    private static String preview(String stem) {
        String line = stem.replaceAll("\\s+", " ");
        return line.length() <= 60 ? line : line.substring(0, 57) + "…";
    }

    private static String newKey() {
        StringBuilder key = new StringBuilder("q");
        for (int i = 0; i < 10; i++) key.append(ALPHABET.charAt(RANDOM.nextInt(ALPHABET.length())));
        return key.toString();
    }
}
