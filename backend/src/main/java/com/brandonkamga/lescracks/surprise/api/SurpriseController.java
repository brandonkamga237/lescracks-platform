package com.brandonkamga.lescracks.surprise.api;

import com.brandonkamga.lescracks.surprise.api.dto.CollectionResponse;
import com.brandonkamga.lescracks.surprise.api.dto.EventStatusResponse;
import com.brandonkamga.lescracks.surprise.api.dto.PassResponse;
import com.brandonkamga.lescracks.surprise.application.CollectionArchive;
import com.brandonkamga.lescracks.surprise.application.ItemFile;
import com.brandonkamga.lescracks.surprise.application.SurpriseService;

import jakarta.servlet.http.HttpServletResponse;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.util.List;

@RestController
@RequestMapping("/api/surprise")
public class SurpriseController {

    private final SurpriseService surprise;

    public SurpriseController(SurpriseService surprise) {
        this.surprise = surprise;
    }

    @GetMapping
    public EventStatusResponse status() {
        return EventStatusResponse.of(surprise.status());
    }

    @GetMapping("/collection")
    public CollectionResponse collection() {
        return CollectionResponse.of(surprise.collection());
    }

    @GetMapping("/items/{id}/cover")
    public void cover(@PathVariable Long id, HttpServletResponse response) throws IOException {
        Deliveries.cover(surprise.cover(id), response);
    }

    @GetMapping("/pass")
    public PassResponse pass() {
        return new PassResponse(surprise.pass());
    }

    @GetMapping("/items/{id}/file")
    public void file(@PathVariable Long id, @RequestParam(required = false) String pass, HttpServletResponse response) throws IOException {
        ItemFile file = surprise.file(id, pass);
        surprise.countDownload(List.of(id));
        Deliveries.file(file, response);
    }

    @GetMapping("/archive")
    public void archive(@RequestParam(required = false) String pass, HttpServletResponse response) throws IOException {
        CollectionArchive archive = surprise.archive(pass);
        Deliveries.archive(archive, response);
        // Counted once it is complete: an interrupted archive gave nothing usable.
        surprise.countDownload(archive.itemIds());
    }
}
