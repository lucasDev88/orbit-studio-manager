import {
  ButtonStyle,
  MessageComponentInteraction,
  MessageFlags,
  ModalSubmitInteraction,
} from "discord.js";
import { BaseView, ViewRenderResult } from "../../../../app/ui/BaseView";
import { ViewState } from "../../../../app/ui/StateManager";
import { Router } from "../../../../app/ui/Router";
import { ServiceService } from "../../../../domain/services/ServiceService";
import { StockAction } from "../../../../domain/models/StockHistory";

export class StockManageView extends BaseView {
  public readonly name = "stock_manage";

  constructor(
    factory: any,
    private readonly router: Router,
    private readonly serviceService: ServiceService,
  ) {
    super(factory);
  }

  public async onEnter(state: ViewState): Promise<ViewState> {
    const { productId } = state.data;
    if (!productId) return state;

    const [service, history] = await Promise.all([
      this.serviceService.findById(productId),
      this.serviceService.getStockHistory(productId),
    ]);

    return {
      ...state,
      data: { ...state.data, service, history },
    };
  }

  public render(state: ViewState): ViewRenderResult {
    const { service, history } = state.data;
    const sid = state.data.sessionId;

    if (!service) {
      return {
        embeds: [
          this.factory.embed({
            title: "❌ Produto não encontrado",
            description: "O produto não foi encontrado. Volte e tente novamente.",
          }),
        ],
        components: [
          this.factory.row(
            this.factory.button({
              customId: `orbit:back:${sid}`,
              label: "Voltar",
              emoji: "◀️",
              style: ButtonStyle.Secondary,
            }),
          ),
        ],
      };
    }

    const stockDisplay =
      service.stockQuantity !== null && service.stockQuantity !== undefined
        ? `${service.stockQuantity} unidades`
        : "Ilimitado";
    const skuDisplay = service.sku ? `\n**SKU:** \`${service.sku}\`` : "";

    const histLines =
      history && history.length > 0
        ? history
            .slice(0, 10)
            .map(
              (h: any) =>
                `**[${h.action}]** ${h.quantityChanged > 0 ? "+" : ""}${h.quantityChanged} ` +
                `(${h.previousQuantity ?? "—"} → ${h.newQuantity ?? "—"}) ` +
                `— ${h.reason || "sem motivo"} — ${new Date(h.createdAt).toLocaleString("pt-BR")}`,
            )
            .join("\n")
        : "Nenhum movimento registrado.";

    const embed = this.factory.embed({
      title: `📦 Estoque: ${service.emoji ?? "📦"} ${service.name}`,
      description: [
        `**Estoque atual:** ${stockDisplay}${skuDisplay}`,
        "",
        "**Últimos movimentos:**",
        histLines,
      ].join("\n"),
      footer: history
        ? `${history.length} registro(s) no total`
        : undefined,
    });

    const rows = [
      this.factory.row(
        this.factory.button({
          customId: `orbit:stock_add:${sid}`,
          label: "Adicionar Estoque",
          emoji: "➕",
          style: ButtonStyle.Success,
        }),
        this.factory.button({
          customId: `orbit:stock_remove:${sid}`,
          label: "Remover Estoque",
          emoji: "➖",
          style: ButtonStyle.Danger,
        }),
        this.factory.button({
          customId: `orbit:stock_set:${sid}`,
          label: "Definir Valor",
          emoji: "✏️",
          style: ButtonStyle.Primary,
        }),
        this.factory.button({
          customId: `orbit:stock_toggle_unlimited:${sid}`,
          label:
            service.stockQuantity === null
              ? "Definir Estoque Limitado"
              : "Tornar Ilimitado",
          emoji: "♾️",
          style: ButtonStyle.Secondary,
        }),
      ),
      this.factory.row(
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

  public async handleAction(
    interaction: MessageComponentInteraction,
    state: ViewState,
  ): Promise<ViewState | null> {
    const parts = interaction.customId.split(":");
    const action = parts[1];
    const { service, fullSessionId } = state.data;

    if (action === "back") {
      await this.router.navigateBack(interaction, fullSessionId);
      return null;
    }

    if (!service) return null;

    if (action === "stock_add") {
      const modal = this.factory.modal({
        customId: `orbit:stock_add_submit:${state.data.sessionId}`,
        title: "Adicionar Estoque",
        fields: [
          {
            customId: "quantity",
            label: "Quantidade a adicionar",
            placeholder: "Ex: 10",
            required: true,
            maxLength: 6,
          },
          {
            customId: "reason",
            label: "Motivo",
            placeholder: "Ex: Chegada de novos lotes",
            required: false,
            maxLength: 200,
            style: 2,
          },
        ],
      });
      await interaction.showModal(modal);
      return null;
    }

    if (action === "stock_remove") {
      const modal = this.factory.modal({
        customId: `orbit:stock_remove_submit:${state.data.sessionId}`,
        title: "Remover Estoque",
        fields: [
          {
            customId: "quantity",
            label: "Quantidade a remover",
            placeholder: "Ex: 5",
            required: true,
            maxLength: 6,
          },
          {
            customId: "reason",
            label: "Motivo",
            placeholder: "Ex: Ajuste de inventário",
            required: false,
            maxLength: 200,
            style: 2,
          },
        ],
      });
      await interaction.showModal(modal);
      return null;
    }

    if (action === "stock_set") {
      const currentVal =
        service.stockQuantity !== null && service.stockQuantity !== undefined
          ? service.stockQuantity.toString()
          : "";
      const modal = this.factory.modal({
        customId: `orbit:stock_set_submit:${state.data.sessionId}`,
        title: "Definir Estoque",
        fields: [
          {
            customId: "quantity",
            label: "Novo valor de estoque",
            placeholder: "Ex: 20",
            required: true,
            maxLength: 6,
            value: currentVal,
          },
          {
            customId: "reason",
            label: "Motivo",
            placeholder: "Ex: Correção de contagem",
            required: false,
            maxLength: 200,
            style: 2,
          },
        ],
      });
      await interaction.showModal(modal);
      return null;
    }

    if (action === "stock_toggle_unlimited") {
      const newQuantity =
        service.stockQuantity === null ? 0 : null;
      await this.serviceService.updateStock(
        service._id.toString(),
        newQuantity,
      );
      const updated = await this.serviceService.findById(service._id.toString());
      return {
        ...state,
        data: { ...state.data, service: updated },
      };
    }

    return null;
  }

  public async handleModalSubmit(
    interaction: ModalSubmitInteraction,
    state: ViewState,
  ): Promise<void> {
    const parts = interaction.customId.split(":");
    const action = parts[1];
    const { service, fullSessionId } = state.data;

    if (!service) return;

    const quantity = parseInt(
      interaction.fields.getTextInputValue("quantity"),
      10,
    );
    const reason =
      interaction.fields.getTextInputValue("reason") || "";

    if (isNaN(quantity) || quantity < 0) {
      await interaction.reply({
        content: "❌ Quantidade inválida.",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    try {
      if (action === "stock_add_submit") {
        await this.serviceService.adjustStock(
          service._id.toString(),
          StockAction.ADD,
          quantity,
          reason,
          interaction.user.id,
        );
      } else if (action === "stock_remove_submit") {
        await this.serviceService.adjustStock(
          service._id.toString(),
          StockAction.REMOVE,
          quantity,
          reason,
          interaction.user.id,
        );
      } else if (action === "stock_set_submit") {
        await this.serviceService.adjustStock(
          service._id.toString(),
          StockAction.ADJUSTMENT,
          quantity,
          reason,
          interaction.user.id,
        );
      }

      const updatedService = await this.serviceService.findById(
        service._id.toString(),
      );
      const updatedHistory = await this.serviceService.getStockHistory(
        service._id.toString(),
      );
      state.data.service = updatedService;
      state.data.history = updatedHistory;

      const render = this.render(state);
      await interaction.deferUpdate();
      await interaction.editReply({
        embeds: render.embeds,
        components: render.components,
      });
    } catch (error: any) {
      await interaction.reply({
        content: `❌ ${error.message}`,
        flags: MessageFlags.Ephemeral,
      });
    }
  }
}
