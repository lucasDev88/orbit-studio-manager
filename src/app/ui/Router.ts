import { MessageComponentInteraction } from "discord.js";
import { StateManager, ViewState } from "./StateManager";
import { ViewManager } from "./ViewManager";
import { Logger, LogCategory } from "../../database/utils/Logger";

const SESSION_EXPIRED_MESSAGE =
  "⏱️ Sua sessão expirou. Use `/orbit` novamente para continuar.";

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
        ephemeral: true,
      });
      return;
    }

    const fullSessionId = this.stateManager.resolveFullSessionId(shortId);

    if (!fullSessionId) {
      await interaction.reply({
        content: SESSION_EXPIRED_MESSAGE,
        ephemeral: true,
      });
      return;
    }

    const state = this.stateManager.get(fullSessionId);

    if (!state) {
      await interaction.reply({
        content: SESSION_EXPIRED_MESSAGE,
        ephemeral: true,
      });
      return;
    }

    // Ações que abrem modal NÃO podem ter deferUpdate antes
    const MODAL_ACTIONS = [
      "cat_form_open", 
      "prod_form_open", 
      "q_add",
      "panel_form_open",
      "embed_edit_open",   
      "embed_images_open",
      "ticket_set_price",
      "pix_form_open",
      "ticket_deliver",
      "ticket_request_revision",
    ];
    
    const action = parts[1];
    const isModalAction = MODAL_ACTIONS.includes(action);

    if (!isModalAction) {
      await interaction.deferUpdate();
    }

    try {
      const view = this.viewManager.resolve(state.currentView);
      const nextState = await view.handleAction(interaction, state);

      if (nextState === null) return;

      if (nextState.currentView !== state.currentView) {
        const currentView = this.viewManager.resolve(state.currentView);
        const nextView = this.viewManager.resolve(nextState.currentView);

        await currentView.onExit(state);
        const enteredState = await nextView.onEnter(nextState);

        this.stateManager.set(fullSessionId, enteredState);
        await interaction.editReply(nextView.render(enteredState));
        return;
      }

      this.stateManager.set(fullSessionId, nextState);

      // Se era ação de modal, não tenta editar reply (modal foi aberto)
      if (!isModalAction) {
        await interaction.editReply(view.render(nextState));
      }
    } catch (error) {
      Logger.error(
        `Erro ao despachar interação: ${error}`,
        LogCategory.SYSTEM,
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
            ephemeral: true,
          });
        }
      } catch (_) {}
    }
  }

  /**
   * Navega para uma view diferente programaticamente.
   * Usado dentro de handleAction quando a view decide para onde ir.
   */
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
    await interaction.editReply(prevView.render(enteredState));
  }
}
