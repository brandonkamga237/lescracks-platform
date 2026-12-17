package com.brandonkamga.lescracks.seo.api;

import com.fasterxml.jackson.databind.ObjectMapper;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class SnapshotBodyTest {

    private static String snapshot(String body) throws Exception {
        return SnapshotBody.of(new ObjectMapper().readTree(body), "https://lescracks.com");
    }

    @Test
    @DisplayName("a table keeps its header, and its cells are escaped")
    void table() throws Exception {
        String html = snapshot("""
                [{"type":"table","rows":[{"cells":[{"text":"Droit"}]},{"cells":[{"text":"<b>lecture</b>"}]}]}]""");

        assertThat(html).isEqualTo(
                "<table><tr><th>Droit</th></tr><tr><td>&lt;b&gt;lecture&lt;/b&gt;</td></tr></table>");
    }

    @Test
    @DisplayName("a highlight becomes a mark, and an escaped character loses its backslash")
    void highlightAndEscape() throws Exception {
        String html = snapshot("""
                [{"type":"paragraph","text":"=={red}Attention== aux \\\\*.log"}]""");

        assertThat(html).isEqualTo("<p><mark>Attention</mark> aux *.log</p>");
    }
}
