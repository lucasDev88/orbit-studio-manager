import {
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
} from "discord.js";

import { IService } from "../../../domain/models/Service";

export class ServiceSelectMenu {
  public static build(services: IService[]): StringSelectMenuBuilder {
    const menu = new StringSelectMenuBuilder();

    menu
      .setCustomId("service_select")

      .setPlaceholder("Escolha um serviço...")

      .setMinValues(1)

      .setMaxValues(1);

    const options = services.map((service) => {
      const option = new StringSelectMenuOptionBuilder();

      option

        .setLabel(service.name)

        .setDescription(service.description.slice(0, 100))

        .setValue(service._id.toString());

      if (service.emoji) {
        option.setEmoji(service.emoji);
      }

      return option;
    });

    menu.addOptions(options);

    return menu;
  }
}
