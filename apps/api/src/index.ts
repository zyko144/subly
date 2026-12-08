import "./lib/sentry.js";
import app from "./app.js";
import { env } from "./lib/env.js";

app.listen(env.PORT, () => {
  console.log(`Subly API listening on http://localhost:${env.PORT}`);
});
