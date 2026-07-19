import { ButtonInteraction, EmbedBuilder, MessageFlags, TextChannel } from "discord.js";
import { Container } from "../../../app/container/Container";
import { TicketRepository } from "../../../domain/repositories/TicketRepository";
import { OrderRepository } from "../../../domain/repositories/OrderRepository";
import { PaymentService } from "../../../domain/services/PaymentService";
import { Logger, LogCategory } from "../../../database/utils/Logger";

export class TicketRequestPaymentInteraction {
  public readonly customId = "ticket_request_payment";

  public async execute(interaction: ButtonInteraction): Promise<void> {
    try {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });

      const ticketRepository = Container.resolve(TicketRepository);
      const orderRepository = Container.resolve(OrderRepository);
      const paymentService = Container.resolve(PaymentService);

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

      if (!order.price) {
        await interaction.editReply({
          content: "❌ O pedido não tem valor definido. Use **Definir Preço** primeiro.",
        });
        return;
      }

      const { payment, instructions } = await paymentService.createPixManual({
        orderId: order._id.toString(),
        guildId: interaction.guildId!,
        customerId: order.customerId,
        amount: order.price,
      });

      // Envia instruções no canal do ticket
      const embed = new EmbedBuilder()
        .setColor(0x8b5cf6)
        .setTitle("💳 Instruções de Pagamento")
        .setDescription(
          [
            `<@${order.customerId}>, seu pedido está pronto para pagamento!`,
            "",
            instructions,
            "",
            "Após realizar o pagamento, **envie o comprovante neste canal**.",
            "A equipe irá confirmar e dar continuidade ao projeto.",
          ].join("\n"),
        )
        .setFooter({ text: `Pedido: ${order.code}` })
        .setTimestamp();

      
      if (interaction.channel instanceof TextChannel) {
        await interaction.channel.send({ embeds: [embed] });
      }
      
      await interaction.editReply({ content: "✅ Instruções de pagamento enviadas no canal." });

      Logger.info(
        `Pagamento solicitado: pedido ${order.code}`,
        LogCategory.PAYMENT,
        "TicketRequestPaymentInteraction",
      );
    } catch (error: any) {
      Logger.error(`Erro ao solicitar pagamento: ${error.message}`, LogCategory.PAYMENT, "TicketRequestPaymentInteraction");
      await interaction.editReply({ content: `❌ ${error.message}` });
    }
  }
}