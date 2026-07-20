import dotenv from "dotenv";

dotenv.config();

export class Config {

    public static readonly DISCORD_TOKEN: string = this.get("DISCORD_TOKEN");

    public static readonly MONGO_URI: string = this.get("MONGO_URI");

    public static readonly NODE_ENV: string =
        process.env.NODE_ENV ?? "development";

    public static readonly CLIENT_ID: string = this.get("CLIENT_ID");

    public static readonly GUILD_ID: string = this.get("GUILD_ID");

    public static readonly COMMAND_MODE: string =
        process.env.COMMAND_MODE ?? "guild";

    public static readonly TICKET_CATEGORY_ID: string = this.getOptional("TICKET_CATEGORY_ID", "");

    public static readonly STAFF_ROLE_ID: string = this.getOptional("STAFF_ROLE_ID", "");

    public static readonly TICKET_LOG_CHANNEL_ID: string = this.getOptional("TICKET_LOG_CHANNEL_ID", "");

    public static readonly COLORS = {
        PRIMARY: "#7C3AED",
        SECONDARY: "#8B5CF6",
        SUCCESS: "#22C55E",
        ERROR: "#EF4444",
        WARNING: "#F59E0B",
    };

    private static get(key: string): string {
        const value = process.env[key];

        if (!value) {
            throw new Error(`A variável de ambiente "${key}" não foi encontrada`)
        }

        return value;
    }

    private static getOptional(key: string, defaultValue: string): string {
        return process.env[key] ?? defaultValue;
    }

}