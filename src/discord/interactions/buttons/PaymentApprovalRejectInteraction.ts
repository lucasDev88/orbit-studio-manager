import {
  ButtonInteraction,
  EmbedBuilder,
  MessageFlags,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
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

export class PaymentApprovalRejectInteraction {
  public readonly prefix = "payment_reject:";

  public async execute(interaction: ButtonInteraction): Promise<void> {
    const paymentRequestId = interaction.customId.split(":")[1];
    if (!paymentRequestId) {
      await interaction.reply({
        content: "❌ ID inválido.",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const modal = new ModalBuilder()
      .setCustomId(`payment_reject_submit:${paymentRequestId}`)
      .setTitle("Rejeitar Pagamento");

    const reasonInput = new TextInputBuilder()
      .setCustomId("reason")
      .setLabel("Motivo da rejeição")
      .setStyle(TextInputStyle.Paragraph)
      .setPlaceholder("Explique o motivo da rejeição...")
      .setRequired(true)
      .setMaxLength(1000);

    modal.addComponents(
      new ActionRowBuilder<TextInputBuilder>().addComponents(reasonInput),
    );

    await interaction.showModal(modal);
  }
}

export class PaymentApprovalRejectSubmitInteraction {
  public readonly prefix = "payment_reject_submit:";

  public async execute(interaction: any): Promise<void> {
    try {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });

      const paymentRequestId = interaction.customId.split(":")[1];
      const reason = interaction.fields.getTextInputValue("reason");

      if (!paymentRequestId || !reason) {
        await interaction.editReply({ content: "❌ Dados inválidos." });
        return;
      }

      const service = this.buildService();
      service.setClient(interaction.client);
      const pr = await service.reject(
        paymentRequestId,
        interaction.user.id,
        reason,
      );

      const ticketRepository = Container.resolve(TicketRepository);
      const orderRepository = Container.resolve(OrderRepository);

      const ticket = await ticketRepository.findById(pr.ticketId.toString());
      const order = await orderRepository.findById(pr.orderId.toString());

      if (ticket?.channelId) {
        const channel = interaction.guild?.channels.cache.get(
          ticket.channelId,
        ) as TextChannel;
        if (channel) {
          const embed = new EmbedBuilder()
            .setColor(0xef4444)
            .setTitle("❌ Pagamento Rejeitado")
            .setDescription(
              [
                `<@${pr.customerId}>, seu pagamento foi rejeitado.`,
                "",
                `💰 **Valor:** R$ ${pr.amount.toFixed(2)}`,
                `❌ **Rejeitado por:** <@${interaction.user.id}>`,
                `📝 **Motivo:** ${reason}`,
                "",
                "Por favor, entre em contato com a equipe para mais informações.",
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
        content: "✅ Pagamento rejeitado com sucesso.",
      });

      Logger.info(
        `Payment rejected: ${paymentRequestId} by ${interaction.user.id}`,
        LogCategory.PAYMENT,
        "PaymentApprovalRejectSubmitInteraction",
      );
    } catch (error: any) {
      Logger.error(
        `Erro ao rejeitar pagamento: ${error.message}`,
        LogCategory.PAYMENT,
        "PaymentApprovalRejectSubmitInteraction",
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
