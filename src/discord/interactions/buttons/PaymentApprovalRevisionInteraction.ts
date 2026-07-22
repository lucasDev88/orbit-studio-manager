import {
  ButtonInteraction,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  MessageFlags,
  EmbedBuilder,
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

export class PaymentApprovalRevisionInteraction {
  public readonly prefix = "payment_revision:";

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
      .setCustomId(`payment_revision_submit:${paymentRequestId}`)
      .setTitle("Solicitar Revisão");

    const reasonInput = new TextInputBuilder()
      .setCustomId("reason")
      .setLabel("O que precisa ser ajustado?")
      .setStyle(TextInputStyle.Paragraph)
      .setPlaceholder("Explique o que está faltando ou precisa ser corrigido...")
      .setRequired(true)
      .setMaxLength(1000);

    modal.addComponents(
      new ActionRowBuilder<TextInputBuilder>().addComponents(reasonInput),
    );

    await interaction.showModal(modal);
  }
}

export class PaymentApprovalRevisionSubmitInteraction {
  public readonly prefix = "payment_revision_submit:";

  public async execute(interaction: any): Promise<void> {
    try {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });

      const paymentRequestId = interaction.customId.split(":")[1];
      const reason = interaction.fields.getTextInputValue("reason");

      if (!paymentRequestId || !reason) {
        await interaction.editReply({ content: "❌ Dados inválidos." });
        return;
      }

      const service = new PaymentApprovalService(
        Container.resolve(PaymentRequestRepository),
        Container.resolve(PaymentRepository),
        Container.resolve(OrderRepository),
        Container.resolve(TicketRepository),
        Container.resolve(ServiceRepository),
        Container.resolve(ConfigService),
      );
      service.setClient(interaction.client);

      const pr = await service.requestRevision(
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
        ) as any;
        if (channel?.send) {
          const embed = new EmbedBuilder()
            .setColor(0x3b82f6)
            .setTitle("📝 Revisão Solicitada")
            .setDescription(
              [
                `<@${pr.customerId}], sua solicitação de pagamento precisa de ajustes.`,
                "",
                `📝 **Motivo:** ${reason}`,
                "",
                "Por favor, envie as informações solicitadas neste canal.",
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
        content: "✅ Revisão solicitada com sucesso.",
      });
    } catch (error: any) {
      Logger.error(
        `Erro ao solicitar revisão: ${error.message}`,
        LogCategory.PAYMENT,
        "PaymentApprovalRevisionSubmitInteraction",
      );
      await interaction.editReply({ content: `❌ ${error.message}` });
    }
  }
}
