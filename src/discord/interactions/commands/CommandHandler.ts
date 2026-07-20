import { ChatInputCommandInteraction, MessageFlags } from "discord.js";

import { OrbitClient } from "../../../app/OrbitClient";
import { LogCategory, Logger } from "../../../database/utils/Logger";

export class CommandHandler {
  public static async execute(
    client: OrbitClient,
    interaction: ChatInputCommandInteraction,
  ): Promise<void> {
    const command = client.commands.get(interaction.commandName);

    if (!command) {
      Logger.warn(
        `Comando não encontrado: ${interaction.commandName}`,
        LogCategory.SYSTEM,
        "CommandHandler",
      );

      await interaction.reply({
        content: `❌ Comando \`/${interaction.commandName}\` não encontrado.`,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    try {
      await command.execute(client, interaction);
    } catch (error) {
      Logger.error(
        `Erro executando comando: ${interaction.commandName}`,
        LogCategory.SYSTEM,
        "CommandHandler",
      );

      console.error(error);

      if (interaction.replied || interaction.deferred) {
        await interaction.followUp({
          content: "❌ Ocorreu um erro ao executar esse comando.",
          flags: MessageFlags.Ephemeral,
        });
      } else {
        await interaction.reply({
          content: "❌ Ocorreu um erro ao executar esse comando.",
          flags: MessageFlags.Ephemeral,
        });
      }
    }
  }
}
