import {
  ButtonStyle,
  Client,
  MessageComponentInteraction,
  MessageFlags,
  ModalSubmitInteraction,
} from "discord.js";
import { BaseView, ViewRenderResult } from "../../../../app/ui/BaseView";
import { StateManager, ViewState } from "../../../../app/ui/StateManager";
import { Router } from "../../../../app/ui/Router";
import { PanelService } from "../../../../domain/services/PanelService";
import { ServiceService } from "../../../../domain/services/ServiceService";
import { CategoryService } from "../../../../domain/services/CategoryService";
import { Logger, LogCategory } from "../../../../database/utils/Logger";

export class PanelFormView extends BaseView {
  public readonly name = "panel_form";

  constructor(
    factory: any,
    private readonly router: Router,
    private readonly panelService: PanelService,
    private readonly serviceService: ServiceService,
    private readonly categoryService: CategoryService,
    private readonly stateManager: StateManager,
    private readonly client: Client,
  ) {
    super(factory);
  }

  public async onEnter(state: ViewState): Promise<ViewState> {
    const { editingPanelId } = state.data;

    const [services, categories] = await Promise.all([
      this.serviceService.findActive(),
      this.categoryService.findActive(),
    ]);

    if (editingPanelId) {
      const panel = await this.panelService.findById(editingPanelId);
      return { ...state, data: { ...state.data, editingPanel: panel, services, categories } };
    }

    return { ...state, data: { ...state.data, editingPanel: null, services, categories } };
  }

  public render(state: ViewState): ViewRenderResult {
    const { editingPanel, services, categories } = state.data;
    const sid = state.data.sessionId;
    const isEditing = !!editingPanel;

    const panelServices: any[] = isEditing
      ? (editingPanel.serviceIds ?? [])
      : [];

    const panelCategories: any[] = isEditing
      ? (editingPanel.categoryIds ?? [])
      : [];

    const embed = this.factory.embed({
      title: isEditing ? `✏️ Painel: ${editingPanel.name}` : "➕ Novo Painel",
      description: isEditing
        ? [
            `**Canal:** <#${editingPanel.channelId}>`,
            `**Status:** ${editingPanel.active ? "✅ Ativo" : "❌ Inativo"}`,
            `**Publicado:** ${editingPanel.messageId ? "✅ Sim" : "❌ Não"}`,
            `**Categorias:** ${panelCategories.length}`,
            `**Serviços:** ${panelServices.length}`,
            "",
            `**Embed**`,
            `Título: ${editingPanel.embed?.title}`,
            `Descrição: ${editingPanel.embed?.description}`,
          ].join("\n")
        : "Clique em **Preencher Dados** para criar um novo painel.",
    });

    const rows = [];

    // Linha 1 — ações principais
    const mainButtons = [
      this.factory.button({
        customId: `orbit:panel_form_open:${sid}`,
        label: isEditing ? "Editar Dados" : "Preencher Dados",
        emoji: "✏️",
        style: ButtonStyle.Primary,
      }),
    ];

    if (isEditing) {
      mainButtons.push(
        this.factory.button({
          customId: `orbit:panel_publish:${sid}`,
          label: editingPanel.messageId ? "Republicar" : "Publicar",
          emoji: "📤",
          style: ButtonStyle.Success,
        }),
        this.factory.button({
          customId: `orbit:panel_embed:${sid}`,
          label: "Editar Embed",
          emoji: "🎨",
          style: ButtonStyle.Secondary,
        }),
        this.factory.button({
          customId: `orbit:panel_delete:${sid}`,
          label: "Excluir",
          emoji: "🗑️",
          style: ButtonStyle.Danger,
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

    // Select de serviços (adicionar ao painel)
    if (isEditing && services?.length > 0) {
      const addedIds = panelServices.map((s: any) =>
        s._id?.toString() ?? s.toString(),
      );

      const availableServices = services.filter(
        (s: any) => !addedIds.includes(s._id.toString()),
      );

      if (availableServices.length > 0) {
        rows.push(
          this.factory.row(
            this.factory.selectMenu({
              customId: `orbit:panel_add_service:${sid}`,
              placeholder: "➕ Adicionar serviço ao painel",
              options: availableServices.map((s: any) => ({
                label: s.name,
                value: s._id.toString(),
                emoji: s.emoji ?? "📦",
              })),
            }),
          ),
        );
      }

      if (addedIds.length > 0) {
        rows.push(
          this.factory.row(
            this.factory.selectMenu({
              customId: `orbit:panel_remove_service:${sid}`,
              placeholder: "➖ Remover serviço do painel",
              options: panelServices.map((s: any) => ({
                label: s.name ?? s._id?.toString() ?? s.toString(),
                value: s._id?.toString() ?? s.toString(),
                emoji: s.emoji ?? "📦",
              })),
            }),
          ),
        );
      }
    }

    return { embeds: [embed], components: rows };
  }

  public async handleAction(
    interaction: MessageComponentInteraction,
    state: ViewState,
  ): Promise<ViewState | null> {
    const parts = interaction.customId.split(":");
    const action = parts[1];
    const { editingPanel } = state.data;

    if (action === "back") {
      await this.router.navigateBack(interaction, state.data.fullSessionId);
      return null;
    }

    if (action === "panel_form_open") {
      const modal = this.factory.modal({
        customId: `orbit:panel_form_submit:${state.data.sessionId}`,
        title: editingPanel ? "Editar Painel" : "Novo Painel",
        fields: [
          {
            customId: "name",
            label: "Nome do painel",
            placeholder: "Ex: Painel Principal",
            required: true,
            maxLength: 100,
            value: editingPanel?.name ?? "",
          },
          {
            customId: "channelId",
            label: "ID do canal",
            placeholder: "Ex: 123456789012345678",
            required: true,
            maxLength: 20,
            value: editingPanel?.channelId ?? "",
          },
        ],
      });

      await interaction.showModal(modal);
      return null;
    }

    if (action === "panel_embed" && editingPanel) {
      await this.router.navigateTo(
        interaction,
        state.data.fullSessionId,
        "panel_embed_editor",
        { editingPanelId: editingPanel._id.toString() },
      );
      return null;
    }

    if (action === "panel_publish" && editingPanel) {
      try {
        const updated = await this.panelService.publish(
          editingPanel._id.toString(),
          this.client,
        );

        return {
          ...state,
          data: { ...state.data, editingPanel: updated },
        };
      } catch (error: any) {
        await interaction.followUp({
          content: `❌ Erro ao publicar: ${error.message}`,
          flags: MessageFlags.Ephemeral,
        });
        return state;
      }
    }

    if (action === "panel_delete" && editingPanel) {
      await this.panelService.delete(editingPanel._id.toString());
      await this.router.navigateTo(interaction, state.data.fullSessionId, "panels");
      return null;
    }

    if (action === "panel_add_service" && editingPanel) {
      const serviceId = (interaction as any).values[0];
      const updated = await this.panelService.addService(
        editingPanel._id.toString(),
        serviceId,
      );
      return { ...state, data: { ...state.data, editingPanel: updated } };
    }

    if (action === "panel_remove_service" && editingPanel) {
      const serviceId = (interaction as any).values[0];
      const updated = await this.panelService.removeService(
        editingPanel._id.toString(),
        serviceId,
      );
      return { ...state, data: { ...state.data, editingPanel: updated } };
    }

    return state;
  }

  public async handleModalSubmit(
    interaction: ModalSubmitInteraction,
    state: ViewState,
  ): Promise<void> {
    const name = interaction.fields.getTextInputValue("name");
    const channelId = interaction.fields.getTextInputValue("channelId");

    const { editingPanel } = state.data;

    if (editingPanel) {
      const updated = await this.panelService.update(
        editingPanel._id.toString(),
        { name, channelId },
      );
      state.data.editingPanel = updated;
    } else {
      const created = await this.panelService.create({
        name,
        channelId,
        guildId: state.data.guildId,
      });

      state.data.editingPanel = created;
      state.data.editingPanelId = created._id.toString();
    }

    this.stateManager.set(state.data.fullSessionId, state);

    const render = this.render(state);
    await interaction.deferUpdate();
    await interaction.editReply({ embeds: render.embeds, components: render.components });
  }
}