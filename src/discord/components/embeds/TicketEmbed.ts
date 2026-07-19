import { EmbedBuilder } from "discord.js";
import { ITicket } from "../../../domain/models/Ticket";
import { IOrder, OrderStatus } from "../../../domain/models/Order";
import { IService, PriceType } from "../../../domain/models/Service";

export class TicketEmbed {
  public build(ticket: ITicket, order: IOrder, service: IService): EmbedBuilder {
    return new EmbedBuilder()
      .setColor("#7C3AED")
      .setTitle(`🎫 Ticket • ${order.code}`)
      .setDescription(
        "Obrigado por comprar na **Orbit Studio**.\n\n" +
        "Um membro da equipe irá atendê-lo em breve.",
      )
      .addFields(
        {
          name: "👤 Cliente",
          value: `<@${ticket.ownerId}>`,
          inline: true,
        },
        {
          name: "🛒 Serviço",
          value: service.name,
          inline: true,
        },
        {
          name: "💰 Valor",
          value: this.formatPrice(order, service),
          inline: true,
        },
        {
          name: "📋 Status",
          value: this.formatStatus(order.status),
          inline: true,
        },
      )
      .setFooter({ text: "Orbit Studio" })
      .setTimestamp();
  }

  private formatPrice(order: IOrder, service: IService): string {
    if (order.price != null) return `R$ ${order.price.toFixed(2)}`;

    if (service.priceType === PriceType.FIXED && service.fixedPrice != null) {
      return `R$ ${service.fixedPrice.toFixed(2)}`;
    }

    if (service.priceType === PriceType.RANGE && service.minPrice != null && service.maxPrice != null) {
      return `R$ ${service.minPrice.toFixed(2)} – R$ ${service.maxPrice.toFixed(2)}`;
    }

    return "💬 Sob orçamento";
  }

  private formatStatus(status: OrderStatus): string {
    const map: Record<OrderStatus, string> = {
      [OrderStatus.WAITING_QUOTE]: "⏳ Aguardando orçamento",
      [OrderStatus.WAITING_PAYMENT]: "💳 Aguardando pagamento",
      [OrderStatus.PAYMENT_CONFIRMED]: "✅ Pagamento confirmado",
      [OrderStatus.IN_PROGRESS]: "⚙️ Em produção",
      [OrderStatus.IN_REVIEW]: "🔍 Em revisão",
      [OrderStatus.WAITING_APPROVAL]: "👀 Aguardando aprovação",
      [OrderStatus.COMPLETED]: "🎉 Concluído",
      [OrderStatus.CANCELLED]: "❌ Cancelado",
      [OrderStatus.ARCHIVED]: "📦 Arquivado",
    };

    return map[status] ?? status;
  }
}