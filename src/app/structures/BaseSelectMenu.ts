import { StringSelectMenuInteraction } from "discord.js";

import { OrbitClient } from "../OrbitClient";

export abstract class BaseSelectMenu {
  /**
   * ID do select menu
   */
  public abstract readonly id: string;

  /**
   * Executa o select
   */
  public abstract execute(
    client: OrbitClient,
    interaction: StringSelectMenuInteraction,
  ): Promise<void>;
}
