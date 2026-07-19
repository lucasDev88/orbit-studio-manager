import { OrbitInteraction } from "../structures/OrbitInteraction";

import { ServiceSelectInteraction } from "../../discord/interactions/selectMenus/ServiceSelectInteraction";

import { ServiceModalInteraction } from "../../discord/interactions/modals/ServiceModalInteraction";

export class InteractionHandler {
  private readonly interactions: OrbitInteraction[] = [
    new ServiceSelectInteraction(),

    new ServiceModalInteraction(),
  ];

  public get(customId: string): OrbitInteraction | undefined {
    return this.interactions.find((interaction) => {
      if (interaction.customId === customId) return true;

      // suporta prefixo
      return customId.startsWith(interaction.customId + "_");
    });
  }
}
