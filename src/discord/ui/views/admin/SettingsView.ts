import {
  ButtonStyle,
  MessageComponentInteraction,
  MessageFlags,
  ModalSubmitInteraction,
} from "discord.js";
import { BaseView, ViewRenderResult } from "../../../../app/ui/BaseView";
import { ViewState } from "../../../../app/ui/StateManager";
import { Router } from "../../../../app/ui/Router";
import { ConfigService } from "../../../../domain/services/ConfigService";

interface ModalFieldDef {
  key: string;
  label: string;
  placeholder?: string;
  value?: any;
  style?: number;
}

interface ModalPartDef {
  title: string;
  fields: ModalFieldDef[];
}

const SECTIONS: { id: string; label: string; emoji: string }[] = [
  { id: "channels", label: "Canais", emoji: "📡" },
  { id: "roles", label: "Cargos", emoji: "👥" },
  { id: "embeds", label: "Embeds", emoji: "🎨" },
  { id: "appearance", label: "Aparência", emoji: "🎭" },
  { id: "messages", label: "Mensagens", emoji: "💬" },
  { id: "tickets", label: "Tickets", emoji: "🎫" },
  { id: "payments", label: "Pagamentos", emoji: "💳" },
  { id: "payment_approval", label: "Aprovação", emoji: "📋" },
];

const MODAL_PARTS: Record<string, ModalPartDef[]> = {
  channels: [
    {
      title: "📡 Canais (1/2)",
      fields: [
        { key: "ticketCategory", label: "Categoria de Tickets", placeholder: "ID do canal" },
        { key: "logs", label: "Canal de Logs", placeholder: "ID do canal" },
        { key: "sales", label: "Canal de Vendas", placeholder: "ID do canal" },
        { key: "transcript", label: "Canal de Transcrições", placeholder: "ID do canal" },
        { key: "payment", label: "Canal de Pagamentos", placeholder: "ID do canal" },
      ],
    },
    {
      title: "📡 Canais (2/2)",
      fields: [
        { key: "notification", label: "Canal de Notificações", placeholder: "ID do canal" },
      ],
    },
  ],
  roles: [
    {
      title: "👥 Cargos (1/2)",
      fields: [
        { key: "staff", label: "Cargo de Staff", placeholder: "ID do cargo" },
        { key: "admin", label: "Cargo Admin", placeholder: "ID do cargo" },
        { key: "support", label: "Cargo Suporte", placeholder: "ID do cargo" },
        { key: "manager", label: "Cargo Gerente", placeholder: "ID do cargo" },
        { key: "customer", label: "Cargo Cliente", placeholder: "ID do cargo" },
      ],
    },
    {
      title: "👥 Cargos (2/2)",
      fields: [
        { key: "vip", label: "Cargo VIP", placeholder: "ID do cargo" },
      ],
    },
  ],
  embeds: [
    {
      title: "🎨 Embeds (1/2)",
      fields: [
        { key: "color", label: "Cor padrão (hex)", placeholder: "#7C3AED" },
        { key: "author", label: "Nome do autor", placeholder: "Orbit Studio" },
        { key: "authorIcon", label: "URL do ícone do autor", placeholder: "https://..." },
        { key: "footer", label: "Texto do footer", placeholder: "Orbit Studio" },
        { key: "footerIcon", label: "URL do ícone do footer", placeholder: "https://..." },
      ],
    },
    {
      title: "🎨 Embeds (2/2)",
      fields: [
        { key: "thumbnail", label: "URL da thumbnail", placeholder: "https://..." },
        { key: "banner", label: "URL do banner", placeholder: "https://..." },
      ],
    },
  ],
  appearance: [
    {
      title: "🎭 Aparência",
      fields: [
        { key: "primaryColor", label: "Cor primária", placeholder: "#7C3AED" },
        { key: "secondaryColor", label: "Cor secundária", placeholder: "#8B5CF6" },
        { key: "successColor", label: "Cor de sucesso", placeholder: "#22C55E" },
        { key: "warningColor", label: "Cor de aviso", placeholder: "#F59E0B" },
        { key: "errorColor", label: "Cor de erro", placeholder: "#EF4444" },
      ],
    },
  ],
  messages: [
    {
      title: "💬 Mensagens (1/2)",
      fields: [
        { key: "ticketCreated", label: "Ticket criado", placeholder: "Seu ticket foi criado!", style: 2 },
        { key: "ticketClosed", label: "Ticket fechado", placeholder: "Ticket fechado por {user}", style: 2 },
        { key: "orderCreated", label: "Pedido criado", placeholder: "Pedido #{code} criado!", style: 2 },
        { key: "paymentApproved", label: "Pagamento aprovado", placeholder: "Pagamento confirmado!", style: 2 },
        { key: "paymentPending", label: "Pagamento pendente", placeholder: "Aguardando pagamento...", style: 2 },
      ],
    },
    {
      title: "💬 Mensagens (2/2)",
      fields: [
        { key: "orderUpdated", label: "Pedido atualizado", placeholder: "Pedido #{code} atualizado!", style: 2 },
        { key: "delivery", label: "Entrega realizada", placeholder: "Entrega #{version} realizada!", style: 2 },
        { key: "reviewRequest", label: "Pedido de revisão", placeholder: "Revisão solicitada por {user}", style: 2 },
        { key: "welcome", label: "Mensagem de boas-vindas", placeholder: "Bem-vindo ao servidor!", style: 2 },
        { key: "errorMessage", label: "Mensagem de erro", placeholder: "Ocorreu um erro inesperado.", style: 2 },
      ],
    },
  ],
  tickets: [
    {
      title: "🎫 Tickets (1/2)",
      fields: [
        { key: "categoryId", label: "Categoria de tickets", placeholder: "ID da categoria" },
        { key: "namingFormat", label: "Formato do nome", placeholder: "ticket-{code}" },
        { key: "transcriptEnabled", label: "Transcrição? (sim/não)", placeholder: "sim" },
        { key: "autoDeleteDays", label: "Auto-excluir após (dias)", placeholder: "deixe vazio para desativar" },
        { key: "autoArchiveDays", label: "Auto-arquivar após (dias)", placeholder: "7" },
      ],
    },
    {
      title: "🎫 Tickets (2/2)",
      fields: [
        { key: "claimEnabled", label: "Sistema de claim? (sim/não)", placeholder: "sim" },
        { key: "closeConfirmation", label: "Confirmar fechamento? (sim/não)", placeholder: "sim" },
      ],
    },
  ],
};

const BOOLEAN_KEYS = new Set(["transcriptEnabled", "claimEnabled", "closeConfirmation"]);
const INT_KEYS = new Set(["autoDeleteDays", "autoArchiveDays"]);

export class SettingsView extends BaseView {
  public readonly name = "settings";

  constructor(
    factory: any,
    private readonly router: Router,
    private readonly configService: ConfigService,
  ) {
    super(factory);
  }

  public async onEnter(state: ViewState): Promise<ViewState> {
    const config = await this.configService.getConfig(state.data.guildId);
    return { ...state, data: { ...state.data, config, pendingSection: null, pendingPart: 0, sectionBuffer: null } };
  }

  public render(state: ViewState): ViewRenderResult {
    const config = state.data.config ?? {};
    const sid = state.data.sessionId;
    const ch = config.channels ?? {};
    const r = config.roles ?? {};
    const e = config.embeds ?? {};
    const t = config.tickets ?? {};

    const embed = this.factory.embed({
      title: "⚙️ Configurações Globais",
      description: [
        "**📡 Canais**",
        `Ticket: ${ch.ticketCategory ? `<#${ch.ticketCategory}>` : "—"}`,
        `Logs: ${ch.logs ? `<#${ch.logs}>` : "—"}`,
        `Vendas: ${ch.sales ? `<#${ch.sales}>` : "—"}`,
        "",
        "**👥 Cargos**",
        `Staff: ${r.staff ? `<@&${r.staff}>` : "—"}`,
        `Admin: ${r.admin ? `<@&${r.admin}>` : "—"}`,
        `Suporte: ${r.support ? `<@&${r.support}>` : "—"}`,
        "",
        "**🎨 Embeds**",
        `Cor: ${e.color ?? "#7C3AED"}`,
        `Footer: ${e.footer ?? "Orbit Studio"}`,
        "",
        "**🎫 Tickets**",
        `Formato: ${t.namingFormat ?? "ticket-{code}"}`,
        `Auto-arquivar: ${t.autoArchiveDays ? `${t.autoArchiveDays} dias` : "—"}`,
      ].join("\n"),
      footer: "Selecione uma seção abaixo para configurar",
    });

    const rows = [];

    if (state.data.pendingSection && state.data.pendingPart > 0) {
      const section = state.data.pendingSection;
      rows.push(
        this.factory.row(
          this.factory.button({
            customId: `orbit:settings_continue:${sid}:${section}`,
            label: `Continuar ${SECTIONS.find(s => s.id === section)?.label ?? section} (${state.data.pendingPart + 1}/2)`,
            emoji: "➡️",
            style: ButtonStyle.Primary,
          }),
          this.factory.button({
            customId: `orbit:settings_cancel:${sid}`,
            label: "Cancelar",
            emoji: "❌",
            style: ButtonStyle.Danger,
          }),
        ),
      );
    } else {
      for (let i = 0; i < SECTIONS.length; i += 3) {
        const sectionButtons = SECTIONS.slice(i, i + 3).map((s) =>
          this.factory.button({
            customId: `orbit:settings_section:${sid}:${s.id}`,
            label: s.label,
            emoji: s.emoji,
            style: ButtonStyle.Secondary,
          }),
        );
        rows.push(this.factory.row(...sectionButtons));
      }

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
      state.data.pendingSection = null;
      state.data.pendingPart = 0;
      state.data.sectionBuffer = null;
      await this.router.navigateBack(interaction, state.data.fullSessionId);
      return null;
    }

    if (action === "settings_cancel") {
      state.data.pendingSection = null;
      state.data.pendingPart = 0;
      state.data.sectionBuffer = null;
      return state;
    }

    if (action === "settings_continue" || action === "settings_section") {
      let section: string;
      let partIndex: number;

      if (action === "settings_continue") {
        section = parts[3];
        partIndex = (state.data.pendingPart as number) || 1;
      } else {
        section = parts[3];
        partIndex = 0;
      }

      if (section === "payments") {
        state.data.pendingSection = null;
        state.data.pendingPart = 0;
        state.data.sectionBuffer = null;
        await this.router.navigateTo(
          interaction,
          state.data.fullSessionId,
          "payment_methods",
        );
        return null;
      }

      if (section === "payment_approval") {
        state.data.pendingSection = null;
        state.data.pendingPart = 0;
        state.data.sectionBuffer = null;
        await this.router.navigateTo(
          interaction,
          state.data.fullSessionId,
          "payment_approval_config",
        );
        return null;
      }

      const config = state.data.config ?? {};
      const modal = this.buildModalPart(section, partIndex, config, sid);
      if (modal) {
        state.data.pendingSection = section;
        state.data.pendingPart = partIndex;
        if (partIndex === 0) {
          state.data.sectionBuffer = {};
        }
        await interaction.showModal(modal);
      }
      return state;
    }

    return state;
  }

  public async handleModalSubmit(
    interaction: ModalSubmitInteraction,
    state: ViewState,
  ): Promise<void> {
    const parts = interaction.customId.split(":");
    const raw = parts[3];
    const partIndex = raw.includes("_p")
      ? parseInt(raw.split("_p")[1])
      : 0;
    const section = raw.includes("_p") ? raw.split("_p")[0] : raw;

    if (!section) return;

    const fields = this.extractFieldValues(interaction);
    const modalParts = MODAL_PARTS[section];
    const isLastPart = !modalParts || partIndex >= modalParts.length - 1;

    if (isLastPart) {
      const merged = { ...(state.data.sectionBuffer ?? {}), ...fields };

      const validationError = this.validateSection(section, merged);
      if (validationError) {
        state.data.sectionBuffer = null;
        state.data.pendingSection = null;
        state.data.pendingPart = 0;

        const config = state.data.config ?? {};

        const embed = this.factory.embed({
          title: "⚠️ Erro de Validação",
          description: validationError,
          color: 0xef4444,
        });

        const sid = state.data.sessionId;
        const rows = [
          this.factory.row(
            this.factory.button({
              customId: `orbit:back:${sid}`,
              label: "Voltar",
              emoji: "◀️",
              style: ButtonStyle.Secondary,
            }),
          ),
        ];

        await interaction.deferUpdate();
        await interaction.editReply({ embeds: [embed], components: rows });
        return;
      }

      state.data.sectionBuffer = null;
      state.data.pendingSection = null;
      state.data.pendingPart = 0;

      const sectionUpdaters: Record<string, (guildId: string, data: any) => any> = {
        channels: (gid, data) => this.configService.updateChannels(gid, data),
        roles: (gid, data) => this.configService.updateRoles(gid, data),
        embeds: (gid, data) => this.configService.updateEmbeds(gid, data),
        appearance: (gid, data) => this.configService.updateAppearance(gid, data),
        messages: (gid, data) => this.configService.updateMessages(gid, data),
        tickets: (gid, data) => this.configService.updateTickets(gid, data),
      };

      const updater = sectionUpdaters[section];
      if (updater) {
        await updater(state.data.guildId, merged);
      }

      const config = await this.configService.getConfig(state.data.guildId);
      state.data.config = config;

      await interaction.deferUpdate();
      await interaction.editReply(this.render(state));
    } else {
      state.data.sectionBuffer = { ...(state.data.sectionBuffer ?? {}), ...fields };
      state.data.pendingPart = partIndex + 1;
      state.data.pendingSection = section;

      await interaction.deferUpdate();
      await interaction.editReply(this.render(state));
    }
  }

  private buildModalPart(
    section: string,
    partIndex: number,
    config: any,
    sid: string,
  ): any {
    const modalParts = MODAL_PARTS[section];
    if (!modalParts || !modalParts[partIndex]) return null;

    const part = modalParts[partIndex];
    const sectionConfig = config[section] ?? {};

    const modalFields = part.fields.map((f) => {
      let value = f.value;
      if (value === undefined) {
        value = sectionConfig[f.key]?.toString() ?? "";
      }

      return {
        customId: f.key,
        label: f.label.slice(0, 45),
        placeholder: f.placeholder?.slice(0, 100) ?? "",
        required: false,
        maxLength: 1000,
        style: f.style ?? 1,
        value,
      };
    });

    const suffix = partIndex > 0 ? `${section}_p${partIndex}` : section;
    const customId = `orbit:settings_submit:${sid}:${suffix}`;

    return this.factory.modal({
      customId,
      title: part.title.slice(0, 45),
      fields: modalFields,
    });
  }

  private validateSection(section: string, data: Record<string, any>): string | null {
    if (section === "channels") {
      const result = this.configService.validateChannels(data);
      if (!result.valid) return result.errors.join("\n");
    }
    if (section === "roles") {
      const result = this.configService.validateRoles(data);
      if (!result.valid) return result.errors.join("\n");
    }
    if (section === "appearance") {
      const result = this.configService.validateHexColors(data);
      if (!result.valid) return result.errors.join("\n");
    }
    if (section === "embeds") {
      const colorFields: Record<string, string | null | undefined> = {};
      if (data.color) colorFields.color = data.color;
      if (Object.keys(colorFields).length > 0) {
        const result = this.configService.validateHexColors(colorFields);
        if (!result.valid) return result.errors.join("\n");
      }
    }
    if (section === "tickets") {
      const result = this.configService.validateTicketConfig(data);
      if (!result.valid) return result.errors.join("\n");
    }
    return null;
  }

  private extractFieldValues(
    interaction: ModalSubmitInteraction,
  ): Record<string, any> {
    const fields: Record<string, any> = {};
    for (const key of interaction.fields.fields.keys()) {
      let value: any = interaction.fields.getTextInputValue(key);
      if (value === "") {
        value = null;
      }
      if (BOOLEAN_KEYS.has(key)) {
        value = value === "sim" || value === "true";
      }
      if (INT_KEYS.has(key)) {
        value = value ? parseInt(value as string) : null;
      }
      fields[key] = value;
    }
    return fields;
  }
}
