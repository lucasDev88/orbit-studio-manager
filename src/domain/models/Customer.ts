import { Schema, model, Document } from "mongoose";

export interface ICustomer extends Document {
  /**
   * ID do usuário no Discord
   */
  discordId: string;

  /**
   * Nome salvo
   */
  username: string;

  /**
   * Avatar do Discord
   */
  avatar?: string;

  /**
   * Total gasto
   */
  totalSpent: number;

  /**
   * Quantidade de pedidos
   */
  totalOrders: number;

  /**
   * Primeiro pedido
   */
  firstPurchase?: Date;

  /**
   * Último pedido
   */
  lastPurchase?: Date;

  /**
   * Cliente VIP
   */
  vip: boolean;

  /**
   * Cliente bloqueado
   */
  blocked: boolean;

  /**
   * Motivo do bloqueio
   */
  blockReason?: string;

  /**
   * Tags internas
   */
  tags: string[];

  createdAt: Date;

  updatedAt: Date;
}

const CustomerSchema = new Schema<ICustomer>(
  {
    discordId: {
      type: String,

      required: true,

      unique: true,
    },

    username: {
      type: String,

      required: true,
    },

    avatar: {
      type: String,

      default: null,
    },

    totalSpent: {
      type: Number,

      default: 0,
    },

    totalOrders: {
      type: Number,

      default: 0,
    },

    firstPurchase: {
      type: Date,
    },

    lastPurchase: {
      type: Date,
    },

    vip: {
      type: Boolean,

      default: false,
    },

    blocked: {
      type: Boolean,

      default: false,
    },

    blockReason: {
      type: String,

      default: null,
    },

    tags: {
      type: [String],

      default: [],
    },
  },

  {
    timestamps: true,
  },
);

export const Customer = model<ICustomer>("Customer", CustomerSchema);
