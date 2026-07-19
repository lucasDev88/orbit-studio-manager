import { OrbitClient } from "../OrbitClient";

import { BaseCommand } from "../structures/BaseCommand";
import { BaseLoader } from "../structures/BaseLoader";

import { Logger } from "../../database/utils/Logger";
import { Paths } from "../../database/utils/Paths";

export class CommandLoader extends BaseLoader<BaseCommand> {
    protected readonly path = Paths.COMMANDS;

    protected readonly baseClass = BaseCommand;

    public async load(client: OrbitClient): Promise<void> {
        Logger.info("Carregando comandos...", "CommandLoader");

        const commands = await this.loadClasses();

        for (const command of commands) {
            client.commands.set(command.data.name, command);

            Logger.success(
                `Comando "/${command.data.name}" carregado.`,
                "CommandLoader"
            );
        }

        Logger.success(
            `${commands.length} comando(s) carregado(s).`,
            "CommandLoader"
        );
    }
}