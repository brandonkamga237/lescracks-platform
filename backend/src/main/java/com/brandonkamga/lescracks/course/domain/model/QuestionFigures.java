package com.brandonkamga.lescracks.course.domain.model;

/**
 * What members did with a question, counted on their first try only: a second try is informed by the
 * revealed answer and says nothing about the question.
 *
 * @param members          members who tried it
 * @param rightFirstTry    of them, those whose first try was right
 * @param topWrongOption   the wrong option ticked by most members on their first try, null when none was
 * @param topWrongMembers  how many members ticked it on a first try that was wrong
 * @param reports          members who reported the question
 */
public record QuestionFigures(Long questionId, int members, int rightFirstTry, Integer topWrongOption, int topWrongMembers, int reports) {

    /** Below this many members a rate says nothing yet. */
    public static final int MIN_SAMPLE = 5;

    public boolean enoughMembers() {
        return members >= MIN_SAMPLE;
    }

    /** Percent of members who got it right at once; null while too few tried. */
    public Integer successPercent() {
        return enoughMembers() ? Math.round(100f * rightFirstTry / members) : null;
    }

    /** A wrong option that beats the right answer is a sign the question or its explanation misleads. */
    public boolean ambiguous() {
        return enoughMembers() && topWrongOption != null && topWrongMembers > rightFirstTry;
    }
}
