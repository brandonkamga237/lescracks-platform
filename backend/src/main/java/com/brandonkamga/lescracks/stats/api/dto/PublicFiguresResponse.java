package com.brandonkamga.lescracks.stats.api.dto;

import com.brandonkamga.lescracks.stats.application.PublicFigures;

public record PublicFiguresResponse(long members, long articles, long courses, long exams) {

    public static PublicFiguresResponse of(PublicFigures figures) {
        return new PublicFiguresResponse(figures.members(), figures.articles(), figures.courses(), figures.exams());
    }
}
