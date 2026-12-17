package com.brandonkamga.lescracks.exam.api;

import com.brandonkamga.lescracks.exam.api.dto.ExamImageResponse;
import com.brandonkamga.lescracks.exam.application.ExamImageService;
import com.brandonkamga.lescracks.storage.api.Uploads;
import com.brandonkamga.lescracks.storage.domain.StorageService;

import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;

@RestController
@RequestMapping("/api/exams/admin/images")
@PreAuthorize("hasRole('ADMIN')")
public class AdminExamImageController {

    private final ExamImageService images;

    public AdminExamImageController(ExamImageService images) {
        this.images = images;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public ExamImageResponse add(@RequestPart(value = "image", required = false) MultipartFile image) {
        return new ExamImageResponse(images.add(Uploads.of(image)));
    }

    @GetMapping("/{key}")
    public void download(@PathVariable String key, HttpServletResponse response) throws IOException {
        StorageService.StoredObject image = images.require(key);
        // A key never changes what it names, but a shared cache must not keep a subject.
        response.setHeader(HttpHeaders.CACHE_CONTROL, "private, max-age=86400");
        response.setContentType(image.contentType());
        response.setContentLengthLong(image.size());
        try (InputStream content = image.content(); var out = response.getOutputStream()) {
            content.transferTo(out);
        }
    }
}
