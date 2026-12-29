module.exports = {
  apps: [
    {
      name: 'koorakottai-api',
      script: 'server/src/server.js',
      cwd: '/home/deploy/koorakottai_project',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      watch: false,
      max_memory_restart: '350M',
      env: {
        NODE_ENV: 'production',
        PORT: 5030,
      },
    },
  ],
};
