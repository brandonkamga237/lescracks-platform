package com.brandonkamga.lescracks.content.api;

import com.brandonkamga.lescracks.content.api.dto.TutorialRequest;
import com.brandonkamga.lescracks.content.api.dto.TutorialResponse;
import com.brandonkamga.lescracks.content.api.dto.TutorialThemeResponse;
import com.brandonkamga.lescracks.content.application.TutorialService;
import com.brandonkamga.lescracks.shared.dto.PageResponse;
import com.brandonkamga.lescracks.shared.paging.PageQuery;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import java.util.List;

import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/tutorials")
public class TutorialController {
    private static final int MAX_PAGE_SIZE = 100;

    private final TutorialService tutorials;

    public TutorialController(TutorialService tutorials) {
        this.tutorials = tutorials;
    }

    @GetMapping
    public PageResponse<TutorialResponse> published(@RequestParam(required = false) String search,
                                                    @RequestParam(required = false) Long categoryId,
                                                    @RequestParam(required = false) Long tagId,
                                                    @RequestParam(defaultValue = "0") int page,
                                                    @RequestParam(defaultValue = "12") int size) {
        return PageResponse.of(tutorials.search(search, categoryId, tagId, pageOf(page, size)), TutorialResponse::of);
    }

    @GetMapping("/themes")
    public List<TutorialThemeResponse> themes() {
        return tutorials.listThemes().stream().map(TutorialThemeResponse::of).toList();
    }

    @GetMapping("/{slug}")
    public TutorialResponse get(@PathVariable String slug) {
        return TutorialResponse.of(tutorials.requirePublished(slug));
    }

    @GetMapping("/admin")
    @PreAuthorize("hasRole('ADMIN')")
    public PageResponse<TutorialResponse> all(@RequestParam(defaultValue = "0") int page,
                                          @RequestParam(defaultValue = "20") int size) {
        return PageResponse.of(tutorials.listAll(pageOf(page, size)), TutorialResponse::of);
    }

    @PostMapping("/admin")
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.CREATED)
    public TutorialResponse create(@Valid @RequestBody TutorialRequest request) {
        return TutorialResponse.of(tutorials.create(request.toDraft()));
    }

    @PutMapping("/admin/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public TutorialResponse update(@PathVariable Long id, @Valid @RequestBody TutorialRequest request) {
        return TutorialResponse.of(tutorials.update(id, request.toDraft()));
    }

    @DeleteMapping("/admin/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        tutorials.delete(id);
    }

    private static PageQuery pageOf(int page, int size) {
        return new PageQuery(Math.max(0, page), Math.clamp(size, 1, MAX_PAGE_SIZE));
    }
}
