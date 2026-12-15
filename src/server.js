/**
 * Server entry point
 * Starts the Express app and listens on the configured port.
 */

const app = require('./app');
const config = require('./config');

const PORT = config.port;

app.listen(PORT, () => {
  console.log(`Favour's Series backend running on port ${PORT}`);
  console.log(`Environment: ${config.nodeEnv}`);
});
