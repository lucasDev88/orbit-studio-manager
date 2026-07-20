import { MessageComponentInteraction, MessageFlags } from "discord.js";
import { StateManager, ViewState } from "./StateManager";
import { ViewManager } from "./ViewManager";
import { Logger, LogCategory } from "../../database/utils/Logger";

const SESSION_EXPIRED_MESSAGE =
  "⏱️ Sua sessão expirou. Use `/orbit` novamente para continuar.";

/** Garante que a interação tenha uma resposta inicial antes de editReply. */
async function ensureResponded(
  interaction: MessageComponentInteraction,
): Promise<void> {
  if (!interaction.replied && !interaction.deferred) {
    await interaction.deferUpdate();
  }
}

export class Router {
  constructor(
    private readonly viewManager: ViewManager,
    private readonly stateManager: StateManager,
  ) {}

  public async dispatch(
    interaction: MessageComponentInteraction,
  ): Promise<void> {
    const parts = interaction.customId.split(":");

    if (parts[0] !== "orbit") return;

    const shortId = parts[2];

    if (!shortId) {
      await interaction.reply({
        content: "❌ Interação inválida.",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const fullSessionId = this.stateManager.resolveFullSessionId(shortId);

    if (!fullSessionId) {
      await interaction.reply({
        content: SESSION_EXPIRED_MESSAGE,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const state = this.stateManager.get(fullSessionId);

    if (!state) {
      await interaction.reply({
        content: SESSION_EXPIRED_MESSAGE,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Router does NOT auto-defer here — the View decides how to respond.
    // Views that need showModal() must receive a fresh interaction.

    try {
      const view = this.viewManager.resolve(state.currentView);
      const nextState = await view.handleAction(interaction, state);

      if (nextState === null) return;

      this.stateManager.set(fullSessionId, nextState);

      if (nextState.currentView !== state.currentView) {
        const currentView = this.viewManager.resolve(state.currentView);
        const nextView = this.viewManager.resolve(nextState.currentView);

        await currentView.onExit(state);
        const enteredState = await nextView.onEnter(nextState);

        this.stateManager.set(fullSessionId, enteredState);
        await ensureResponded(interaction);
        await interaction.editReply(nextView.render(enteredState));
        return;
      }

      if (interaction.replied) return;

      if (!interaction.deferred) {
        await interaction.deferUpdate();
      }
      await interaction.editReply(view.render(nextState));
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      const stack = error instanceof Error ? error.stack : "";

      Logger.error(
        `[Router] ${errorMessage}\n` +
        `  Interaction: ${interaction.id}\n` +
        `  CustomId: ${interaction.customId}\n` +
        `  User: ${interaction.user.id}\n` +
        `  Guild: ${interaction.guildId}\n` +
        `  Replied: ${interaction.replied}\n` +
        `  Deferred: ${interaction.deferred}\n` +
        `  Stack: ${stack}`,
        LogCategory.ERROR,
        "Router",
      );

      try {
        if (interaction.replied || interaction.deferred) {
          await interaction.editReply({
            content: "❌ Ocorreu um erro inesperado. Tente novamente.",
            embeds: [],
            components: [],
          });
        } else {
          await interaction.reply({
            content: "❌ Ocorreu um erro inesperado. Tente novamente.",
            flags: MessageFlags.Ephemeral,
          });
        }
      } catch (_) {}
    }
  }

  public async navigateTo(
    interaction: MessageComponentInteraction,
    sessionId: string,
    targetView: string,
    data?: Record<string, any>,
  ): Promise<void> {
    const state = this.stateManager.get(sessionId);
    if (!state) return;

    const currentView = this.viewManager.resolve(state.currentView);
    const nextView = this.viewManager.resolve(targetView);

    await currentView.onExit(state);

    const nextState: ViewState = {
      currentView: targetView,
      stack: [...state.stack, state.currentView],
      data: { ...state.data, ...data },
    };

    const enteredState = await nextView.onEnter(nextState);
    this.stateManager.set(sessionId, enteredState);
    await ensureResponded(interaction);
    await interaction.editReply(nextView.render(enteredState));
  }

  public async navigateBack(
    interaction: MessageComponentInteraction,
    sessionId: string,
  ): Promise<void> {
    const state = this.stateManager.get(sessionId);
    if (!state || state.stack.length === 0) return;

    const stack = [...state.stack];
    const previousView = stack.pop()!;

    const currentView = this.viewManager.resolve(state.currentView);
    const prevView = this.viewManager.resolve(previousView);

    await currentView.onExit(state);

    const nextState: ViewState = {
      currentView: previousView,
      stack,
      data: state.data,
    };

    const enteredState = await prevView.onEnter(nextState);
    this.stateManager.set(sessionId, enteredState);
    await ensureResponded(interaction);
    await interaction.editReply(prevView.render(enteredState));
  }
}
