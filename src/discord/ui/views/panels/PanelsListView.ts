import { ButtonStyle, MessageComponentInteraction } from "discord.js";
import { BaseView, ViewRenderResult } from "../../../../app/ui/BaseView";
import { ViewState } from "../../../../app/ui/StateManager";
import { Router } from "../../../../app/ui/Router";
import { PanelService } from "../../../../domain/services/PanelService";

export class PanelsListView extends BaseView {
  public readonly name = "panels";

  constructor(
    factory: any,
    private readonly router: Router,
    private readonly panelService: PanelService,
  ) {
    super(factory);
  }

  public async onEnter(state: ViewState): Promise<ViewState> {
    const panels = await this.panelService.findAll(state.data.guildId);
    return { ...state, data: { ...state.data, panels } };
  }

  public render(state: ViewState): ViewRenderResult {
    const panels = state.data.panels ?? [];
    const sid = state.data.sessionId;

    const description =
      panels.length === 0
        ? "Nenhum painel criado ainda.\nClique em **Novo Painel** para começar."
        : panels
            .map(
              (p: any) =>
                `🖥️ **${p.name}** — ${p.active ? "✅ Ativo" : "❌ Inativo"} — <#${p.channelId}>`,
            )
            .join("\n");

    const embed = this.factory.embed({
      title: "🖥️ Painéis de Venda",
      description,
      footer: `${panels.length} painel(is) cadastrado(s)`,
    });

    const rows = [];

    rows.push(
      this.factory.row(
        this.factory.button({
          customId: `orbit:panel_create:${sid}`,
          label: "Novo Painel",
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

    if (panels.length > 0) {
      rows.push(
        this.factory.row(
          this.factory.selectMenu({
            customId: `orbit:panel_select:${sid}`,
            placeholder: "Selecione um painel para gerenciar",
            options: panels.map((p: any) => ({
              label: p.name,
              value: p._id.toString(),
              emoji: "🖥️",
              description: p.active ? "Ativo" : "Inativo",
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

    if (action === "panel_create") {
      await this.router.navigateTo(
        interaction,
        state.data.fullSessionId,
        "panel_form",
        { editingPanelId: null, editingPanel: null },
      );
      return null;
    }

    if (action === "panel_select") {
      const panelId = (interaction as any).values[0];
      await this.router.navigateTo(
        interaction,
        state.data.fullSessionId,
        "panel_form",
        { editingPanelId: panelId },
      );
      return null;
    }

    return null;
  }
}