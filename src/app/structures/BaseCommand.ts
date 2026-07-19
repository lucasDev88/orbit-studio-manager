import {
    ChatInputCommandInteraction,
    SlashCommandBuilder,
    SlashCommandSubcommandsOnlyBuilder
} from "discord.js";

import { OrbitClient } from "../OrbitClient";

export abstract class BaseCommand {

    public abstract readonly data:
        | SlashCommandBuilder
        | SlashCommandSubcommandsOnlyBuilder;

    public abstract readonly category: string;

    public abstract execute(
        client: OrbitClient,
        interaction: ChatInputCommandInteraction
    ): Promise<void>;

}