package com.brandonkamga.lescracks.course.infra.persistence;

import com.brandonkamga.lescracks.course.domain.port.CourseRatings;
import com.brandonkamga.lescracks.course.domain.model.CourseRating;
import com.brandonkamga.lescracks.account.domain.port.AccountStore;
import com.brandonkamga.lescracks.account.domain.model.Account;
import com.brandonkamga.lescracks.course.domain.model.Course;
import com.brandonkamga.lescracks.course.domain.model.CourseSearch;
import com.brandonkamga.lescracks.course.domain.model.CourseStatus;
import com.brandonkamga.lescracks.course.domain.port.CourseStore;
import com.brandonkamga.lescracks.shared.paging.PageQuery;
import com.brandonkamga.lescracks.shared.paging.Paged;
import com.brandonkamga.lescracks.support.PostgresIT;
import com.brandonkamga.lescracks.taxonomy.domain.model.Category;
import com.brandonkamga.lescracks.taxonomy.domain.model.Tag;
import com.brandonkamga.lescracks.taxonomy.domain.port.CategoryStore;
import com.brandonkamga.lescracks.taxonomy.domain.port.TagStore;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.HashSet;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@Transactional
class JdbcCourseStoreIT extends PostgresIT {

    private static final Instant NOW = Instant.parse("2026-12-21T10:00:00Z");

    @Autowired private CourseStore courses;
    @Autowired private CourseRatings ratings;
    @Autowired private AccountStore accounts;
    @Autowired private CategoryStore categories;
    @Autowired private TagStore tags;

    private Category theme;
    private Tag git;
    private Tag terminal;

    @BeforeEach
    void setUp() {
        theme = categories.save(Category.builder().name("IT Outils").slug("it-outils").build());
        git = tags.save(Tag.builder().name("IT Git").build());
        terminal = tags.save(Tag.builder().name("IT Terminal").build());
    }

    private Course course(String slug, Instant updatedAt) {
        return courses.save(Course.builder().slug(slug).title("Cours " + slug).createdAt(NOW).updatedAt(updatedAt).build());
    }

    @Test
    @DisplayName("a course round-trips with its theme, tags, next course and publication, and a draft may have no theme")
    void roundTrip() {
        Course next = course("suite", NOW);
        Course draft = course("git", NOW);
        assertThat(courses.findById(draft.getId()).orElseThrow().getCategoryId()).isNull();

        draft.edit("Git, les bases", "Sauvegarder son travail", "Un terminal", "/api/files/c.jpg", NOW);
        draft.file(theme.getId(), Set.of(git.getId(), terminal.getId()));
        draft.follow(next.getId());
        draft.publish(2, NOW);
        courses.save(draft);

        Course read = courses.findById(draft.getId()).orElseThrow();
        assertThat(read.getSlug()).isEqualTo("git");
        assertThat(read.getTitle()).isEqualTo("Git, les bases");
        assertThat(read.getSummary()).isEqualTo("Sauvegarder son travail");
        assertThat(read.getPrerequisites()).isEqualTo("Un terminal");
        assertThat(read.getCoverImage()).isEqualTo("/api/files/c.jpg");
        assertThat(read.getCategoryId()).isEqualTo(theme.getId());
        assertThat(read.getTagIds()).containsExactlyInAnyOrder(git.getId(), terminal.getId());
        assertThat(read.getNextCourseId()).isEqualTo(next.getId());
        assertThat(read.getStatus()).isEqualTo(CourseStatus.PUBLISHED);
        assertThat(read.getPublishedAt()).isEqualTo(NOW);
        assertThat(read.getCreatedAt()).isEqualTo(NOW);
    }

    @Test
    @DisplayName("saving again drops the tags that left and keeps the others")
    void tags() {
        Course course = course("git", NOW);
        course.file(theme.getId(), Set.of(git.getId(), terminal.getId()));
        courses.save(course);

        course.setTagIds(new HashSet<>(Set.of(terminal.getId())));
        courses.save(course);

        assertThat(courses.findById(course.getId()).orElseThrow().getTagIds()).containsExactly(terminal.getId());
        course.setTagIds(new HashSet<>());
        courses.save(course);
        assertThat(courses.findById(course.getId()).orElseThrow().getTagIds()).isEmpty();
    }

    @Test
    @DisplayName("the list shows the last touched first, a page at a time, with the tags of the page")
    void listAll() {
        Course old = course("ancien", NOW);
        Course recent = course("recent", NOW.plusSeconds(60));
        recent.file(theme.getId(), Set.of(git.getId()));
        courses.save(recent);

        Paged<Course> first = courses.listAll(new PageQuery(0, 1));
        Paged<Course> second = courses.listAll(new PageQuery(1, 1));
        Paged<Course> beyond = courses.listAll(new PageQuery(5, 1));

        assertThat(first.items()).extracting(Course::getSlug).containsExactly("recent");
        assertThat(first.items().get(0).getTagIds()).containsExactly(git.getId());
        assertThat(first.total()).isEqualTo(2);
        assertThat(second.items()).extracting(Course::getId).containsExactly(old.getId());
        assertThat(beyond.items()).isEmpty();
        assertThat(beyond.total()).isEqualTo(2);
    }

    @Test
    @DisplayName("an address is taken once, and the database refuses a second course on it")
    void slugs() {
        course("git", NOW);

        assertThat(courses.slugTaken("git")).isTrue();
        assertThat(courses.slugTaken("linux")).isFalse();
        assertThatThrownBy(() -> course("git", NOW)).isInstanceOf(DuplicateKeyException.class);
    }

    @Test
    @DisplayName("deleting a course leaves its next course in place")
    void delete() {
        Course next = course("suite", NOW);
        Course git = course("git", NOW);
        Course before = course("avant", NOW);
        before.follow(git.getId());
        courses.save(before);

        courses.delete(git.getId());

        assertThat(courses.findById(git.getId())).isEmpty();
        assertThat(courses.findById(before.getId()).orElseThrow().getNextCourseId()).isNull();
        assertThat(courses.findById(next.getId())).isPresent();
    }

    private Course published(String slug, Instant at, Set<Long> tagIds) {
        Course course = course(slug, at);
        course.edit("Cours " + slug, "Résumé", "", null, at);
        course.file(theme.getId(), tagIds);
        course.publish(1, at);
        return courses.save(course);
    }

    @Test
    @DisplayName("readers search only published courses, the latest first, by theme or tag, and a count per theme and tag")
    void searchPublished() {
        Course first = published("premier", NOW, Set.of(git.getId()));
        Course second = published("second", NOW.plusSeconds(60), Set.of(git.getId(), terminal.getId()));
        course("brouillon", NOW);

        var all = courses.searchPublished(new CourseSearch(null, null, null), new PageQuery(0, 10));
        assertThat(all.items()).extracting(Course::getId).containsExactly(second.getId(), first.getId());
        assertThat(all.total()).isEqualTo(2);
        assertThat(all.items().get(0).getTagIds()).containsExactlyInAnyOrder(git.getId(), terminal.getId());
        assertThat(courses.searchPublished(new CourseSearch(theme.getId(), terminal.getId(), null), new PageQuery(0, 10)).items()).extracting(Course::getId).containsExactly(second.getId());
        assertThat(courses.searchPublished(new CourseSearch(null, null, null), new PageQuery(1, 1)).items()).extracting(Course::getId).containsExactly(first.getId());
        assertThat(courses.searchPublished(new CourseSearch(-1L, null, null), new PageQuery(0, 10)).items()).isEmpty();

        assertThat(courses.findPublishedBySlug("premier")).isPresent();
        assertThat(courses.findPublishedBySlug("brouillon")).isEmpty();
        assertThat(courses.countPublishedByCategory()).containsEntry(theme.getId(), 2L);
        assertThat(courses.countPublishedByTag()).containsEntry(git.getId(), 2L).containsEntry(terminal.getId(), 1L);
    }

    @Test
    @DisplayName("filtering by stars reads the average to one decimal, and a course nobody rated stands at five")
    void searchByStars() {
        Course rated = published("note", NOW, Set.of());
        Course fresh = published("neuf", NOW.plusSeconds(60), Set.of());
        for (int stars : new int[] {5, 3, 3}) {
            Long member = accounts.save(Account.builder().email("stars" + System.nanoTime() + "@example.com").firstName("A").lastName("B").passwordHash("h").build()).getId();
            ratings.save(new CourseRating(rated.getId(), member, stars, "", NOW));
        }

        assertThat(courses.searchPublished(new CourseSearch(null, null, 3), new PageQuery(0, 10)).items()).extracting(Course::getId).containsExactly(fresh.getId(), rated.getId());
        assertThat(courses.searchPublished(new CourseSearch(null, null, 4), new PageQuery(0, 10)).items()).extracting(Course::getId).containsExactly(fresh.getId());
        assertThat(courses.titles(List.of(rated.getId(), -1L))).containsExactly(java.util.Map.entry(rated.getId(), "Cours note"));
    }
}
