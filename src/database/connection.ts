import mongoose from "mongoose";

import { Config } from "./config/Config";
import { Logger } from "./utils/Logger";

export async function connectDatabase() {
  try {
    await mongoose.connect(Config.MONGO_URI);

    Logger.success("MongoDB conectado.", "Database");
  } catch (error) {
    Logger.error("Falha ao conectar no MongoDB.", "Database");

    console.error(error);

    process.exit(1);
  }
}
