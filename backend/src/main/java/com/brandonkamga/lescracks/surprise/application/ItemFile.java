package com.brandonkamga.lescracks.surprise.application;

import com.brandonkamga.lescracks.storage.domain.StorageService;

public record ItemFile(String name, String contentType, StorageService.StoredObject content) {
}
