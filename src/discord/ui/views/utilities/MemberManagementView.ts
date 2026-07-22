import {
  ButtonStyle,
  MessageComponentInteraction,
  MessageFlags,
  ModalSubmitInteraction,
} from "discord.js";
import { BaseView, ViewRenderResult } from "../../../../app/ui/BaseView";
import { ViewState } from "../../../../app/ui/StateManager";
import { Router } from "../../../../app/ui/Router";
import { MemberService } from "../../../../domain/services/utilities/MemberService";
import {
  buildConfirmEmbed,
  buildConfirmButtons,
  clearConfirmState,
  createConfirmState,
  hasPendingConfirmation,
  isConfirmAction,
} from "../../../components/ConfirmComponent";

const TIMEOUT_OPTIONS = [
  { label: "60 segundos", value: "60000" },
  { label: "5 minutos", value: "300000" },
  { label: "10 minutos", value: "600000" },
  { label: "1 hora", value: "3600000" },
  { label: "6 horas", value: "21600000" },
  { label: "1 dia", value: "86400000" },
  { label: "1 semana", value: "604800000" },
];

export class MemberManagementView extends BaseView {
  public readonly name = "util_members";

  constructor(
    factory: any,
    private readonly router: Router,
    private readonly memberService: MemberService,
  ) {
    super(factory);
  }

  public render(state: ViewState): ViewRenderResult {
    const sid = state.data.sessionId;
    const { viewingMember, error, pendingConfirmation } = state.data;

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

    if (!viewingMember) {
      return {
        embeds: [
          this.factory.embed({
            title: "👥 Gerenciar Membros",
            description: "Use o botão abaixo para buscar um membro.",
            footer: "Digite o ID numérico do usuário",
          }),
        ],
        components: [
          this.factory.row(
            this.factory.button({
              customId: `orbit:member_search:${sid}`,
              label: "Buscar Membro",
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
        ],
      };
    }

    const member = viewingMember;
    const embed = this.factory.embed({
      title: `👤 ${member.user?.tag ?? member.id}`,
      description: [
        `**ID:** \`${member.id}\``,
        `**Usuário:** <@${member.id}>`,
        member.nickname ? `**Apelido:** ${member.nickname}` : "",
        member.joinedAt
          ? `**Entrou em:** ${new Date(member.joinedAt).toLocaleDateString("pt-BR")}`
          : "",
        member.user?.createdAt
          ? `**Conta criada:** ${new Date(member.user.createdAt).toLocaleDateString("pt-BR")}`
          : "",
        member.isCommunicationDisabled()
          ? `**Silenciado até:** ${new Date(member.communicationDisabledUntil!).toLocaleString("pt-BR")}`
          : "",
        `**Cargos:** ${member.roles.cache.filter((r: any) => r.name !== "@everyone").size}`,
      ]
        .filter(Boolean)
        .join("\n"),
      footer: member.user?.bot ? "🤖 Bot" : "👤 Membro",
    });

    const actionButtons = [
      this.factory.button({
        customId: `orbit:member_ban:${sid}`,
        label: "Banir",
        emoji: "🔨",
        style: ButtonStyle.Danger,
      }),
      this.factory.button({
        customId: `orbit:member_kick:${sid}`,
        label: "Expulsar",
        emoji: "👢",
        style: ButtonStyle.Danger,
      }),
      this.factory.button({
        customId: `orbit:member_timeout:${sid}`,
        label: member.isCommunicationDisabled() ? "Remover Timeout" : "Silenciar",
        emoji: "🔇",
        style: ButtonStyle.Danger,
      }),
    ];

    const utilityButtons = [
      this.factory.button({
        customId: `orbit:member_warn:${sid}`,
        label: "Advertir",
        emoji: "⚠️",
        style: ButtonStyle.Primary,
      }),
      this.factory.button({
        customId: `orbit:member_dm:${sid}`,
        label: "Enviar DM",
        emoji: "✉️",
        style: ButtonStyle.Primary,
      }),
      this.factory.button({
        customId: `orbit:member_search:${sid}`,
        label: "Buscar Outro",
        emoji: "🔍",
        style: ButtonStyle.Secondary,
      }),
      this.factory.button({
        customId: `orbit:back:${sid}`,
        label: "Voltar",
        emoji: "◀️",
        style: ButtonStyle.Secondary,
      }),
    ];

    return {
      embeds: [embed],
      components: [
        this.factory.row(...actionButtons),
        this.factory.row(...utilityButtons),
      ],
    };
  }

  public async handleAction(
    interaction: MessageComponentInteraction,
    state: ViewState,
  ): Promise<ViewState | null> {
    const parts = interaction.customId.split(":");
    const action = parts[1];
    const member = state.data.viewingMember;

    if (action === "back") {
      await this.router.navigateBack(interaction, state.data.fullSessionId);
      return null;
    }

    if (isConfirmAction(action)) {
      if (action === "confirm_no") {
        return clearConfirmState(state);
      }
      const conf = state.data.pendingConfirmation;
      if (!conf) return state;
      const cleaned = clearConfirmState(state);

      try {
        switch (conf.action) {
          case "ban":
            await this.memberService.ban(interaction.guild!, conf.targetId, conf.reason);
            return { ...cleaned, data: { ...cleaned.data, viewingMember: null, error: null } };
          case "kick":
            await this.memberService.kick(interaction.guild!, conf.targetId, conf.reason);
            return { ...cleaned, data: { ...cleaned.data, viewingMember: null, error: null } };
          case "timeout":
            await this.memberService.timeout(interaction.guild!, conf.targetId, conf.duration, conf.reason);
            break;
          case "remove_timeout":
            await this.memberService.removeTimeout(interaction.guild!, conf.targetId);
            break;
        }
        const fresh = await this.memberService.resolveMember(interaction.guild!, conf.targetId);
        return { ...cleaned, data: { ...cleaned.data, viewingMember: fresh, error: null } };
      } catch (err: any) {
        return { ...cleaned, data: { ...cleaned.data, error: err.message } };
      }
    }

    if (action === "member_search") {
      const modal = this.factory.modal({
        customId: `orbit:member_search_submit:${state.data.sessionId}`,
        title: "Buscar Membro",
        fields: [
          {
            customId: "memberId",
            label: "ID do usuário",
            placeholder: "Ex: 123456789012345678",
            required: true,
            maxLength: 20,
          },
        ],
      });
      await interaction.showModal(modal);
      return null;
    }

    if (!member) return state;

    if (action === "member_ban") {
      const reason = "Banido por um administrador.";
      return createConfirmState(state, {
        title: "Banir Membro",
        description: `Tem certeza que deseja banir **${member.user?.tag ?? member.id}**?`,
        warning: reason,
        confirmLabel: "Banir",
      });
    }

    if (action === "member_kick") {
      return createConfirmState(state, {
        title: "Expulsar Membro",
        description: `Tem certeza que deseja expulsar **${member.user?.tag ?? member.id}**?`,
        confirmLabel: "Expulsar",
      });
    }

    if (action === "member_timeout") {
      if (member.isCommunicationDisabled()) {
        return createConfirmState(state, {
          title: "Remover Timeout",
          description: `Remover o timeout de **${member.user?.tag ?? member.id}**?`,
          confirmLabel: "Remover",
        });
      }
      const modal = this.factory.modal({
        customId: `orbit:member_timeout_submit:${state.data.sessionId}`,
        title: "Silenciar Membro",
        fields: [
          {
            customId: "duration",
            label: "Duração (60s, 5m, 1h, 1d, ...)",
            placeholder: "Ex: 1h",
            required: true,
            maxLength: 10,
          },
          {
            customId: "reason",
            label: "Motivo",
            placeholder: "Opcional",
            required: false,
            maxLength: 200,
            style: 2,
          },
        ],
      });
      await interaction.showModal(modal);
      return null;
    }

    if (action === "member_warn") {
      const modal = this.factory.modal({
        customId: `orbit:member_warn_submit:${state.data.sessionId}`,
        title: "Advertir Membro",
        fields: [
          {
            customId: "reason",
            label: "Motivo da advertência",
            placeholder: "Ex: Descumprimento de regras",
            required: true,
            maxLength: 500,
            style: 2,
          },
        ],
      });
      await interaction.showModal(modal);
      return null;
    }

    if (action === "member_dm") {
      const modal = this.factory.modal({
        customId: `orbit:member_dm_submit:${state.data.sessionId}`,
        title: "Enviar DM",
        fields: [
          {
            customId: "content",
            label: "Conteúdo da mensagem",
            placeholder: "Digite a mensagem...",
            required: true,
            maxLength: 2000,
            style: 2,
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

    if (action === "member_search_submit") {
      const memberId = interaction.fields.getTextInputValue("memberId");
      const guild = interaction.guild;
      if (!guild) return;

      const member = await this.memberService.resolveMember(guild, memberId);
      if (!member) {
        state.data.error = `Membro \`${memberId}\` não encontrado neste servidor.`;
      } else {
        state.data.viewingMember = member;
        state.data.error = null;
      }

      const render = this.render(state);
      await interaction.deferUpdate();
      await interaction.editReply({
        embeds: render.embeds,
        components: render.components,
      });
    }

    if (action === "member_timeout_submit") {
      const durationText = interaction.fields.getTextInputValue("duration");
      const reason = interaction.fields.getTextInputValue("reason") || "Ação administrativa";
      const member = state.data.viewingMember;
      if (!member) return;

      const durationMs = this.parseDuration(durationText);
      if (!durationMs) {
        state.data.error = "Formato de duração inválido. Use: 60s, 5m, 1h, 1d.";
        const render = this.render(state);
        await interaction.deferUpdate();
        await interaction.editReply({
          embeds: render.embeds,
          components: render.components,
        });
        return;
      }

      try {
        await this.memberService.timeout(interaction.guild!, member.id, durationMs, reason);
        state.data.error = null;
      } catch (err: any) {
        state.data.error = err.message;
      }

      const fresh = await this.memberService.resolveMember(interaction.guild!, member.id);
      state.data.viewingMember = fresh;
      const render = this.render(state);
      await interaction.deferUpdate();
      await interaction.editReply({
        embeds: render.embeds,
        components: render.components,
      });
    }

    if (action === "member_warn_submit") {
      const reason = interaction.fields.getTextInputValue("reason");
      const member = state.data.viewingMember;

      state.data.error = null;
      state.data.lastWarn = `Advertência registrada para **${member?.user?.tag ?? member?.id}**: ${reason}`;

      const render = this.render(state);
      await interaction.deferUpdate();
      await interaction.editReply({
        embeds: render.embeds,
        components: render.components,
      });
    }

    if (action === "member_dm_submit") {
      const content = interaction.fields.getTextInputValue("content");
      const member = state.data.viewingMember;

      try {
        await this.memberService.sendDM(member.user, content);
        state.data.error = null;
        state.data.lastDm = `✅ DM enviada para **${member.user?.tag ?? member.id}**.`;
      } catch (err: any) {
        state.data.error = `Erro ao enviar DM: ${err.message}`;
      }

      const render = this.render(state);
      await interaction.deferUpdate();
      await interaction.editReply({
        embeds: render.embeds,
        components: render.components,
      });
    }
  }

  private parseDuration(text: string): number | null {
    const match = text.match(/^(\d+)\s*(s|m|h|d|seg|min|hora|dia)?$/i);
    if (!match) return null;
    const value = parseInt(match[1], 10);
    const unit = (match[2] || "m").toLowerCase();
    const multipliers: Record<string, number> = {
      s: 1000, seg: 1000, segundo: 1000,
      m: 60000, min: 60000, minuto: 60000,
      h: 3600000, hora: 3600000,
      d: 86400000, dia: 86400000,
    };
    const mult = multipliers[unit];
    if (!mult) return null;
    return value * mult;
  }
}

