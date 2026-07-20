import { ButtonInteraction } from "discord.js";

import { OrbitClient } from "../../../app/OrbitClient";
import { LogCategory, Logger } from "../../../database/utils/Logger";

export class ButtonHandler {
  public static async execute(
    client: OrbitClient,
    interaction: ButtonInteraction,
  ): Promise<void> {
    const button = client.buttons.get(interaction.customId);

    if (!button) {
      Logger.warn(
        `Botão não encontrado: ${interaction.customId}`,
        LogCategory.ERROR,
        "Button Handler"
      );

      return;
    }

    try {
      await button.execute(client, interaction);
    } catch (error) {
      Logger.error(
        `Erro executando botão ${interaction.customId}`,
        LogCategory.ERROR,
        "Button Handler"
      );

      console.error(error);
    }
  }
}
