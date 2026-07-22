import {
  ButtonInteraction,
  EmbedBuilder,
  MessageFlags,
  TextChannel,
} from "discord.js";
import { Container } from "../../../app/container/Container";
import { PaymentRequestRepository } from "../../../domain/repositories/PaymentRequestRepository";
import { PaymentRepository } from "../../../domain/repositories/PaymentRepository";
import { OrderRepository } from "../../../domain/repositories/OrderRepository";
import { TicketRepository } from "../../../domain/repositories/TicketRepository";
import { ServiceRepository } from "../../../domain/repositories/ServiceRepository";
import { ConfigService } from "../../../domain/services/ConfigService";
import { PaymentApprovalService } from "../../../domain/services/PaymentApprovalService";
import { Logger, LogCategory } from "../../../database/utils/Logger";

export class PaymentApprovalConfirmReceiptInteraction {
  public readonly customId = "payment_confirm_receipt";

  public async execute(interaction: ButtonInteraction): Promise<void> {
    try {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });

      const ticketRepository = Container.resolve(TicketRepository);
      const orderRepository = Container.resolve(OrderRepository);
      const paymentRequestRepository = Container.resolve(
        PaymentRequestRepository,
      );

      const ticket = await ticketRepository.findByChannel(
        interaction.channelId,
      );
      if (!ticket) {
        await interaction.editReply({ content: "❌ Ticket não encontrado." });
        return;
      }

      const pr = await paymentRequestRepository.findByOrder(
        ticket.orderId.toString(),
      );
      if (!pr) {
        await interaction.editReply({
          content: "❌ Nenhuma solicitação de pagamento encontrada para este pedido.",
        });
        return;
      }

      if (pr.status !== "approved") {
        await interaction.editReply({
          content: "❌ O pagamento ainda não foi aprovado.",
        });
        return;
      }

      const service = this.buildService();
      service.setClient(interaction.client);
      await service.confirmReceipt(pr._id.toString());

      const order = await orderRepository.findById(ticket.orderId.toString());
      const embed = new EmbedBuilder()
        .setColor(0x8b5cf6)
        .setTitle("📦 Recebimento Confirmado!")
        .setDescription(
          [
            `<@${interaction.user.id}> confirmou o recebimento!`,
            "",
            "✅ Pedido concluído com sucesso.",
            "Agradecemos pela preferência!",
          ].join("\n"),
        )
        .setFooter(
          order?.code
            ? { text: `Pedido: ${order.code}` }
            : null,
        )
        .setTimestamp();

      if (interaction.channel instanceof TextChannel) {
        await interaction.channel.send({ embeds: [embed] });
      }

      await interaction.editReply({
        content: "✅ Recebimento confirmado! Pedido concluído.",
      });

      Logger.success(
        `Receipt confirmed for payment request: ${pr._id} — order: ${ticket.orderId}`,
        LogCategory.PAYMENT,
        "PaymentApprovalConfirmReceiptInteraction",
      );
    } catch (error: any) {
      Logger.error(
        `Erro ao confirmar recebimento: ${error.message}`,
        LogCategory.PAYMENT,
        "PaymentApprovalConfirmReceiptInteraction",
      );
      await interaction.editReply({ content: `❌ ${error.message}` });
    }
  }

  private buildService(): PaymentApprovalService {
    return new PaymentApprovalService(
      Container.resolve(PaymentRequestRepository),
      Container.resolve(PaymentRepository),
      Container.resolve(OrderRepository),
      Container.resolve(TicketRepository),
      Container.resolve(ServiceRepository),
      Container.resolve(ConfigService),
    );
  }
}
