const { execFileSync } = require('node:child_process');
const { randomBytes } = require('node:crypto');
const { existsSync, readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { parse } = require('dotenv');

const root = resolve(__dirname, '..');

function psql(sql) {
  execFileSync(
    'psql',
    [
      '-X',
      '-w',
      '-v',
      'ON_ERROR_STOP=1',
      '-U',
      process.env.PGUSER || 'postgres',
      '-d',
      'postgres',
      '-c',
      sql,
    ],
    { stdio: 'inherit' },
  );
}

module.exports = function setupDatabase() {
  const envFile = resolve(root, '.env');
  const local = existsSync(envFile) ? parse(readFileSync(envFile)) : {};
  const username = process.env.DB_USERNAME ?? local.DB_USERNAME;
  if (!username || !/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(username)) {
    throw new Error('Set DB_USERNAME to a valid PostgreSQL role in .env.');
  }

  const database = `istore_e2e_${randomBytes(8).toString('hex')}`;
  const env = {
    ...process.env,
    DB_HOST: process.env.DB_HOST ?? local.DB_HOST,
    DB_PORT: process.env.DB_PORT ?? local.DB_PORT,
    DB_USERNAME: username,
    DB_PASSWORD: process.env.DB_PASSWORD ?? local.DB_PASSWORD ?? '',
    DB_NAME: database,
    JWT_ACCESS: randomBytes(32).toString('hex'),
    JWT_REFRESH: randomBytes(32).toString('hex'),
  };
  if (!env.DB_HOST || !env.DB_PORT) {
    throw new Error('Set DB_HOST and DB_PORT in .env for the e2e database.');
  }

  psql(`CREATE DATABASE "${database}" OWNER "${username}" TEMPLATE template0`);
  const drop = () => psql(`DROP DATABASE "${database}" WITH (FORCE)`);

  try {
    for (const script of ['migration:run', 'seed']) {
      execFileSync('npm', ['run', script], {
        cwd: root,
        env,
        stdio: 'inherit',
      });
    }
    Object.assign(process.env, env);
    globalThis.dropE2eDatabase = drop;
  } catch (error) {
    drop();
    throw error;
  }
};
