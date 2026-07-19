import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from "discord.js";
import { ClaimTicketButton } from "./ClaimTicketButton";
import { CloseTicketButton } from "./CloseTicketButton";
import { DeleteTicketButton } from "./DeleteTicketButton";

export class TicketButtons {
  public build(): ActionRowBuilder<ButtonBuilder> {
    return new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ClaimTicketButton().build(),
      new CloseTicketButton().build(),
      new ButtonBuilder()
        .setCustomId("ticket_manage")
        .setLabel("Gerenciar")
        .setEmoji("⚙️")
        .setStyle(ButtonStyle.Primary),
      new DeleteTicketButton().build(),
    );
  }
}