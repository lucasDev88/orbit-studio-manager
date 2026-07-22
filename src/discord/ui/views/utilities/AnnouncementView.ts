import {
  ButtonStyle,
  Client,
  MessageComponentInteraction,
  MessageFlags,
  ModalSubmitInteraction,
  TextChannel,
} from "discord.js";
import { BaseView, ViewRenderResult } from "../../../../app/ui/BaseView";
import { ViewState } from "../../../../app/ui/StateManager";
import { Router } from "../../../../app/ui/Router";
import { AnnouncementService } from "../../../../domain/services/utilities/AnnouncementService";
import {
  buildConfirmEmbed,
  buildConfirmButtons,
  clearConfirmState,
  createConfirmState,
  hasPendingConfirmation,
  isConfirmAction,
} from "../../../components/ConfirmComponent";

export class AnnouncementView extends BaseView {
  public readonly name = "util_announcements";

  constructor(
    factory: any,
    private readonly router: Router,
    private readonly announcementService: AnnouncementService,
    private readonly client: Client,
  ) {
    super(factory);
  }

  public async onEnter(state: ViewState): Promise<ViewState> {
    if (state.data.channels) return state;
    try {
      const guild = await this.client.guilds.fetch(state.data.guildId);
      const channels = await this.announcementService.fetchChannels(guild);
      return { ...state, data: { ...state.data, channels } };
    } catch {
      return state;
    }
  }

  public render(state: ViewState): ViewRenderResult {
    const sid = state.data.sessionId;
    const { pendingConfirmation, error, channels, announcementSent } = state.data;

    if (error) {
      return {
        embeds: [
          this.factory.embed({
            title: "❌ Erro",
            description: error,
            color: 0xff4444,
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

    if (hasPendingConfirmation(state.data)) {
      return {
        embeds: [buildConfirmEmbed(this.factory, pendingConfirmation)],
        components: [buildConfirmButtons(this.factory, sid)],
      };
    }

    if (announcementSent) {
      return {
        embeds: [
          this.factory.embed({
            title: "✅ Anúncio enviado!",
            description: announcementSent,
            color: 0x2ecc71,
          }),
        ],
        components: [
          this.factory.row(
            this.factory.button({
              customId: `orbit:announce_new:${sid}`,
              label: "Novo Anúncio",
              emoji: "📢",
              style: ButtonStyle.Primary,
            }),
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

    const embed = this.factory.embed({
      title: "📢 Criar Anúncio",
      description: [
        "Crie anúncios profissionais para o servidor.",
        "",
        "Use o menu abaixo para selecionar o canal de destino.",
        "Após selecionar, use os botões para configurar o conteúdo.",
      ].join("\n"),
      footer: "Anúncios · Orbit Studio",
    });

    const channelOptions = (channels ?? []).map((c: TextChannel) => ({
      label: `#${c.name}`,
      value: c.id,
    }));

    const rows = [];

    if (channelOptions.length > 0) {
      rows.push(
        this.factory.row(
          this.factory.selectMenu({
            customId: `orbit:announce_channel:${sid}`,
            placeholder: state.data.selectedChannel
              ? `Canal: #${channels?.find((c: TextChannel) => c.id === state.data.selectedChannel)?.name ?? state.data.selectedChannel}`
              : "Selecionar canal de destino",
            options: channelOptions.slice(0, 25),
          }),
        ),
      );
    }

    const actionRow = [
      this.factory.button({
        customId: `orbit:announce_text:${sid}`,
        label: "Texto Simples",
        emoji: "📝",
        style: ButtonStyle.Primary,
        disabled: !state.data.selectedChannel,
      }),
      this.factory.button({
        customId: `orbit:announce_embed:${sid}`,
        label: "Embed Personalizado",
        emoji: "🎨",
        style: ButtonStyle.Primary,
        disabled: !state.data.selectedChannel,
      }),
    ];

    if (state.data.pendingAnnouncement) {
      actionRow.push(
        this.factory.button({
          customId: `orbit:announce_send:${sid}`,
          label: "Enviar",
          emoji: "📨",
          style: ButtonStyle.Success,
        }),
        this.factory.button({
          customId: `orbit:announce_preview:${sid}`,
          label: "Visualizar",
          emoji: "👁️",
          style: ButtonStyle.Secondary,
        }),
      );
    }

    rows.push(this.factory.row(...actionRow));

    rows.push(
      this.factory.row(
        this.factory.button({
          customId: `orbit:back:${sid}`,
          label: "Voltar",
          emoji: "◀️",
          style: ButtonStyle.Secondary,
        }),
      ),
    );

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

    if (isConfirmAction(action)) {
      if (action === "confirm_no") return clearConfirmState(state);

      const pa = state.data.pendingAnnouncement;
      const channel = interaction.guild?.channels.cache.get(state.data.selectedChannel) as TextChannel;
      if (!channel) {
        return { ...clearConfirmState(state), data: { ...state.data, error: "Canal não encontrado." } };
      }

      try {
        await this.announcementService.send(channel, pa);
        return {
          ...clearConfirmState(state),
          data: {
            ...state.data,
            pendingAnnouncement: null,
            error: null,
            announcementSent: "✅ Anúncio enviado com sucesso!",
          },
        };
      } catch (err: any) {
        return {
          ...clearConfirmState(state),
          data: { ...state.data, error: err.message },
        };
      }
    }

    if (action === "announce_new") {
      return {
        ...state,
        data: { ...state.data, pendingAnnouncement: null, announcementSent: null, error: null },
      };
    }

    if (action === "announce_channel") {
      const channelId = (interaction as any).values[0];
      return { ...state, data: { ...state.data, selectedChannel: channelId } };
    }

    if (action === "announce_text") {
      const modal = this.factory.modal({
        customId: `orbit:announce_text_submit:${state.data.sessionId}`,
        title: "Texto do Anúncio",
        fields: [
          {
            customId: "content",
            label: "Conteúdo",
            placeholder: "Digite o texto do anúncio...",
            required: true,
            maxLength: 2000,
            style: 2,
          },
          {
            customId: "pingEveryone",
            label: "Ping @everyone? (sim/não)",
            placeholder: "não",
            required: false,
            maxLength: 3,
          },
          {
            customId: "pingHere",
            label: "Ping @here? (sim/não)",
            placeholder: "não",
            required: false,
            maxLength: 3,
          },
        ],
      });
      await interaction.showModal(modal);
      return null;
    }

    if (action === "announce_embed") {
      const modal = this.factory.modal({
        customId: `orbit:announce_embed_submit:${state.data.sessionId}`,
        title: "Embed Personalizado",
        fields: [
          { customId: "title", label: "Título", placeholder: "Título do embed", required: false, maxLength: 256 },
          { customId: "description", label: "Descrição", placeholder: "Descrição do embed", required: false, maxLength: 2000, style: 2 },
          { customId: "color", label: "Cor (hex)", placeholder: "#8b5cf6", required: false, maxLength: 7 },
          { customId: "footer", label: "Rodapé", placeholder: "Texto do rodapé", required: false, maxLength: 256 },
          { customId: "pingEveryone", label: "Ping @everyone? (sim/não)", placeholder: "não", required: false, maxLength: 3 },
        ],
      });
      await interaction.showModal(modal);
      return null;
    }

    if (action === "announce_preview") {
      const pa = state.data.pendingAnnouncement;
      if (!pa?.embed && !pa?.content) return state;
      try {
        await interaction.reply({
          content: pa.content ? `**Prévia do anúncio:**\n\n${pa.content}` : undefined,
          embeds: pa.embed ? [pa.embed] : undefined,
          flags: MessageFlags.Ephemeral,
        });
      } catch {}
      return null;
    }

    if (action === "announce_send") {
      const pa = state.data.pendingAnnouncement;
      if (!pa) return state;
      return createConfirmState(state, {
        title: "Enviar Anúncio",
        description: "Confirma o envio deste anúncio?",
        warning: pa.content
          ? `Texto: ${pa.content.substring(0, 100)}${pa.content.length > 100 ? "..." : ""}`
          : "Embed configurado.",
        confirmLabel: "Enviar",
      });
    }

    return state;
  }

  public async handleModalSubmit(
    interaction: ModalSubmitInteraction,
    state: ViewState,
  ): Promise<void> {
    const action = interaction.customId.split(":")[1];

    if (action === "announce_text_submit") {
      const content = interaction.fields.getTextInputValue("content");
      const pingEveryone = interaction.fields.getTextInputValue("pingEveryone")?.toLowerCase() === "sim";
      const pingHere = interaction.fields.getTextInputValue("pingHere")?.toLowerCase() === "sim";

      state.data.pendingAnnouncement = {
        content,
        pingEveryone,
        pingHere,
      };

      const render = this.render(state);
      await interaction.deferUpdate();
      await interaction.editReply({ embeds: render.embeds, components: render.components });
    }

    if (action === "announce_embed_submit") {
      const title = interaction.fields.getTextInputValue("title") || undefined;
      const description = interaction.fields.getTextInputValue("description") || undefined;
      const colorText = interaction.fields.getTextInputValue("color") || "#8b5cf6";
      const footer = interaction.fields.getTextInputValue("footer") || undefined;
      const pingEveryone = interaction.fields.getTextInputValue("pingEveryone")?.toLowerCase() === "sim";

      const color = parseInt(colorText.replace("#", ""), 16);
      const embed = this.factory.embed({
        title,
        description,
        color: isNaN(color) ? 0x8b5cf6 : color,
        footer,
      });

      state.data.pendingAnnouncement = {
        embed: embed.toJSON ? embed.toJSON() : embed,
        pingEveryone,
        pingHere: false,
      };

      const render = this.render(state);
      await interaction.deferUpdate();
      await interaction.editReply({ embeds: render.embeds, components: render.components });
    }
  }
}
