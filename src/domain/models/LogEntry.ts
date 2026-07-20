import { Schema, model, Document } from "mongoose";

export enum LogCategory {
  PURCHASE = "purchase",
  PAYMENT = "payment",
  TICKET = "ticket",
  ADMIN = "admin",
  CONFIG = "config",
  ERROR = "error",
  SYSTEM = "system",
}

export interface ILogEntry extends Document {
  category: LogCategory;
  message: string;
  context?: string;
  userId?: string;
  guildId?: string;
  metadata?: Record<string, any>;
  createdAt: Date;
}

const LogEntrySchema = new Schema<ILogEntry>(
  {
    category: {
      type: String,
      enum: Object.values(LogCategory),
      required: true,
      index: true,
    },
    message: { type: String, required: true },
    context: { type: String, default: null },
    userId: { type: String, default: null },
    guildId: { type: String, default: null },
    metadata: { type: Schema.Types.Mixed, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

LogEntrySchema.index({ createdAt: -1 });
LogEntrySchema.index({ category: 1, createdAt: -1 });

export const LogEntry = model<ILogEntry>("LogEntry", LogEntrySchema);
