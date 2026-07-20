import { MessageFlags, StringSelectMenuInteraction } from "discord.js";

import { BaseSelectMenu } from "../../../../app/structures/BaseSelectMenu";

import { OrbitClient } from "../../../../app/OrbitClient";

export class ServiceSelect extends BaseSelectMenu {
  public readonly id = "service_select";

  public async execute(
    client: OrbitClient,
    interaction: StringSelectMenuInteraction,
  ): Promise<void> {
    const selected = interaction.values[0];

    await interaction.reply({
      content: `Você escolheu o plano: **${selected}**`,

      flags: MessageFlags.Ephemeral,
    });
  }
}
