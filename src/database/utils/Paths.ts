export class Paths {
  /**
   * Detecta o ambiente baseado em como este arquivo foi carregado:
   * - Dev (tsx):  __filename termina em ".ts"  → src/**\/*.ts
   * - Prod (node): __filename termina em ".js" → dist/**\/*.js
   */
  private static get isProduction(): boolean {
    return __filename.endsWith(".js");
  }

  public static get EVENTS(): string {
    return this.isProduction
      ? "dist/discord/events/**/*.js"
      : "src/discord/events/**/*.ts";
  }

  public static get COMMANDS(): string {
    return this.isProduction
      ? "dist/commands/**/*.js"
      : "src/commands/**/*.ts";
  }
}
