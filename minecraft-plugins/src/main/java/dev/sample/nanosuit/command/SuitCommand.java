package dev.sample.nanosuit.command;

import dev.sample.nanosuit.SuitManager;
import dev.sample.nanosuit.SuitMode;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import net.kyori.adventure.text.Component;
import net.kyori.adventure.text.format.NamedTextColor;
import org.bukkit.command.Command;
import org.bukkit.command.CommandSender;
import org.bukkit.command.TabExecutor;
import org.bukkit.entity.Player;
import org.jetbrains.annotations.NotNull;

/**
 * /suit on | off | status | mode &lt;armor|speed|cloak&gt;
 *
 * Works the same for Java and Bedrock (Geyser/Floodgate) players, because
 * Floodgate players are regular Player objects on the server side.
 */
public final class SuitCommand implements TabExecutor {

    private static final List<String> SUBCOMMANDS = List.of("on", "off", "status", "mode");

    private final SuitManager suits;

    public SuitCommand(SuitManager suits) {
        this.suits = suits;
    }

    @Override
    public boolean onCommand(@NotNull CommandSender sender, @NotNull Command command,
                             @NotNull String label, @NotNull String[] args) {
        if (!(sender instanceof Player player)) {
            sender.sendMessage(Component.text("Only players can wear a suit.", NamedTextColor.RED));
            return true;
        }
        if (args.length == 0) {
            return false; // Bukkit prints the usage line from plugin.yml
        }

        switch (args[0].toLowerCase(Locale.ROOT)) {
            case "on" -> {
                suits.activate(player.getUniqueId());
                player.sendMessage(Component.text("Suit online.", NamedTextColor.AQUA));
            }
            case "off" -> {
                suits.deactivate(player.getUniqueId());
                player.sendMessage(Component.text("Suit offline.", NamedTextColor.GRAY));
            }
            case "status" -> sendStatus(player);
            case "mode" -> switchMode(player, args);
            default -> {
                return false;
            }
        }
        return true;
    }

    private void switchMode(Player player, String[] args) {
        if (!suits.isActive(player.getUniqueId())) {
            player.sendMessage(Component.text("Turn the suit on first: /suit on", NamedTextColor.RED));
            return;
        }
        if (args.length < 2) {
            player.sendMessage(Component.text("Usage: /suit mode <armor|speed|cloak>", NamedTextColor.YELLOW));
            return;
        }
        SuitMode.parse(args[1]).ifPresentOrElse(mode -> {
            suits.setMode(player.getUniqueId(), mode);
            player.sendMessage(Component.text("Mode: " + mode.name(), NamedTextColor.AQUA));
        }, () -> player.sendMessage(Component.text("Unknown mode: " + args[1], NamedTextColor.RED)));
    }

    private void sendStatus(Player player) {
        suits.get(player.getUniqueId()).ifPresentOrElse(state -> player.sendMessage(
                Component.text(String.format(Locale.ROOT, "Mode %s | Energy %.0f/%.0f",
                        state.mode(), state.energy(), SuitManager.MAX_ENERGY), NamedTextColor.AQUA)),
                () -> player.sendMessage(Component.text("Suit is offline.", NamedTextColor.GRAY)));
    }

    @Override
    public List<String> onTabComplete(@NotNull CommandSender sender, @NotNull Command command,
                                      @NotNull String alias, @NotNull String[] args) {
        if (args.length == 1) {
            return filter(SUBCOMMANDS, args[0]);
        }
        if (args.length == 2 && args[0].equalsIgnoreCase("mode")) {
            List<String> modes = Arrays.stream(SuitMode.values())
                    .map(m -> m.name().toLowerCase(Locale.ROOT)).toList();
            return filter(modes, args[1]);
        }
        return List.of();
    }

    private static List<String> filter(List<String> options, String prefix) {
        String p = prefix.toLowerCase(Locale.ROOT);
        return options.stream().filter(o -> o.startsWith(p)).toList();
    }
}
