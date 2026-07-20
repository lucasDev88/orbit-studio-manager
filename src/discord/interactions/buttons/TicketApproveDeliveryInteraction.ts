import { ButtonInteraction, EmbedBuilder, MessageFlags, TextChannel } from "discord.js";
import { Container } from "../../../app/container/Container";
import { TicketRepository } from "../../../domain/repositories/TicketRepository";
import { OrderRepository } from "../../../domain/repositories/OrderRepository";
import { DeliveryService } from "../../../domain/services/DeliveryService";
import { Logger, LogCategory } from "../../../database/utils/Logger";

export class TicketApproveDeliveryInteraction {
  public readonly customId = "ticket_approve_delivery";

  public async execute(interaction: ButtonInteraction): Promise<void> {
    try {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });

      const ticketRepository = Container.resolve(TicketRepository);
      const orderRepository = Container.resolve(OrderRepository);
      const deliveryService = Container.resolve(DeliveryService);

      const ticket = await ticketRepository.findByChannel(interaction.channelId);
      if (!ticket) {
        await interaction.editReply({ content: "❌ Ticket não encontrado." });
        return;
      }

      const order = await orderRepository.findById(ticket.orderId.toString());
      if (!order) {
        await interaction.editReply({ content: "❌ Pedido não encontrado." });
        return;
      }

      await deliveryService.approveDelivery(order._id.toString(), interaction.user.id);

      const embed = new EmbedBuilder()
        .setColor(0x22c55e)
        .setTitle("🎉 Entrega Aprovada!")
        .setDescription(
          [
            `<@${order.customerId}> aprovou a entrega do pedido \`${order.code}\`.`,
            "",
            "Obrigado por confiar na **Orbit Studio**!",
            "Esperamos trabalhar com você novamente em breve. 🚀",
          ].join("\n"),
        )
        .setTimestamp();

      if (interaction.channel instanceof TextChannel) {
        await interaction.channel.send({ embeds: [embed] });
      }

      await interaction.editReply({ content: "🎉 Entrega aprovada! Pedido concluído." });

      Logger.success(
        `Entrega aprovada — pedido: ${order.code} por ${interaction.user.id}`,
        LogCategory.PRODUCTION,
        "TicketApproveDeliveryInteraction",
      );
    } catch (error: any) {
      Logger.error(`Erro ao aprovar entrega: ${error.message}`, LogCategory.PRODUCTION, "TicketApproveDeliveryInteraction");
      await interaction.editReply({ content: `❌ ${error.message}` });
    }
  }
}