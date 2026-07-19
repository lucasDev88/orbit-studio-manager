import { Schema, model, Document, Types } from "mongoose";

export enum PaymentStatus {
  PENDING = "pending",
  CONFIRMED = "confirmed",
  CANCELLED = "cancelled",
  REFUNDED = "refunded",
}

export enum PaymentMethod {
  PIX_MANUAL = "pix_manual",
  MERCADO_PAGO = "mercado_pago",
  STRIPE = "stripe",
}

export interface IPaymentHistory {
  status: PaymentStatus;
  changedBy: string;
  changedAt: Date;
  note?: string;
}

export interface IPayment extends Document {
  orderId: Types.ObjectId;
  guildId: string;
  customerId: string;
  method: PaymentMethod;
  amount: number;
  status: PaymentStatus;
  externalId?: string;
  history: IPaymentHistory[];
  confirmedBy?: string;
  confirmedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentSchema = new Schema<IPayment>(
  {
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true },
    guildId: { type: String, required: true },
    customerId: { type: String, required: true },
    method: {
      type: String,
      enum: Object.values(PaymentMethod),
      default: PaymentMethod.PIX_MANUAL,
    },
    amount: { type: Number, required: true },
    status: {
      type: String,
      enum: Object.values(PaymentStatus),
      default: PaymentStatus.PENDING,
    },
    externalId: { type: String, default: null },
    history: [
      {
        status: String,
        changedBy: String,
        changedAt: Date,
        note: String,
        _id: false,
      },
    ],
    confirmedBy: { type: String, default: null },
    confirmedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export const Payment = model<IPayment>("Payment", PaymentSchema);