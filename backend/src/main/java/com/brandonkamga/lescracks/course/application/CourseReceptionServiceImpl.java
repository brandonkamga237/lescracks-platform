package com.brandonkamga.lescracks.course.application;

import com.brandonkamga.lescracks.account.application.AccountDirectory;
import com.brandonkamga.lescracks.account.application.AccountSummary;
import com.brandonkamga.lescracks.course.domain.model.CourseRating;
import com.brandonkamga.lescracks.course.domain.model.FeedbackSearch;
import com.brandonkamga.lescracks.course.domain.model.Lesson;
import com.brandonkamga.lescracks.course.domain.model.RatingFigures;
import com.brandonkamga.lescracks.course.domain.port.CourseRatings;
import com.brandonkamga.lescracks.course.domain.port.CourseStore;
import com.brandonkamga.lescracks.course.domain.port.LessonStore;
import com.brandonkamga.lescracks.course.domain.port.QuestionStatistics;
import com.brandonkamga.lescracks.engagement.application.EngagementStatistics;
import com.brandonkamga.lescracks.engagement.domain.model.TargetType;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;
import com.brandonkamga.lescracks.shared.paging.PageQuery;
import com.brandonkamga.lescracks.shared.paging.Paged;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

public class CourseReceptionServiceImpl implements CourseReceptionService {

    private static final ZoneId ZONE = ZoneId.of("Africa/Douala");
    /** Today and the 29 days before it. */
    private static final int DAYS_BACK = 29;

    private final CourseStore courses;
    private final LessonStore lessons;
    private final QuestionStatistics statistics;
    private final CourseRatings ratings;
    private final EngagementStatistics engagement;
    private final AccountDirectory accounts;
    private final Clock clock;

    public CourseReceptionServiceImpl(CourseStore courses, LessonStore lessons, QuestionStatistics statistics, CourseRatings ratings,
                                      EngagementStatistics engagement, AccountDirectory accounts, Clock clock) {
        this.courses = courses;
        this.lessons = lessons;
        this.statistics = statistics;
        this.ratings = ratings;
        this.engagement = engagement;
        this.accounts = accounts;
        this.clock = clock;
    }

    @Override
    public List<CourseReception.Line> listFigures() {
        Map<Long, Long> courseByLesson = lessons.courseByLesson();
        Map<Long, Integer> readers = engagement.countReaders(TargetType.LESSON, courseByLesson);
        Map<Long, RatingFigures> rated = ratings.figures(new HashSet<>(courseByLesson.values()));
        return Stream.concat(readers.keySet().stream(), rated.keySet().stream()).distinct().sorted()
                .map(id -> new CourseReception.Line(id, readers.getOrDefault(id, 0), rated.getOrDefault(id, RatingFigures.NONE))).toList();
    }

    @Override
    public CourseReception requireReception(Long courseId) {
        courses.findById(courseId).orElseThrow(() -> new NotFoundException("Cours", "id", courseId));
        List<Long> held = lessons.list(courseId).stream().map(Lesson::id).toList();
        QuestionStatistics.Reach reach = statistics.reach(courseId);
        return new CourseReception(engagement.readership(TargetType.LESSON, held, LocalDate.now(clock.withZone(ZONE)).minusDays(DAYS_BACK)),
                reach.started(), reach.finished(), ratings.figures(List.of(courseId)).getOrDefault(courseId, RatingFigures.NONE), ratings.spread(courseId));
    }

    @Override
    public Paged<CourseReception.Feedback> searchFeedback(FeedbackSearch search, PageQuery page) {
        Paged<CourseRating> found = ratings.search(search, page);
        Map<Long, String> titles = courses.titles(found.items().stream().map(CourseRating::courseId).collect(Collectors.toSet()));
        Set<Long> authors = found.items().stream().map(CourseRating::accountId).collect(Collectors.toSet());
        Map<Long, AccountSummary> members = accounts.findAll(authors);
        return found.map(rating -> {
            AccountSummary member = members.get(rating.accountId());
            return new CourseReception.Feedback(rating, titles.get(rating.courseId()), member == null ? null : nameOf(member), member == null ? null : member.getEmail());
        });
    }

    private static String nameOf(AccountSummary member) {
        return Stream.of(member.getFirstName(), member.getLastName()).filter(part -> part != null && !part.isBlank()).collect(Collectors.joining(" "));
    }
}
