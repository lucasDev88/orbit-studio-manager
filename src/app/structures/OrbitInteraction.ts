export abstract class OrbitInteraction<T = unknown> {

    /**
     * Custom ID da interação.
     */
    public abstract readonly customId: string;

    /**
     * Executado quando a interação é chamada.
     */
    public abstract execute(
        interaction: T
    ): Promise<void>;

}