export enum LogCategory {
  PURCHASE = "PURCHASE",
  PAYMENT = "PAYMENT",
  TICKET = "TICKET",
  PRODUCTION = "PRODUCTION",
  SYSTEM = "SYSTEM",
  ERROR = "ERROR",
}

export class Logger {
  private static getTimestamp(): string {
    return new Date().toLocaleTimeString("pt-BR", {
      hour12: false,
    });
  }

  private static print(
    level: string,
    color: string,
    message: string,
    category?: LogCategory,
    context?: string,
  ): void {
    const timestamp = this.getTimestamp();
    const reset = "\x1b[0m";
    const categoryText = category ? ` [${category}]` : "";
    const contextText = context ? ` [${context}]` : "";

    console.log(
      `${color}[${timestamp}] [${level}]${categoryText}${contextText} ${message}${reset}`,
    );
  }

  public static info(
    message: string,
    category?: LogCategory,
    context?: string,
  ): void {
    this.print("INFO", "\x1b[36m", message, category, context);
  }

  public static success(
    message: string,
    category?: LogCategory,
    context?: string,
  ): void {
    this.print("SUCCESS", "\x1b[32m", message, category, context);
  }

  public static warn(
    message: string,
    category?: LogCategory,
    context?: string,
  ): void {
    this.print("WARN", "\x1b[33m", message, category, context);
  }

  public static error(
    message: string,
    category?: LogCategory,
    context?: string,
  ): void {
    this.print("ERROR", "\x1b[31m", message, category, context);
  }

  public static debug(
    message: string,
    category?: LogCategory,
    context?: string,
  ): void {
    this.print("DEBUG", "\x1b[90m", message, category, context);
  }
}
