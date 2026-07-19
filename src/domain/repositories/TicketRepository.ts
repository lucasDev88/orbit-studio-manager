import { Types } from "mongoose";
import { Ticket, ITicket, TicketStatus } from "../models/Ticket";

export class TicketRepository {
  public async create(data: Partial<ITicket>): Promise<ITicket> {
    return await Ticket.create(data);
  }

  public async findById(id: string): Promise<ITicket | null> {
    return await Ticket.findById(id);
  }

  public async findByChannel(channelId: string): Promise<ITicket | null> {
    return await Ticket.findOne({ channelId });
  }

  public async findByOrder(orderId: Types.ObjectId | string): Promise<ITicket | null> {
    return await Ticket.findOne({ orderId });
  }

  public async findOpenByOwner(ownerId: string): Promise<ITicket[]> {
    return await Ticket.find({
      ownerId,
      status: { $in: [TicketStatus.OPEN, TicketStatus.CLAIMED] },
    });
  }

  public async findByGuild(guildId: string): Promise<ITicket[]> {
    return await Ticket.find({ guildId }).sort({ createdAt: -1 });
  }

  public async updateStatus(id: string, status: TicketStatus): Promise<ITicket | null> {
    return await Ticket.findByIdAndUpdate(id, { status }, { new: true });
  }

  public async update(id: string, data: Partial<ITicket>): Promise<ITicket | null> {
    return await Ticket.findByIdAndUpdate(id, data, { new: true });
  }

  public async findOneAndUpdate(
    filter: Record<string, any>,
    update: Record<string, any>,
  ): Promise<ITicket | null> {
    return await Ticket.findOneAndUpdate(filter, update, { returnDocument: "after" });
  }

  public async delete(id: string): Promise<void> {
    await Ticket.findByIdAndDelete(id);
  }
}