import { OrbitClient } from "../OrbitClient";
import { Logger } from "../../database/utils/Logger";

import { OrbitInteraction } from "../structures/OrbitInteraction";

import { ServiceSelectInteraction } from "../../discord/interactions/selectMenus/ServiceSelectInteraction";
import { ServiceModalInteraction } from "../../discord/interactions/modals/ServiceModalInteraction";

export class InteractionLoader {
  public async load(client: OrbitClient): Promise<void> {
    Logger.info("Carregando interações...", "InteractionLoader");

    const interactions: OrbitInteraction[] = [
      new ServiceSelectInteraction(),

      new ServiceModalInteraction(),
    ];

    for (const interaction of interactions) {
      client.interactions.set(
        interaction.customId,

        interaction,
      );

      Logger.success(
        `Interação "${interaction.customId}" carregada.`,

        "InteractionLoader",
      );
    }

    Logger.success(
      `${interactions.length} interação(ões) carregada(s).`,

      "InteractionLoader",
    );
  }
}
