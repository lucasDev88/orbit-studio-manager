import { Schema, model, Document } from "mongoose";

export interface ICategory extends Document {
  name: string;
  emoji?: string;
  color?: string;
  order: number;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const CategorySchema = new Schema<ICategory>(
  {
    name: { type: String, required: true },
    emoji: { type: String, default: "📁" },
    color: { type: String, default: "#8B5CF6" },
    order: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export const Category = model<ICategory>("Category", CategorySchema);