import { ClientEvents } from "discord.js";

export abstract class BaseEvent<K extends keyof ClientEvents> {
    public abstract readonly name: K;

    public abstract readonly once: boolean;

    public abstract execute(
        ...args: ClientEvents[K]
    ): Promise<void> | void;
}