package com.brandonkamga.lescracks.exam.infra.config;

import com.brandonkamga.lescracks.exam.application.ExamAuthoringService;
import com.brandonkamga.lescracks.exam.application.ExamAuthoringServiceImpl;
import com.brandonkamga.lescracks.exam.domain.port.ExamStore;
import com.brandonkamga.lescracks.shared.config.TransactionalServices;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;

@Configuration
public class ExamServices {

    @Bean
    ExamAuthoringService examAuthoringService(TransactionalServices transactional, ExamStore exams) {
        return transactional.wrap(ExamAuthoringService.class, new ExamAuthoringServiceImpl(exams, Clock.systemUTC()));
    }
}
