import {
  ButtonStyle,
  MessageComponentInteraction,
  MessageFlags,
  ModalSubmitInteraction,
} from "discord.js";
import { BaseView, ViewRenderResult } from "../../../../app/ui/BaseView";
import { StateManager, ViewState } from "../../../../app/ui/StateManager";
import { Router } from "../../../../app/ui/Router";
import { ServiceService } from "../../../../domain/services/ServiceService";
import { CategoryService } from "../../../../domain/services/CategoryService";
import { PriceType } from "../../../../domain/models/Service";

export class ProductFormView extends BaseView {
  public readonly name = "product_form";

  constructor(
    factory: any,
    private readonly router: Router,
    private readonly serviceService: ServiceService,
    private readonly categoryService: CategoryService,
    private readonly stateManager: StateManager,
  ) {
    super(factory);
  }

  public async onEnter(state: ViewState): Promise<ViewState> {
    const { editingServiceId } = state.data;
    const categories = await this.categoryService.findAll();

    if (editingServiceId) {
      const service = await this.serviceService.findById(editingServiceId);
      return {
        ...state,
        data: { ...state.data, editingService: service, categories },
      };
    }

    return {
      ...state,
      data: { ...state.data, editingService: null, categories },
    };
  }

  public render(state: ViewState): ViewRenderResult {
    const { editingService, categories } = state.data;
    const sid = state.data.sessionId;
    const isEditing = !!editingService;

    const embed = this.factory.embed({
      title: isEditing
        ? `✏️ Editar: ${editingService.name}`
        : "➕ Novo Produto",
      description: isEditing
        ? [
            `**Nome:** ${editingService.name}`,
            `**Categoria:** ${editingService.categoryId?.name ?? editingService.categoryId}`,
            `**Tipo de Preço:** ${editingService.priceType}`,
            `**Preço:** ${this.formatPrice(editingService)}`,
            `**Descrição:** ${editingService.description || "—"}`,
            `**Emoji:** ${editingService.emoji ?? "📦"}`,
            `**Destaque:** ${editingService.featured ? "✅" : "❌"}`,
            `**Disponível:** ${editingService.available ? "✅" : "⏸️"}`,
            `**Perguntas:** ${editingService.questions?.length ?? 0}`,
            `**Estoque:** ${editingService.stockQuantity !== null && editingService.stockQuantity !== undefined ? `${editingService.stockQuantity} un.` : "Ilimitado"}`,
            `**SKU:** ${editingService.sku ? `\`${editingService.sku}\`` : "—"}`,
          ].join("\n")
        : "Clique em **Preencher Dados** para cadastrar um novo produto.",
    });

    const rows = [];

    // Linha de continuação da Etapa 1 para Etapa 2
    if (state.data.pendingStep2) {
      rows.push(
        this.factory.row(
          this.factory.button({
            customId: `orbit:prod_form_continue:${sid}`,
            label: "Continuar (2/2) — Emoji, Estoque e SKU",
            emoji: "➡️",
            style: ButtonStyle.Primary,
          }),
          this.factory.button({
            customId: `orbit:prod_form_cancel:${sid}`,
            label: "Cancelar",
            emoji: "❌",
            style: ButtonStyle.Danger,
          }),
        ),
      );
      return { embeds: [embed], components: rows };
    }

    // Linha 1: ações principais
    if (isEditing) {
      rows.push(
        this.factory.row(
          this.factory.button({
            customId: `orbit:prod_form_open:${sid}`,
            label: "Editar Dados",
            emoji: "✏️",
            style: ButtonStyle.Primary,
          }),
          this.factory.button({
            customId: `orbit:prod_questions:${sid}`,
            label: "Perguntas",
            emoji: "❓",
            style: ButtonStyle.Secondary,
          }),
          this.factory.button({
            customId: `orbit:prod_stock:${sid}`,
            label: "Estoque",
            emoji: "📦",
            style: ButtonStyle.Secondary,
          }),
        ),
      );
      rows.push(
        this.factory.row(
          this.factory.button({
            customId: `orbit:prod_toggle_avail:${sid}`,
            label: editingService.available ? "Pausar" : "Ativar",
            emoji: editingService.available ? "⏸️" : "▶️",
            style: editingService.available
              ? ButtonStyle.Secondary
              : ButtonStyle.Success,
          }),
          this.factory.button({
            customId: `orbit:prod_delete:${sid}`,
            label: "Excluir",
            emoji: "🗑️",
            style: ButtonStyle.Danger,
          }),
          this.factory.button({
            customId: `orbit:back:${sid}`,
            label: "Voltar",
            emoji: "◀️",
            style: ButtonStyle.Secondary,
          }),
        ),
      );
    } else {
      rows.push(
        this.factory.row(
          this.factory.button({
            customId: `orbit:prod_form_open:${sid}`,
            label: "Preencher Dados",
            emoji: "✏️",
            style: ButtonStyle.Primary,
          }),
          this.factory.button({
            customId: `orbit:back:${sid}`,
            label: "Voltar",
            emoji: "◀️",
            style: ButtonStyle.Secondary,
          }),
        ),
      );
    }

    // Select de categoria (apenas ao criar)
    if (!isEditing && categories?.length > 0) {
      rows.push(
        this.factory.row(
          this.factory.selectMenu({
            customId: `orbit:prod_category:${sid}`,
            placeholder: "Selecione a categoria do produto",
            options: categories.map((c: any) => ({
              label: c.name,
              value: c._id.toString(),
              emoji: c.emoji ?? "📁",
              default: state.data.selectedCategoryId === c._id.toString(),
            })),
          }),
        ),
      );
    }

    // Select de tipo de preço (apenas ao criar)
    if (!isEditing) {
      rows.push(
        this.factory.row(
          this.factory.selectMenu({
            customId: `orbit:prod_pricetype:${sid}`,
            placeholder: "Selecione o tipo de preço",
            options: [
              {
                label: "Preço Fixo",
                value: PriceType.FIXED,
                emoji: "💰",
                description: "Valor único definido por você",
                default: state.data.selectedPriceType === PriceType.FIXED,
              },
              {
                label: "Faixa de Preço",
                value: PriceType.RANGE,
                emoji: "📊",
                description: "Valor mínimo e máximo",
                default: state.data.selectedPriceType === PriceType.RANGE,
              },
              {
                label: "Sob Orçamento",
                value: PriceType.CUSTOM_QUOTE,
                emoji: "📋",
                description: "Equipe define o valor manualmente",
                default:
                  state.data.selectedPriceType === PriceType.CUSTOM_QUOTE,
              },
            ],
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
    const { editingService } = state.data;

    if (action === "back") {
      await this.router.navigateBack(interaction, state.data.fullSessionId);
      return null;
    }

    if (action === "prod_category") {
      const categoryId = (interaction as any).values[0];
      // ✅ Salva no StateManager diretamente
      const updatedState = {
        ...state,
        data: { ...state.data, selectedCategoryId: categoryId },
      };
      this.stateManager.set(state.data.fullSessionId, updatedState);
      return updatedState;
    }

    if (action === "prod_pricetype") {
      const priceType = (interaction as any).values[0] as PriceType;
      // ✅ Salva no StateManager diretamente
      const updatedState = {
        ...state,
        data: { ...state.data, selectedPriceType: priceType },
      };
      this.stateManager.set(state.data.fullSessionId, updatedState);
      return updatedState;
    }

    if (action === "prod_form_open") {
      const priceType =
        state.data.selectedPriceType ??
        editingService?.priceType ??
        PriceType.FIXED;
      const modal = this.buildModalStep1(state, priceType);
      await interaction.showModal(modal);
      return null;
    }

    if (action === "prod_form_continue") {
      const modal = this.buildModalStep2(state);
      await interaction.showModal(modal);
      return { ...state, data: { ...state.data, pendingStep2: true } };
    }

    if (action === "prod_form_cancel") {
      delete state.data.draftStep1;
      delete state.data.pendingStep2;
      return { ...state, data: { ...state.data } };
    }

    if (action === "prod_toggle_avail" && editingService) {
      const updated = await this.serviceService.toggleAvailability(
        editingService._id.toString(),
      );
      return { ...state, data: { ...state.data, editingService: updated } };
    }

    if (action === "prod_delete" && editingService) {
      await this.serviceService.delete(editingService._id.toString());
      await this.router.navigateTo(
        interaction,
        state.data.fullSessionId,
        "products",
      );
      return null;
    }

    if (action === "prod_questions" && editingService) {
      await this.router.navigateTo(
        interaction,
        state.data.fullSessionId,
        "questions_editor",
        { editingServiceId: editingService._id.toString() },
      );
      return null;
    }

    if (action === "prod_stock" && editingService) {
      await this.router.navigateTo(
        interaction,
        state.data.fullSessionId,
        "stock_manage",
        { productId: editingService._id.toString() },
      );
      return null;
    }

    return null;
  }

  public async handleModalSubmit(
    interaction: ModalSubmitInteraction,
    state: ViewState,
  ): Promise<void> {
    const parts = interaction.customId.split(":");
    const action = parts[1];

    if (action === "prod_form_step1") {
      return this.handleStep1Submit(interaction, state);
    }

    if (action === "prod_form_step2") {
      return this.handleStep2Submit(interaction, state);
    }
  }

  private async handleStep1Submit(
    interaction: ModalSubmitInteraction,
    state: ViewState,
  ): Promise<void> {
    const name = interaction.fields.getTextInputValue("name");
    const description =
      interaction.fields.getTextInputValue("description") || "";
    const priceType =
      (state.data.selectedPriceType as PriceType) ??
      state.data.editingService?.priceType ??
      PriceType.FIXED;

    let fixedPrice: number | undefined;
    let minPrice: number | undefined;
    let maxPrice: number | undefined;

    if (priceType === PriceType.FIXED) {
      fixedPrice = parseFloat(interaction.fields.getTextInputValue("price"));
    }

    if (priceType === PriceType.RANGE) {
      minPrice = parseFloat(interaction.fields.getTextInputValue("min_price"));
      maxPrice = parseFloat(interaction.fields.getTextInputValue("max_price"));
    }

    state.data.draftStep1 = {
      name,
      description,
      priceType,
      fixedPrice,
      minPrice,
      maxPrice,
    };
    state.data.pendingStep2 = true;

    const render = this.render(state);
    await interaction.deferUpdate();
    await interaction.editReply({
      embeds: render.embeds,
      components: render.components,
    });
  }

  private async handleStep2Submit(
    interaction: ModalSubmitInteraction,
    state: ViewState,
  ): Promise<void> {
    const emoji = interaction.fields.getTextInputValue("emoji") || "📦";
    const stockQuantityRaw =
      interaction.fields.getTextInputValue("stock_quantity");
    const stockQuantity =
      stockQuantityRaw && stockQuantityRaw.trim() !== ""
        ? parseInt(stockQuantityRaw, 10)
        : null;
    const sku =
      interaction.fields.getTextInputValue("sku")?.trim() || null;

    const { draftStep1, editingService } = state.data;

    const name = draftStep1?.name ?? editingService?.name;
    const description =
      draftStep1?.description ?? editingService?.description ?? "";
    const priceType =
      draftStep1?.priceType ?? editingService?.priceType ?? PriceType.FIXED;
    const fixedPrice = draftStep1?.fixedPrice;
    const minPrice = draftStep1?.minPrice;
    const maxPrice = draftStep1?.maxPrice;

    if (editingService) {
      const updated = await this.serviceService.update(
        editingService._id.toString(),
        {
          name,
          description,
          emoji,
          priceType,
          fixedPrice,
          minPrice,
          maxPrice,
          stockQuantity: stockQuantity ?? undefined,
          sku: sku ?? undefined,
        },
      );
      state.data.editingService = updated;
    } else {
      const categoryId = state.data.selectedCategoryId;

      if (!categoryId) {
        await interaction.reply({
          content: "❌ Selecione uma categoria antes de salvar.",
          flags: MessageFlags.Ephemeral,
        });
        return;
      }

      const created = await this.serviceService.create({
        name,
        description,
        emoji,
        categoryId,
        priceType,
        fixedPrice,
        minPrice,
        maxPrice,
        stockQuantity: stockQuantity ?? undefined,
        sku: sku ?? undefined,
      });

      state.data.editingService = created;
      state.data.editingServiceId = created._id.toString();
    }

    delete state.data.draftStep1;
    delete state.data.pendingStep2;

    const render = this.render(state);
    await interaction.deferUpdate();
    await interaction.editReply({
      embeds: render.embeds,
      components: render.components,
    });
  }

  private buildModalStep1(state: ViewState, priceType: PriceType): any {
    const { editingService } = state.data;
    const sid = state.data.sessionId;

    const baseFields = [
      {
        customId: "name",
        label: "Nome do produto",
        placeholder: "Ex: Landing Page Profissional",
        required: true,
        maxLength: 100,
        value: editingService?.name ?? "",
      },
      {
        customId: "description",
        label: "Descrição",
        placeholder: "Descreva o serviço...",
        required: false,
        maxLength: 300,
        style: 2,
        value: editingService?.description ?? "",
      },
    ];

    const priceFields =
      priceType === PriceType.FIXED
        ? [
            {
              customId: "price",
              label: "Preço (R$)",
              placeholder: "Ex: 150.00",
              required: true,
              maxLength: 10,
              value: editingService?.fixedPrice?.toString() ?? "",
            },
          ]
        : priceType === PriceType.RANGE
          ? [
              {
                customId: "min_price",
                label: "Preço mínimo (R$)",
                placeholder: "Ex: 100.00",
                required: true,
                maxLength: 10,
                value: editingService?.minPrice?.toString() ?? "",
              },
              {
                customId: "max_price",
                label: "Preço máximo (R$)",
                placeholder: "Ex: 500.00",
                required: true,
                maxLength: 10,
                value: editingService?.maxPrice?.toString() ?? "",
              },
            ]
          : [];

    return this.factory.modal({
      customId: `orbit:prod_form_step1:${sid}`,
      title: editingService ? "Editar Produto (1/2)" : "Novo Produto (1/2)",
      fields: [...baseFields, ...priceFields],
    });
  }

  private buildModalStep2(state: ViewState): any {
    const { editingService } = state.data;
    const sid = state.data.sessionId;

    const fields = [
      {
        customId: "emoji",
        label: "Emoji",
        placeholder: "Ex: 🚀",
        required: false,
        maxLength: 10,
        value: editingService?.emoji ?? "",
      },
      {
        customId: "stock_quantity",
        label: "Estoque (vazio = ilimitado)",
        placeholder: "Ex: 50",
        required: false,
        maxLength: 6,
        value:
          editingService?.stockQuantity !== null &&
          editingService?.stockQuantity !== undefined
            ? editingService.stockQuantity.toString()
            : "",
      },
      {
        customId: "sku",
        label: "SKU / Código do produto",
        placeholder: "Ex: LP-001",
        required: false,
        maxLength: 30,
        value: editingService?.sku ?? "",
      },
    ];

    return this.factory.modal({
      customId: `orbit:prod_form_step2:${sid}`,
      title: editingService ? "Editar Produto (2/2)" : "Novo Produto (2/2)",
      fields,
    });
  }

  private formatPrice(service: any): string {
    if (service.priceType === PriceType.FIXED)
      return `R$ ${service.fixedPrice?.toFixed(2)}`;
    if (service.priceType === PriceType.RANGE)
      return `R$ ${service.minPrice?.toFixed(2)} – R$ ${service.maxPrice?.toFixed(2)}`;
    return "Sob orçamento";
  }
}
