import app from './app.js';
import { env } from './config/env.js';
import { testConnection } from './config/db.js';

async function start() {
  try {
    await testConnection();
    app.listen(env.PORT, () =>
      console.log(`Server running on http://localhost:${env.PORT}`)
    );
  } catch (err) {
    console.error('Could not connect to MySQL:', err.message);
    process.exit(1);
  }
}

start();