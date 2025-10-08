const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const app = require('./app');

const PORT = process.env.PORT || 3000;
const SSL_PORT = process.env.SSL_PORT || 3443;

function startServer() {
  const sslKeyPath = path.join(__dirname, '../ssl/key.pem');
  const sslCertPath = path.join(__dirname, '../ssl/cert.pem');

  // Check if SSL files exist and are valid
  let sslEnabled = false;
  
  if (fs.existsSync(sslKeyPath) && fs.existsSync(sslCertPath)) {
    try {
      const key = fs.readFileSync(sslKeyPath);
      const cert = fs.readFileSync(sslCertPath);
      
      if (key && cert) {
        sslEnabled = true;
        console.log('✅ SSL certificates found and appear valid');
      }
    } catch (error) {
      console.warn('⚠️  SSL certificates exist but may be invalid:', error.message);
      sslEnabled = false;
    }
  }

  if (sslEnabled) {
    try {
      const sslOptions = {
        key: fs.readFileSync(sslKeyPath),
        cert: fs.readFileSync(sslCertPath),
        rejectUnauthorized: false
      };

      // Create HTTPS server
      const httpsServer = https.createServer(sslOptions, app);
      
      httpsServer.listen(SSL_PORT, () => {
        console.log(`🔒 Secure Server running on port ${SSL_PORT}`);
        console.log(`🔐 Login: https://localhost:${SSL_PORT}/login`);
        console.log(`🔐 Signup: https://localhost:${SSL_PORT}/signup`);
        console.log(`📊 API: https://localhost:${SSL_PORT}/api`);
        console.log('\n⚠️  Browser will show security warning for self-signed certificate');
        console.log('   Click "Advanced" → "Proceed to localhost (unsafe)"');
      });

      // Optional: HTTP redirect server
      const httpApp = require('express')();
      httpApp.use((req, res) => {
        const httpsUrl = `https://${req.headers.host.split(':')[0]}:${SSL_PORT}${req.url}`;
        res.redirect(301, httpsUrl);
      });
      
      const httpServer = http.createServer(httpApp);
      httpServer.listen(PORT, () => {
        console.log(`📡 HTTP Redirect server running on port ${PORT}`);
      });

      return { httpsServer, httpServer };

    } catch (sslError) {
      console.error('❌ HTTPS server failed:', sslError.message);
      console.log('🔄 Falling back to HTTP...');
    }
  }

  // Fallback to HTTP
  console.log('🚀 Starting Development Server (HTTP)...');
  const httpServer = http.createServer(app);
  httpServer.listen(PORT, () => {
    console.log(`📡 Development Server running on port ${PORT}`);
    console.log(`🔓 Login: http://localhost:${PORT}/login`);
    console.log(`🔓 Signup: http://localhost:${PORT}/signup`);
    console.log(`📊 API: http://localhost:${PORT}/api`);
    console.log('⚠️  WARNING: Running without HTTPS - for development only!');
  });

  return { httpServer };
}

// Start the server
const servers = startServer();

// Handle graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  if (servers.httpsServer) servers.httpsServer.close();
  if (servers.httpServer) servers.httpServer.close(() => {
    process.exit(0);
  });
});

module.exports = servers;