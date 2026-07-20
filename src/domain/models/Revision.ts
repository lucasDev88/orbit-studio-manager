import { Schema, model, Document, Types } from "mongoose";

export enum RevisionStatus {
  PENDING = "pending",
  IN_PROGRESS = "in_progress",
  RESOLVED = "resolved",
}

export interface IRevision extends Document {
  orderId: Types.ObjectId;
  guildId: string;
  requestedBy: string;
  description: string;
  status: RevisionStatus;
  number: number;
  resolvedBy?: string;
  resolvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const RevisionSchema = new Schema<IRevision>(
  {
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true },
    guildId: { type: String, required: true },
    requestedBy: { type: String, required: true },
    description: { type: String, required: true },
    status: {
      type: String,
      enum: Object.values(RevisionStatus),
      default: RevisionStatus.PENDING,
    },
    number: { type: Number, required: true },
    resolvedBy: { type: String, default: null },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export const Revision = model<IRevision>("Revision", RevisionSchema);