import {
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  StringSelectMenuInteraction,
} from "discord.js";

import { IService } from "../../domain/models/Service";

export class ModalService {
  /**
   * Abrir modal do serviço
   */
  public async openServiceModal(
    interaction: StringSelectMenuInteraction,

    service: IService,
  ): Promise<void> {
    const modal = new ModalBuilder();

    modal

      .setCustomId(`service_modal_${service._id}`)

      .setTitle(service.name.slice(0, 45));

    const questions = service.questions;

    /**
     * Discord permite no máximo 5 campos
     */
    questions.slice(0, 5).forEach((question, index) => {
      const input = new TextInputBuilder();

      input

        .setCustomId(`question_${index}`)

        .setLabel(question.slice(0, 45))

        .setStyle(TextInputStyle.Paragraph)

        .setRequired(true);

      const row = new ActionRowBuilder<TextInputBuilder>();

      row.addComponents(input);

      modal.addComponents(row);
    });

    await interaction.showModal(modal);
  }
}
