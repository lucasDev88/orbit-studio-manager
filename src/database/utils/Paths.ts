import { existsSync } from "node:fs";

const isProduction = existsSync("dist");

export class Paths {
  public static readonly EVENTS = isProduction
    ? "dist/discord/events/**/*.js"
    : "src/discord/events/**/*.ts";

  public static readonly COMMANDS = isProduction
    ? "dist/commands/**/*.js"
    : "src/commands/**/*.ts";
}
