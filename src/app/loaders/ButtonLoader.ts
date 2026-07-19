import { OrbitClient } from "../OrbitClient";

import { BaseButton } from "../structures/BaseButton";
import { BaseLoader } from "../structures/BaseLoader";

import { LogCategory, Logger } from "../../database/utils/Logger";

export class ButtonLoader extends BaseLoader<BaseButton> {
  protected readonly path = "src/interactions/buttons/**/*.ts";

  protected readonly baseClass = BaseButton;

  public async load(client: OrbitClient): Promise<void> {
    Logger.info("Carregando botões...", LogCategory.SYSTEM, "ButtonLoader");

    const buttons = await this.loadClasses();

    for (const button of buttons) {
      client.buttons.set(button.id, button);

      Logger.success(`Botão "${button.id}" carregado.`, LogCategory.SYSTEM, "ButtonLoader");
    }

    Logger.success(
      `${buttons.length} botão(ões) carregado(s).`,
      LogCategory.SYSTEM, "ButtonLoader"
    );
  }
}
