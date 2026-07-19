import { ChatInputCommandInteraction, SlashCommandBuilder } from "discord.js";

import { BaseCommand } from "../../app/structures/BaseCommand";
import { OrbitClient } from "../../app/OrbitClient";

export class PingCommand extends BaseCommand {
  public readonly category = "public";

  public readonly data = new SlashCommandBuilder()
    .setName("ping")
    .setDescription("Mostra a latência do bot");

  public async execute(
    client: OrbitClient,
    interaction: ChatInputCommandInteraction,
  ): Promise<void> {
    await interaction.reply({
      content: `🏓 Pong! ${client.ws.ping}ms`,
    });
  }
}
