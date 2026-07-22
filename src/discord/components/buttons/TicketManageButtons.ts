import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
} from "discord.js";
import { OrderStatus } from "../../../domain/models/Order";

export class TicketManageButtons {
  public buildActions(): ActionRowBuilder<ButtonBuilder> {
    return new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId("ticket_reopen")
        .setLabel("Reabrir")
        .setEmoji("🔓")
        .setStyle(ButtonStyle.Success),
      new ButtonBuilder()
        .setCustomId("ticket_transcript")
        .setLabel("Transcript")
        .setEmoji("📄")
        .setStyle(ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId("ticket_set_price")
        .setLabel("Definir Preço")
        .setEmoji("💰")
        .setStyle(ButtonStyle.Primary),
      new ButtonBuilder()
        .setCustomId("ticket_archive")
        .setLabel("Arquivar")
        .setEmoji("📦")
        .setStyle(ButtonStyle.Secondary),
    );
  }

  public buildPaymentActions(): ActionRowBuilder<ButtonBuilder> {
    return new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId("ticket_request_payment")
        .setLabel("Solicitar Pagamento")
        .setEmoji("💳")
        .setStyle(ButtonStyle.Primary),
      new ButtonBuilder()
        .setCustomId("ticket_confirm_payment")
        .setLabel("Confirmar Pagamento")
        .setEmoji("✅")
        .setStyle(ButtonStyle.Success),
      new ButtonBuilder()
        .setCustomId("payment_submit_approval")
        .setLabel("Submeter Aprovação")
        .setEmoji("📋")
        .setStyle(ButtonStyle.Secondary),
    );
  }

  public buildDeliveryActions(): ActionRowBuilder<ButtonBuilder> {
    return new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId("ticket_deliver")
        .setLabel("Entregar")
        .setEmoji("📦")
        .setStyle(ButtonStyle.Success),
      new ButtonBuilder()
        .setCustomId("ticket_request_revision")
        .setLabel("Solicitar Revisão")
        .setEmoji("🔄")
        .setStyle(ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId("ticket_approve_delivery")
        .setLabel("Aprovar Entrega")
        .setEmoji("🎉")
        .setStyle(ButtonStyle.Success),
    );
  }

  public buildStatusSelect(): ActionRowBuilder<StringSelectMenuBuilder> {
    return new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId("ticket_status_select")
        .setPlaceholder("Alterar status do pedido")
        .addOptions([
          { label: "Aguardando Orçamento", value: OrderStatus.WAITING_QUOTE, emoji: "⏳" },
          { label: "Aguardando Pagamento", value: OrderStatus.WAITING_PAYMENT, emoji: "💳" },
          { label: "Pagamento Confirmado", value: OrderStatus.PAYMENT_CONFIRMED, emoji: "✅" },
          { label: "Em Produção", value: OrderStatus.IN_PROGRESS, emoji: "⚙️" },
          { label: "Em Revisão", value: OrderStatus.IN_REVIEW, emoji: "🔍" },
          { label: "Aguardando Aprovação", value: OrderStatus.WAITING_APPROVAL, emoji: "👀" },
          { label: "Concluído", value: OrderStatus.COMPLETED, emoji: "🎉" },
          { label: "Cancelado", value: OrderStatus.CANCELLED, emoji: "❌" },
        ]),
    );
  }
}