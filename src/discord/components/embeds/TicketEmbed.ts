import { EmbedBuilder } from "discord.js";
import { ITicket } from "../../../domain/models/Ticket";
import { IOrder, OrderStatus } from "../../../domain/models/Order";
import { IService, PriceType } from "../../../domain/models/Service";
import { IEmbedConfig } from "../../../domain/models/Config";

export class TicketEmbed {
  private config: IEmbedConfig;

  constructor(config: IEmbedConfig = {}) {
    this.config = config;
  }

  public setConfig(config: IEmbedConfig): void {
    this.config = config;
  }

  public build(ticket: ITicket, order: IOrder, service: IService): EmbedBuilder {
    const color = parseInt((this.config.color ?? "#7C3AED").replace("#", ""), 16);
    const footer = this.config.footer ?? "Orbit Studio";
    const footerIcon = this.config.footerIcon ?? undefined;
    const author = this.config.author ?? undefined;
    const authorIcon = this.config.authorIcon ?? undefined;
    const thumbnail = this.config.thumbnail ?? undefined;

    const embed = new EmbedBuilder()
      .setColor(color)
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
      .setFooter({ text: footer, iconURL: footerIcon })
      .setTimestamp();

    if (thumbnail) embed.setThumbnail(thumbnail);

    return embed;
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
