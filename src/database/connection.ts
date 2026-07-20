import mongoose from "mongoose";

import { Config } from "./config/Config";
import { LogCategory, Logger } from "./utils/Logger";

export async function connectDatabase() {
  try {
    await mongoose.connect(Config.MONGO_URI);

    Logger.success("MongoDB conectado.", LogCategory.SYSTEM, "Database");
  } catch (error) {
    Logger.error("Falha ao conectar no MongoDB.", LogCategory.SYSTEM, "Database");

    console.error(error);

    process.exit(1);
  }
}
