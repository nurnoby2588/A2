import app from "./app";
import { initDB } from "./config/db";
import config from "./config/env";

const startServer = async () => {
  try {
    await initDB();
    app.listen(config.port, () => {
      console.log("Server running successfully in port", config.port);
    });
  } catch (error) {}
};
startServer();
