import { Schema, model, Document, Types } from "mongoose";

export enum PriceType {
  FIXED = "FIXED",
  RANGE = "RANGE",
  CUSTOM_QUOTE = "CUSTOM_QUOTE",
}

export enum QuestionType {
  SHORT_TEXT = "SHORT_TEXT",
  LONG_TEXT = "LONG_TEXT",
}

export enum DeliveryType {
  ROLE = "ROLE",
  COUPON = "COUPON",
  KEY = "KEY",
  LINK = "LINK",
  TEXT = "TEXT",
}

export interface IDeliveryConfig {
  roleId?: string;
  couponTemplate?: string;
  redeemKeys?: string[];
  downloadUrl?: string;
  customText?: string;
}

export interface IServiceQuestion {
  text: string;
  placeholder?: string;
  required: boolean;
  type: QuestionType;
  order: number;
}

export interface IService extends Document {
  name: string;

  /** Referência à categoria (Category model) */
  categoryId: Types.ObjectId;

  /** Tipo de precificação (ADR-03) */
  priceType: PriceType;

  /** Preço único — usado quando priceType === FIXED */
  fixedPrice?: number;

  /** Faixa de preço — usado quando priceType === RANGE */
  minPrice?: number;
  maxPrice?: number;

  // CUSTOM_QUOTE não tem campos de preço — equipe define manualmente

  description: string;
  emoji?: string;
  color?: string;
  banner?: string;
  thumbnail?: string;
  image?: string;

  /** Perguntas do formulário de briefing */
  questions: IServiceQuestion[];

  /** Posição de exibição no catálogo */
  order: number;

  /** Exibido em destaque no painel */
  featured: boolean;

  /** Ativo no sistema (visível para admins) */
  active: boolean;

  /** Disponível para compra agora */
  available: boolean;

  /** Estoque atual — null significa estoque ilimitado */
  stockQuantity?: number;

  /** SKU/Código do produto */
  sku?: string;

  /** Entrega automática ao aprovar pagamento */
  autoDelivery: boolean;

  /** Tipo de entrega */
  deliveryType?: DeliveryType;

  /** Configuração específica do tipo de entrega */
  deliveryConfig?: IDeliveryConfig;

  createdAt: Date;
  updatedAt: Date;

  maxRevisions: number;
  revisionDeadlineDays?: number;
}

const ServiceQuestionSchema = new Schema<IServiceQuestion>(
  {
    text: { type: String, required: true },
    placeholder: { type: String, default: "" },
    required: { type: Boolean, default: true },
    type: {
      type: String,
      enum: Object.values(QuestionType),
      default: QuestionType.SHORT_TEXT,
    },
    order: { type: Number, default: 0 },
  },
  { _id: false },
);

const ServiceSchema = new Schema<IService>(
  {
    name: { type: String, required: true },

    categoryId: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },

    priceType: {
      type: String,
      enum: Object.values(PriceType),
      required: true,
      default: PriceType.FIXED,
    },
    fixedPrice: { type: Number, default: null },
    minPrice: { type: Number, default: null },
    maxPrice: { type: Number, default: null },

    description: { type: String, default: "" },
    emoji: { type: String, default: "📦" },
    color: { type: String, default: "#8B5CF6" },
    banner: { type: String, default: null },
    thumbnail: { type: String, default: null },
    image: { type: String, default: null },

    questions: {
      type: [ServiceQuestionSchema],
      default: [],
    },

    order: { type: Number, default: 0 },
    featured: { type: Boolean, default: false },
    active: { type: Boolean, default: true },
    available: { type: Boolean, default: true },
    stockQuantity: { type: Number, default: null },
    sku: { type: String, default: null },
    autoDelivery: { type: Boolean, default: false },
    deliveryType: { type: String, enum: Object.values(DeliveryType), default: null },
    deliveryConfig: {
      type: new Schema<IDeliveryConfig>(
        {
          roleId: { type: String, default: null },
          couponTemplate: { type: String, default: null },
          redeemKeys: { type: [String], default: [] },
          downloadUrl: { type: String, default: null },
          customText: { type: String, default: null },
        },
        { _id: false },
      ),
      default: null,
    },
    maxRevisions: { type: Number, default: 2 },
    revisionDeadlineDays: { type: Number, default: null },
  },
  { timestamps: true },
);

export const Service = model<IService>("Service", ServiceSchema);
