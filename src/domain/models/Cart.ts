import { Schema, model, Document, Types } from "mongoose";
import { PriceType } from "./Service";

export interface ICartItem {
  serviceId: Types.ObjectId;
  name: string;
  emoji: string;
  priceType: PriceType;
  fixedPrice?: number;
  minPrice?: number;
  maxPrice?: number;
}

export interface ICart extends Document {
  customerId: string;
  guildId: string;
  panelId: Types.ObjectId;
  item: ICartItem;
  briefing: { question: string; answer: string }[];
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const CartSchema = new Schema<ICart>(
  {
    customerId: { type: String, required: true },
    guildId: { type: String, required: true },
    panelId: { type: Schema.Types.ObjectId, ref: "SalesPanel", required: true },

    item: {
      serviceId: {
        type: Schema.Types.ObjectId,
        ref: "Service",
        required: true,
      },
      name: { type: String, required: true },
      emoji: { type: String, default: "📦" },
      priceType: {
        type: String,
        enum: Object.values(PriceType),
        required: true,
      },
      fixedPrice: { type: Number, default: null },
      minPrice: { type: Number, default: null },
      maxPrice: { type: Number, default: null },
    },

    briefing: [
      {
        question: String,
        answer: String,
        _id: false,
      },
    ],

    // TTL index — Mongo remove automaticamente após expiresAt
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);

// TTL index — expiração automática
CartSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const Cart = model<ICart>("Cart", CartSchema);
