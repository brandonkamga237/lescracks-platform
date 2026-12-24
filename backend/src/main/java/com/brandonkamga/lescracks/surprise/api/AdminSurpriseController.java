package com.brandonkamga.lescracks.surprise.api;

import com.brandonkamga.lescracks.storage.api.Uploads;
import com.brandonkamga.lescracks.surprise.api.dto.CollectionResponse;
import com.brandonkamga.lescracks.surprise.api.dto.ItemDetailsRequest;
import com.brandonkamga.lescracks.surprise.api.dto.ItemOrderRequest;
import com.brandonkamga.lescracks.surprise.api.dto.PreparedItemResponse;
import com.brandonkamga.lescracks.surprise.api.dto.PublicationRequest;
import com.brandonkamga.lescracks.surprise.application.SurprisePreparationService;

import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

@RestController
@RequestMapping("/api/surprise/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminSurpriseController {

    private final SurprisePreparationService preparation;

    public AdminSurpriseController(SurprisePreparationService preparation) {
        this.preparation = preparation;
    }

    @GetMapping("/items")
    public List<PreparedItemResponse> list() {
        return preparation.list().stream().map(PreparedItemResponse::of).toList();
    }

    @PostMapping(value = "/items", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public PreparedItemResponse add(@RequestPart("file") MultipartFile file) {
        return PreparedItemResponse.of(preparation.add(Uploads.large(file)));
    }

    @PutMapping("/items/{id}")
    public PreparedItemResponse edit(@PathVariable Long id, @Valid @RequestBody ItemDetailsRequest request) {
        return PreparedItemResponse.of(preparation.edit(id, request.toDetails()));
    }

    @PutMapping(value = "/items/{id}/file", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public PreparedItemResponse replaceFile(@PathVariable Long id, @RequestPart("file") MultipartFile file) {
        return PreparedItemResponse.of(preparation.replaceFile(id, Uploads.large(file)));
    }

    @PutMapping(value = "/items/{id}/cover", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public PreparedItemResponse changeCover(@PathVariable Long id, @RequestPart("image") MultipartFile image) {
        return PreparedItemResponse.of(preparation.changeCover(id, Uploads.of(image)));
    }

    @DeleteMapping("/items/{id}/cover")
    public PreparedItemResponse removeCover(@PathVariable Long id) {
        return PreparedItemResponse.of(preparation.removeCover(id));
    }

    @PutMapping("/items/{id}/publication")
    public PreparedItemResponse publish(@PathVariable Long id, @RequestBody PublicationRequest request) {
        return PreparedItemResponse.of(preparation.publish(id, request.published()));
    }

    @PutMapping("/order")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void reorder(@Valid @RequestBody ItemOrderRequest request) {
        preparation.reorder(request.ids());
    }

    @DeleteMapping("/items/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@PathVariable Long id) {
        preparation.remove(id);
    }

    @GetMapping("/broken")
    public List<Long> broken() {
        return preparation.listBroken();
    }

    /** What visitors will discover, shown to the team only. */
    @GetMapping("/collection")
    public CollectionResponse preview() {
        return CollectionResponse.of(preparation.list().stream().filter(given -> given.item().published()).toList());
    }

    @GetMapping("/items/{id}/cover")
    public void cover(@PathVariable Long id, HttpServletResponse response) throws IOException {
        Deliveries.cover(preparation.cover(id), response);
    }

    @GetMapping("/items/{id}/file")
    public void file(@PathVariable Long id, HttpServletResponse response) throws IOException {
        Deliveries.file(preparation.file(id), response);
    }

    @GetMapping("/archive")
    public void archive(HttpServletResponse response) throws IOException {
        Deliveries.archive(preparation.archive(), response);
    }
}
