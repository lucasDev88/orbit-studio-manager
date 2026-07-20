import { ActionRowBuilder, MessageFlags, ModalBuilder, StringSelectMenuInteraction, TextInputBuilder, TextInputStyle } from "discord.js";
import { CartService } from "../../../domain/services/CartService";
import { ServiceService } from "../../../domain/services/ServiceService";
import { Logger, LogCategory } from "../../../database/utils/Logger";
import { Container } from "../../../app/container/Container";
import { OrderService } from "../../../domain/services/OrderService";
import { TicketService } from "../../../domain/services/ticket/TicketService";

export class PanelSelectInteraction {
  public readonly customId = "panel_select";

  constructor(
    private readonly cartService: CartService,
    private readonly serviceService: ServiceService,
  ) {}

  public async execute(interaction: StringSelectMenuInteraction): Promise<void> {
    try {
      const parts = interaction.customId.split(":");
      const panelId = parts[1];
      const serviceId = interaction.values[0];

      const service = await this.serviceService.findById(serviceId);

      if (!service) {
        await interaction.reply({ content: "❌ Serviço não encontrado.", flags: MessageFlags.Ephemeral });
        return;
      }

      if (!service.available) {
        await interaction.reply({ content: "❌ Este serviço não está disponível no momento.", flags: MessageFlags.Ephemeral });
        return;
      }

      const cart = await this.cartService.create({
        customerId: interaction.user.id,
        guildId: interaction.guildId!,
        panelId,
        serviceId,
      });

      if (!service.questions || service.questions.length === 0) {
        await this.proceedToOrder(interaction, cart._id.toString());
        return;
      }

      const modal = this.buildBriefingModal(cart._id.toString(), service);
      await interaction.showModal(modal);

    } catch (error: any) {
      Logger.error(
        `Erro na seleção do painel: ${error.message}`,
        LogCategory.PURCHASE,
        "PanelSelectInteraction",
      );

      if (!interaction.replied && !interaction.deferred) {
        await interaction.reply({ content: "❌ Ocorreu um erro. Tente novamente.", flags: MessageFlags.Ephemeral });
      }
    }
  }

  private buildBriefingModal(cartId: string, service: any): ModalBuilder {
    const modal = new ModalBuilder()
      .setCustomId(`briefing_submit:${cartId}`)
      .setTitle(`📋 Briefing — ${service.name}`.substring(0, 45));

    const questions = service.questions.slice(0, 5);

    const rows = questions.map((q: any) => {
      const input = new TextInputBuilder()
        .setCustomId(`q_${q.order}`)
        .setLabel(q.text.substring(0, 45))
        .setStyle(q.type === "LONG_TEXT" ? TextInputStyle.Paragraph : TextInputStyle.Short)
        .setRequired(q.required);

      if (q.placeholder) input.setPlaceholder(q.placeholder.substring(0, 100));

      return new ActionRowBuilder<TextInputBuilder>().addComponents(input);
    });

    modal.addComponents(...rows);
    return modal;
  }

  private async proceedToOrder(interaction: any, cartId: string): Promise<void> {
    const { BriefingSubmitInteraction } = await import("../modals/BriefingSubmitInteraction.js");
    const handler = new BriefingSubmitInteraction(
      this.cartService,
      Container.resolve(OrderService),
      Container.resolve(TicketService),
      Container.resolve(ServiceService),
    );
    await handler.processOrder(interaction, cartId, []);
  }
}