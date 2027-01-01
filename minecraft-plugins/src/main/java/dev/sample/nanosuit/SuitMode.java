package dev.sample.nanosuit;

import java.util.Locale;
import java.util.Optional;

/** The modes a suit can run in. Each mode drains energy at its own rate. */
public enum SuitMode {
    ARMOR(1.0),
    SPEED(2.0),
    CLOAK(4.0);

    private final double drainPerSecond;

    SuitMode(double drainPerSecond) {
        this.drainPerSecond = drainPerSecond;
    }

    public double drainPerSecond() {
        return drainPerSecond;
    }

    public static Optional<SuitMode> parse(String raw) {
        try {
            return Optional.of(valueOf(raw.toUpperCase(Locale.ROOT)));
        } catch (IllegalArgumentException e) {
            return Optional.empty();
        }
    }
}
