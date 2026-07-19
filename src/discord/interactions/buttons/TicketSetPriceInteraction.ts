import {
  ButtonInteraction,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
} from "discord.js";

export class TicketSetPriceInteraction {
  public readonly customId = "ticket_set_price";

  public async execute(interaction: ButtonInteraction): Promise<void> {
    const modal = new ModalBuilder()
      .setCustomId(`ticket_price_submit:${interaction.channelId}`)
      .setTitle("Definir Preço do Pedido");

    const input = new TextInputBuilder()
      .setCustomId("price")
      .setLabel("Valor (R$)")
      .setPlaceholder("Ex: 350.00")
      .setStyle(TextInputStyle.Short)
      .setRequired(true)
      .setMaxLength(10);

    modal.addComponents(new ActionRowBuilder<TextInputBuilder>().addComponents(input));
    await interaction.showModal(modal);
  }
}