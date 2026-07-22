import {
  ButtonInteraction,
  EmbedBuilder,
  MessageFlags,
  TextChannel,
} from "discord.js";
import { Container } from "../../../app/container/Container";
import { PaymentRequestRepository } from "../../../domain/repositories/PaymentRequestRepository";
import { OrderRepository } from "../../../domain/repositories/OrderRepository";
import { TicketRepository } from "../../../domain/repositories/TicketRepository";
import { ServiceRepository } from "../../../domain/repositories/ServiceRepository";
import { ConfigService } from "../../../domain/services/ConfigService";
import { PaymentRepository } from "../../../domain/repositories/PaymentRepository";
import { PaymentApprovalService } from "../../../domain/services/PaymentApprovalService";
import { Logger, LogCategory } from "../../../database/utils/Logger";

export class PaymentApprovalApproveInteraction {
  public readonly prefix = "payment_approve:";

  public async execute(interaction: ButtonInteraction): Promise<void> {
    try {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });

      const paymentRequestId = interaction.customId.split(":")[1];
      if (!paymentRequestId) {
        await interaction.editReply({ content: "❌ ID inválido." });
        return;
      }

      const service = this.buildService();
      service.setClient(interaction.client);
      const pr = await service.approve(paymentRequestId, interaction.user.id);

      const ticketRepository = Container.resolve(TicketRepository);
      const orderRepository = Container.resolve(OrderRepository);

      const ticket = await ticketRepository.findById(pr.ticketId.toString());
      const order = await orderRepository.findById(pr.orderId.toString());

      if (ticket?.channelId) {
        const channel = interaction.guild?.channels.cache.get(
          ticket.channelId,
        ) as TextChannel;
        if (channel) {
          let deliveryText = "";

          try {
            const guild = interaction.guild;
            if (guild) {
              const deliveryMessage = await service.executeDelivery(
                guild,
                pr,
              );
              if (deliveryMessage) {
                deliveryText = `\n\n📦 **Entrega Automática:**\n${deliveryMessage}`;
              }
            }
          } catch (deliveryError) {
            Logger.error(
              `Erro na entrega automática: ${deliveryError}`,
              LogCategory.PAYMENT,
              "PaymentApprovalApproveInteraction",
            );
          }

          const embed = new EmbedBuilder()
            .setColor(0x22c55e)
            .setTitle("✅ Pagamento Aprovado!")
            .setDescription(
              [
                `<@${pr.customerId}>, seu pagamento foi aprovado pela equipe!`,
                "",
                `💰 **Valor:** R$ ${pr.amount.toFixed(2)}`,
                `✅ **Aprovado por:** <@${interaction.user.id}>`,
                deliveryText,
              ].join("\n"),
            )
            .setFooter(
              order?.code
                ? { text: `Pedido: ${order.code}` }
                : null,
            )
            .setTimestamp();

          await channel.send({ embeds: [embed] });
        }
      }

      await interaction.editReply({
        content: "✅ Pagamento aprovado com sucesso!",
      });

      Logger.success(
        `Payment approved via log channel: ${paymentRequestId} by ${interaction.user.id}`,
        LogCategory.PAYMENT,
        "PaymentApprovalApproveInteraction",
      );
    } catch (error: any) {
      Logger.error(
        `Erro ao aprovar pagamento: ${error.message}`,
        LogCategory.PAYMENT,
        "PaymentApprovalApproveInteraction",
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
