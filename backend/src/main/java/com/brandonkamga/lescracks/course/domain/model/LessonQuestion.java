package com.brandonkamga.lescracks.course.domain.model;

import com.brandonkamga.lescracks.shared.exception.BadRequestException;

import java.util.HashSet;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * A multiple-choice question of a lesson. It must be understood alone: the same question comes
 * back in a review, outside its lesson.
 */
public record LessonQuestion(Long id, Long lessonId, String key, int position, QuestionForm form, String stem,
                             List<QuestionOption> options, String explanation) {

    public static final int MIN_OPTIONS = 2;
    public static final int MAX_OPTIONS = 6;
    public static final int MAX_STEM = 4000;
    public static final int MAX_OPTION = 300;
    public static final int MAX_EXPLANATION = 2000;
    private static final Pattern KEY = Pattern.compile("[A-Za-z0-9_-]{1,40}");

    public LessonQuestion {
        options = List.copyOf(options);
    }

    public LessonQuestion at(int newPosition) {
        return new LessonQuestion(id, lessonId, key, newPosition, form, stem, options, explanation);
    }

    /** A question as the editor writes it, checked against every rule; the store gives it its id. */
    public static LessonQuestion written(String key, int position, QuestionForm form, String stem, List<QuestionOption> options, String explanation) {
        if (key == null || !KEY.matcher(key).matches()) throw new BadRequestException("Une question porte un repère de 1 à 40 lettres, chiffres, tirets.");
        if (form == null) throw new BadRequestException("Choisis la forme de la question.");
        String cleanStem = stem == null ? "" : stem.strip();
        if (cleanStem.isEmpty()) throw new BadRequestException("Écris l’énoncé de la question.");
        if (cleanStem.length() > MAX_STEM) throw new BadRequestException("L’énoncé dépasse " + MAX_STEM + " caractères.");
        List<QuestionOption> cleaned = options == null ? List.of() : options.stream().map(option -> new QuestionOption(option.text() == null ? "" : option.text().strip(), option.correct())).toList();
        if (cleaned.size() < MIN_OPTIONS || cleaned.size() > MAX_OPTIONS) {
            throw new BadRequestException("Une question propose de " + MIN_OPTIONS + " à " + MAX_OPTIONS + " réponses.");
        }
        for (QuestionOption option : cleaned) {
            if (option.text().isEmpty()) throw new BadRequestException("Chaque réponse a un texte.");
            if (option.text().length() > MAX_OPTION) throw new BadRequestException("Une réponse dépasse " + MAX_OPTION + " caractères.");
        }
        long right = cleaned.stream().filter(QuestionOption::correct).count();
        if (right == 0) throw new BadRequestException("Marque au moins une bonne réponse.");
        if (form == QuestionForm.SINGLE && right > 1) throw new BadRequestException("Une question à réponse unique n’a qu’une bonne réponse.");
        String cleanExplanation = explanation == null ? "" : explanation.strip();
        if (cleanExplanation.isEmpty()) throw new BadRequestException("Explique la bonne réponse : c’est ce qui fait apprendre.");
        if (cleanExplanation.length() > MAX_EXPLANATION) throw new BadRequestException("L’explication dépasse " + MAX_EXPLANATION + " caractères.");
        return new LessonQuestion(null, null, key, position, form, cleanStem, cleaned, cleanExplanation);
    }

    /** The positions of the right options. */
    public Set<Integer> rightChoices() {
        Set<Integer> right = new HashSet<>();
        for (int at = 0; at < options.size(); at++) if (options.get(at).correct()) right.add(at);
        return right;
    }

    /** What a reader ticked, refused when it cannot be an answer to this question. */
    public Set<Integer> requireChoices(List<Integer> chosen) {
        Set<Integer> ticked = new HashSet<>(chosen == null ? List.of() : chosen);
        if (ticked.isEmpty()) throw new BadRequestException("Choisis une réponse.");
        if (ticked.stream().anyMatch(at -> at == null || at < 0 || at >= options.size())) throw new BadRequestException("Cette réponse n’existe pas.");
        if (form == QuestionForm.SINGLE && ticked.size() > 1) throw new BadRequestException("Une seule réponse est attendue.");
        return ticked;
    }
}
