import { StringSelectMenuInteraction } from "discord.js";

import { OrbitClient } from "../../../app/OrbitClient";
import { Logger } from "../../../database/utils/Logger";

export class SelectMenuHandler {
  public static async execute(
    client: OrbitClient,
    interaction: StringSelectMenuInteraction,
  ): Promise<void> {
    const menu = client.selectMenus.get(interaction.customId);

    if (!menu) {
      Logger.warn(
        `SelectMenu não encontrado: ${interaction.customId}`,
        "SelectMenuHandler",
      );

      return;
    }

    try {
      await menu.execute(client, interaction);
    } catch (error) {
      Logger.error(
        `Erro no select menu ${interaction.customId}`,
        "SelectMenuHandler",
      );

      console.error(error);
    }
  }
}
