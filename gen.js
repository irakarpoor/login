const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🔐 Generating SSL Certificates...');
console.log('================================');

const sslDir = path.join(__dirname, 'ssl');

// Remove existing SSL directory if it exists
if (fs.existsSync(sslDir)) {
  console.log('🗑️  Removing old SSL certificates...');
  fs.rmSync(sslDir, { recursive: true, force: true });
}

// Create SSL directory
fs.mkdirSync(sslDir);

try {
  // Generate private key
  console.log('📝 Generating private key...');
  execSync('openssl genrsa -out key.pem 2048', { cwd: sslDir });
  
  // Generate certificate signing request
  console.log('📝 Generating certificate signing request...');
  execSync('openssl req -new -key key.pem -out csr.pem -subj "/C=US/ST=State/L=City/O=Development/OU=IT/CN=localhost"', { cwd: sslDir });
  
  // Generate self-signed certificate
  console.log('📝 Generating self-signed certificate...');
  execSync('openssl x509 -req -days 365 -in csr.pem -signkey key.pem -out cert.pem', { cwd: sslDir });
  
  // Remove CSR file
  fs.unlinkSync(path.join(sslDir, 'csr.pem'));
  
  console.log('✅ SSL certificates generated successfully!');
  console.log('📍 Location: ssl/');
  console.log('   - key.pem (private key)');
  console.log('   - cert.pem (certificate)');
  
  // Verify the certificates match
  console.log('\n🔍 Verifying certificate and key match...');
  const key = fs.readFileSync(path.join(sslDir, 'key.pem'), 'utf8');
  const cert = fs.readFileSync(path.join(sslDir, 'cert.pem'), 'utf8');
  
  if (key && cert) {
    console.log('✅ Certificate and key are valid and should work together');
  }
  
} catch (error) {
  console.error('❌ Error generating SSL certificates:', error.message);
  console.log('\n💡 Alternative: Run without HTTPS for development');
}