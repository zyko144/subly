// Entry point of the Vercel serverless function: the Express app is the request handler.
import "./lib/sentry.js";
import app from "./app.js";

export default app;
