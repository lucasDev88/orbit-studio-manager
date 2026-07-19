import {
  ButtonInteraction,
  EmbedBuilder,
  MessageFlags,
  TextChannel,
} from "discord.js";
import { Container } from "../../../app/container/Container";
import { TicketRepository } from "../../../domain/repositories/TicketRepository";
import { OrderRepository } from "../../../domain/repositories/OrderRepository";
import { PaymentService } from "../../../domain/services/PaymentService";
import { Logger, LogCategory } from "../../../database/utils/Logger";

export class TicketConfirmPaymentInteraction {
  public readonly customId = "ticket_confirm_payment";

  public async execute(interaction: ButtonInteraction): Promise<void> {
    try {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });

      const ticketRepository = Container.resolve(TicketRepository);
      const orderRepository = Container.resolve(OrderRepository);
      const paymentService = Container.resolve(PaymentService);

      const ticket = await ticketRepository.findByChannel(
        interaction.channelId,
      );
      if (!ticket) {
        await interaction.editReply({ content: "❌ Ticket não encontrado." });
        return;
      }

      const order = await orderRepository.findById(ticket.orderId.toString());
      if (!order) {
        await interaction.editReply({ content: "❌ Pedido não encontrado." });
        return;
      }

      await paymentService.confirm(order._id.toString(), interaction.user.id);

      // Notifica no canal
      const embed = new EmbedBuilder()
        .setColor(0x22c55e)
        .setTitle("✅ Pagamento Confirmado!")
        .setDescription(
          [
            `<@${order.customerId}>, seu pagamento foi confirmado!`,
            "",
            `💰 **Valor:** R$ ${order.price?.toFixed(2) ?? "—"}`,
            `✅ **Confirmado por:** <@${interaction.user.id}>`,
            "",
            "O projeto será iniciado em breve.",
          ].join("\n"),
        )
        .setFooter({ text: `Pedido: ${order.code}` })
        .setTimestamp();

      if (interaction.channel instanceof TextChannel) {
        await interaction.channel.send({ embeds: [embed] });
      }

      await interaction.editReply({
        content: "✅ Pagamento confirmado com sucesso.",
      });

      Logger.success(
        `Pagamento confirmado: pedido ${order.code} por ${interaction.user.id}`,
        LogCategory.PAYMENT,
        "TicketConfirmPaymentInteraction",
      );
    } catch (error: any) {
      Logger.error(
        `Erro ao confirmar pagamento: ${error.message}`,
        LogCategory.PAYMENT,
        "TicketConfirmPaymentInteraction",
      );
      await interaction.editReply({ content: `❌ ${error.message}` });
    }
  }
}
