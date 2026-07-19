import { Schema, model, Document, Types } from "mongoose";

export enum TicketStatus {
  OPEN = "open",
  CLAIMED = "claimed",
  CLOSED = "closed",
  DELETED = "deleted",
  ARCHIVED = "archived",
}

export interface ITicket extends Document {
  orderId: Types.ObjectId;
  channelId: string;
  guildId: string;
  ownerId: string;
  claimedBy?: string;
  claimedAt?: Date;
  closedBy?: string;
  closedAt?: Date;
  status: TicketStatus;
  transcriptUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

const TicketSchema = new Schema<ITicket>(
  {
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true },
    channelId: { type: String, required: true, unique: true },
    guildId: { type: String, required: true },
    ownerId: { type: String, required: true },
    claimedBy: { type: String, default: null },
    claimedAt: { type: Date, default: null },
    closedBy: { type: String, default: null },
    closedAt: { type: Date, default: null },
    status: {
      type: String,
      enum: Object.values(TicketStatus),
      default: TicketStatus.OPEN,
    },
    transcriptUrl: { type: String, default: null },
  },
  { timestamps: true },
);

export const Ticket = model<ITicket>("Ticket", TicketSchema);