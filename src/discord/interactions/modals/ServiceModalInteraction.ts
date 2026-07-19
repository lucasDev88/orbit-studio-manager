import {
  ChannelType,
  ModalSubmitInteraction,
} from "discord.js";

import { ServiceService } from "../../../domain/services/ServiceService";

import { OrderService } from "../../../domain/services/OrderService";

import { TicketService } from "../../../domain/services/ticket/TicketService";

import { Config } from "../../../database/config/Config";

export class ServiceModalInteraction {
  public readonly customId = "service_modal";

  private readonly serviceService: ServiceService;

  private readonly orderService: OrderService;
  private readonly ticketService: TicketService;

  public constructor() {
    this.serviceService = new ServiceService();

    this.orderService = new OrderService();
    this.ticketService = new TicketService();
  }

  public async execute(interaction: ModalSubmitInteraction): Promise<void> {
    const serviceId = interaction.customId.replace("service_modal_", "");

    const STAFF_ROLE_ID = Config.STAFF_ROLE_ID;

    const category = Config.TICKET_CATEGORY_ID;

    const service = await this.serviceService.getServiceById(serviceId);

    if (!service) {
      await interaction.reply({
        content: "❌ Serviço não encontrado.",

        ephemeral: true,
      });

      return;
    }

    const answers: {
      question: string;

      answer: string;
    }[] = [];

    service.questions.slice(0, 5).forEach((question, index) => {
      const answer = interaction.fields.getTextInputValue(`question_${index}`);

      answers.push({
        question,

        answer,
      });
    });

    const order = await this.orderService.createCustomerOrder({
      customerId: interaction.user.id,

      username: interaction.user.username,

      avatar: interaction.user.avatarURL() ?? undefined,

      serviceId: service._id,

      price: service.price,

      briefing: answers,
    });

    const ticket = await this.ticketService.createTicket(
      interaction.guild!,

      category,

      interaction.user.id,

      order,

      STAFF_ROLE_ID,
    );

    await interaction.reply({
      content:
        `✅ Pedido criado!\n\n` +
        `Código: **${order.code}**\n` +
        `Serviço: **${service.name}**`,

      ephemeral: true,
    });
  }
}
