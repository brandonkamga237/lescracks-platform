package com.brandonkamga.lescracks.seo.api;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class SnapshotMarkdownTest {

    @Test
    @DisplayName("headings, paragraphs, lists, code and quotes keep the structure a reader sees, escaped")
    void structure() {
        String html = SnapshotMarkdown.of("""
                ## Ranger son travail

                Le **stash** met de côté
                les fichiers <b>suivis</b>.

                - un
                - deux

                1. premier

                ```
                git stash <nom>
                ```

                > Attention
                """);

        assertThat(html).isEqualTo("<h2>Ranger son travail</h2><p>Le <strong>stash</strong> met de côté les fichiers &lt;b&gt;suivis&lt;/b&gt;.</p>"
                + "<ul><li>un</li><li>deux</li></ul><ol><li>premier</li></ol><pre><code>git stash &lt;nom&gt;</code></pre><blockquote>Attention</blockquote>");
    }

    @Test
    @DisplayName("a question is left out, so no answer reaches a crawler; a video becomes a link")
    void questionsAndVideos() {
        String html = SnapshotMarkdown.of("""
                Avant.

                ::question[stash1]

                ::video[La démo](https://www.youtube.com/watch?v=abc)
                """);

        assertThat(html).isEqualTo("<p>Avant.</p><p><a href=\"https://www.youtube.com/watch?v=abc\">La démo</a></p>");
    }

    @Test
    @DisplayName("panels read one after the other, icons go, and the highest title is a section")
    void panels() {
        String html = SnapshotMarkdown.of("""
                ### :icon[warning] Le problème

                :::steps
                +++ Chercher
                Un texte :icon[check].
                :::

                :::trace
                ```java
                int x = 1;
                ```
                +++ 1 | x = 1
                `x` existe.
                :::

                #### Détail
                """);

        assertThat(html).isEqualTo("<h2>Le problème</h2><p><strong>Chercher</strong></p><p>Un texte Oui.</p>"
                + "<pre><code>int x = 1;</code></pre><p><code>x</code> existe.</p><h3>Détail</h3>");
        assertThat(SnapshotMarkdown.excerpt(":::steps\n+++ Un\nLe texte.\n:::", 160)).isEqualTo("Le texte.");
    }

    @Test
    @DisplayName("an image keeps its text and a script address is dropped")
    void images() {
        assertThat(SnapshotMarkdown.of("![Un schéma](/img/a.png)")).isEqualTo("<figure><img src=\"/img/a.png\" alt=\"Un schéma\"></figure>");
        assertThat(SnapshotMarkdown.of("![x](javascript:alert(1))")).doesNotContain("javascript");
    }

    @Test
    @DisplayName("a description is made of the words of the lesson, not of its question and video markers")
    void excerpt() {
        assertThat(SnapshotMarkdown.excerpt("Le stash met de côté.\n\n::question[stash1]\n::video[La démo](https://x.example/v)", 160)).isEqualTo("Le stash met de côté.");
    }

    @Test
    @DisplayName("nothing to show gives nothing")
    void empty() {
        assertThat(SnapshotMarkdown.of(null)).isEmpty();
        assertThat(SnapshotMarkdown.of("  \n")).isEmpty();
    }
}
