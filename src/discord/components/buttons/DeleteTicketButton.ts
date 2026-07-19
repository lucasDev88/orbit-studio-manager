import { ButtonBuilder, ButtonStyle } from "discord.js";

export class DeleteTicketButton {
  public build(): ButtonBuilder {
    return new ButtonBuilder()

      .setCustomId("ticket_delete")

      .setLabel("Excluir")

      .setEmoji("🗑️")

      .setStyle(ButtonStyle.Danger);
  }
}
