import { ISalesPanel, SalesPanel } from "../models/SalesPanel";

export class PanelRepository {
  public async create(data: Partial<ISalesPanel>): Promise<ISalesPanel> {
    return await SalesPanel.create(data);
  }

  public async findAll(guildId: string): Promise<ISalesPanel[]> {
    return await SalesPanel.find({ guildId }).sort({ createdAt: -1 });
  }

  public async findById(id: string): Promise<ISalesPanel | null> {
    return await SalesPanel.findById(id)
      .populate("categoryIds")
      .populate("serviceIds");
  }

  public async findByChannel(channelId: string): Promise<ISalesPanel | null> {
    return await SalesPanel.findOne({ channelId, active: true });
  }

  public async update(id: string, data: Partial<ISalesPanel>): Promise<ISalesPanel | null> {
    return await SalesPanel.findByIdAndUpdate(id, data, { new: true });
  }

  public async delete(id: string): Promise<void> {
    await SalesPanel.findByIdAndDelete(id);
  }

  public async setMessageId(id: string, messageId: string): Promise<ISalesPanel | null> {
    return await SalesPanel.findByIdAndUpdate(id, { messageId }, { new: true });
  }

  public async toggleStatus(id: string): Promise<ISalesPanel | null> {
    const panel = await SalesPanel.findById(id);
    if (!panel) return null;
    panel.active = !panel.active;
    await panel.save();
    return panel;
  }
}