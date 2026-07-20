import { Schema, model, Document, Types } from "mongoose";

export enum DeliveryType {
  FILE = "file",
  LINK = "link",
  TEXT = "text",
  GITHUB = "github",
  DRIVE = "drive",
  FIGMA = "figma",
  OTHER = "other",
}

export interface IDelivery extends Document {
  orderId: Types.ObjectId;
  guildId: string;
  deliveredBy: string;
  type: DeliveryType;
  content: string;
  note?: string;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

const DeliverySchema = new Schema<IDelivery>(
  {
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true },
    guildId: { type: String, required: true },
    deliveredBy: { type: String, required: true },
    type: {
      type: String,
      enum: Object.values(DeliveryType),
      required: true,
    },
    content: { type: String, required: true },
    note: { type: String, default: null },
    version: { type: Number, default: 1 },
  },
  { timestamps: true },
);

export const Delivery = model<IDelivery>("Delivery", DeliverySchema);