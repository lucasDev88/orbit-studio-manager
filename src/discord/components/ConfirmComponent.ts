import { ButtonStyle } from "discord.js";
import { ComponentFactory } from "../../app/ui/ComponentFactory";

export interface ConfirmConfig {
  title: string;
  description: string;
  warning?: string;
  confirmLabel?: string;
  cancelLabel?: string;
}

export function buildConfirmEmbed(factory: ComponentFactory, config: ConfirmConfig) {
  return factory.embed({
    title: `⚠️ ${config.title}`,
    description: [
      config.description,
      "",
      config.warning ? `> ${config.warning}` : "",
      "",
      "**Tem certeza que deseja continuar?**",
    ]
      .filter(Boolean)
      .join("\n"),
    color: 0xff4444,
    footer: "Esta ação não pode ser desfeita.",
  });
}

export function buildConfirmButtons(factory: ComponentFactory, sid: string) {
  return factory.row(
    factory.button({
      customId: `orbit:confirm_yes:${sid}`,
      label: "Confirmar",
      emoji: "✅",
      style: ButtonStyle.Danger,
    }),
    factory.button({
      customId: `orbit:confirm_no:${sid}`,
      label: "Cancelar",
      emoji: "❌",
      style: ButtonStyle.Secondary,
    }),
  );
}

export function isConfirmAction(action: string): boolean {
  return action === "confirm_yes" || action === "confirm_no";
}

export function hasPendingConfirmation(data: Record<string, any>): boolean {
  return !!data.pendingConfirmation;
}

export function createConfirmState(
  state: any,
  config: ConfirmConfig,
): any {
  return {
    ...state,
    data: { ...state.data, pendingConfirmation: config },
  };
}

export function clearConfirmState(state: any): any {
  const { pendingConfirmation, ...rest } = state.data;
  return { ...state, data: rest };
}
