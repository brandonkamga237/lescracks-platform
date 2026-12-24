package com.brandonkamga.lescracks.storage.infra;

import com.brandonkamga.lescracks.storage.domain.PrivateStorage;
import com.brandonkamga.lescracks.storage.domain.StorageService;

import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.InputStream;
import java.util.Optional;

/** A second bucket beside the public one, so that no public route can name what is kept here. */
@Component
public class MinioPrivateStorage implements PrivateStorage {

    private final MinioStorageService files;

    public MinioPrivateStorage(@Value("${app.minio.url}") String url,
                               @Value("${app.minio.access-key}") String accessKey,
                               @Value("${app.minio.secret-key}") String secretKey,
                               @Value("${app.minio.bucket}") String bucket) {
        this.files = new MinioStorageService(url, accessKey, secretKey, bucket + "-private");
    }

    @PostConstruct
    void ensureBucket() {
        files.ensureBucket();
    }

    @Override
    public String store(String originalName, byte[] content, String contentType) {
        return files.store(originalName, content, contentType);
    }

    @Override
    public String store(String originalName, InputStream content, long size, String contentType) {
        return files.store(originalName, content, size, contentType);
    }

    @Override
    public boolean exists(String key) {
        return files.exists(key);
    }

    @Override
    public Optional<StorageService.StoredObject> read(String key) {
        return files.read(key);
    }

    @Override
    public void delete(String key) {
        files.delete(key);
    }
}
