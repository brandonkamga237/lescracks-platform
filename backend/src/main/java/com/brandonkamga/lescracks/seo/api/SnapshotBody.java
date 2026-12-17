package com.brandonkamga.lescracks.seo.api;

import com.fasterxml.jackson.databind.JsonNode;
import org.jsoup.Jsoup;
import org.jsoup.safety.Safelist;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * An article body as the headings, code and pictures a reader sees: engines rank a page on its
 * structure, which flattened prose loses. Mirrors frontend/src/components/blog/ArticleRenderer.tsx.
 */
final class SnapshotBody {

    private static final Pattern INLINE = Pattern.compile(
            "\\*\\*([^*]+)\\*\\*|\\*([^*]+)\\*|`([^`]+)`|\\[([^\\]]+)]\\(([^)\\s]+)\\)|(https?://[^\\s<]*[^\\s<.,;:!?)»\"'])"
                    // Highlights and the backslash that keeps a character literal.
                    + "|==(?:\\{(?:red|green|blue)})?(?!\\s)((?:(?!==).)+?)(?<!\\s)==|\\\\(\\p{Punct})");
    private static final Pattern SAFE_URL = Pattern.compile("(?i)(https?://|/|#|mailto:).*");

    private SnapshotBody() {
    }

    /** Empty when there is nothing to show. Every value taken from the body is escaped. */
    static String of(JsonNode body, String baseUrl) {
        if (body == null) return "";
        if (body.path("html").isTextual()) {
            return Jsoup.clean(body.path("html").asText(), baseUrl,
                    Safelist.relaxed().removeTags("h1").preserveRelativeLinks(true));
        }
        if (!body.isArray()) return "";
        StringBuilder out = new StringBuilder();
        body.forEach(block -> append(out, block));
        return out.toString();
    }

    private static void append(StringBuilder out, JsonNode block) {
        String text = block.path("text").asText("");
        switch (block.path("type").asText("")) {
            case "paragraph", "callout" -> element(out, "p", inline(text));
            case "heading" -> element(out, block.path("level").asInt(2) == 2 ? "h2" : "h3", inline(text));
            case "quote" -> element(out, "blockquote", inline(text));
            case "code" -> element(out, "pre", "<code>" + SeoHtml.escape(text) + "</code>");
            case "list" -> list(out, block);
            case "table" -> table(out, block);
            case "image" -> image(out, block);
            case "link" -> element(out, "p", link(block.path("url").asText(""), text));
            case "divider" -> out.append("<hr>");
            default -> {
            }
        }
    }

    private static void element(StringBuilder out, String tag, String html) {
        if (!html.isEmpty()) {
            out.append('<').append(tag).append('>').append(html).append("</").append(tag).append('>');
        }
    }

    private static void list(StringBuilder out, JsonNode block) {
        StringBuilder items = new StringBuilder();
        block.path("items").forEach(item -> element(items, "li", inline(item.path("text").asText(""))));
        element(out, block.path("ordered").asBoolean() ? "ol" : "ul", items.toString());
    }

    /** The first row is the header. */
    private static void table(StringBuilder out, JsonNode block) {
        StringBuilder rows = new StringBuilder();
        JsonNode lines = block.path("rows");
        for (int i = 0; i < lines.size(); i++) {
            String tag = i == 0 ? "th" : "td";
            StringBuilder cells = new StringBuilder();
            lines.get(i).path("cells").forEach(cell -> cells.append('<').append(tag).append('>')
                    .append(inline(cell.path("text").asText(""))).append("</").append(tag).append('>'));
            element(rows, "tr", cells.toString());
        }
        element(out, "table", rows.toString());
    }

    private static void image(StringBuilder out, JsonNode block) {
        String url = block.path("url").asText("");
        if (!SAFE_URL.matcher(url).matches()) return;
        out.append("<figure><img src=\"").append(SeoHtml.escape(url))
                .append("\" alt=\"").append(SeoHtml.escape(block.path("alt").asText(""))).append("\">");
        element(out, "figcaption", SeoHtml.escape(block.path("caption").asText("")));
        out.append("</figure>");
    }

    private static String link(String url, String label) {
        String shown = SeoHtml.escape(label.isBlank() ? url : label);
        return SAFE_URL.matcher(url).matches() ? "<a href=\"" + SeoHtml.escape(url) + "\">" + shown + "</a>" : shown;
    }

    private static String inline(String text) {
        Matcher mark = INLINE.matcher(text);
        StringBuilder out = new StringBuilder();
        int done = 0;
        while (mark.find()) {
            out.append(SeoHtml.escape(text.substring(done, mark.start())));
            if (mark.group(1) != null) {
                element(out, "strong", SeoHtml.escape(mark.group(1)));
            } else if (mark.group(2) != null) {
                element(out, "em", SeoHtml.escape(mark.group(2)));
            } else if (mark.group(3) != null) {
                element(out, "code", SeoHtml.escape(mark.group(3)));
            } else if (mark.group(4) != null) {
                out.append(link(mark.group(5), mark.group(4)));
            } else if (mark.group(6) != null) {
                out.append(link(mark.group(6), mark.group(6)));
            } else if (mark.group(7) != null) {
                element(out, "mark", SeoHtml.escape(mark.group(7)));
            } else {
                out.append(SeoHtml.escape(mark.group(8)));
            }
            done = mark.end();
        }
        return out.append(SeoHtml.escape(text.substring(done))).toString();
    }
}
