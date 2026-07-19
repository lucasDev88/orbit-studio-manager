import { OrbitClient } from "../OrbitClient";
import { BaseEvent } from "../structures/BaseEvent";
import { BaseLoader } from "../structures/BaseLoader";
import { Paths } from "../../database/utils/Paths";

import { LogCategory, Logger } from "../../database/utils/Logger";

export class EventLoader extends BaseLoader<BaseEvent<any>> {
    protected readonly path = Paths.EVENTS;

    protected readonly baseClass = BaseEvent;

    public async load(client: OrbitClient): Promise<void> {
        Logger.info("Carregando eventos...", LogCategory.SYSTEM, "EventLoader");

        const events = await this.loadClasses();

        for (const event of events) {
            const listener = (...args: any[]) => event.execute(...args);

            if (event.once) {
                client.once(event.name, listener);
            } else {
                client.on(event.name, listener);
            }

            Logger.success(
                `Evento "${event.name}" registrado.`,
                LogCategory.SYSTEM, "EventLoader"
            );
        }

        Logger.success(
            `${events.length} evento(s) carregado(s).`,
            LogCategory.SYSTEM, "EventLoader"
        );
    }
}