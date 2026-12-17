package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.exam.domain.model.ImageFormat;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;
import com.brandonkamga.lescracks.storage.domain.PrivateStorage;
import com.brandonkamga.lescracks.storage.domain.StorageService;
import com.brandonkamga.lescracks.storage.domain.Upload;

import java.util.regex.Pattern;

public class ExamImageServiceImpl implements ExamImageService {

    private static final int MAX_BYTES = 5 * 1024 * 1024;
    private static final Pattern KEY = Pattern.compile("[0-9a-f-]{36}\\.(png|jpg|gif|webp)");

    private final PrivateStorage storage;

    public ExamImageServiceImpl(PrivateStorage storage) {
        this.storage = storage;
    }

    @Override
    public String add(Upload upload) {
        if (upload == null || upload.isEmpty()) throw new BadRequestException("Aucune image n'a été envoyée.");
        if (upload.content().length > MAX_BYTES) throw new BadRequestException("L'image dépasse 5 Mo.");
        ImageFormat format = ImageFormat.of(upload.content())
                .orElseThrow(() -> new BadRequestException("Seules les images PNG, JPEG, GIF et WebP sont acceptées."));
        return storage.store("image." + format.extension(), upload.content(), format.contentType());
    }

    @Override
    public StorageService.StoredObject require(String key) {
        if (!KEY.matcher(key).matches()) throw new NotFoundException("Image", "clé", key);
        return storage.read(key).orElseThrow(() -> new NotFoundException("Image", "clé", key));
    }
}
