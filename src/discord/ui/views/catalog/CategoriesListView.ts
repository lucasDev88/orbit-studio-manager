import { ButtonStyle, MessageComponentInteraction } from "discord.js";
import { BaseView, ViewRenderResult } from "../../../../app/ui/BaseView";
import { ViewState } from "../../../../app/ui/StateManager";
import { Router } from "../../../../app/ui/Router";
import { CategoryService } from "../../../../domain/services/CategoryService";

export class CategoriesListView extends BaseView {
  public readonly name = "categories";

  constructor(
    factory: any,
    private readonly router: Router,
    private readonly categoryService: CategoryService,
  ) {
    super(factory);
  }

  public async onEnter(state: ViewState): Promise<ViewState> {
    const categories = await this.categoryService.findAll();
    return {
      ...state,
      data: { ...state.data, categories },
    };
  }

  public render(state: ViewState): ViewRenderResult {
    const categories = state.data.categories ?? [];
    const sid = state.data.sessionId;

    const description =
      categories.length === 0
        ? "Nenhuma categoria cadastrada ainda.\nClique em **Nova Categoria** para começar."
        : categories
            .map(
              (c: any, i: number) =>
                `${c.emoji ?? "📁"} **${c.name}** ${c.active ? "✅" : "❌"} — ordem: ${c.order}`,
            )
            .join("\n");

    const embed = this.factory.embed({
      title: "📁 Categorias",
      description,
      footer: `${categories.length} categoria(s) cadastrada(s)`,
    });

    const rows = [];

    // Botão de criar
    rows.push(
      this.factory.row(
        this.factory.button({
          customId: `orbit:cat_create:${sid}`,
          label: "Nova Categoria",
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

    // Select para editar categoria existente
    if (categories.length > 0) {
      rows.push(
        this.factory.row(
          this.factory.selectMenu({
            customId: `orbit:cat_select:${sid}`,
            placeholder: "Selecione uma categoria para editar",
            options: categories.map((c: any) => ({
              label: c.name,
              value: c._id.toString(),
              emoji: c.emoji ?? "📁",
              description: c.active ? "Ativa" : "Inativa",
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
    const sid = parts[2];

    if (action === "back") {
      await this.router.navigateBack(interaction, state.data.fullSessionId);
      return null;
    }

    if (action === "cat_create") {
      await this.router.navigateTo(
        interaction,
        state.data.fullSessionId,
        "category_form",
        { editingCategoryId: null },
      );
      return null;
    }

    if (action === "cat_select") {
      const categoryId = (interaction as any).values[0];
      await this.router.navigateTo(
        interaction,
        state.data.fullSessionId,
        "category_form",
        { editingCategoryId: categoryId },
      );
      return null;
    }

    return null;
  }
}