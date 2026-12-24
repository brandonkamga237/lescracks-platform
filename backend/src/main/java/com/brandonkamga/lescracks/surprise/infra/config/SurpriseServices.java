package com.brandonkamga.lescracks.surprise.infra.config;

import com.brandonkamga.lescracks.storage.domain.PrivateStorage;
import com.brandonkamga.lescracks.surprise.application.SurprisePreparationService;
import com.brandonkamga.lescracks.surprise.application.SurprisePreparationServiceImpl;
import com.brandonkamga.lescracks.surprise.application.SurpriseService;
import com.brandonkamga.lescracks.surprise.application.SurpriseServiceImpl;
import com.brandonkamga.lescracks.surprise.application.SurpriseShelf;
import com.brandonkamga.lescracks.surprise.domain.model.EventWindow;
import com.brandonkamga.lescracks.surprise.domain.port.SurpriseItemStore;
import com.brandonkamga.lescracks.taxonomy.application.TaxonomyService;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;
import java.time.OffsetDateTime;

/** Not transactional: files travel to and from object storage in the middle, and each store call stands alone. */
@Configuration
public class SurpriseServices {

    @Bean
    EventWindow surpriseWindow(@Value("${app.surprise.opens-at}") String opensAt, @Value("${app.surprise.closes-at}") String closesAt) {
        return new EventWindow(OffsetDateTime.parse(opensAt).toInstant(), OffsetDateTime.parse(closesAt).toInstant());
    }

    @Bean
    SurpriseShelf surpriseShelf(TaxonomyService taxonomy, PrivateStorage storage) {
        return new SurpriseShelf(taxonomy, storage);
    }

    @Bean
    SurpriseService surpriseService(SurpriseItemStore items, SurpriseShelf shelf, EventWindow window) {
        return new SurpriseServiceImpl(items, shelf, window, Clock.systemUTC());
    }

    @Bean
    SurprisePreparationService surprisePreparationService(SurpriseItemStore items, SurpriseShelf shelf, TaxonomyService taxonomy, PrivateStorage storage) {
        return new SurprisePreparationServiceImpl(items, shelf, taxonomy, storage, Clock.systemUTC());
    }
}
