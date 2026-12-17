package com.brandonkamga.lescracks.exam.api.dto;

import com.brandonkamga.lescracks.exam.domain.model.CodeFile;

import jakarta.validation.constraints.Size;

public record CodeFileBody(
        @Size(max = 100, message = "Un nom de fichier tient en 100 caractères.") String name,
        @Size(max = 20000, message = "Un fichier de départ tient en 20 000 caractères.") String content) {

    static CodeFileBody of(CodeFile file) {
        return new CodeFileBody(file.name(), file.content());
    }

    CodeFile toModel() {
        return new CodeFile(name, content);
    }
}
