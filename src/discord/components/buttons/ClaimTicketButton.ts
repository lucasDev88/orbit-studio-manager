import { ButtonBuilder, ButtonStyle } from "discord.js";

export class ClaimTicketButton {
  public build(): ButtonBuilder {
    return new ButtonBuilder()

      .setCustomId("ticket_claim")

      .setLabel("Assumir")

      .setEmoji("🙋")

      .setStyle(ButtonStyle.Success);
  }
}
