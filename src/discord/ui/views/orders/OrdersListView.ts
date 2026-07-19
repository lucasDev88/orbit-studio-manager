import { ButtonStyle, MessageComponentInteraction } from "discord.js";
import { BaseView, ViewRenderResult } from "../../../../app/ui/BaseView";
import { ViewState } from "../../../../app/ui/StateManager";
import { Router } from "../../../../app/ui/Router";
import { OrderService } from "../../../../domain/services/OrderService";
import { OrderStatus } from "../../../../domain/models/Order";

export class OrdersListView extends BaseView {
  public readonly name = "orders";

  constructor(
    factory: any,
    private readonly router: Router,
    private readonly orderService: OrderService,
  ) {
    super(factory);
  }

  public async onEnter(state: ViewState): Promise<ViewState> {
    const orders = await this.orderService.findActive(state.data.guildId);
    return { ...state, data: { ...state.data, orders } };
  }

  public render(state: ViewState): ViewRenderResult {
    const orders = state.data.orders ?? [];
    const sid = state.data.sessionId;

    const statusEmoji: Record<string, string> = {
      [OrderStatus.WAITING_QUOTE]: "⏳",
      [OrderStatus.WAITING_PAYMENT]: "💳",
      [OrderStatus.PAYMENT_CONFIRMED]: "✅",
      [OrderStatus.IN_PROGRESS]: "⚙️",
      [OrderStatus.IN_REVIEW]: "🔍",
      [OrderStatus.WAITING_APPROVAL]: "👀",
      [OrderStatus.COMPLETED]: "🎉",
      [OrderStatus.CANCELLED]: "❌",
      [OrderStatus.ARCHIVED]: "📦",
    };

    const description =
      orders.length === 0
        ? "Nenhum pedido ativo no momento."
        : orders
            .map((o: any) => {
              const service = o.serviceId?.name ?? "Serviço";
              const emoji = statusEmoji[o.status] ?? "📋";
              const assigned = o.assignedTo ? ` — <@${o.assignedTo}>` : "";
              return `${emoji} \`${o.code}\` — **${service}** — <@${o.customerId}>${assigned}`;
            })
            .join("\n");

    const embed = this.factory.embed({
      title: "🛒 Pedidos Ativos",
      description,
      footer: `${orders.length} pedido(s) ativo(s)`,
    });

    const rows = [];

    rows.push(
      this.factory.row(
        this.factory.button({
          customId: `orbit:orders_refresh:${sid}`,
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

    if (orders.length > 0) {
      rows.push(
        this.factory.row(
          this.factory.selectMenu({
            customId: `orbit:order_select:${sid}`,
            placeholder: "Selecione um pedido para gerenciar",
            options: orders.slice(0, 25).map((o: any) => ({
              label: `${o.code} — ${o.serviceId?.name ?? "Serviço"}`,
              value: o._id.toString(),
              emoji: statusEmoji[o.status] ?? "📋",
              description: `Cliente: ${o.customerId}`,
            })),
          }),
        ),
      );
    }

    return { embeds: [embed], components: rows };
  }

  public async handleAction(
    interaction: MessageComponentInteraction,
    state: ViewState,
  ): Promise<ViewState | null> {
    const parts = interaction.customId.split(":");
    const action = parts[1];

    if (action === "back") {
      await this.router.navigateBack(interaction, state.data.fullSessionId);
      return null;
    }

    if (action === "orders_refresh") {
      const orders = await this.orderService.findActive(state.data.guildId);
      return { ...state, data: { ...state.data, orders } };
    }

    if (action === "order_select") {
      const orderId = (interaction as any).values[0];
      await this.router.navigateTo(
        interaction,
        state.data.fullSessionId,
        "order_detail",
        { viewingOrderId: orderId },
      );
      return null;
    }

    return state;
  }
}