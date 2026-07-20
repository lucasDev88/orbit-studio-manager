import { EmbedBuilder, MessageFlags, ModalSubmitInteraction, TextChannel } from "discord.js";
import { Container } from "../../../app/container/Container";
import { TicketRepository } from "../../../domain/repositories/TicketRepository";
import { OrderRepository } from "../../../domain/repositories/OrderRepository";
import { DeliveryService } from "../../../domain/services/DeliveryService";
import { Logger, LogCategory } from "../../../database/utils/Logger";

export class TicketRevisionSubmitInteraction {
  public async execute(interaction: ModalSubmitInteraction): Promise<void> {
    try {
      const channelId = interaction.customId.split(":")[1];
      const description = interaction.fields.getTextInputValue("description");

      const ticketRepository = Container.resolve(TicketRepository);
      const orderRepository = Container.resolve(OrderRepository);
      const deliveryService = Container.resolve(DeliveryService);

      const ticket = await ticketRepository.findByChannel(channelId);
      if (!ticket) {
        await interaction.reply({ content: "❌ Ticket não encontrado.", flags: MessageFlags.Ephemeral });
        return;
      }

      const order = await orderRepository.findById(ticket.orderId.toString());
      if (!order) {
        await interaction.reply({ content: "❌ Pedido não encontrado.", flags: MessageFlags.Ephemeral });
        return;
      }

      const revision = await deliveryService.requestRevision({
        orderId: order._id.toString(),
        guildId: interaction.guildId!,
        requestedBy: interaction.user.id,
        description,
      });

      const embed = new EmbedBuilder()
        .setColor(0xf59e0b)
        .setTitle(`🔄 Revisão ${revision.number} Solicitada`)
        .setDescription(
          [
            `**Solicitado por:** <@${interaction.user.id}>`,
            "",
            `**Descrição:**\n${description}`,
          ].join("\n"),
        )
        .setFooter({ text: `Pedido: ${order.code}` })
        .setTimestamp();

      if (interaction.channel instanceof TextChannel) {
        await interaction.channel.send({ embeds: [embed] });
      }

      await interaction.reply({
        content: `✅ Revisão ${revision.number} solicitada com sucesso.`,
        flags: MessageFlags.Ephemeral,
      });

      Logger.info(
        `Revisão ${revision.number} solicitada — pedido: ${order.code}`,
        LogCategory.PRODUCTION,
        "TicketRevisionSubmitInteraction",
      );
    } catch (error: any) {
      Logger.error(`Erro ao solicitar revisão: ${error.message}`, LogCategory.PRODUCTION, "TicketRevisionSubmitInteraction");
      if (!interaction.replied) {
        await interaction.reply({ content: `❌ ${error.message}`, flags: MessageFlags.Ephemeral });
      }
    }
  }
}