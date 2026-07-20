import {
  ButtonInteraction,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
} from "discord.js";

export class TicketRequestRevisionInteraction {
  public readonly customId = "ticket_request_revision";

  public async execute(interaction: ButtonInteraction): Promise<void> {
    const modal = new ModalBuilder()
      .setCustomId(`ticket_revision_submit:${interaction.channelId}`)
      .setTitle("Solicitar Revisão");

    modal.addComponents(
      new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder()
          .setCustomId("description")
          .setLabel("O que precisa ser ajustado?")
          .setPlaceholder("Descreva os ajustes necessários...")
          .setStyle(TextInputStyle.Paragraph)
          .setRequired(true)
          .setMaxLength(1000),
      ),
    );

    await interaction.showModal(modal);
  }
}