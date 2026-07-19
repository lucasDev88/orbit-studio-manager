import { StringSelectMenuInteraction } from "discord.js";

import { ServiceService } from "../../../domain/services/ServiceService";

import { ModalService } from "../../services/ModalService";

export class ServiceSelectInteraction {
  public readonly customId = "service_select";

  private readonly serviceService: ServiceService;

  private readonly modalService: ModalService;

  public constructor() {
    this.serviceService = new ServiceService();

    this.modalService = new ModalService();
  }

  public async execute(
    interaction: StringSelectMenuInteraction,
  ): Promise<void> {
    const serviceId = interaction.values[0];

    const service = await this.serviceService.getServiceById(serviceId);

    if (!service) {
      await interaction.reply({
        content: "❌ Serviço não encontrado.",

        ephemeral: true,
      });

      return;
    }

    await this.modalService.openServiceModal(
      interaction,

      service,
    );
  }
}
