import { BaseEvent } from "../../../app/structures/BaseEvent";
import { LogCategory, Logger } from "../../../database/utils/Logger";

export class ReadyEvent extends BaseEvent<"clientReady"> {
    public readonly name = "clientReady";

    public readonly once = true;

    public execute(): void {
        Logger.success(
            "Orbit Studio Manager conectado ao Discord!",
            LogCategory.SYSTEM,
            "Ready"
        );
    }
}