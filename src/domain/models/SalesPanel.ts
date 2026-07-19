import { Schema, model, Document, Types } from "mongoose";

export interface ISalesPanelEmbed {
  title: string;
  description: string;
  color: string;
  banner?: string;
  thumbnail?: string;
  footer?: string;
}

export interface ISalesPanel extends Document {
  name: string;
  guildId: string;
  channelId: string;
  messageId?: string;
  categoryIds: Types.ObjectId[];
  serviceIds: Types.ObjectId[];
  embed: ISalesPanelEmbed;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const SalesPanelSchema = new Schema<ISalesPanel>(
  {
    name: { type: String, required: true },
    guildId: { type: String, required: true },
    channelId: { type: String, required: true },
    messageId: { type: String, default: null },

    categoryIds: [
      { type: Schema.Types.ObjectId, ref: "Category", default: [] },
    ],
    serviceIds: [{ type: Schema.Types.ObjectId, ref: "Service", default: [] }],

    embed: {
      title: { type: String, default: "🚀 Orbit Studio" },
      description: { type: String, default: "Escolha um serviço abaixo." },
      color: { type: String, default: "#8B5CF6" },
      banner: { type: String, default: null },
      thumbnail: { type: String, default: null },
      footer: { type: String, default: "Orbit Studio" },
    },

    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export const SalesPanel = model<ISalesPanel>("SalesPanel", SalesPanelSchema);
