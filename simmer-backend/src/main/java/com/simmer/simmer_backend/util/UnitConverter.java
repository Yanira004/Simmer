package com.simmer.simmer_backend.util;

import java.util.Map;
import java.util.Optional;

public class UnitConverter {
    private enum Dimension {
        MASS,
        VOLUME,
        COUNT
    }

    private record UnitSpec(Dimension dimension, float toBaseFactor) {
    }

    private static final Map<String, UnitSpec> UNITS = Map.ofEntries(
            Map.entry("g", new UnitSpec(Dimension.MASS, 1f)),
            Map.entry("kg", new UnitSpec(Dimension.MASS, 1000f)),
            Map.entry("ml", new UnitSpec(Dimension.VOLUME, 1f)),
            Map.entry("l", new UnitSpec(Dimension.VOLUME, 1000f)),
            Map.entry("tsp", new UnitSpec(Dimension.VOLUME, 5f)),
            Map.entry("tbsp", new UnitSpec(Dimension.VOLUME, 15f)));

    public static Optional<Float> convert(float amount, String fromUnit, String toUnit) {
        if (fromUnit == null || toUnit == null) {
            return Optional.empty();
        }

        String from = fromUnit.trim().toLowerCase();
        String to = toUnit.trim().toLowerCase();

        if (from.equals(to)) {
            return Optional.of(amount);
        }

        UnitSpec fromSpec = UNITS.get(from);
        UnitSpec toSpec = UNITS.get(to);

        if (fromSpec == null || toSpec == null || fromSpec.dimension() != toSpec.dimension()) {
            return Optional.empty();
        }

        float amountInBase = amount * fromSpec.toBaseFactor();
        float converted = amountInBase / toSpec.toBaseFactor();

        return Optional.of(converted);

    }

}
