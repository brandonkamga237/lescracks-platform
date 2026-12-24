package com.brandonkamga.lescracks.surprise.domain.model;

/** The file of an item, as the private storage holds it. */
public record GivenFile(String key, FileFormat format, long size, long crc32) {
}
