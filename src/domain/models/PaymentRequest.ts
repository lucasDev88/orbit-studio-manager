import { Schema, model, Document, Types } from "mongoose";

export enum PaymentRequestStatus {
  PENDING = "pending",
  WAITING_CUSTOMER = "waiting_customer",
  APPROVED = "approved",
  REJECTED = "rejected",
  DELIVERED = "delivered",
}

export interface IPaymentRequestHistory {
  status: PaymentRequestStatus;
  changedBy: string;
  changedAt: Date;
  reason?: string;
}

export interface IPaymentRequest extends Document {
  guildId: string;
  ticketId: Types.ObjectId;
  orderId: Types.ObjectId;
  paymentId?: Types.ObjectId;
  customerId: string;
  requestedBy: string;
  amount: number;
  notes?: string;
  receiptAttachmentUrl?: string;
  status: PaymentRequestStatus;
  approvedBy?: string;
  approvedAt?: Date;
  rejectedBy?: string;
  rejectedAt?: Date;
  rejectionReason?: string;
  revisionRequestedBy?: string;
  revisionReason?: string;
  confirmedBy?: string;
  confirmedAt?: Date;
  deliveredAt?: Date;
  logMessageId?: string;
  logChannelId?: string;
  history: IPaymentRequestHistory[];
  createdAt: Date;
  updatedAt: Date;
}

const PaymentRequestHistorySchema = new Schema<IPaymentRequestHistory>(
  {
    status: { type: String, enum: Object.values(PaymentRequestStatus), required: true },
    changedBy: { type: String, required: true },
    changedAt: { type: Date, default: Date.now },
    reason: { type: String, default: null },
  },
  { _id: false },
);

const PaymentRequestSchema = new Schema<IPaymentRequest>(
  {
    guildId: { type: String, required: true, index: true },
    ticketId: { type: Schema.Types.ObjectId, ref: "Ticket", required: true, index: true },
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true },
    paymentId: { type: Schema.Types.ObjectId, ref: "Payment", default: null },
    customerId: { type: String, required: true },
    requestedBy: { type: String, required: true },
    amount: { type: Number, required: true },
    notes: { type: String, default: null },
    receiptAttachmentUrl: { type: String, default: null },
    status: {
      type: String,
      enum: Object.values(PaymentRequestStatus),
      default: PaymentRequestStatus.PENDING,
    },
    approvedBy: { type: String, default: null },
    approvedAt: { type: Date, default: null },
    rejectedBy: { type: String, default: null },
    rejectedAt: { type: Date, default: null },
    rejectionReason: { type: String, default: null },
    revisionRequestedBy: { type: String, default: null },
    revisionReason: { type: String, default: null },
    confirmedBy: { type: String, default: null },
    confirmedAt: { type: Date, default: null },
    deliveredAt: { type: Date, default: null },
    logMessageId: { type: String, default: null },
    logChannelId: { type: String, default: null },
    history: { type: [PaymentRequestHistorySchema], default: [] },
  },
  { timestamps: true },
);

PaymentRequestSchema.index({ status: 1, createdAt: -1 });
PaymentRequestSchema.index({ guildId: 1, status: 1 });

export const PaymentRequest = model<IPaymentRequest>("PaymentRequest", PaymentRequestSchema);
