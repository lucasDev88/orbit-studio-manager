import { ButtonInteraction } from "discord.js";

import { OrbitClient } from "../OrbitClient";

export abstract class BaseButton {
  /**
   * ID do botão
   */
  public abstract readonly id: string;

  /**
   * Executa o botão
   */
  public abstract execute(
    client: OrbitClient,
    interaction: ButtonInteraction,
  ): Promise<void>;
}
