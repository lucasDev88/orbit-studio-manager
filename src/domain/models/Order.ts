import { Schema, model, Document, Types } from "mongoose";

export enum OrderStatus {
  WAITING_QUOTE = "waiting_quote",
  WAITING_PAYMENT = "waiting_payment",
  PAYMENT_CONFIRMED = "payment_confirmed",
  IN_PROGRESS = "in_progress",
  IN_REVIEW = "in_review",
  WAITING_APPROVAL = "waiting_approval",
  COMPLETED = "completed",
  CANCELLED = "cancelled",
  ARCHIVED = "archived",
}

export interface IOrderHistory {
  status: OrderStatus;
  changedBy: string;
  changedAt: Date;
  note?: string;
}

export interface IOrder extends Document {
  code: string;
  customerId: string;
  guildId: string;
  serviceId: Types.ObjectId;
  panelId?: Types.ObjectId;
  ticketChannelId?: string;
  price?: number;
  status: OrderStatus;
  briefing: { question: string; answer: string }[];
  payment?: {
    method: string;
    externalId?: string;
    paid: boolean;
    paidAt?: Date;
  };
  assignedTo?: string;
  history: IOrderHistory[];
  createdAt: Date;
  updatedAt: Date;
}

const OrderSchema = new Schema<IOrder>(
  {
    code: { type: String, required: true, unique: true },
    customerId: { type: String, required: true },
    guildId: { type: String, required: true },

    serviceId: { type: Schema.Types.ObjectId, ref: "Service", required: true },
    panelId: { type: Schema.Types.ObjectId, ref: "SalesPanel" },
    ticketChannelId: { type: String, default: null },

    price: { type: Number, default: null },

    status: {
      type: String,
      enum: Object.values(OrderStatus),
      default: OrderStatus.WAITING_PAYMENT,
    },

    briefing: [{ question: String, answer: String, _id: false }],

    payment: {
      method: { type: String, default: null },
      externalId: { type: String, default: null },
      paid: { type: Boolean, default: false },
      paidAt: { type: Date, default: null },
    },

    assignedTo: { type: String, default: null },

    history: [
      {
        status: { type: String },
        changedBy: { type: String },
        changedAt: { type: Date },
        note: { type: String, default: null },
        _id: false,
      },
    ],
  },
  { timestamps: true },
);

export const Order = model<IOrder>("Order", OrderSchema);