import { ButtonInteraction, MessageFlags, TextChannel } from "discord.js";
import { Container } from "../../../app/container/Container";
import { TicketService } from "../../../domain/services/ticket/TicketService";
import { TicketRepository } from "../../../domain/repositories/TicketRepository";
import { TicketStatus } from "../../../domain/models/Ticket";
import { Logger, LogCategory } from "../../../database/utils/Logger";

export class TicketCloseInteraction {
  public readonly customId = "ticket_close";

  public async execute(interaction: ButtonInteraction): Promise<void> {
    try {
      const ticketRepository = Container.resolve(TicketRepository);
      const ticketService = Container.resolve(TicketService);

      const ticket = await ticketRepository.findByChannel(interaction.channelId);

      if (!ticket) {
        await interaction.reply({ content: "❌ Ticket não encontrado.", flags: MessageFlags.Ephemeral });
        return;
      }

      if (ticket.status === TicketStatus.CLOSED) {
        await interaction.reply({ content: "❌ Este ticket já está fechado.", flags: MessageFlags.Ephemeral });
        return;
      }

      await ticketService.close(ticket._id.toString(), interaction.user.id);

      await interaction.reply({ content: "🔒 Ticket fechado." });

      // Renomeia o canal para indicar fechado
    if (interaction.channel instanceof TextChannel) {
            await interaction.channel.edit({ 
            name: `fechado-${interaction.channel.name}`.substring(0, 100) 
        }).catch(() => {});
    }

      Logger.info(
        `Ticket ${ticket._id} fechado por ${interaction.user.id}`,
        LogCategory.TICKET,
        "TicketCloseInteraction",
      );
    } catch (error: any) {
      Logger.error(`Erro ao fechar ticket: ${error.message}`, LogCategory.TICKET, "TicketCloseInteraction");
      if (!interaction.replied) {
        await interaction.reply({ content: "❌ Erro ao fechar ticket.", flags: MessageFlags.Ephemeral });
      }
    }
  }
}