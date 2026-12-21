package com.brandonkamga.lescracks.course.infra.persistence;

import com.brandonkamga.lescracks.course.domain.port.QuestionReports;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import java.time.Instant;

import static com.brandonkamga.lescracks.shared.persistence.JdbcValues.at;

@Component
class JdbcQuestionReports implements QuestionReports {

    private final JdbcClient jdbc;

    JdbcQuestionReports(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public void report(Long accountId, Long questionId, String reason, Instant now) {
        jdbc.sql("""
                        INSERT INTO question_reports (account_id, question_id, reason, created_at) VALUES (:account, :question, :reason, :at)
                        ON CONFLICT (account_id, question_id) DO UPDATE SET reason = EXCLUDED.reason, created_at = EXCLUDED.created_at""")
                .param("account", accountId).param("question", questionId).param("reason", reason).param("at", at(now)).update();
    }
}
