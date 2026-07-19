import {
  ActionRowBuilder,
  ButtonBuilder,
  EmbedBuilder,
  MessageComponentInteraction,
  StringSelectMenuBuilder,
} from "discord.js";
import { ComponentFactory } from "./ComponentFactory";
import { ViewState } from "./StateManager";

export interface ViewRenderResult {
  embeds: EmbedBuilder[];
  components: ActionRowBuilder<ButtonBuilder | StringSelectMenuBuilder>[];
}

/**
 * Contrato que toda View da Orbit UI deve implementar.
 *
 * Regras (ADR-06):
 * - Views são stateless entre requisições.
 * - Estado vem sempre do StateManager, nunca de propriedades de instância.
 * - render() e handleAction() recebem o estado atual e devolvem o próximo estado + render.
 */
export abstract class BaseView {
  protected readonly factory: ComponentFactory;

  /** Nome único da view — usado pelo ViewManager para registrar e resolver */
  public abstract readonly name: string;

  constructor(factory: ComponentFactory) {
    this.factory = factory;
  }

  /**
   * Monta o embed e os componentes da tela.
   * Chamado sempre que a view precisa ser exibida ou atualizada.
   */
  public abstract render(state: ViewState): ViewRenderResult;

  /**
   * Processa uma ação do usuário (botão, select menu).
   * Deve retornar o próximo estado da sessão.
   */
  public abstract handleAction(
    interaction: MessageComponentInteraction,
    state: ViewState,
  ): Promise<ViewState | null>;

  /**
   * Chamado quando a view entra na stack (navegação para ela).
   * Útil para carregar dados iniciais no state.data.
   */
  public async onEnter(state: ViewState): Promise<ViewState> {
    return state; // padrão: não faz nada, cada view sobrescreve se precisar
  }

  /**
   * Chamado quando a view sai da stack (navegação para outra).
   * Útil para limpar dados temporários do state.data.
   */
  public async onExit(state: ViewState): Promise<ViewState> {
    return state; // padrão: não faz nada
  }
}
