module.exports = {
  apps: [
    {
      name: 'video-scraper-backend',
      script: 'src/server.js',
      instances: 1,
      exec_mode: 'fork',
      cwd: __dirname,
      env: {
        NODE_ENV: 'development',
        PORT: 3055
      },
      error_file: './logs/backend-err.log',
      out_file: './logs/backend-out.log',
      log_file: './logs/backend.log',
      max_memory_restart: '1G',
      restart_delay: 4000,
      autorestart: true,
      watch: false,
      ignore_watch: ['node_modules', 'logs', 'temp_downloads', 'data'],
      windowsHide: true,
      env_development: {
        NODE_ENV: 'development',
        PORT: 3055
      }
    },
  ]
};