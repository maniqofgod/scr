module.exports = {
  apps: [
    {
      name: 'video-scraper-frontend',
      script: 'cmd',
      args: '/c npm run dev',
      instances: 1,
      exec_mode: 'fork',
      cwd: __dirname,
      env: {
        NODE_ENV: 'development',
        PORT: 3066
      },
      error_file: './logs/frontend-err.log',
      out_file: './logs/frontend-out.log',
      log_file: './logs/frontend.log',
      max_memory_restart: '1G',
      restart_delay: 4000,
      autorestart: true,
      watch: false,
      ignore_watch: ['node_modules', 'logs']
    }
  ]
};