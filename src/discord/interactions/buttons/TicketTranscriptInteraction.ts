import { ButtonInteraction, MessageFlags, TextChannel } from "discord.js";
import { Container } from "../../../app/container/Container";
import { TicketRepository } from "../../../domain/repositories/TicketRepository";
import { TicketService } from "../../../domain/services/ticket/TicketService";
import { Logger, LogCategory } from "../../../database/utils/Logger";

export class TicketTranscriptInteraction {
  public readonly customId = "ticket_transcript";

  public async execute(interaction: ButtonInteraction): Promise<void> {
    try {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });

      const ticketRepository = Container.resolve(TicketRepository);
      const ticketService = Container.resolve(TicketService);

      const ticket = await ticketRepository.findByChannel(interaction.channelId);
      if (!ticket) {
        await interaction.editReply({ content: "❌ Ticket não encontrado." });
        return;
      }

      if (!(interaction.channel instanceof TextChannel)) {
        await interaction.editReply({ content: "❌ Canal inválido." });
        return;
      }

      const attachment = await ticketService.generateTranscript(interaction.channel);

      await interaction.editReply({
        content: "📄 Transcript gerado com sucesso.",
        files: [attachment],
      });

      Logger.info(
        `Transcript gerado: ${ticket._id} por ${interaction.user.id}`,
        LogCategory.TICKET,
        "TicketTranscriptInteraction",
      );
    } catch (error: any) {
      Logger.error(`Erro ao gerar transcript: ${error.message}`, LogCategory.TICKET, "TicketTranscriptInteraction");
      await interaction.editReply({ content: "❌ Erro ao gerar transcript." });
    }
  }
}