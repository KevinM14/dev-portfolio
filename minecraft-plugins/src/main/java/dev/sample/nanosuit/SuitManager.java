package dev.sample.nanosuit;

import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/** Tracks which players have an active suit, its mode, and its energy. */
public final class SuitManager {

    public static final double MAX_ENERGY = 100.0;
    private static final double REGEN_PER_SECOND = 5.0;

    /** Per-player suit state. Mutable, but only touched on the main thread. */
    public static final class SuitState {
        private SuitMode mode = SuitMode.ARMOR;
        private double energy = MAX_ENERGY;

        public SuitMode mode() { return mode; }
        public double energy() { return energy; }
    }

    private final Map<UUID, SuitState> active = new ConcurrentHashMap<>();

    public boolean isActive(UUID playerId) {
        return active.containsKey(playerId);
    }

    public Optional<SuitState> get(UUID playerId) {
        return Optional.ofNullable(active.get(playerId));
    }

    public void activate(UUID playerId) {
        active.putIfAbsent(playerId, new SuitState());
    }

    public void deactivate(UUID playerId) {
        active.remove(playerId);
    }

    public void setMode(UUID playerId, SuitMode mode) {
        get(playerId).ifPresent(state -> state.mode = mode);
    }

    /** Absorbs part of incoming damage in ARMOR mode, paid for with energy. */
    public double absorbDamage(UUID playerId, double damage) {
        SuitState state = active.get(playerId);
        if (state == null || state.mode != SuitMode.ARMOR || state.energy <= 0) {
            return damage;
        }
        double absorbed = Math.min(damage * 0.6, state.energy / 2.0);
        state.energy -= absorbed * 2.0;
        return damage - absorbed;
    }

    /**
     * Called once per second. Drains energy for the active mode; when empty,
     * falls back to ARMOR so the player is never stuck invisible.
     */
    public void tickSecond() {
        for (SuitState state : active.values()) {
            if (state.mode == SuitMode.ARMOR) {
                state.energy = Math.min(MAX_ENERGY, state.energy + REGEN_PER_SECOND);
            } else {
                state.energy -= state.mode.drainPerSecond();
                if (state.energy <= 0) {
                    state.energy = 0;
                    state.mode = SuitMode.ARMOR;
                }
            }
        }
    }
}
