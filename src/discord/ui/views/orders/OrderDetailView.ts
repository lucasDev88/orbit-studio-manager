import {
  ButtonStyle,
  MessageComponentInteraction,
  TextChannel,
} from "discord.js";
import { BaseView, ViewRenderResult } from "../../../../app/ui/BaseView";
import { ViewState } from "../../../../app/ui/StateManager";
import { Router } from "../../../../app/ui/Router";
import { OrderService } from "../../../../domain/services/OrderService";
import { OrderStatus } from "../../../../domain/models/Order";

export class OrderDetailView extends BaseView {
  public readonly name = "order_detail";

  private readonly statusLabels: Record<OrderStatus, string> = {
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

  constructor(
    factory: any,
    private readonly router: Router,
    private readonly orderService: OrderService,
  ) {
    super(factory);
  }

  public async onEnter(state: ViewState): Promise<ViewState> {
    const order = await this.orderService.findById(state.data.viewingOrderId);
    return { ...state, data: { ...state.data, viewingOrder: order } };
  }

  public render(state: ViewState): ViewRenderResult {
    const { viewingOrder: order } = state.data;
    const sid = state.data.sessionId;

    if (!order) {
      return {
        embeds: [this.factory.embed({ title: "❌ Pedido não encontrado." })],
        components: [],
      };
    }

    const briefingText =
      order.briefing?.length > 0
        ? order.briefing
            .map((b: any) => `**${b.question}**\n${b.answer || "—"}`)
            .join("\n\n")
        : "Nenhuma resposta registrada.";

    const historyText =
      order.history?.length > 0
        ? order.history
            .slice(-5)
            .reverse()
            .map((h: any) => {
              const date = new Date(h.changedAt).toLocaleString("pt-BR");
              const by =
                h.changedBy === "system" ? "Sistema" : `<@${h.changedBy}>`;
              const label =
                this.statusLabels[h.status as OrderStatus] ?? h.status;
              return `• ${label} — ${by} — ${date}`;
            })
            .join("\n")
        : "Sem histórico.";

    const embed = this.factory.embed({
      title: `📋 Pedido ${order.code}`,
      description: [
        `**Cliente:** <@${order.customerId}>`,
        `**Serviço:** ${(order.serviceId as any)?.name ?? "—"}`,
        `**Status:** ${this.statusLabels[order.status as OrderStatus] ?? order.status}`,,
        `**Valor:** ${order.price != null ? `R$ ${order.price.toFixed(2)}` : "Não definido"}`,
        `**Responsável:** ${order.assignedTo ? `<@${order.assignedTo}>` : "Não atribuído"}`,
        order.ticketChannelId ? `**Ticket:** <#${order.ticketChannelId}>` : "",
        "",
        "**📝 Briefing**",
        briefingText,
        "",
        "**🕒 Histórico (últimas 5)**",
        historyText,
      ]
        .filter(Boolean)
        .join("\n"),
      footer: `Criado em ${new Date(order.createdAt).toLocaleString("pt-BR")}`,
    });

    const rows = [];

    rows.push(
      this.factory.row(
        this.factory.button({
          customId: `orbit:order_assign:${sid}`,
          label: order.assignedTo ? "Reatribuir" : "Assumir",
          emoji: "🙋",
          style: ButtonStyle.Primary,
        }),
        this.factory.button({
          customId: `orbit:order_refresh:${sid}`,
          label: "Atualizar",
          emoji: "🔄",
          style: ButtonStyle.Secondary,
        }),
        this.factory.button({
          customId: `orbit:back:${sid}`,
          label: "Voltar",
          emoji: "◀️",
          style: ButtonStyle.Secondary,
        }),
      ),
    );

    rows.push(
      this.factory.row(
        this.factory.selectMenu({
          customId: `orbit:order_status:${sid}`,
          placeholder: "Alterar status do pedido",
          options: (
            Object.entries(this.statusLabels) as [OrderStatus, string][]
          ).map(([value, label]) => ({
            label,
            value,
            default: order.status === value,
          })),
        }),
      ),
    );

    return { embeds: [embed], components: rows };
  }

  public async handleAction(
    interaction: MessageComponentInteraction,
    state: ViewState,
  ): Promise<ViewState | null> {
    const parts = interaction.customId.split(":");
    const action = parts[1];
    const { viewingOrder: order } = state.data;

    if (action === "back") {
      await this.router.navigateBack(interaction, state.data.fullSessionId);
      return null;
    }

    if (action === "order_refresh") {
      const updated = await this.orderService.findById(order._id.toString());
      return { ...state, data: { ...state.data, viewingOrder: updated } };
    }

    if (action === "order_assign") {
      const updated = await this.orderService.assign(
        order._id.toString(),
        interaction.user.id,
      );
      return { ...state, data: { ...state.data, viewingOrder: updated } };
    }

    if (action === "order_status") {
      const newStatus = (interaction as any).values[0] as OrderStatus;
      const updated = await this.orderService.updateStatus(
        order._id.toString(),
        newStatus,
        interaction.user.id,
      );

      if (order.ticketChannelId) {
        try {
          const channel = await interaction.client.channels.fetch(
            order.ticketChannelId,
          );
          if (channel instanceof TextChannel) {
            await channel.send({
              content: `📋 Status atualizado: **${this.statusLabels[newStatus]}** por <@${interaction.user.id}>`,
            });
          }
        } catch {}
      }

      return { ...state, data: { ...state.data, viewingOrder: updated } };
    }

    return state;
  }
}
