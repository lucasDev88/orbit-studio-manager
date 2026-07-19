import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  ModalBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  TextInputBuilder,
  TextInputStyle,
} from "discord.js";

export interface EmbedOptions {
  title?: string;
  description?: string;
  color?: number;
  footer?: string;
  thumbnail?: string;
  image?: string;
  fields?: { name: string; value: string; inline?: boolean }[];
}

export interface ButtonOptions {
  customId: string;
  label: string;
  style?: ButtonStyle;
  emoji?: string;
  disabled?: boolean;
}

export interface SelectMenuOptions {
  customId: string;
  placeholder?: string;
  options: {
    label: string;
    value: string;
    description?: string;
    emoji?: string;
    default?: boolean;
  }[];
  minValues?: number;
  maxValues?: number;
  disabled?: boolean;
}

export interface ModalOptions {
  customId: string;
  title: string;
  fields: {
    customId: string;
    label: string;
    style?: TextInputStyle;
    placeholder?: string;
    required?: boolean;
    minLength?: number;
    maxLength?: number;
    value?: string;
  }[];
}

export class ComponentFactory {
  /** Cor padrão da Orbit (roxo) */
  private static readonly DEFAULT_COLOR = 0x8b5cf6;

  public embed(options: EmbedOptions): EmbedBuilder {
    const embed = new EmbedBuilder().setColor(
      options.color ?? ComponentFactory.DEFAULT_COLOR,
    );

    if (options.title) embed.setTitle(options.title);
    if (options.description) embed.setDescription(options.description);
    if (options.footer) embed.setFooter({ text: options.footer });
    if (options.thumbnail) embed.setThumbnail(options.thumbnail);
    if (options.image) embed.setImage(options.image);
    if (options.fields?.length) embed.addFields(options.fields);

    return embed;
  }

  public button(options: ButtonOptions): ButtonBuilder {
    const btn = new ButtonBuilder()
      .setCustomId(options.customId)
      .setLabel(options.label)
      .setStyle(options.style ?? ButtonStyle.Primary);

    if (options.emoji) btn.setEmoji(options.emoji);
    if (options.disabled) btn.setDisabled(options.disabled);

    return btn;
  }

  public row(
    ...components: (ButtonBuilder | StringSelectMenuBuilder)[]
  ): ActionRowBuilder<ButtonBuilder | StringSelectMenuBuilder> {
    return new ActionRowBuilder<ButtonBuilder | StringSelectMenuBuilder>().addComponents(
      ...components,
    );
  }

  public selectMenu(options: SelectMenuOptions): StringSelectMenuBuilder {
    const menu = new StringSelectMenuBuilder()
      .setCustomId(options.customId)
      .setPlaceholder(options.placeholder ?? "Selecione uma opção");

    menu.addOptions(
      options.options.map((opt) => {
        const option = new StringSelectMenuOptionBuilder()
          .setLabel(opt.label)
          .setValue(opt.value);

        if (opt.description) option.setDescription(opt.description);
        if (opt.emoji) option.setEmoji(opt.emoji);
        if (opt.default) option.setDefault(opt.default);

        return option;
      }),
    );

    if (options.minValues !== undefined) menu.setMinValues(options.minValues);
    if (options.maxValues !== undefined) menu.setMaxValues(options.maxValues);
    if (options.disabled) menu.setDisabled(options.disabled);

    return menu;
  }

  public modal(options: ModalOptions): ModalBuilder {
    const modal = new ModalBuilder()
      .setCustomId(options.customId)
      .setTitle(options.title);

    const rows = options.fields.map((field) => {
      const input = new TextInputBuilder()
        .setCustomId(field.customId)
        .setLabel(field.label)
        .setStyle(field.style ?? TextInputStyle.Short)
        .setRequired(field.required ?? true);

      if (field.placeholder) input.setPlaceholder(field.placeholder);
      if (field.minLength) input.setMinLength(field.minLength);
      if (field.maxLength) input.setMaxLength(field.maxLength);
      if (field.value) input.setValue(field.value);

      return new ActionRowBuilder<TextInputBuilder>().addComponents(input);
    });

    modal.addComponents(...rows);
    return modal;
  }
}