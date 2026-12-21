package com.brandonkamga.lescracks.exam.api;

import com.brandonkamga.lescracks.exam.api.dto.AnswerRequest;
import com.brandonkamga.lescracks.exam.api.dto.SignalRequest;
import com.brandonkamga.lescracks.exam.api.dto.SittingResponse;
import com.brandonkamga.lescracks.exam.api.dto.SubmitRequest;
import com.brandonkamga.lescracks.exam.application.ExamFilesService;
import com.brandonkamga.lescracks.exam.application.ExamSittingService;
import com.brandonkamga.lescracks.exam.application.Sitting;
import com.brandonkamga.lescracks.storage.api.Uploads;
import com.brandonkamga.lescracks.storage.domain.StorageService;

import com.fasterxml.jackson.databind.ObjectMapper;

import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.time.Clock;

/** The sitting of the signed-in member: nothing here reads another member's attempt, the path names only the exam. */
@RestController
@RequestMapping("/api/exams/{slug}/sitting")
public class ExamSittingController {

    private final ExamSittingService sittings;
    private final ExamFilesService files;
    private final ObjectMapper json;
    private final Clock clock = Clock.systemUTC();

    public ExamSittingController(ExamSittingService sittings, ExamFilesService files, ObjectMapper json) {
        this.sittings = sittings;
        this.files = files;
        this.json = json;
    }

    @GetMapping
    public ResponseEntity<SittingResponse> sitting(@PathVariable String slug, Authentication who) {
        return sittings.findSitting(slug, who.getName()).map(sitting -> ResponseEntity.ok(body(sitting)))
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public SittingResponse start(@PathVariable String slug, Authentication who) {
        return body(sittings.start(slug, who.getName()));
    }

    @PutMapping("/answers/{blockId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void answer(@PathVariable String slug, @PathVariable String blockId, @RequestBody AnswerRequest request, Authentication who) {
        sittings.answer(slug, who.getName(), blockId, request.asJson());
    }

    @PostMapping(value = "/deposits/{blockId}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deposit(@PathVariable String slug, @PathVariable String blockId, @RequestPart("file") MultipartFile file, Authentication who) {
        files.deposit(slug, who.getName(), blockId, Uploads.of(file));
    }

    @PostMapping("/signals")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void signal(@PathVariable String slug, @Valid @RequestBody SignalRequest request, Authentication who) {
        sittings.signal(slug, who.getName(), request.kind());
    }

    @PostMapping("/submission")
    public SittingResponse submit(@PathVariable String slug, @Valid @RequestBody SubmitRequest request, Authentication who) {
        return body(sittings.submit(slug, who.getName(), request.aiUsed(), request.aiNote()));
    }

    @PostMapping("/review")
    public SittingResponse review(@PathVariable String slug, Authentication who) {
        return body(sittings.requestReview(slug, who.getName()));
    }

    @GetMapping("/file")
    public void file(@PathVariable String slug, Authentication who, HttpServletResponse response) throws IOException {
        ExamFilesService.WorkFile file = files.workFile(slug, who.getName());
        response.setHeader(HttpHeaders.CACHE_CONTROL, "private, no-store");
        response.setHeader(HttpHeaders.CONTENT_DISPOSITION,
                ContentDisposition.attachment().filename(file.name(), StandardCharsets.UTF_8).build().toString());
        response.setContentType(MediaType.APPLICATION_OCTET_STREAM_VALUE);
        response.setContentLengthLong(file.content().size());
        try (InputStream content = file.content().content(); var out = response.getOutputStream()) {
            content.transferTo(out);
        }
    }

    @GetMapping("/images/{key}")
    public void image(@PathVariable String slug, @PathVariable String key, Authentication who, HttpServletResponse response) throws IOException {
        StorageService.StoredObject image = files.image(slug, who.getName(), key);
        response.setHeader(HttpHeaders.CACHE_CONTROL, "private, max-age=3600");
        response.setContentType(image.contentType());
        response.setContentLengthLong(image.size());
        try (InputStream content = image.content(); var out = response.getOutputStream()) {
            content.transferTo(out);
        }
    }

    private SittingResponse body(Sitting sitting) {
        return SittingResponse.of(sitting, json, clock.instant());
    }
}
