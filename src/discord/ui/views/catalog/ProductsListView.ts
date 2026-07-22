import { ButtonStyle, MessageComponentInteraction } from "discord.js";
import { BaseView, ViewRenderResult } from "../../../../app/ui/BaseView";
import { ViewState } from "../../../../app/ui/StateManager";
import { Router } from "../../../../app/ui/Router";
import { ServiceService } from "../../../../domain/services/ServiceService";
import { CategoryService } from "../../../../domain/services/CategoryService";
import { PriceType } from "../../../../domain/models/Service";

export class ProductsListView extends BaseView {
  public readonly name = "products";

  constructor(
    factory: any,
    private readonly router: Router,
    private readonly serviceService: ServiceService,
    private readonly categoryService: CategoryService,
  ) {
    super(factory);
  }

  public async onEnter(state: ViewState): Promise<ViewState> {
    const [services, categories] = await Promise.all([
      this.serviceService.findAll(),
      this.categoryService.findAll(),
    ]);

    return { ...state, data: { ...state.data, services, categories } };
  }

  public render(state: ViewState): ViewRenderResult {
    const services = state.data.services ?? [];
    const sid = state.data.sessionId;

    const description =
      services.length === 0
        ? "Nenhum produto cadastrado ainda.\nClique em **Novo Produto** para começar."
        : services
            .map((s: any) => {
              const price = this.formatPrice(s);
              const stock = s.stockQuantity !== null && s.stockQuantity !== undefined
                ? s.stockQuantity === 0
                  ? "🔴 ESGOTADO"
                  : s.stockQuantity <= 5
                    ? `🟡 ${s.stockQuantity} un.`
                    : `🟢 ${s.stockQuantity} un.`
                : "♾️";
              return `${s.emoji ?? "📦"} **${s.name}** — ${price} ${s.available ? "✅" : "⏸️"} — ${stock}`;
            })
            .join("\n");

    const embed = this.factory.embed({
      title: "📦 Produtos",
      description,
      footer: `${services.length} produto(s) cadastrado(s)`,
    });

    const rows = [];

    rows.push(
      this.factory.row(
        this.factory.button({
          customId: `orbit:prod_create:${sid}`,
          label: "Novo Produto",
          emoji: "➕",
          style: ButtonStyle.Success,
        }),
        this.factory.button({
          customId: `orbit:back:${sid}`,
          label: "Voltar",
          emoji: "◀️",
          style: ButtonStyle.Secondary,
        }),
      ),
    );

    if (services.length > 0) {
      rows.push(
        this.factory.row(
          this.factory.selectMenu({
            customId: `orbit:prod_select:${sid}`,
            placeholder: "Selecione um produto para editar",
            options: services.map((s: any) => ({
              label: s.name,
              value: s._id.toString(),
              emoji: s.emoji ?? "📦",
              description: this.formatPrice(s),
            })),
          }),
        ),
      );
    }

    if (services.length > 0) {
      rows.push(
        this.factory.row(
          this.factory.selectMenu({
            customId: `orbit:prod_stock_select:${sid}`,
            placeholder: "Gerenciar estoque de...",
            options: services.map((s: any) => ({
              label: s.name,
              value: s._id.toString(),
              emoji: s.stockQuantity !== null && s.stockQuantity !== undefined
                ? s.stockQuantity === 0
                  ? "🔴"
                  : s.stockQuantity <= 5
                    ? "🟡"
                    : "🟢"
                : "♾️",
              description: s.stockQuantity !== null
                ? `${s.stockQuantity} un.`
                : "Ilimitado",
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

    if (action === "prod_create") {
      await this.router.navigateTo(
        interaction,
        state.data.fullSessionId,
        "product_form",
        { editingServiceId: null, editingService: null },
      );
      return null;
    }

    if (action === "prod_select") {
      const serviceId = (interaction as any).values[0];
      await this.router.navigateTo(
        interaction,
        state.data.fullSessionId,
        "product_form",
        { editingServiceId: serviceId },
      );
      return null;
    }

    if (action === "prod_stock_select") {
      const serviceId = (interaction as any).values[0];
      await this.router.navigateTo(
        interaction,
        state.data.fullSessionId,
        "stock_manage",
        { productId: serviceId },
      );
      return null;
    }

    return null;
  }

  private formatPrice(service: any): string {
    if (service.priceType === PriceType.FIXED) {
      return `R$ ${service.fixedPrice?.toFixed(2) ?? "—"}`;
    }
    if (service.priceType === PriceType.RANGE) {
      return `R$ ${service.minPrice?.toFixed(2)} – R$ ${service.maxPrice?.toFixed(2)}`;
    }
    return "Sob orçamento";
  }
}