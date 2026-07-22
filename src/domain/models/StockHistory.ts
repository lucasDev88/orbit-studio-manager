import { Schema, model, Document, Types } from "mongoose";

export enum StockAction {
  ADD = "ADD",
  REMOVE = "REMOVE",
  UPDATE = "UPDATE",
  SALE = "SALE",
  ADJUSTMENT = "ADJUSTMENT",
  CORRECTION = "CORRECTION",
}

export interface IStockHistory extends Document {
  productId: Types.ObjectId;
  action: StockAction;
  quantityChanged: number;
  previousQuantity: number | null;
  newQuantity: number | null;
  reason: string;
  changedBy: string;
  createdAt: Date;
}

const StockHistorySchema = new Schema<IStockHistory>(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: "Service",
      required: true,
      index: true,
    },
    action: {
      type: String,
      enum: Object.values(StockAction),
      required: true,
    },
    quantityChanged: { type: Number, required: true },
    previousQuantity: { type: Number, default: null },
    newQuantity: { type: Number, default: null },
    reason: { type: String, default: "" },
    changedBy: { type: String, required: true },
  },
  { timestamps: true },
);

StockHistorySchema.index({ productId: 1, createdAt: -1 });

export const StockHistory = model<IStockHistory>("StockHistory", StockHistorySchema);
