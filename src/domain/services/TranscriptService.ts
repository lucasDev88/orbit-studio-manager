import { TextChannel, Message } from "discord.js";
import { Logger, LogCategory } from "../../database/utils/Logger";

export interface TranscriptMessage {
  author: string;
  authorId: string;
  content: string;
  timestamp: Date;
  attachments: string[];
}

export class TranscriptService {
  /**
   * Coleta todas as mensagens do canal e gera um transcript em texto.
   */
  public async generate(channel: TextChannel): Promise<string> {
    const messages: Message[] = [];
    let lastId: string | undefined;

    // Busca todas as mensagens em batches de 100
    while (true) {
      const batch = await channel.messages.fetch({
        limit: 100,
        ...(lastId ? { before: lastId } : {}),
      });

      if (batch.size === 0) break;

      messages.push(...batch.values());
      lastId = batch.last()?.id;

      if (batch.size < 100) break;
    }

    // Ordena do mais antigo para o mais novo
    messages.sort((a, b) => a.createdTimestamp - b.createdTimestamp);

    const lines = messages
      .filter((m) => !m.author.bot || m.embeds.length > 0)
      .map((m) => {
        const time = m.createdAt.toLocaleString("pt-BR");
        const attachments = m.attachments.map((a) => a.url).join(", ");
        const embedInfo = m.embeds.length > 0 ? ` [${m.embeds.length} embed(s)]` : "";
        const attachInfo = attachments ? ` [Anexos: ${attachments}]` : "";
        return `[${time}] ${m.author.tag}: ${m.content}${embedInfo}${attachInfo}`;
      });

    Logger.info(
      `Transcript gerado: ${lines.length} mensagens`,
      LogCategory.TICKET,
      "TranscriptService",
    );

    return lines.join("\n");
  }
}