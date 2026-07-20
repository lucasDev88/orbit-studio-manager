import {
  ChatInputCommandInteraction,
  MessageFlags,
  SlashCommandBuilder,
  SlashCommandSubcommandsOnlyBuilder,
} from "discord.js";
import { BaseCommand } from "../../app/structures/BaseCommand";
import { OrbitClient } from "../../app/OrbitClient";
import { Router } from "../../app/ui/Router";
import { StateManager } from "../../app/ui/StateManager";
import { ViewManager } from "../../app/ui/ViewManager";
import { Container } from "../../app/container/Container";
import { nanoid } from "nanoid";

export default class OrbitCommand extends BaseCommand {
  public category = "admin";

  public readonly data: SlashCommandBuilder = new SlashCommandBuilder()
    .setName("orbit")
    .setDescription("Abre o painel administrativo da Orbit");

  public async execute(
    client: OrbitClient,
    interaction: ChatInputCommandInteraction,
  ): Promise<void> {
    const stateManager = Container.resolve(StateManager);
    const viewManager = Container.resolve(ViewManager);
    const router = Container.resolve(Router);

    // Responde efêmero para obter o messageId da reply
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const message = await interaction.fetchReply();

    // Monta a sessionId com userId + messageId (ADR-01 e ADR-02)
    const sessionId = stateManager.buildKey(interaction.user.id, message.id);
    const shortId = nanoid(6); // ID curto para o customId dos botões (ADR-02)

    // Estado inicial da sessão
    stateManager.set(sessionId, {
      currentView: "home",
      stack: [],
      data: {
        sessionId: shortId,
        fullSessionId: sessionId,
        guildId: interaction.guildId,
      },
    });

    stateManager.registerShortId(shortId, sessionId);

    const homeView = viewManager.resolve("home");
    const state = stateManager.get(sessionId)!;
    const enteredState = await homeView.onEnter(state);
    stateManager.set(sessionId, enteredState);
    const render = homeView.render(enteredState);

    await interaction.editReply({
      embeds: render.embeds,
      components: render.components,
    });
  }
}