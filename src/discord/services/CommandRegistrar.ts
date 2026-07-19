import {
    REST,
    Routes
} from "discord.js";

import { OrbitClient } from "../../app/OrbitClient";

import { Config } from "../../database/config/Config";
import { Logger } from "../../database/utils/Logger";


export class CommandRegistrar {


    public async register(
        client: OrbitClient
    ): Promise<void> {


        const commands =
            Array.from(
                client.commands.values()
            );


        const commandData =
            commands.map(
                command => command.data.toJSON()
            );


        const rest =
            new REST({
                version: "10"
            })
            .setToken(
                Config.DISCORD_TOKEN
            );


        try {


            Logger.info(
                "Sincronizando comandos...",
                "CommandRegistrar"
            );


            if (
                Config.COMMAND_MODE === "guild"
            ) {


                await rest.put(

                    Routes.applicationGuildCommands(
                        Config.CLIENT_ID,
                        Config.GUILD_ID
                    ),

                    {
                        body: commandData
                    }

                );


                Logger.success(
                    "Comandos registrados no servidor.",
                    "CommandRegistrar"
                );


            } else {


                await rest.put(

                    Routes.applicationCommands(
                        Config.CLIENT_ID
                    ),

                    {
                        body: commandData
                    }

                );


                Logger.success(
                    "Comandos globais registrados.",
                    "CommandRegistrar"
                );

            }



        } catch(error) {


            Logger.error(
                "Falha ao registrar comandos.",
                "CommandRegistrar"
            );


            throw error;

        }


    }

}