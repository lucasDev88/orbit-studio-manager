import {
    ButtonInteraction
} from "discord.js";


import { BaseButton } from "../../../app/structures/BaseButton";
import { OrbitClient } from "../../../app/OrbitClient";


export class TestButton extends BaseButton {


    public readonly id =
        "teste";


    public async execute(
        client: OrbitClient,
        interaction: ButtonInteraction
    ): Promise<void> {


        await interaction.reply({

            content:
                "✅ Botão funcionando!",

            ephemeral: true

        });


    }

}