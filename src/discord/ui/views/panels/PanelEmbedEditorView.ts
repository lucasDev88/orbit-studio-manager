import {
  ButtonStyle,
  MessageComponentInteraction,
  ModalSubmitInteraction,
} from "discord.js";
import { BaseView, ViewRenderResult } from "../../../../app/ui/BaseView";
import { StateManager, ViewState } from "../../../../app/ui/StateManager";
import { Router } from "../../../../app/ui/Router";
import { PanelService } from "../../../../domain/services/PanelService";

export class PanelEmbedEditorView extends BaseView {
  public readonly name = "panel_embed_editor";

  constructor(
    factory: any,
    private readonly router: Router,
    private readonly panelService: PanelService,
    private readonly stateManager: StateManager,
  ) {
    super(factory);
  }

  public async onEnter(state: ViewState): Promise<ViewState> {
    const panel = await this.panelService.findById(state.data.editingPanelId);
    return { ...state, data: { ...state.data, editingPanel: panel } };
  }

  public render(state: ViewState): ViewRenderResult {
    const { editingPanel } = state.data;
    const sid = state.data.sessionId;

    const embed = this.factory.embed({
      title: `🎨 Editor de Embed — ${editingPanel?.name}`,
      description: [
        `**Título:** ${editingPanel?.embed?.title ?? "—"}`,
        `**Descrição:** ${editingPanel?.embed?.description ?? "—"}`,
        `**Cor:** ${editingPanel?.embed?.color ?? "—"}`,
        `**Footer:** ${editingPanel?.embed?.footer ?? "—"}`,
        `**Thumbnail:** ${editingPanel?.embed?.thumbnail ?? "—"}`,
        `**Banner:** ${editingPanel?.embed?.banner ?? "—"}`,
      ].join("\n"),
    });

    const rows = [
      this.factory.row(
        this.factory.button({
          customId: `orbit:embed_edit_open:${sid}`,
          label: "Editar Textos",
          emoji: "✏️",
          style: ButtonStyle.Primary,
        }),
        this.factory.button({
          customId: `orbit:embed_images_open:${sid}`,
          label: "Editar Imagens",
          emoji: "🖼️",
          style: ButtonStyle.Secondary,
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

  public async handleAction(
    interaction: MessageComponentInteraction,
    state: ViewState,
  ): Promise<ViewState | null> {
    const action = interaction.customId.split(":")[1];

    if (action === "back") {
      await this.router.navigateBack(interaction, state.data.fullSessionId);
      return null;
    }

    if (action === "embed_edit_open") {
      const { editingPanel } = state.data;
      const modal = this.factory.modal({
        customId: `orbit:embed_edit_submit:${state.data.sessionId}`,
        title: "Editar Embed",
        fields: [
          {
            customId: "title",
            label: "Título",
            placeholder: "Ex: 🚀 Orbit Studio",
            required: true,
            maxLength: 256,
            value: editingPanel?.embed?.title ?? "",
          },
          {
            customId: "description",
            label: "Descrição",
            placeholder: "Ex: Escolha um serviço abaixo.",
            required: true,
            maxLength: 1000,
            style: 2,
            value: editingPanel?.embed?.description ?? "",
          },
          {
            customId: "color",
            label: "Cor (hex)",
            placeholder: "Ex: #8B5CF6",
            required: false,
            maxLength: 7,
            value: editingPanel?.embed?.color ?? "#8B5CF6",
          },
          {
            customId: "footer",
            label: "Footer",
            placeholder: "Ex: Orbit Studio",
            required: false,
            maxLength: 100,
            value: editingPanel?.embed?.footer ?? "",
          },
        ],
      });

      await interaction.showModal(modal);
      return null;
    }

    if (action === "embed_images_open") {
      const { editingPanel } = state.data;
      const modal = this.factory.modal({
        customId: `orbit:embed_images_submit:${state.data.sessionId}`,
        title: "Imagens do Embed",
        fields: [
          {
            customId: "thumbnail",
            label: "URL da Thumbnail",
            placeholder: "https://...",
            required: false,
            maxLength: 500,
            value: editingPanel?.embed?.thumbnail ?? "",
          },
          {
            customId: "banner",
            label: "URL do Banner",
            placeholder: "https://...",
            required: false,
            maxLength: 500,
            value: editingPanel?.embed?.banner ?? "",
          },
        ],
      });

      await interaction.showModal(modal);
      return null;
    }

    return state;
  }

  public async handleModalSubmit(
    interaction: ModalSubmitInteraction,
    state: ViewState,
  ): Promise<void> {
    const action = interaction.customId.split(":")[1];
    const { editingPanel } = state.data;

    if (action === "embed_edit_submit") {
      const title = interaction.fields.getTextInputValue("title");
      const description = interaction.fields.getTextInputValue("description");
      const color = interaction.fields.getTextInputValue("color") || "#8B5CF6";
      const footer = interaction.fields.getTextInputValue("footer") || "";

      const updated = await this.panelService.update(editingPanel._id.toString(), {
        embed: { ...editingPanel.embed, title, description, color, footer },
      });

      state.data.editingPanel = updated;
    }

    if (action === "embed_images_submit") {
      const thumbnail = interaction.fields.getTextInputValue("thumbnail") || null;
      const banner = interaction.fields.getTextInputValue("banner") || null;

      const updated = await this.panelService.update(editingPanel._id.toString(), {
        embed: { ...editingPanel.embed, thumbnail, banner },
      });

      state.data.editingPanel = updated;
    }

    this.stateManager.set(state.data.fullSessionId, state);

    const render = this.render(state);
    await interaction.deferUpdate();
    await interaction.editReply({ embeds: render.embeds, components: render.components });
  }
}