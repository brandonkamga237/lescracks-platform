package com.brandonkamga.lescracks.exam.domain.model;

/** A file the code editor opens with. */
public record CodeFile(String name, String content) {

    public CodeFile {
        name = name == null ? "" : name.strip();
        content = content == null ? "" : content;
    }
}
