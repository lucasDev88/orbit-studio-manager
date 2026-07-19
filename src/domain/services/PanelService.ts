import {
  ActionRowBuilder,
  ButtonBuilder,
  Channel,
  Client,
  EmbedBuilder,
  StringSelectMenuBuilder,
  TextChannel,
} from "discord.js";
import { Types } from "mongoose";
import { PanelRepository } from "../repositories/PanelRepository";
import { ServiceRepository } from "../repositories/ServiceRepository";
import { CategoryRepository } from "../repositories/CategoryRepository";
import { ISalesPanel, SalesPanel } from "../models/SalesPanel";
import { IService } from "../models/Service";
import { Logger, LogCategory } from "../../database/utils/Logger";

export class PanelService {
  constructor(
    private readonly panelRepository: PanelRepository,
    private readonly serviceRepository: ServiceRepository,
    private readonly categoryRepository: CategoryRepository,
  ) {}

  public async create(data: {
    name: string;
    guildId: string;
    channelId: string;
  }): Promise<ISalesPanel> {
    const panel = await this.panelRepository.create(data);

    Logger.success(
      `Painel criado: ${panel.name}`,
      LogCategory.SYSTEM,
      "PanelService",
    );

    return panel;
  }

  public async findAll(guildId: string): Promise<ISalesPanel[]> {
    return await this.panelRepository.findAll(guildId);
  }

  public async findById(id: string): Promise<ISalesPanel | null> {
    return await this.panelRepository.findById(id);
  }

  public async update(
    id: string,
    data: Partial<ISalesPanel>,
  ): Promise<ISalesPanel | null> {
    return await this.panelRepository.update(id, data);
  }

  public async delete(id: string): Promise<void> {
    await this.panelRepository.delete(id);
    Logger.warn(`Painel deletado: ${id}`, LogCategory.SYSTEM, "PanelService");
  }

  public async toggleStatus(id: string): Promise<ISalesPanel | null> {
    return await this.panelRepository.toggleStatus(id);
  }

  public async addService(
    panelId: string,
    serviceId: string,
  ): Promise<ISalesPanel | null> {
    const panel = await this.panelRepository.findById(panelId);
    if (!panel) return null;

    const already = panel.serviceIds.some((s) => s.toString() === serviceId);
    if (already) return panel;

    // ✅ Usa updateOne direto para evitar problemas com documento populado
    await SalesPanel.updateOne(
      { _id: panelId },
      { $addToSet: { serviceIds: new Types.ObjectId(serviceId) } },
    );

    return await this.panelRepository.findById(panelId);
  }

  public async removeService(
    panelId: string,
    serviceId: string,
  ): Promise<ISalesPanel | null> {
    await SalesPanel.updateOne(
      { _id: panelId },
      { $pull: { serviceIds: new Types.ObjectId(serviceId) } },
    );

    return await this.panelRepository.findById(panelId);
  }

  public async addCategory(
    panelId: string,
    categoryId: string,
  ): Promise<ISalesPanel | null> {
    await SalesPanel.updateOne(
      { _id: panelId },
      { $addToSet: { categoryIds: new Types.ObjectId(categoryId) } },
    );

    return await this.panelRepository.findById(panelId);
  }

  public async removeCategory(
    panelId: string,
    categoryId: string,
  ): Promise<ISalesPanel | null> {
    await SalesPanel.updateOne(
      { _id: panelId },
      { $pull: { categoryIds: new Types.ObjectId(categoryId) } },
    );

    return await this.panelRepository.findById(panelId);
  }

  /**
   * Publica o painel no canal do Discord.
   * Constrói o embed e o select menu de serviços e envia a mensagem.
   */
  public async publish(
    panelId: string,
    client: Client,
  ): Promise<ISalesPanel | null> {
    const panel = await this.panelRepository.findById(panelId);
    if (!panel) throw new Error("Painel não encontrado.");

    const channel = await client.channels
      .fetch(panel.channelId)
      .catch(() => null);

    if (!channel || !channel.isTextBased()) {
      throw new Error("Canal inválido ou sem permissão de envio.");
    }

    const textChannel = channel as TextChannel;

    // Busca serviços do painel
    const services = await this.resolveServices(panel);

    if (services.length === 0) {
      throw new Error("O painel não possui serviços ativos para exibir.");
    }

    const embed = this.buildEmbed(panel);
    const components = this.buildComponents(panel, services);

    // Se já tem mensagem publicada, tenta editar
    if (panel.messageId) {
      try {
        const existing = await textChannel.messages.fetch(panel.messageId);
        await existing.edit({ embeds: [embed], components });
        Logger.info(
          `Painel atualizado: ${panel.name}`,
          LogCategory.SYSTEM,
          "PanelService",
        );
        return panel;
      } catch {
        // Mensagem não existe mais, publica nova
      }
    }

    const message = await textChannel.send({ embeds: [embed], components });
    await this.panelRepository.setMessageId(panelId, message.id);

    Logger.success(
      `Painel publicado: ${panel.name}`,
      LogCategory.SYSTEM,
      "PanelService",
    );

    return await this.panelRepository.findById(panelId);
  }

  private async resolveServices(panel: ISalesPanel): Promise<IService[]> {
    const serviceSet = new Map<string, IService>();

    // serviceIds já vêm populados pelo findById
    for (const s of panel.serviceIds) {
      const service = s as any;
      if (service.active && service.available) {
        serviceSet.set(service._id.toString(), service);
      }
    }

    // categoryIds também vêm populados
    for (const c of panel.categoryIds) {
      const category = c as any;
      const services = await this.serviceRepository.findByCategory(
        category._id?.toString() ?? category.toString(),
      );
      for (const service of services) {
        if (!serviceSet.has(service._id.toString())) {
          serviceSet.set(service._id.toString(), service);
        }
      }
    }

    return Array.from(serviceSet.values());
  }

  private buildEmbed(panel: ISalesPanel): EmbedBuilder {
    const color = parseInt(panel.embed.color.replace("#", ""), 16);

    const embed = new EmbedBuilder()
      .setTitle(panel.embed.title)
      .setDescription(panel.embed.description)
      .setColor(color);

    if (panel.embed.footer) embed.setFooter({ text: panel.embed.footer });
    if (panel.embed.thumbnail) embed.setThumbnail(panel.embed.thumbnail);
    if (panel.embed.banner) embed.setImage(panel.embed.banner);

    return embed;
  }

  private buildComponents(
    panel: ISalesPanel,
    services: IService[],
  ): ActionRowBuilder<StringSelectMenuBuilder>[] {
    const selectMenu = new StringSelectMenuBuilder()
      .setCustomId(`panel_select:${panel._id}`)
      .setPlaceholder("Selecione um serviço")
      .addOptions(
        services.slice(0, 25).map((s) => ({
          label: s.name,
          value: s._id.toString(),
          description: s.description?.substring(0, 100) || undefined,
          emoji: s.emoji ?? "📦",
        })),
      );

    return [
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(selectMenu),
    ];
  }
}
