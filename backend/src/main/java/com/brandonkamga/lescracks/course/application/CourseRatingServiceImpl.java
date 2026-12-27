package com.brandonkamga.lescracks.course.application;

import com.brandonkamga.lescracks.account.application.AccountDirectory;
import com.brandonkamga.lescracks.account.application.AccountSummary;
import com.brandonkamga.lescracks.course.domain.model.Course;
import com.brandonkamga.lescracks.course.domain.model.CourseRating;
import com.brandonkamga.lescracks.course.domain.model.LessonProgress;
import com.brandonkamga.lescracks.course.domain.port.CourseRatings;
import com.brandonkamga.lescracks.course.domain.port.CourseStore;
import com.brandonkamga.lescracks.course.domain.port.ProgressStore;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;
import com.brandonkamga.lescracks.shared.exception.UnauthenticatedException;

import java.time.Clock;
import java.util.List;

public class CourseRatingServiceImpl implements CourseRatingService {

    private final CourseStore courses;
    private final ProgressStore progress;
    private final CourseRatings ratings;
    private final AccountDirectory accounts;
    private final Clock clock;

    public CourseRatingServiceImpl(CourseStore courses, ProgressStore progress, CourseRatings ratings, AccountDirectory accounts, Clock clock) {
        this.courses = courses;
        this.progress = progress;
        this.ratings = ratings;
        this.accounts = accounts;
        this.clock = clock;
    }

    @Override
    public MyRating findMine(String slug, String email) {
        Course course = requirePublished(slug);
        Long account = accounts.find(email).map(AccountSummary::getId).orElse(null);
        if (account == null || !hasStarted(account, course.getId())) return MyRating.CLOSED;
        return ratings.find(course.getId(), account).map(rating -> new MyRating(true, rating.stars(), rating.comment())).orElse(new MyRating(true, null, ""));
    }

    @Override
    public MyRating rate(String slug, int stars, String comment, String email) {
        Long account = accounts.find(email).map(AccountSummary::getId)
                .orElseThrow(() -> new UnauthenticatedException("Connecte-toi avec ton compte pour noter un cours."));
        Course course = requirePublished(slug);
        if (!hasStarted(account, course.getId())) throw new BadRequestException("Termine une leçon ou réussis une question avant de noter ce cours.");
        CourseRating rating = new CourseRating(course.getId(), account, stars, comment, clock.instant());
        ratings.save(rating);
        return new MyRating(true, rating.stars(), rating.comment());
    }

    private Course requirePublished(String slug) {
        return courses.findPublishedBySlug(slug).orElseThrow(() -> new NotFoundException("Cours", "slug", slug));
    }

    private boolean hasStarted(Long account, Long courseId) {
        return progress.lessonProgress(account, List.of(courseId)).stream().anyMatch(LessonProgress::started);
    }
}
