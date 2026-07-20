import { ButtonStyle, MessageComponentInteraction } from "discord.js";
import { BaseView, ViewRenderResult } from "../../../../app/ui/BaseView";
import { ViewState } from "../../../../app/ui/StateManager";
import { Router } from "../../../../app/ui/Router";
import { LogService } from "../../../../domain/services/LogService";
import { LogCategory } from "../../../../domain/models/LogEntry";

const PAGE_SIZE = 10;

const CATEGORY_LABELS: Record<LogCategory, string> = {
  [LogCategory.PURCHASE]: "Compras",
  [LogCategory.PAYMENT]: "Pagamentos",
  [LogCategory.TICKET]: "Tickets",
  [LogCategory.ADMIN]: "Administração",
  [LogCategory.CONFIG]: "Configuração",
  [LogCategory.ERROR]: "Erros",
  [LogCategory.SYSTEM]: "Sistema",
};

const CATEGORY_EMOJIS: Record<LogCategory, string> = {
  [LogCategory.PURCHASE]: "🛒",
  [LogCategory.PAYMENT]: "💳",
  [LogCategory.TICKET]: "🎫",
  [LogCategory.ADMIN]: "⚙️",
  [LogCategory.CONFIG]: "🔧",
  [LogCategory.ERROR]: "❌",
  [LogCategory.SYSTEM]: "ℹ️",
};

export class LogsView extends BaseView {
  public readonly name = "logs";

  constructor(
    factory: any,
    private readonly router: Router,
    private readonly logService: LogService,
  ) {
    super(factory);
  }

  public async onEnter(state: ViewState): Promise<ViewState> {
    const filter = state.data.logFilter ?? {};
    const page = state.data.logPage ?? 0;

    const [entries, total] = await Promise.all([
      this.logService.findByFilter({
        category: filter.category,
        limit: PAGE_SIZE,
        skip: page * PAGE_SIZE,
      }),
      this.logService.countByFilter({
        category: filter.category,
      }),
    ]);

    return {
      ...state,
      data: { ...state.data, logEntries: entries, logTotal: total },
    };
  }

  public render(state: ViewState): ViewRenderResult {
    const entries = state.data.logEntries ?? [];
    const total = state.data.logTotal ?? 0;
    const page = state.data.logPage ?? 0;
    const filter = state.data.logFilter ?? {};
    const sid = state.data.sessionId;
    const totalPages = Math.ceil(total / PAGE_SIZE);

    const embed = this.factory.embed({
      title: "📋 Logs do Sistema",
      description: entries.length === 0
        ? "Nenhum registro encontrado."
        : entries
            .slice(0, PAGE_SIZE)
            .map((e: any) => {
              const emoji = CATEGORY_EMOJIS[e.category as LogCategory] ?? "📄";
              const time = new Date(e.createdAt).toLocaleString("pt-BR");
              const ctx = e.context ? ` [${e.context}]` : "";
              const tag = filter.category
                ? ""
                : ` **${CATEGORY_LABELS[e.category as LogCategory] ?? e.category}**`;
              return `${emoji}${tag} \`${time}\`${ctx}\n${e.message}`;
            })
            .join("\n\n"),
      footer: `Página ${page + 1}/${totalPages} · ${total} registro(s)`,
    });

    const rows = [];

    const categoryOptions = Object.values(LogCategory).map((cat) => ({
      label: CATEGORY_LABELS[cat],
      value: cat,
      emoji: CATEGORY_EMOJIS[cat],
      default: filter.category === cat,
    }));

    rows.push(
      this.factory.row(
        this.factory.selectMenu({
          customId: `orbit:log_filter:${sid}`,
          placeholder: filter.category
            ? `Filtrando: ${CATEGORY_LABELS[filter.category as LogCategory]}`
            : "Filtrar por categoria",
          options: [
            { label: "Todas", value: "all", emoji: "📋", default: !filter.category },
            ...categoryOptions,
          ],
        }),
      ),
    );

    const navButtons = [];

    if (page > 0) {
      navButtons.push(
        this.factory.button({
          customId: `orbit:log_prev:${sid}`,
          label: "Anterior",
          emoji: "◀️",
          style: ButtonStyle.Secondary,
        }),
      );
    }

    if (page < totalPages - 1) {
      navButtons.push(
        this.factory.button({
          customId: `orbit:log_next:${sid}`,
          label: "Próxima",
          emoji: "▶️",
          style: ButtonStyle.Secondary,
        }),
      );
    }

    navButtons.push(
      this.factory.button({
        customId: `orbit:back:${sid}`,
        label: "Voltar",
        emoji: "◀️",
        style: ButtonStyle.Secondary,
      }),
    );

    rows.push(this.factory.row(...navButtons));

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

    if (action === "log_filter") {
      const value = (interaction as any).values[0];
      const filter: any = value === "all" ? {} : { category: value };
      const page = 0;

      const [entries, total] = await Promise.all([
        this.logService.findByFilter({
          category: filter.category,
          limit: PAGE_SIZE,
          skip: 0,
        }),
        this.logService.countByFilter({ category: filter.category }),
      ]);

      return {
        ...state,
        data: {
          ...state.data,
          logFilter: filter,
          logPage: page,
          logEntries: entries,
          logTotal: total,
        },
      };
    }

    if (action === "log_next" || action === "log_prev") {
      const page =
        action === "log_next"
          ? (state.data.logPage ?? 0) + 1
          : Math.max(0, (state.data.logPage ?? 0) - 1);

      const filter = state.data.logFilter ?? {};

      const [entries, total] = await Promise.all([
        this.logService.findByFilter({
          category: filter.category,
          limit: PAGE_SIZE,
          skip: page * PAGE_SIZE,
        }),
        this.logService.countByFilter({ category: filter.category }),
      ]);

      return {
        ...state,
        data: {
          ...state.data,
          logPage: page,
          logEntries: entries,
          logTotal: total,
        },
      };
    }

    return state;
  }
}
