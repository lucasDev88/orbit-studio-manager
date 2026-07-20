import {
  ButtonInteraction,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
} from "discord.js";

export class TicketDeliverInteraction {
  public readonly customId = "ticket_deliver";

  public async execute(interaction: ButtonInteraction): Promise<void> {
    const modal = new ModalBuilder()
      .setCustomId(`ticket_deliver_submit:${interaction.channelId}`)
      .setTitle("Registrar Entrega");

    modal.addComponents(
      new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder()
          .setCustomId("type")
          .setLabel("Tipo (link, file, text, github, drive, figma)")
          .setPlaceholder("link")
          .setStyle(TextInputStyle.Short)
          .setRequired(true)
          .setMaxLength(10),
      ),
      new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder()
          .setCustomId("content")
          .setLabel("Conteúdo / URL / Texto")
          .setPlaceholder("https://...")
          .setStyle(TextInputStyle.Paragraph)
          .setRequired(true)
          .setMaxLength(1000),
      ),
      new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder()
          .setCustomId("note")
          .setLabel("Observação (opcional)")
          .setPlaceholder("Detalhes sobre a entrega...")
          .setStyle(TextInputStyle.Paragraph)
          .setRequired(false)
          .setMaxLength(500),
      ),
    );

    await interaction.showModal(modal);
  }
}