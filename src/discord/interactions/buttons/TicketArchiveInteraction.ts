import { ButtonInteraction, MessageFlags, TextChannel } from "discord.js";
import { Container } from "../../../app/container/Container";
import { TicketRepository } from "../../../domain/repositories/TicketRepository";
import { TicketService } from "../../../domain/services/ticket/TicketService";
import { Logger, LogCategory } from "../../../database/utils/Logger";

export class TicketArchiveInteraction {
  public readonly customId = "ticket_archive";

  public async execute(interaction: ButtonInteraction): Promise<void> {
    try {
      const ticketRepository = Container.resolve(TicketRepository);
      const ticketService = Container.resolve(TicketService);

      const ticket = await ticketRepository.findByChannel(interaction.channelId);
      if (!ticket) {
        await interaction.reply({ content: "❌ Ticket não encontrado.", flags: MessageFlags.Ephemeral });
        return;
      }

      await ticketService.archive(ticket._id.toString());

      if (interaction.channel instanceof TextChannel) {
        await interaction.channel.edit({
          name: `arquivado-${interaction.channel.name}`.substring(0, 100),
          permissionOverwrites: [
            ...interaction.channel.permissionOverwrites.cache.values(),
          ],
        }).catch(() => {});
      }

      await interaction.reply({ content: "📦 Ticket arquivado.", flags: MessageFlags.Ephemeral });

      Logger.info(
        `Ticket ${ticket._id} arquivado por ${interaction.user.id}`,
        LogCategory.TICKET,
        "TicketArchiveInteraction",
      );
    } catch (error: any) {
      Logger.error(`Erro ao arquivar ticket: ${error.message}`, LogCategory.TICKET, "TicketArchiveInteraction");
      if (!interaction.replied) {
        await interaction.reply({ content: "❌ Erro ao arquivar.", flags: MessageFlags.Ephemeral });
      }
    }
  }
}