import {
  ButtonInteraction,
  EmbedBuilder,
  MessageFlags,
  TextChannel,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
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

export class PaymentApprovalSubmitInteraction {
  public readonly customId = "payment_submit_approval";

  public async execute(interaction: ButtonInteraction): Promise<void> {
    try {
      const ticketRepository = Container.resolve(TicketRepository);
      const orderRepository = Container.resolve(OrderRepository);
      const configService = Container.resolve(ConfigService);

      const ticket = await ticketRepository.findByChannel(
        interaction.channelId,
      );
      if (!ticket) {
        await interaction.reply({
          content: "❌ Ticket não encontrado.",
          flags: MessageFlags.Ephemeral,
        });
        return;
      }

      const order = await orderRepository.findById(ticket.orderId.toString());
      if (!order) {
        await interaction.reply({
          content: "❌ Pedido não encontrado.",
          flags: MessageFlags.Ephemeral,
        });
        return;
      }

      if (!order.price) {
        await interaction.reply({
          content:
            "❌ O pedido não tem valor definido. Defina um preço primeiro.",
          flags: MessageFlags.Ephemeral,
        });
        return;
      }

      const config = await configService.getConfig(interaction.guildId!);
      const logChannelId = config.payments?.paymentLogChannelId;
      const approvalEnabled = config.payments?.approvalEnabled;

      if (!logChannelId || !approvalEnabled) {
        await interaction.reply({
          content:
            "❌ O sistema de aprovação não está configurado. Configure o canal de aprovação e ative o sistema nas Configurações > Aprovação de Pagamentos.",
          flags: MessageFlags.Ephemeral,
        });
        return;
      }

      const paymentRequestRepo = Container.resolve(PaymentRequestRepository);
      const existing = await paymentRequestRepo.findByOrder(
        ticket.orderId.toString(),
      );
      if (
        existing &&
        (existing.status === "pending" || existing.status === "waiting_customer")
      ) {
        await interaction.reply({
          content:
            "❌ Já existe uma solicitação de pagamento pendente para este pedido.",
          flags: MessageFlags.Ephemeral,
        });
        return;
      }

      const modal = new ModalBuilder()
        .setCustomId(`payment_submit_approval_modal:${ticket.channelId}`)
        .setTitle("Submeter para Aprovação");

      const notesInput = new TextInputBuilder()
        .setCustomId("notes")
        .setLabel("Observações (opcional)")
        .setStyle(TextInputStyle.Paragraph)
        .setPlaceholder("Informações adicionais sobre o pagamento...")
        .setRequired(false)
        .setMaxLength(500);

      const receiptInput = new TextInputBuilder()
        .setCustomId("receiptUrl")
        .setLabel("URL do comprovante (opcional)")
        .setStyle(TextInputStyle.Short)
        .setPlaceholder("Link para o comprovante de pagamento...")
        .setRequired(false)
        .setMaxLength(500);

      modal.addComponents(
        new ActionRowBuilder<TextInputBuilder>().addComponents(notesInput),
        new ActionRowBuilder<TextInputBuilder>().addComponents(receiptInput),
      );

      await interaction.showModal(modal);
    } catch (error: any) {
      Logger.error(
        `Erro ao abrir modal: ${error.message}`,
        LogCategory.PAYMENT,
        "PaymentApprovalSubmitInteraction",
      );
      if (!interaction.replied) {
        await interaction.reply({
          content: `❌ ${error.message}`,
          flags: MessageFlags.Ephemeral,
        });
      }
    }
  }
}

export class PaymentApprovalSubmitModalInteraction {
  public readonly prefix = "payment_submit_approval_modal:";

  public async execute(interaction: any): Promise<void> {
    try {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });

      const channelId = interaction.customId.split(":")[1];
      const notes = interaction.fields.getTextInputValue("notes") || undefined;
      const receiptUrl =
        interaction.fields.getTextInputValue("receiptUrl") || undefined;

      const ticketRepository = Container.resolve(TicketRepository);
      const orderRepository = Container.resolve(OrderRepository);
      const paymentRepository = Container.resolve(PaymentRepository);

      const ticket = await ticketRepository.findByChannel(channelId);
      if (!ticket) {
        await interaction.editReply({ content: "❌ Ticket não encontrado." });
        return;
      }

      const order = await orderRepository.findById(ticket.orderId.toString());
      if (!order) {
        await interaction.editReply({ content: "❌ Pedido não encontrado." });
        return;
      }

      const payment = await paymentRepository.findByOrder(
        ticket.orderId.toString(),
      );

      const service = new PaymentApprovalService(
        Container.resolve(PaymentRequestRepository),
        Container.resolve(PaymentRepository),
        Container.resolve(OrderRepository),
        Container.resolve(TicketRepository),
        Container.resolve(ServiceRepository),
        Container.resolve(ConfigService),
      );
      service.setClient(interaction.client);

      const pr = await service.submitForApproval({
        guildId: interaction.guildId,
        ticketId: ticket._id.toString(),
        orderId: ticket.orderId.toString(),
        customerId: ticket.ownerId,
        requestedBy: interaction.user.id,
        amount: order.price!,
        notes,
        receiptAttachmentUrl: receiptUrl,
        paymentId: payment?._id?.toString(),
      });

      if (interaction.guild) {
        const result = await service.sendToLogChannel(
          interaction.guild,
          pr,
        );
        if (result) {
          Logger.info(
            `Payment request sent to log channel: ${result.channelId} — message: ${result.messageId}`,
            LogCategory.PAYMENT,
            "PaymentApprovalSubmitModalInteraction",
          );
        }
      }

      const ticketChannel = interaction.guild?.channels.cache.get(
        channelId,
      ) as TextChannel;
      if (ticketChannel) {
        const embed = new EmbedBuilder()
          .setColor(0xf59e0b)
          .setTitle("📋 Pagamento Submetido para Aprovação")
          .setDescription(
            [
              `💰 **Valor:** R$ ${order.price!.toFixed(2)}`,
              `👤 **Solicitado por:** <@${interaction.user.id}>`,
              notes ? `📝 **Observações:** ${notes}` : "",
              "",
              "A equipe irá analisar e responder em breve.",
            ].join("\n"),
          )
          .setFooter(
            order?.code
              ? { text: `Pedido: ${order.code}` }
              : null,
          )
          .setTimestamp();

        await ticketChannel.send({ embeds: [embed] });
      }

      await interaction.editReply({
        content: "✅ Solicitação de pagamento submetida para aprovação!",
      });

      Logger.info(
        `Payment approval submitted: order ${order.code} by ${interaction.user.id}`,
        LogCategory.PAYMENT,
        "PaymentApprovalSubmitModalInteraction",
      );
    } catch (error: any) {
      Logger.error(
        `Erro ao submeter para aprovação: ${error.message}`,
        LogCategory.PAYMENT,
        "PaymentApprovalSubmitModalInteraction",
      );
      await interaction.editReply({ content: `❌ ${error.message}` });
    }
  }
}
