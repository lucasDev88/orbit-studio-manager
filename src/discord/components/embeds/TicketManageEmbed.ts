import { EmbedBuilder } from "discord.js";
import { ITicket, TicketStatus } from "../../../domain/models/Ticket";
import { IOrder, OrderStatus } from "../../../domain/models/Order";
import { IEmbedConfig } from "../../../domain/models/Config";

export class TicketManageEmbed {
  private config: IEmbedConfig;

  private readonly ticketStatusMap: Record<TicketStatus, string> = {
    [TicketStatus.OPEN]: "🟢 Aberto",
    [TicketStatus.CLAIMED]: "🔵 Assumido",
    [TicketStatus.CLOSED]: "🔒 Fechado",
    [TicketStatus.DELETED]: "🗑️ Deletado",
    [TicketStatus.ARCHIVED]: "📦 Arquivado",
  };

  constructor(config: IEmbedConfig = {}) {
    this.config = config;
  }

  public setConfig(config: IEmbedConfig): void {
    this.config = config;
  }

  public build(ticket: ITicket, order: IOrder): EmbedBuilder {
    const color = parseInt((this.config.color ?? "#7C3AED").replace("#", ""), 16);
    const footer = this.config.footer ?? "Orbit Studio";
    const footerIcon = this.config.footerIcon ?? undefined;

    const statusMap: Record<OrderStatus, string> = {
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

    return new EmbedBuilder()
      .setColor(color)
      .setTitle("⚙️ Gerenciar Pedido")
      .addFields(
        { name: "📦 Pedido", value: `\`${order.code}\``, inline: true },
        { name: "📋 Status", value: statusMap[order.status] ?? order.status, inline: true },
        {
          name: "💰 Valor",
          value: order.price != null ? `R$ ${order.price.toFixed(2)}` : "Não definido",
          inline: true,
        },
        {
          name: "🎫 Ticket",
          value: this.ticketStatusMap[ticket.status as TicketStatus] ?? ticket.status,
          inline: true,
        },
        {
          name: "🙋 Responsável",
          value: ticket.claimedBy ? `<@${ticket.claimedBy}>` : "Não assumido",
          inline: true,
        },
      )
      .setFooter({ text: footer, iconURL: footerIcon })
      .setTimestamp();
  }
}
