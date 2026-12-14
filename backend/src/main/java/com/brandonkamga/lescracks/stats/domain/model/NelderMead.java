package com.brandonkamga.lescracks.stats.domain.model;

import java.util.Arrays;
import java.util.Comparator;
import java.util.function.ToDoubleFunction;

/** The downhill simplex search: finds a low point of a function without needing its derivative. */
final class NelderMead {

    private static final int ITERATIONS = 2000;
    private static final double TOLERANCE = 1e-9;

    private record Point(double[] at, double value) {
    }

    private NelderMead() {
    }

    static double[] minimise(ToDoubleFunction<double[]> function, double[] start) {
        int size = start.length;
        Point[] simplex = new Point[size + 1];
        for (int i = 0; i <= size; i++) {
            double[] at = start.clone();
            if (i > 0) at[i - 1] += 1;
            simplex[i] = new Point(at, function.applyAsDouble(at));
        }
        for (int iteration = 0; iteration < ITERATIONS; iteration++) {
            Arrays.sort(simplex, Comparator.comparingDouble(Point::value));
            if (simplex[size].value() - simplex[0].value() < TOLERANCE) break;
            double[] centre = new double[size];
            for (int i = 0; i < size; i++) {
                for (int j = 0; j < size; j++) centre[j] += simplex[i].at()[j] / size;
            }
            Point reflected = towards(function, centre, simplex[size].at(), -1);
            if (reflected.value() < simplex[0].value()) {
                Point expanded = towards(function, centre, simplex[size].at(), -2);
                simplex[size] = expanded.value() < reflected.value() ? expanded : reflected;
            } else if (reflected.value() < simplex[size - 1].value()) {
                simplex[size] = reflected;
            } else {
                Point contracted = towards(function, centre, simplex[size].at(), 0.5);
                if (contracted.value() < simplex[size].value()) {
                    simplex[size] = contracted;
                } else {
                    for (int i = 1; i <= size; i++) simplex[i] = towards(function, simplex[0].at(), simplex[i].at(), 0.5);
                }
            }
        }
        Arrays.sort(simplex, Comparator.comparingDouble(Point::value));
        return simplex[0].at();
    }

    private static Point towards(ToDoubleFunction<double[]> function, double[] from, double[] to, double step) {
        double[] at = new double[from.length];
        for (int i = 0; i < from.length; i++) at[i] = from[i] + step * (to[i] - from[i]);
        return new Point(at, function.applyAsDouble(at));
    }
}
