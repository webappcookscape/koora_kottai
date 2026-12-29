const path = require('path');
const { spawnSync } = require('child_process');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const args = process.argv.slice(2);
const prismaEntry = path.resolve(__dirname, '../node_modules/prisma/build/index.js');

const result = spawnSync(
  process.execPath,
  [prismaEntry, ...args, '--schema=../prisma/schema.prisma'],
  {
    cwd: path.resolve(__dirname, '..'),
    stdio: 'inherit',
    env: process.env,
  }
);

process.exit(result.status ?? 1);
