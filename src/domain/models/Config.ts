import { Schema, model, Document } from "mongoose";

export interface IPixConfig {
  key: string;
  keyType: "cpf" | "email" | "phone" | "random";
  holderName: string;
  bank: string;
}

export interface IConfig extends Document {
  guildId: string;
  pix?: IPixConfig;
  ticketCategoryId?: string;
  staffRoleId?: string;
  logChannelId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ConfigSchema = new Schema<IConfig>(
  {
    guildId: { type: String, required: true, unique: true },

    pix: {
      key: { type: String, default: null },
      keyType: {
        type: String,
        enum: ["cpf", "email", "phone", "random"],
        default: "random",
      },
      holderName: { type: String, default: null },
      bank: { type: String, default: null },
    },

    ticketCategoryId: { type: String, default: null },
    staffRoleId: { type: String, default: null },
    logChannelId: { type: String, default: null },
  },
  { timestamps: true },
);

export const Config = model<IConfig>("Config", ConfigSchema);