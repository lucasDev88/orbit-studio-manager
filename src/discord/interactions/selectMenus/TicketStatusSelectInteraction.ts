import { StringSelectMenuInteraction, MessageFlags, TextChannel } from "discord.js";
import { Container } from "../../../app/container/Container";
import { TicketRepository } from "../../../domain/repositories/TicketRepository";
import { OrderService } from "../../../domain/services/OrderService";
import { OrderStatus } from "../../../domain/models/Order";
import { Logger, LogCategory } from "../../../database/utils/Logger";

export class TicketStatusSelectInteraction {
  public readonly customId = "ticket_status_select";

  public async execute(interaction: StringSelectMenuInteraction): Promise<void> {
    try {
      const newStatus = interaction.values[0] as OrderStatus;

      const ticketRepository = Container.resolve(TicketRepository);
      const orderService = Container.resolve(OrderService);

      const ticket = await ticketRepository.findByChannel(interaction.channelId);
      if (!ticket) {
        await interaction.reply({ content: "❌ Ticket não encontrado.", flags: MessageFlags.Ephemeral });
        return;
      }

      // ✅ Passa o userId para o histórico
      await orderService.updateStatus(
        ticket.orderId.toString(),
        newStatus,
        interaction.user.id,
      );

      const statusLabels: Record<OrderStatus, string> = {
        [OrderStatus.WAITING_QUOTE]: "⏳ Aguardando Orçamento",
        [OrderStatus.WAITING_PAYMENT]: "💳 Aguardando Pagamento",
        [OrderStatus.PAYMENT_CONFIRMED]: "✅ Pagamento Confirmado",
        [OrderStatus.IN_PROGRESS]: "⚙️ Em Produção",
        [OrderStatus.IN_REVIEW]: "🔍 Em Revisão",
        [OrderStatus.WAITING_APPROVAL]: "👀 Aguardando Aprovação",
        [OrderStatus.COMPLETED]: "🎉 Concluído",
        [OrderStatus.CANCELLED]: "❌ Cancelado",
        [OrderStatus.ARCHIVED]: "📦 Arquivado",
      };

      await interaction.reply({
        content: `✅ Status atualizado para **${statusLabels[newStatus]}**.`,
        flags: MessageFlags.Ephemeral,
      });

      if (interaction.channel instanceof TextChannel) {
        await interaction.channel.send({
          content: `📋 Status do pedido atualizado: **${statusLabels[newStatus]}** por <@${interaction.user.id}>`,
        });
      }

      Logger.info(
        `Status atualizado: ${newStatus} — pedido: ${ticket.orderId} por ${interaction.user.id}`,
        LogCategory.PURCHASE,
        "TicketStatusSelectInteraction",
      );
    } catch (error: any) {
      Logger.error(`Erro ao atualizar status: ${error.message}`, LogCategory.PURCHASE, "TicketStatusSelectInteraction");
      if (!interaction.replied) {
        await interaction.reply({ content: "❌ Erro ao atualizar status.", flags: MessageFlags.Ephemeral });
      }
    }
  }
}