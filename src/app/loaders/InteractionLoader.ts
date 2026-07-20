import { OrbitClient } from "../OrbitClient";
import { LogCategory, Logger } from "../../database/utils/Logger";

import { OrbitInteraction } from "../structures/OrbitInteraction";

export class InteractionLoader {
  public async load(client: OrbitClient): Promise<void> {
    Logger.info("Carregando interações...", LogCategory.SYSTEM, "InteractionLoader");

    const interactions: OrbitInteraction[] = [
      
    ];

    for (const interaction of interactions) {
      client.interactions.set(
        interaction.customId,

        interaction,
      );

      Logger.success(
        `Interação "${interaction.customId}" carregada.`,

        LogCategory.SYSTEM, "InteractionLoader"
      );
    }

    Logger.success(
      `${interactions.length} interação(ões) carregada(s).`,

      LogCategory.SYSTEM, "InteractionLoader"
    );
  }
}
