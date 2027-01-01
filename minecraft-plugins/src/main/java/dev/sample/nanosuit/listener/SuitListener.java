package dev.sample.nanosuit.listener;

import dev.sample.nanosuit.SuitManager;
import dev.sample.nanosuit.SuitMode;
import org.bukkit.entity.Player;
import org.bukkit.event.EventHandler;
import org.bukkit.event.EventPriority;
import org.bukkit.event.Listener;
import org.bukkit.event.entity.EntityDamageEvent;
import org.bukkit.event.entity.EntityTargetLivingEntityEvent;
import org.bukkit.event.player.PlayerMoveEvent;
import org.bukkit.event.player.PlayerQuitEvent;
import org.bukkit.potion.PotionEffect;
import org.bukkit.potion.PotionEffectType;

/** Applies suit effects in response to gameplay events. */
public final class SuitListener implements Listener {

    private final SuitManager suits;

    public SuitListener(SuitManager suits) {
        this.suits = suits;
    }

    /** ARMOR mode soaks up part of the damage using suit energy. */
    @EventHandler(priority = EventPriority.HIGH, ignoreCancelled = true)
    public void onDamage(EntityDamageEvent event) {
        if (event.getEntity() instanceof Player player && suits.isActive(player.getUniqueId())) {
            event.setDamage(suits.absorbDamage(player.getUniqueId(), event.getDamage()));
        }
    }

    /** CLOAK mode: mobs lose track of cloaked players. */
    @EventHandler(ignoreCancelled = true)
    public void onTarget(EntityTargetLivingEntityEvent event) {
        if (event.getTarget() instanceof Player player && isMode(player, SuitMode.CLOAK)) {
            event.setCancelled(true);
        }
    }

    /** SPEED mode: keep a short speed effect topped up while moving. */
    @EventHandler(ignoreCancelled = true)
    public void onMove(PlayerMoveEvent event) {
        if (!event.hasChangedBlock()) {
            return; // ignore head rotation, which fires this event constantly
        }
        Player player = event.getPlayer();
        if (isMode(player, SuitMode.SPEED)) {
            player.addPotionEffect(new PotionEffect(PotionEffectType.SPEED, 40, 1, true, false));
        }
    }

    /** Don't leak state for players who leave. */
    @EventHandler
    public void onQuit(PlayerQuitEvent event) {
        suits.deactivate(event.getPlayer().getUniqueId());
    }

    private boolean isMode(Player player, SuitMode mode) {
        return suits.get(player.getUniqueId()).map(s -> s.mode() == mode).orElse(false);
    }
}
