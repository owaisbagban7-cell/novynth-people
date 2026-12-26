// src/index.js
// The ENTRY POINT. Running this file starts the whole backend server.

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');

const { apiLimiter } = require('./middleware/rateLimiter');
const routes = require('./routes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');
const { port, clientUrl, nodeEnv } = require('./config/env');
const logger = require('./utils/logger');

const app = express();

// 1. Security HTTP headers
app.use(helmet());

// 2. CORS - only allow requests from OUR frontend address
app.use(
  cors({
    origin: clientUrl,
    credentials: true,
  })
);

// 3. Read JSON / form data (size-limited for safety)
// Document uploads are sent as JSON with the file inside (base64), so they need a bigger limit.
// This must come before the general limit below, which then skips these requests.
app.use('/api/documents', express.json({ limit: '8mb' }));
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// 4. Global rate limiting (protects the whole API)
app.use(apiLimiter);

// 5. All routes live under /api
app.use('/api', routes);

// 6. 404 for unknown routes
app.use(notFound);

// 7. Centralized error handler (MUST be last)
app.use(errorHandler);

app.listen(port, () => {
  logger.info(`NOVYNTH PEOPLE backend listening on port ${port} (${nodeEnv})`);
  logger.info(`CORS allowed origin: ${clientUrl}`);
});

module.exports = app;
