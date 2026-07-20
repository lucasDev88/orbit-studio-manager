import {
  InteractionReplyOptions,
  InteractionDeferReplyOptions,
  MessageFlags,
  ModalBuilder,
} from "discord.js";
import { Logger, LogCategory } from "../../database/utils/Logger";

type AnyInteraction = import("discord.js").Interaction;

export class InteractionHelper {
  private static canReply(interaction: AnyInteraction): boolean {
    return "reply" in interaction && typeof (interaction as any).reply === "function";
  }

  private static isResponded(interaction: AnyInteraction): boolean {
    return !!(interaction as any).replied || !!(interaction as any).deferred;
  }

  public static async reply(
    interaction: AnyInteraction,
    options: InteractionReplyOptions,
  ): Promise<boolean> {
    if (this.isResponded(interaction) || !this.canReply(interaction)) return false;

    try {
      await (interaction as any).reply(options);
      return true;
    } catch {
      return false;
    }
  }

  public static async deferReply(
    interaction: AnyInteraction,
    options?: InteractionDeferReplyOptions,
  ): Promise<boolean> {
    if (this.isResponded(interaction) || !this.canReply(interaction)) return false;

    try {
      await (interaction as any).deferReply(options);
      return true;
    } catch {
      return false;
    }
  }

  public static async deferUpdate(interaction: AnyInteraction): Promise<boolean> {
    if (this.isResponded(interaction) || !this.canReply(interaction)) return false;

    try {
      await (interaction as any).deferUpdate();
      return true;
    } catch {
      return false;
    }
  }

  public static async editReply(
    interaction: AnyInteraction,
    options: any,
  ): Promise<boolean> {
    if (!this.isResponded(interaction)) return false;

    try {
      await (interaction as any).editReply(options);
      return true;
    } catch {
      return false;
    }
  }

  public static async followUp(
    interaction: AnyInteraction,
    options: any,
  ): Promise<boolean> {
    if (!this.isResponded(interaction)) return false;

    try {
      await (interaction as any).followUp(options);
      return true;
    } catch {
      return false;
    }
  }

  public static async showModal(
    interaction: AnyInteraction,
    modal: ModalBuilder,
  ): Promise<boolean> {
    if (this.isResponded(interaction) || !this.canReply(interaction)) return false;

    try {
      await (interaction as any).showModal(modal);
      return true;
    } catch {
      return false;
    }
  }

  public static async handleError(
    interaction: AnyInteraction,
    error: unknown,
    context: string,
  ): Promise<void> {
    const message = error instanceof Error ? error.message : String(error);
    const errorContent = "❌ Ocorreu um erro inesperado. Tente novamente.";

    Logger.error(
      `[${context}] ${message}`,
      LogCategory.ERROR,
      "InteractionHelper",
    );

    if (this.isResponded(interaction)) {
      try {
        await (interaction as any).editReply({
          content: errorContent,
          embeds: [],
          components: [],
        });
      } catch {
        try {
          await (interaction as any).followUp({
            content: errorContent,
            flags: MessageFlags.Ephemeral,
          });
        } catch {}
      }
    } else if (this.canReply(interaction)) {
      try {
        await (interaction as any).reply({
          content: errorContent,
          flags: MessageFlags.Ephemeral,
        });
      } catch {}
    }
  }
}
