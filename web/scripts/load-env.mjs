/**
 * Loads the variables for a command: from the file named in ENV_FILE, or else from
 * .env.local. A named file must exist, so a typo can't make a command use the wrong
 * database.
 */
export function loadEnv() {
  if (process.env.ENV_FILE) {
    process.loadEnvFile(process.env.ENV_FILE);
    return;
  }
  try {
    process.loadEnvFile('.env.local');
  } catch {
    // No .env.local: use the variables that are already set, as on a build server.
  }
}
