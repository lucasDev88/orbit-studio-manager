import { EmbedBuilder } from "discord.js";

import { ISalesPanel } from "../../../domain/models/SalesPanel";

export class SalesPanelEmbed {
  public static build(panel: ISalesPanel): EmbedBuilder {
    const embed = new EmbedBuilder();

    embed
      .setTitle(panel.embed.title)

      .setDescription(panel.embed.description)

      .setColor(panel.embed.color as any)

      .setFooter({
        text: panel.embed.footer ?? "Orbit Studio",
      });

    if (panel.embed.banner) {
      embed.setImage(panel.embed.banner);
    }

    if (panel.embed.thumbnail) {
      embed.setThumbnail(panel.embed.thumbnail);
    }

    return embed;
  }
}
