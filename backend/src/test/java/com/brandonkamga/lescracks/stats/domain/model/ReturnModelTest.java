package com.brandonkamga.lescracks.stats.domain.model;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;
import java.util.Random;

class ReturnModelTest {

    private static ReturnModel.History history(boolean[] came) {
        int visits = 0;
        int last = 0;
        for (int day = 0; day < came.length; day++) {
            if (came[day]) {
                visits++;
                last = day + 1;
            }
        }
        return new ReturnModel.History(visits, last, came.length);
    }

    @Test
    @DisplayName("the chances of every possible history add up to one")
    void likelihoodIsAProbability() {
        ReturnModel model = new ReturnModel(1.2, 2.5, 0.7, 3.0);
        double total = 0;
        for (int mask = 0; mask < 1 << 5; mask++) {
            boolean[] came = new boolean[5];
            for (int day = 0; day < 5; day++) came[day] = (mask & 1 << day) != 0;
            total += model.likelihood(history(came));
        }

        assertThat(total).isCloseTo(1, within(1e-9));
    }

    @Test
    @DisplayName("learnt from members who leave, a long silence means less chance of still being there")
    void silence() {
        Random random = new Random(7);
        List<ReturnModel.History> histories = new ArrayList<>();
        for (int member = 0; member < 300; member++) {
            double chance = 0.1 + 0.6 * random.nextDouble();
            boolean[] came = new boolean[40];
            boolean there = true;
            for (int day = 0; day < came.length && there; day++) {
                came[day] = random.nextDouble() < chance;
                there = random.nextDouble() > 0.04;
            }
            histories.add(history(came));
        }

        ReturnModel model = ReturnModel.fit(histories).orElseThrow();
        double recent = model.probabilityThere(new ReturnModel.History(10, 39, 40));
        double silent = model.probabilityThere(new ReturnModel.History(10, 15, 40));

        assertThat(recent).isBetween(0.5, 1.0);
        assertThat(silent).isBetween(0.0, recent - 0.3);
    }

    @Test
    @DisplayName("too little history gives no model")
    void tooEarly() {
        assertThat(ReturnModel.fit(List.of(new ReturnModel.History(3, 10, 20)))).isEmpty();
    }
}
