package com.brandonkamga.lescracks.stats.api;

import com.brandonkamga.lescracks.stats.api.dto.PublicFiguresResponse;
import com.brandonkamga.lescracks.stats.application.PublicFiguresService;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** The figures of the landing page, open to anyone. */
@RestController
@RequestMapping("/api/figures")
public class PublicFiguresController {

    private final PublicFiguresService figures;

    public PublicFiguresController(PublicFiguresService figures) {
        this.figures = figures;
    }

    @GetMapping
    public PublicFiguresResponse figures() {
        return PublicFiguresResponse.of(figures.findFigures());
    }
}
