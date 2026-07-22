import { Schema, model, Document } from "mongoose";

export interface IPixConfig {
  key: string;
  keyType: "cpf" | "email" | "phone" | "random";
  holderName: string;
  bank: string;
}

export interface IChannels {
  ticketCategory?: string;
  logs?: string;
  sales?: string;
  transcript?: string;
  payment?: string;
  notification?: string;
}

export interface IRoles {
  staff?: string;
  admin?: string;
  support?: string;
  manager?: string;
  customer?: string;
  vip?: string;
}

export interface IEmbedConfig {
  color?: string;
  author?: string;
  authorIcon?: string;
  footer?: string;
  footerIcon?: string;
  thumbnail?: string;
  banner?: string;
}

export interface IAppearance {
  primaryColor?: string;
  secondaryColor?: string;
  successColor?: string;
  warningColor?: string;
  errorColor?: string;
}

export interface IMessages {
  ticketCreated?: string;
  ticketClosed?: string;
  orderCreated?: string;
  orderUpdated?: string;
  paymentApproved?: string;
  paymentPending?: string;
  delivery?: string;
  reviewRequest?: string;
  welcome?: string;
  errorMessage?: string;
}

export interface IEmojis {
  success?: string;
  error?: string;
  warning?: string;
  info?: string;
  loading?: string;
  ticket?: string;
  order?: string;
  payment?: string;
  staff?: string;
  customer?: string;
  vip?: string;
}

export interface ITicketConfig {
  categoryId?: string;
  namingFormat?: string;
  transcriptEnabled?: boolean;
  autoDeleteDays?: number;
  autoArchiveDays?: number;
  claimEnabled?: boolean;
  closeConfirmation?: boolean;
  defaultPermissions?: string[];
}

export interface IMercadoPagoConfig {
  enabled: boolean;
  environment: "sandbox" | "production";
  accessToken?: string;
  publicKey?: string;
  webhookSecret?: string;
}

export interface IStripeConfig {
  secretKey?: string;
  publishableKey?: string;
  webhookSecret?: string;
}

export interface IPaymentConfig {
  defaultProvider?: string;
  pix?: IPixConfig;
  mercadoPago?: IMercadoPagoConfig;
  stripe?: IStripeConfig;
  webhookUrl?: string;
  paymentExpirationMinutes?: number;
  autoConfirm?: boolean;
  paymentLogChannelId?: string;
  approvalEnabled?: boolean;
}

export interface IConfig extends Document {
  guildId: string;
  channels?: IChannels;
  roles?: IRoles;
  embeds?: IEmbedConfig;
  appearance?: IAppearance;
  messages?: IMessages;
  tickets?: ITicketConfig;
  payments?: IPaymentConfig;
  emojis?: IEmojis;

  pix?: IPixConfig;
  ticketCategoryId?: string;
  staffRoleId?: string;
  logChannelId?: string;

  createdAt: Date;
  updatedAt: Date;
}

const PixConfigSchema = new Schema<IPixConfig>(
  {
    key: { type: String, default: null },
    keyType: {
      type: String,
      enum: ["cpf", "email", "phone", "random"],
      default: "random",
    },
    holderName: { type: String, default: null },
    bank: { type: String, default: null },
  },
  { _id: false },
);

const ChannelsSchema = new Schema<IChannels>(
  {
    ticketCategory: { type: String, default: null },
    logs: { type: String, default: null },
    sales: { type: String, default: null },
    transcript: { type: String, default: null },
    payment: { type: String, default: null },
    notification: { type: String, default: null },
  },
  { _id: false },
);

const RolesSchema = new Schema<IRoles>(
  {
    staff: { type: String, default: null },
    admin: { type: String, default: null },
    support: { type: String, default: null },
    manager: { type: String, default: null },
    customer: { type: String, default: null },
    vip: { type: String, default: null },
  },
  { _id: false },
);

const EmbedConfigSchema = new Schema<IEmbedConfig>(
  {
    color: { type: String, default: "#7C3AED" },
    author: { type: String, default: "Orbit Studio" },
    authorIcon: { type: String, default: null },
    footer: { type: String, default: "Orbit Studio" },
    footerIcon: { type: String, default: null },
    thumbnail: { type: String, default: null },
    banner: { type: String, default: null },
  },
  { _id: false },
);

const AppearanceSchema = new Schema<IAppearance>(
  {
    primaryColor: { type: String, default: "#7C3AED" },
    secondaryColor: { type: String, default: "#8B5CF6" },
    successColor: { type: String, default: "#22C55E" },
    warningColor: { type: String, default: "#F59E0B" },
    errorColor: { type: String, default: "#EF4444" },
  },
  { _id: false },
);

const MessagesSchema = new Schema<IMessages>(
  {
    ticketCreated: { type: String, default: null },
    ticketClosed: { type: String, default: null },
    orderCreated: { type: String, default: null },
    orderUpdated: { type: String, default: null },
    paymentApproved: { type: String, default: null },
    paymentPending: { type: String, default: null },
    delivery: { type: String, default: null },
    reviewRequest: { type: String, default: null },
    welcome: { type: String, default: null },
    errorMessage: { type: String, default: null },
  },
  { _id: false },
);

const EmojisSchema = new Schema<IEmojis>(
  {
    success: { type: String, default: "✅" },
    error: { type: String, default: "❌" },
    warning: { type: String, default: "⚠️" },
    info: { type: String, default: "ℹ️" },
    loading: { type: String, default: "⏳" },
    ticket: { type: String, default: "🎫" },
    order: { type: String, default: "🛒" },
    payment: { type: String, default: "💳" },
    staff: { type: String, default: "👤" },
    customer: { type: String, default: "👤" },
    vip: { type: String, default: "⭐" },
  },
  { _id: false },
);

const TicketConfigSchema = new Schema<ITicketConfig>(
  {
    categoryId: { type: String, default: null },
    namingFormat: { type: String, default: "ticket-{code}" },
    transcriptEnabled: { type: Boolean, default: true },
    autoDeleteDays: { type: Number, default: null },
    autoArchiveDays: { type: Number, default: 7 },
    claimEnabled: { type: Boolean, default: true },
    closeConfirmation: { type: Boolean, default: true },
    defaultPermissions: { type: [String], default: [] },
  },
  { _id: false },
);

const MercadoPagoSchema = new Schema<IMercadoPagoConfig>(
  {
    enabled: { type: Boolean, default: false },
    environment: { type: String, enum: ["sandbox", "production"], default: "sandbox" },
    accessToken: { type: String, default: null },
    publicKey: { type: String, default: null },
    webhookSecret: { type: String, default: null },
  },
  { _id: false },
);

const StripeSchema = new Schema<IStripeConfig>(
  {
    secretKey: { type: String, default: null },
    publishableKey: { type: String, default: null },
    webhookSecret: { type: String, default: null },
  },
  { _id: false },
);

const PaymentConfigSchema = new Schema<IPaymentConfig>(
  {
    defaultProvider: { type: String, default: "pix_manual" },
    pix: { type: PixConfigSchema, default: null },
    mercadoPago: { type: MercadoPagoSchema, default: null },
    stripe: { type: StripeSchema, default: null },
    webhookUrl: { type: String, default: null },
    paymentExpirationMinutes: { type: Number, default: 120 },
    autoConfirm: { type: Boolean, default: false },
    paymentLogChannelId: { type: String, default: null },
    approvalEnabled: { type: Boolean, default: false },
  },
  { _id: false },
);

const ConfigSchema = new Schema<IConfig>(
  {
    guildId: { type: String, required: true, unique: true },

    channels: { type: ChannelsSchema, default: () => ({}) },
    roles: { type: RolesSchema, default: () => ({}) },
    embeds: { type: EmbedConfigSchema, default: () => ({}) },
    appearance: { type: AppearanceSchema, default: () => ({}) },
    messages: { type: MessagesSchema, default: () => ({}) },
    tickets: { type: TicketConfigSchema, default: () => ({}) },
    payments: { type: PaymentConfigSchema, default: () => ({}) },
    emojis: { type: EmojisSchema, default: () => ({}) },

    pix: { type: PixConfigSchema, default: null },
    ticketCategoryId: { type: String, default: null },
    staffRoleId: { type: String, default: null },
    logChannelId: { type: String, default: null },
  },
  { timestamps: true },
);

export const Config = model<IConfig>("Config", ConfigSchema);
