import { OrbitClient } from "../OrbitClient";

import { BaseSelectMenu } from "../structures/BaseSelectMenu";
import { BaseLoader } from "../structures/BaseLoader";

import { LogCategory, Logger } from "../../database/utils/Logger";

export class SelectMenuLoader extends BaseLoader<BaseSelectMenu> {
  protected readonly path = "src/interactions/selectMenus/**/*.ts";

  protected readonly baseClass = BaseSelectMenu;

  public async load(client: OrbitClient): Promise<void> {
    Logger.info("Carregando select menus...", LogCategory.SYSTEM, "SelectMenuLoader");

    const menus = await this.loadClasses();

    for (const menu of menus) {
      client.selectMenus.set(menu.id, menu);

      Logger.success(`Select Menu "${menu.id}" carregado.`, LogCategory.SYSTEM, "SelectMenuLoader");
    }

    Logger.success(
      `${menus.length} select menu(s) carregado(s).`,
      LogCategory.SYSTEM, "SelectMenuLoader"
    );
  }
}
