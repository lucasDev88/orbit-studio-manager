import {
  ActionRowBuilder,
  MessageFlags,
  ModalBuilder,
  StringSelectMenuInteraction,
  TextInputBuilder,
  TextInputStyle,
} from "discord.js";

import { Container } from "../../../app/container/Container";
import { ServiceService } from "../../../domain/services/ServiceService";
import { IService } from "../../../domain/models/Service";

export class ServiceSelectInteraction {
  public readonly customId = "service_select";

  public async execute(interaction: StringSelectMenuInteraction): Promise<void> {
    const serviceId = interaction.values[0];
    const serviceService = Container.resolve(ServiceService);

    const service = await serviceService.findById(serviceId);

    if (!service) {
      await interaction.reply({
        content: "❌ Serviço não encontrado.",

        flags: MessageFlags.Ephemeral,
      });

      return;
    }

    const modal = this.buildBriefingModal(service);

    await interaction.showModal(modal);
  }

  private buildBriefingModal(service: IService): ModalBuilder {
    const modal = new ModalBuilder()
      .setCustomId(`service_modal_${service._id}`)
      .setTitle(service.name.slice(0, 45));

    const questions = service.questions.slice(0, 5);

    const rows = questions.map((q) => {
      const input = new TextInputBuilder()
        .setCustomId(`q_${q.order}`)
        .setLabel(q.text.slice(0, 45))
        .setStyle(
          q.type === "LONG_TEXT"
            ? TextInputStyle.Paragraph
            : TextInputStyle.Short,
        )
        .setRequired(q.required);

      if (q.placeholder) {
        input.setPlaceholder(q.placeholder.slice(0, 100));
      }

      return new ActionRowBuilder<TextInputBuilder>().addComponents(input);
    });

    modal.addComponents(...rows);

    return modal;
  }
}
