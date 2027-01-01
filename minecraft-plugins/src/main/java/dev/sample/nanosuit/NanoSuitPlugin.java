package dev.sample.nanosuit;

import dev.sample.nanosuit.command.SuitCommand;
import dev.sample.nanosuit.listener.SuitListener;
import java.util.Objects;
import org.bukkit.plugin.java.JavaPlugin;

/** Plugin entry point: wires the manager, command, listener, and tick task. */
public final class NanoSuitPlugin extends JavaPlugin {

    private final SuitManager suits = new SuitManager();

    @Override
    public void onEnable() {
        SuitCommand command = new SuitCommand(suits);
        var suitCommand = Objects.requireNonNull(getCommand("suit"), "suit missing from plugin.yml");
        suitCommand.setExecutor(command);
        suitCommand.setTabCompleter(command);

        getServer().getPluginManager().registerEvents(new SuitListener(suits), this);

        // 20 ticks = 1 second.
        getServer().getScheduler().runTaskTimer(this, suits::tickSecond, 20L, 20L);
    }
}
