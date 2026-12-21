package com.brandonkamga.lescracks.exam.infra.config;

import com.brandonkamga.lescracks.exam.application.ExamAuthoringService;
import com.brandonkamga.lescracks.exam.application.ExamAuthoringServiceImpl;
import com.brandonkamga.lescracks.exam.application.ExamCatalogService;
import com.brandonkamga.lescracks.exam.application.ExamCatalogServiceImpl;
import com.brandonkamga.lescracks.exam.application.ExamImageService;
import com.brandonkamga.lescracks.exam.application.ExamImageServiceImpl;
import com.brandonkamga.lescracks.exam.application.ExamVariantService;
import com.brandonkamga.lescracks.exam.application.ExamVariantServiceImpl;
import com.brandonkamga.lescracks.exam.domain.port.ExamStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamVariantStore;
import com.brandonkamga.lescracks.shared.config.TransactionalServices;
import com.brandonkamga.lescracks.storage.domain.PrivateStorage;
import com.brandonkamga.lescracks.taxonomy.application.TaxonomyService;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;

@Configuration
public class ExamServices {

    @Bean
    ExamAuthoringService examAuthoringService(TransactionalServices transactional, ExamStore exams, TaxonomyService taxonomy) {
        return transactional.wrap(ExamAuthoringService.class, new ExamAuthoringServiceImpl(exams, taxonomy, Clock.systemUTC()));
    }

    @Bean
    ExamCatalogService examCatalogService(TransactionalServices transactional, ExamStore exams, TaxonomyService taxonomy) {
        return transactional.wrap(ExamCatalogService.class, new ExamCatalogServiceImpl(exams, taxonomy));
    }

    /** Not transactional: a file goes to object storage in the middle, and each store call stands alone. */
    @Bean
    ExamVariantService examVariantService(ExamStore exams, ExamVariantStore variants, PrivateStorage storage) {
        return new ExamVariantServiceImpl(exams, variants, storage, Clock.systemUTC());
    }

    @Bean
    ExamImageService examImageService(PrivateStorage storage) {
        return new ExamImageServiceImpl(storage);
    }
}
