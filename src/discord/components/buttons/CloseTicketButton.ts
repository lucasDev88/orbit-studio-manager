import { ButtonBuilder, ButtonStyle } from "discord.js";

export class CloseTicketButton {
  public build(): ButtonBuilder {
    return new ButtonBuilder()

      .setCustomId("ticket_close")

      .setLabel("Fechar")

      .setEmoji("🔒")

      .setStyle(ButtonStyle.Secondary);
  }
}
