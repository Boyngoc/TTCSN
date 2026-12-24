const path = require('path');

module.exports = {
  apps: [
    {
      name: 'football-backend',
      cwd: path.join(__dirname, 'Backend'),
      script: 'java',
      args: '-jar target/football-booking-backend-0.0.1-SNAPSHOT.jar',
      interpreter: 'none',
      instances: 1,
      autorestart: true,
      max_restarts: 10,
      restart_delay: 3000,
      max_memory_restart: '1G',
      env: {
        // Gio Viet Nam (giong Backend/Dockerfile): server chay UTC se kiem tra sai ca da qua gio trong ngay
        TZ: 'Asia/Ho_Chi_Minh',
      },
      // Spring Boot tu dong nap bien moi truong tu Backend/.env
      // (cau hinh spring.config.import: optional:file:.env[.properties])
    },
    {
      name: 'football-frontend',
      cwd: path.join(__dirname, 'Frontend'),
      script: './node_modules/vite/bin/vite.js',
      args: `preview --host 0.0.0.0 --port ${process.env.FRONTEND_PORT || 5173}`,
      instances: 1,
      autorestart: true,
      max_restarts: 10,
      restart_delay: 3000,
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};
