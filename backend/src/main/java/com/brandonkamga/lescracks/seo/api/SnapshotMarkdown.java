package com.brandonkamga.lescracks.seo.api;

import com.brandonkamga.lescracks.shared.util.PlainText;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * A lesson body, which is Markdown, as the headings, lists, code and pictures a reader sees. A question
 * is left out: its answers are kept off the page until a reader has tried, and a crawler is no exception.
 * Mirrors what the lesson page draws from components/editor.
 */
final class SnapshotMarkdown {

    private static final Pattern HEADING = Pattern.compile("^(#{1,6})\\s+(.*)$");
    private static final Pattern BULLET = Pattern.compile("^[-*+]\\s+(.*)$");
    private static final Pattern NUMBERED = Pattern.compile("^\\d+[.)]\\s+(.*)$");
    private static final Pattern IMAGE = Pattern.compile("^!\\[([^\\]]*)]\\(([^)\\s]+)\\)$");
    private static final Pattern VIDEO = Pattern.compile("^::video\\[([^\\]]*)]\\(([^)\\s]+)\\)$");
    private static final Pattern QUESTION = Pattern.compile("^::question\\[[^\\]]*]$");
    private static final Pattern SAFE_URL = Pattern.compile("(?i)(https?://|/).*");

    private SnapshotMarkdown() {
    }

    /** The words of a lesson for a description: its question and video markers are not words. */
    static String excerpt(String markdown, int max) {
        return PlainText.excerpt(markdown == null ? "" : markdown.replaceAll("(?m)^::(question|video)\\[.*$", ""), max);
    }

    /** Empty when there is nothing to show. Every value taken from the body is escaped. */
    static String of(String markdown) {
        if (markdown == null || markdown.isBlank()) return "";
        StringBuilder out = new StringBuilder();
        StringBuilder paragraph = new StringBuilder();
        String openList = null;
        boolean inCode = false;
        StringBuilder code = new StringBuilder();

        for (String raw : markdown.split("\\R", -1)) {
            String line = raw.strip();
            if (line.startsWith("```")) {
                if (inCode) {
                    out.append("<pre><code>").append(SeoHtml.escape(code.toString().stripTrailing())).append("</code></pre>");
                    code.setLength(0);
                }
                inCode = !inCode;
                continue;
            }
            if (inCode) {
                code.append(raw).append('\n');
                continue;
            }

            Matcher bullet = BULLET.matcher(line);
            Matcher numbered = NUMBERED.matcher(line);
            String item = bullet.matches() ? bullet.group(1) : numbered.matches() ? numbered.group(1) : null;
            String kind = bullet.matches() ? "ul" : numbered.matches() ? "ol" : null;
            if (item == null || !kind.equals(openList)) {
                if (openList != null) {
                    out.append("</").append(openList).append('>');
                    openList = null;
                }
            }
            if (item != null) {
                flush(out, paragraph);
                if (openList == null) {
                    out.append('<').append(kind).append('>');
                    openList = kind;
                }
                out.append("<li>").append(SnapshotBody.inline(item)).append("</li>");
                continue;
            }

            if (line.isEmpty()) {
                flush(out, paragraph);
            } else if (QUESTION.matcher(line).matches()) {
                flush(out, paragraph);
            } else if (HEADING.matcher(line).matches()) {
                flush(out, paragraph);
                Matcher heading = HEADING.matcher(line);
                heading.matches();
                String tag = heading.group(1).length() <= 2 ? "h2" : "h3";
                out.append('<').append(tag).append('>').append(SnapshotBody.inline(heading.group(2))).append("</").append(tag).append('>');
            } else if (line.equals("---")) {
                flush(out, paragraph);
                out.append("<hr>");
            } else if (line.startsWith(">")) {
                flush(out, paragraph);
                String quoted = line.substring(1).strip();
                if (!quoted.isEmpty()) out.append("<blockquote>").append(SnapshotBody.inline(quoted)).append("</blockquote>");
            } else if (VIDEO.matcher(line).matches()) {
                flush(out, paragraph);
                Matcher video = VIDEO.matcher(line);
                video.matches();
                out.append("<p>").append(SnapshotBody.link(video.group(2), video.group(1))).append("</p>");
            } else if (IMAGE.matcher(line).matches()) {
                flush(out, paragraph);
                Matcher image = IMAGE.matcher(line);
                image.matches();
                if (SAFE_URL.matcher(image.group(2)).matches()) {
                    out.append("<figure><img src=\"").append(SeoHtml.escape(image.group(2))).append("\" alt=\"").append(SeoHtml.escape(image.group(1))).append("\"></figure>");
                }
            } else {
                if (!paragraph.isEmpty()) paragraph.append(' ');
                paragraph.append(line);
            }
        }
        if (inCode && !code.isEmpty()) out.append("<pre><code>").append(SeoHtml.escape(code.toString().stripTrailing())).append("</code></pre>");
        if (openList != null) out.append("</").append(openList).append('>');
        flush(out, paragraph);
        return out.toString();
    }

    private static void flush(StringBuilder out, StringBuilder paragraph) {
        if (paragraph.isEmpty()) return;
        out.append("<p>").append(SnapshotBody.inline(paragraph.toString())).append("</p>");
        paragraph.setLength(0);
    }
}
