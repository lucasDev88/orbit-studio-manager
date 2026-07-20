import {
  ButtonStyle,
  MessageComponentInteraction,
  MessageFlags,
  ModalSubmitInteraction,
} from "discord.js";
import { BaseView, ViewRenderResult } from "../../../../app/ui/BaseView";
import { ViewState } from "../../../../app/ui/StateManager";
import { Router } from "../../../../app/ui/Router";
import { CustomerService } from "../../../../domain/services/CustomerService";
import { OrderService } from "../../../../domain/services/OrderService";
import { OrderStatus } from "../../../../domain/models/Order";

export class ClientProfileView extends BaseView {
  public readonly name = "client_profile";

  constructor(
    factory: any,
    private readonly router: Router,
    private readonly customerService: CustomerService,
    private readonly orderService: OrderService,
  ) {
    super(factory);
  }

  public async onEnter(state: ViewState): Promise<ViewState> {
    const { viewingCustomerId } = state.data;

    if (viewingCustomerId) {
      const [customer, orders] = await Promise.all([
        this.customerService.getCustomer(viewingCustomerId),
        this.orderService.findByCustomer(viewingCustomerId),
      ]);

      return {
        ...state,
        data: { ...state.data, viewingCustomer: customer, orders },
      };
    }

    return {
      ...state,
      data: { ...state.data, viewingCustomer: null, orders: [] },
    };
  }

  public render(state: ViewState): ViewRenderResult {
    const { viewingCustomer: customer, orders } = state.data;
    const sid = state.data.sessionId;
    const showSearch = !customer;

    if (showSearch) {
      const embed = this.factory.embed({
        title: "👤 Perfil do Cliente",
        description:
          "Nenhum cliente selecionado.\nClique em **Buscar Cliente** para pesquisar pelo ID do Discord.",
        footer: "Digite o ID numérico do usuário do Discord",
      });

      const rows = [
        this.factory.row(
          this.factory.button({
            customId: `orbit:client_search:${sid}`,
            label: "Buscar Cliente",
            emoji: "🔍",
            style: ButtonStyle.Primary,
          }),
          this.factory.button({
            customId: `orbit:back:${sid}`,
            label: "Voltar",
            emoji: "◀️",
            style: ButtonStyle.Secondary,
          }),
        ),
      ];

      return { embeds: [embed], components: rows };
    }

    const activeOrders = (orders ?? []).filter(
      (o: any) =>
        ![
          OrderStatus.COMPLETED,
          OrderStatus.CANCELLED,
          OrderStatus.ARCHIVED,
        ].includes(o.status),
    );

    const completedOrders = (orders ?? []).filter(
      (o: any) => o.status === OrderStatus.COMPLETED,
    );

    const totalSpent = customer?.totalSpent ?? 0;
    const totalOrders = customer?.totalOrders ?? 0;
    const ticketsWithChannel = (orders ?? []).filter((o: any) => o.ticketChannelId);

    const embed = this.factory.embed({
      title: `👤 Perfil: ${customer.username ?? customer.discordId}`,
      description: [
        `**ID:** \`${customer.discordId}\``,
        `**Usuário:** <@${customer.discordId}>`,
        `**Membro desde:** ${customer.createdAt ? new Date(customer.createdAt).toLocaleDateString("pt-BR") : "—"}`,
        "",
        `**📊 Estatísticas**`,
        `**Total gasto:** R$ ${totalSpent.toFixed(2)}`,
        `**Total de pedidos:** ${totalOrders}`,
        `**Pedidos ativos:** ${activeOrders.length}`,
        `**Pedidos concluídos:** ${completedOrders.length}`,
        `**Tickets abertos:** ${ticketsWithChannel.length}`,
        customer?.firstPurchase
          ? `**Primeira compra:** ${new Date(customer.firstPurchase).toLocaleDateString("pt-BR")}`
          : "",
        customer?.lastPurchase
          ? `**Última compra:** ${new Date(customer.lastPurchase).toLocaleDateString("pt-BR")}`
          : "",
        "",
        `**🏷️ Status**`,
        `**VIP:** ${customer.vip ? "✅ Sim" : "❌ Não"}`,
        `**Bloqueado:** ${customer.blocked ? `✅ Sim${customer.blockReason ? ` — ${customer.blockReason}` : ""}` : "❌ Não"}`,
        customer?.tags?.length
          ? `**Tags:** ${customer.tags.join(", ")}`
          : "",
      ]
        .filter(Boolean)
        .join("\n"),
      footer: `Cliente desde ${customer.createdAt ? new Date(customer.createdAt).toLocaleDateString("pt-BR") : "—"}`,
    });

    const rows = [];

    const mainButtons = [
      this.factory.button({
        customId: `orbit:client_toggle_vip:${sid}`,
        label: customer.vip ? "Remover VIP" : "Tornar VIP",
        emoji: "⭐",
        style: customer.vip ? ButtonStyle.Secondary : ButtonStyle.Success,
      }),
      this.factory.button({
        customId: `orbit:client_search:${sid}`,
        label: "Buscar Outro",
        emoji: "🔍",
        style: ButtonStyle.Primary,
      }),
    ];

    if (customer.blocked) {
      mainButtons.push(
        this.factory.button({
          customId: `orbit:client_unblock:${sid}`,
          label: "Desbloquear",
          emoji: "🔓",
          style: ButtonStyle.Success,
        }),
      );
    }

    mainButtons.push(
      this.factory.button({
        customId: `orbit:back:${sid}`,
        label: "Voltar",
        emoji: "◀️",
        style: ButtonStyle.Secondary,
      }),
    );

    rows.push(this.factory.row(...mainButtons));

    if (orders?.length > 0) {
      rows.push(
        this.factory.row(
          this.factory.selectMenu({
            customId: `orbit:client_order:${sid}`,
            placeholder: "Ver detalhes de um pedido",
            options: orders.slice(0, 25).map((o: any) => ({
              label: `${o.code} — ${o.serviceId?.name ?? "Serviço"}`,
              value: o._id.toString(),
              emoji: o.ticketChannelId ? "🎫" : "📋",
              description: `Status: ${o.status}`,
            })),
          }),
        ),
      );
    }

    if (!customer.blocked) {
      rows.push(
        this.factory.row(
          this.factory.button({
            customId: `orbit:client_block:${sid}`,
            label: "Bloquear Cliente",
            emoji: "🔒",
            style: ButtonStyle.Danger,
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
    const { viewingCustomer: customer } = state.data;

    if (action === "back") {
      await this.router.navigateBack(interaction, state.data.fullSessionId);
      return null;
    }

    if (action === "client_search") {
      const modal = this.factory.modal({
        customId: `orbit:client_search_submit:${state.data.sessionId}`,
        title: "Buscar Cliente",
        fields: [
          {
            customId: "discordId",
            label: "ID do usuário no Discord",
            placeholder: "Ex: 123456789012345678",
            required: true,
            maxLength: 20,
          },
        ],
      });

      await interaction.showModal(modal);
      return null;
    }

    if (action === "client_toggle_vip" && customer) {
      const updated = await this.customerService.setVIP(
        customer.discordId,
        !customer.vip,
      );
      return { ...state, data: { ...state.data, viewingCustomer: updated } };
    }

    if (action === "client_block" && customer) {
      const modal = this.factory.modal({
        customId: `orbit:client_block_submit:${state.data.sessionId}`,
        title: "Bloquear Cliente",
        fields: [
          {
            customId: "reason",
            label: "Motivo do bloqueio",
            placeholder: "Ex: Descumprimento de regras",
            required: true,
            maxLength: 200,
            style: 2,
          },
        ],
      });

      await interaction.showModal(modal);
      return null;
    }

    if (action === "client_unblock" && customer) {
      const updated = await this.customerService.unblockCustomer(
        customer.discordId,
      );
      return { ...state, data: { ...state.data, viewingCustomer: updated } };
    }

    if (action === "client_order") {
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

  public async handleModalSubmit(
    interaction: ModalSubmitInteraction,
    state: ViewState,
  ): Promise<void> {
    const action = interaction.customId.split(":")[1];

    if (action === "client_search_submit") {
      const discordId = interaction.fields.getTextInputValue("discordId");
      const [customer, orders] = await Promise.all([
        this.customerService
          .getCustomer(discordId)
          .then((c) => c ?? null),
        this.orderService.findByCustomer(discordId),
      ]);

      if (!customer) {
        await interaction.reply({
          content: "❌ Cliente não encontrado. Verifique o ID e tente novamente.",
          flags: MessageFlags.Ephemeral,
        });
        return;
      }

      state.data.viewingCustomer = customer;
      state.data.viewingCustomerId = discordId;
      state.data.orders = orders;

      const render = this.render(state);
      await interaction.deferUpdate();
      await interaction.editReply({
        embeds: render.embeds,
        components: render.components,
      });
    }

    if (action === "client_block_submit") {
      const reason = interaction.fields.getTextInputValue("reason");
      const { viewingCustomer } = state.data;

      const updated = await this.customerService.blockCustomer(
        viewingCustomer.discordId,
        reason,
      );

      state.data.viewingCustomer = updated;
      const render = this.render(state);
      await interaction.deferUpdate();
      await interaction.editReply({
        embeds: render.embeds,
        components: render.components,
      });
    }
  }
}
