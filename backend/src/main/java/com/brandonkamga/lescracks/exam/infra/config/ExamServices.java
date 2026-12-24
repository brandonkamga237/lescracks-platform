package com.brandonkamga.lescracks.exam.infra.config;

import com.brandonkamga.lescracks.account.application.AccountDirectory;
import com.brandonkamga.lescracks.exam.application.ExamAccessService;
import com.brandonkamga.lescracks.exam.application.ExamAccessServiceImpl;
import com.brandonkamga.lescracks.exam.application.ExamAuthoringService;
import com.brandonkamga.lescracks.exam.application.ExamAuthoringServiceImpl;
import com.brandonkamga.lescracks.exam.application.ExamCatalogService;
import com.brandonkamga.lescracks.exam.application.ExamCatalogServiceImpl;
import com.brandonkamga.lescracks.exam.application.ExamFilesService;
import com.brandonkamga.lescracks.exam.application.ExamFilesServiceImpl;
import com.brandonkamga.lescracks.exam.application.ExamGradingService;
import com.brandonkamga.lescracks.exam.application.ExamGradingServiceImpl;
import com.brandonkamga.lescracks.exam.application.ExamIncidentService;
import com.brandonkamga.lescracks.exam.application.ExamIncidentServiceImpl;
import com.brandonkamga.lescracks.exam.application.ExamImageService;
import com.brandonkamga.lescracks.exam.application.ExamProofs;
import com.brandonkamga.lescracks.exam.application.ExamProofsImpl;
import com.brandonkamga.lescracks.exam.application.ExamImageServiceImpl;
import com.brandonkamga.lescracks.exam.application.ExamRegistrationService;
import com.brandonkamga.lescracks.exam.application.ExamRegistrationServiceImpl;
import com.brandonkamga.lescracks.exam.application.ExamRemovalService;
import com.brandonkamga.lescracks.exam.application.ExamRemovalServiceImpl;
import com.brandonkamga.lescracks.exam.application.ExamSittingService;
import com.brandonkamga.lescracks.exam.application.ExamSittingServiceImpl;
import com.brandonkamga.lescracks.exam.application.ExamVariantService;
import com.brandonkamga.lescracks.exam.application.ExamVariantServiceImpl;
import com.brandonkamga.lescracks.exam.domain.port.ExamAttemptStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamEvents;
import com.brandonkamga.lescracks.exam.domain.port.ExamGradeStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamResultStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamRegistrationStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamVariantStore;
import com.brandonkamga.lescracks.mail.domain.Mailer;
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
    ExamCatalogService examCatalogService(TransactionalServices transactional, ExamStore exams, ExamAttemptStore attempts, TaxonomyService taxonomy) {
        return transactional.wrap(ExamCatalogService.class, new ExamCatalogServiceImpl(exams, attempts, taxonomy));
    }

    @Bean
    ExamRegistrationService examRegistrationService(TransactionalServices transactional, ExamStore exams, ExamVariantStore variants,
                                                    ExamRegistrationStore registrations, AccountDirectory accounts) {
        return transactional.wrap(ExamRegistrationService.class, new ExamRegistrationServiceImpl(exams, variants, registrations, accounts, Clock.systemUTC()));
    }

    @Bean
    ExamAccessService examAccessService(TransactionalServices transactional, ExamStore exams, ExamVariantStore variants, ExamRegistrationStore registrations,
                                        AccountDirectory accounts, Mailer mailer) {
        return transactional.wrap(ExamAccessService.class, new ExamAccessServiceImpl(exams, variants, registrations, accounts, mailer, Clock.systemUTC()));
    }

    @Bean
    ExamSittingService examSittingService(TransactionalServices transactional, ExamStore exams, ExamVariantStore variants, ExamRegistrationStore registrations,
                                          ExamAttemptStore attempts, ExamGradeStore grades, ExamResultStore results,
                                          AccountDirectory accounts, ExamEvents events) {
        return transactional.wrap(ExamSittingService.class, new ExamSittingServiceImpl(exams, variants, registrations, attempts, grades, results, accounts, events, Clock.systemUTC()));
    }

    @Bean
    ExamGradingService examGradingService(TransactionalServices transactional, ExamStore exams, ExamVariantStore variants, ExamRegistrationStore registrations,
                                          ExamAttemptStore attempts, ExamGradeStore grades, ExamResultStore results, AccountDirectory accounts,
                                          Mailer mailer, ExamEvents events) {
        return transactional.wrap(ExamGradingService.class,
                new ExamGradingServiceImpl(exams, variants, registrations, attempts, grades, results, accounts, mailer, events, Clock.systemUTC()));
    }

    @Bean
    ExamIncidentService examIncidentService(TransactionalServices transactional, ExamStore exams, ExamVariantStore variants, ExamRegistrationStore registrations,
                                            ExamAttemptStore attempts, ExamGradeStore grades, ExamResultStore results, AccountDirectory accounts,
                                            Mailer mailer, ExamEvents events) {
        return transactional.wrap(ExamIncidentService.class,
                new ExamIncidentServiceImpl(exams, variants, registrations, attempts, grades, results, accounts, mailer, events, Clock.systemUTC()));
    }

    @Bean
    ExamProofs examProofs(TransactionalServices transactional, ExamStore exams, ExamAttemptStore attempts, ExamResultStore results, ExamGradeStore grades) {
        return transactional.wrap(ExamProofs.class, new ExamProofsImpl(exams, attempts, results, grades));
    }

    /** Not transactional: a deposit goes to object storage in the middle, and each store call stands alone. */
    @Bean
    ExamFilesService examFilesService(ExamStore exams, ExamVariantStore variants, ExamRegistrationStore registrations, ExamAttemptStore attempts,
                                      AccountDirectory accounts, PrivateStorage storage, ExamImageService images) {
        return new ExamFilesServiceImpl(exams, variants, registrations, attempts, accounts, storage, images, Clock.systemUTC());
    }

    /** Not transactional: a file goes to object storage in the middle, and each store call stands alone. */
    @Bean
    ExamVariantService examVariantService(ExamStore exams, ExamVariantStore variants, PrivateStorage storage) {
        return new ExamVariantServiceImpl(exams, variants, storage, Clock.systemUTC());
    }

    /** Not transactional: the exam goes in one statement, then its files leave object storage. */
    @Bean
    ExamRemovalService examRemovalService(ExamStore exams, ExamVariantStore variants, ExamAttemptStore attempts, PrivateStorage storage) {
        return new ExamRemovalServiceImpl(exams, variants, attempts, storage);
    }

    @Bean
    ExamImageService examImageService(PrivateStorage storage) {
        return new ExamImageServiceImpl(storage);
    }
}
