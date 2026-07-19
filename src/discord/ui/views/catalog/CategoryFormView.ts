import {
  ButtonStyle,
  MessageComponentInteraction,
  ModalSubmitInteraction,
  TextInputStyle,
} from "discord.js";
import { BaseView, ViewRenderResult } from "../../../../app/ui/BaseView";
import { ViewState } from "../../../../app/ui/StateManager";
import { Router } from "../../../../app/ui/Router";
import { CategoryService } from "../../../../domain/services/CategoryService";

export class CategoryFormView extends BaseView {
  public readonly name = "category_form";

  constructor(
    factory: any,
    private readonly router: Router,
    private readonly categoryService: CategoryService,
  ) {
    super(factory);
  }

  public async onEnter(state: ViewState): Promise<ViewState> {
    const { editingCategoryId } = state.data;

    if (editingCategoryId) {
      const category = await this.categoryService.findById(editingCategoryId);
      return { ...state, data: { ...state.data, editingCategory: category } };
    }

    return { ...state, data: { ...state.data, editingCategory: null } };
  }

  public render(state: ViewState): ViewRenderResult {
    const { editingCategory } = state.data;
    const sid = state.data.sessionId;
    const isEditing = !!editingCategory;

    const embed = this.factory.embed({
      title: isEditing ? `✏️ Editar: ${editingCategory.name}` : "➕ Nova Categoria",
      description: isEditing
        ? [
            `**Nome:** ${editingCategory.name}`,
            `**Emoji:** ${editingCategory.emoji ?? "📁"}`,
            `**Cor:** ${editingCategory.color ?? "#8B5CF6"}`,
            `**Ordem:** ${editingCategory.order}`,
            `**Status:** ${editingCategory.active ? "✅ Ativa" : "❌ Inativa"}`,
          ].join("\n")
        : "Clique em **Preencher Dados** para cadastrar uma nova categoria.",
      footer: isEditing ? `ID: ${editingCategory._id}` : undefined,
    });

    const mainRow = this.factory.row(
      this.factory.button({
        customId: `orbit:cat_form_open:${sid}`,
        label: isEditing ? "Editar Dados" : "Preencher Dados",
        emoji: "✏️",
        style: ButtonStyle.Primary,
      }),
      ...(isEditing
        ? [
            this.factory.button({
              customId: `orbit:cat_toggle:${sid}`,
              label: editingCategory.active ? "Desativar" : "Ativar",
              emoji: editingCategory.active ? "❌" : "✅",
              style: editingCategory.active ? ButtonStyle.Danger : ButtonStyle.Success,
            }),
            this.factory.button({
              customId: `orbit:cat_delete:${sid}`,
              label: "Excluir",
              emoji: "🗑️",
              style: ButtonStyle.Danger,
            }),
          ]
        : []),
      this.factory.button({
        customId: `orbit:back:${sid}`,
        label: "Voltar",
        emoji: "◀️",
        style: ButtonStyle.Secondary,
      }),
    );

    return { embeds: [embed], components: [mainRow] };
  }

  public async handleAction(
    interaction: MessageComponentInteraction,
    state: ViewState,
  ): Promise<ViewState | null> {
    const parts = interaction.customId.split(":");
    const action = parts[1];
    const { editingCategory } = state.data;

    if (action === "back") {
      await this.router.navigateBack(interaction, state.data.fullSessionId);
      return null;
    }

    if (action === "cat_form_open") {
      const modal = this.factory.modal({
        customId: `orbit:cat_form_submit:${state.data.sessionId}`,
        title: editingCategory ? "Editar Categoria" : "Nova Categoria",
        fields: [
          {
            customId: "name",
            label: "Nome da categoria",
            placeholder: "Ex: Design, Desenvolvimento...",
            required: true,
            maxLength: 50,
            value: editingCategory?.name ?? "",
          },
          {
            customId: "emoji",
            label: "Emoji",
            placeholder: "Ex: 🎨",
            required: false,
            maxLength: 10,
            value: editingCategory?.emoji ?? "",
          },
          {
            customId: "color",
            label: "Cor (hex)",
            placeholder: "Ex: #8B5CF6",
            required: false,
            maxLength: 7,
            value: editingCategory?.color ?? "",
          },
          {
            customId: "order",
            label: "Ordem de exibição",
            placeholder: "Ex: 1",
            required: false,
            maxLength: 3,
            value: editingCategory?.order?.toString() ?? "0",
          },
        ],
      });

      await interaction.showModal(modal);
      return null;
    }

    if (action === "cat_toggle" && editingCategory) {
      const updated = await this.categoryService.toggleStatus(
        editingCategory._id.toString(),
      );

      return null;
    }

    if (action === "cat_delete" && editingCategory) {
      await this.categoryService.delete(editingCategory._id.toString());
      await this.router.navigateTo(
        interaction,
        state.data.fullSessionId,
        "categories",
      );
      return null;
    }

    return null;
  }

  /**
   * Chamado pelo ModalHandler após o submit do formulário.
   */
  public async handleModalSubmit(
    interaction: ModalSubmitInteraction,
    state: ViewState,
  ): Promise<void> {
    const name = interaction.fields.getTextInputValue("name");
    const emoji = interaction.fields.getTextInputValue("emoji") || undefined;
    const color = interaction.fields.getTextInputValue("color") || undefined;
    const orderRaw = interaction.fields.getTextInputValue("order");
    const order = parseInt(orderRaw) || 0;

    const { editingCategory } = state.data;

    if (editingCategory) {
      const updated = await this.categoryService.update(
        editingCategory._id.toString(),
        { name, emoji, color, order },
      );

      state.data.editingCategory = updated;
    } else {
      const created = await this.categoryService.create({ name, emoji, color, order });
      state.data.editingCategory = created;
      state.data.editingCategoryId = created._id.toString();
    }

    const render = this.render(state);

    await interaction.deferUpdate();
    await interaction.editReply({ embeds: render.embeds, components: render.components });
  }
}