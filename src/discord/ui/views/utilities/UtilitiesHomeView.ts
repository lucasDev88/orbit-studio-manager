import { ButtonStyle, MessageComponentInteraction } from "discord.js";
import { BaseView, ViewRenderResult } from "../../../../app/ui/BaseView";
import { ViewState } from "../../../../app/ui/StateManager";
import { Router } from "../../../../app/ui/Router";

const CATEGORIES = [
  { id: "members", label: "Membros", emoji: "👥" },
  { id: "announcements", label: "Anúncios", emoji: "📢" },
  { id: "messages", label: "Mensagens", emoji: "💬" },
  { id: "moderation", label: "Moderação", emoji: "🛠" },
  { id: "roles", label: "Cargos", emoji: "🎭" },
  { id: "server", label: "Servidor", emoji: "📝" },
];

export class UtilitiesHomeView extends BaseView {
  public readonly name = "utilities";

  constructor(
    factory: any,
    private readonly router: Router,
  ) {
    super(factory);
  }

  public render(state: ViewState): ViewRenderResult {
    const sid = state.data.sessionId;

    const embed = this.factory.embed({
      title: "🔧 Utilitários",
      description: "Escolha uma categoria de ferramentas administrativas.",
      footer: "Orbit Studio · Utilitários",
    });

    const rows = [];
    for (let i = 0; i < CATEGORIES.length; i += 3) {
      const buttons = CATEGORIES.slice(i, i + 3).map((cat) =>
        this.factory.button({
          customId: `orbit:util_nav:${sid}:${cat.id}`,
          label: cat.label,
          emoji: cat.emoji,
          style: ButtonStyle.Secondary,
        }),
      );
      rows.push(this.factory.row(...buttons));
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

    if (action === "util_nav") {
      const target = parts[3];
      const viewMap: Record<string, string> = {
        members: "util_members",
        announcements: "util_announcements",
        messages: "util_messages",
        moderation: "util_moderation",
        roles: "util_roles",
        server: "util_server",
      };
      const viewName = viewMap[target];
      if (viewName) {
        await this.router.navigateTo(interaction, state.data.fullSessionId, viewName);
      }
      return null;
    }

    return state;
  }
}
