# 🚀 CivicLens Deployment Guide

This guide covers deploying the CivicLens Smart Public Service CRM Platform to production.

## 📋 Pre-Deployment Checklist

### Environment Setup
- [ ] Node.js v14+ installed on server
- [ ] Domain name configured
- [ ] SSL certificate ready
- [ ] Database backup strategy in place
- [ ] Environment variables configured

### Security Considerations
- [ ] API keys secured in environment variables
- [ ] CORS origins restricted to production domains
- [ ] File upload limits configured
- [ ] Rate limiting implemented
- [ ] Input validation enabled

## 🏗️ Production Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Load Balancer │    │   Web Server    │    │    Database     │
│    (Nginx)      │────│   (Node.js)     │────│   (SQLite)      │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         │              ┌─────────────────┐              │
         └──────────────│  Static Files   │──────────────┘
                        │   (React App)   │
                        └─────────────────┘
```

## 🔧 Server Configuration

### 1. System Requirements
- **CPU**: 2+ cores recommended
- **RAM**: 4GB minimum, 8GB recommended
- **Storage**: 20GB minimum (more for image uploads)
- **OS**: Ubuntu 20.04 LTS or similar

### 2. Install Dependencies
```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PM2 for process management
sudo npm install -g pm2

# Install Nginx
sudo apt install nginx -y
```

### 3. Application Setup
```bash
# Clone repository
git clone <your-repo-url> /var/www/civiclens
cd /var/www/civiclens

# Install server dependencies
cd server
npm install --production

# Install client dependencies and build
cd ../client
npm install
npm run build

# Set up uploads directory
mkdir -p /var/www/civiclens/server/uploads
chmod 755 /var/www/civiclens/server/uploads
```

## 🌐 Environment Configuration

### Server Environment (.env)
```env
# Production Environment
NODE_ENV=production
PORT=5001

# Database
DB_PATH=/var/www/civiclens/server/data/civiclens.db

# API Keys
ROBOFLOW_API_KEY=your_production_api_key

# Security
CORS_ORIGIN=https://yourdomain.com
MAX_FILE_SIZE=10485760

# Logging
LOG_LEVEL=info
LOG_FILE=/var/log/civiclens/app.log
```

### Client Environment
```env
# Production API endpoint
REACT_APP_API_URL=https://api.yourdomain.com
REACT_APP_ENVIRONMENT=production
```

## 🔄 Process Management with PM2

### 1. PM2 Configuration
Create `ecosystem.config.js`:
```javascript
module.exports = {
  apps: [{
    name: 'civiclens-api',
    script: './server/simpleIndex-with-governance.js',
    cwd: '/var/www/civiclens',
    instances: 2,
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 5001
    },
    error_file: '/var/log/civiclens/err.log',
    out_file: '/var/log/civiclens/out.log',
    log_file: '/var/log/civiclens/combined.log',
    time: true
  }]
};
```

### 2. Start Application
```bash
# Start with PM2
pm2 start ecosystem.config.js

# Save PM2 configuration
pm2 save

# Setup PM2 startup
pm2 startup
sudo env PATH=$PATH:/usr/bin /usr/lib/node_modules/pm2/bin/pm2 startup systemd -u $USER --hp $HOME
```

## 🌐 Nginx Configuration

### 1. Nginx Site Configuration
Create `/etc/nginx/sites-available/civiclens`:
```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com www.yourdomain.com;

    # SSL Configuration
    ssl_certificate /path/to/your/certificate.crt;
    ssl_certificate_key /path/to/your/private.key;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    # Security Headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "no-referrer-when-downgrade" always;
    add_header Content-Security-Policy "default-src 'self' http: https: data: blob: 'unsafe-inline'" always;

    # Serve React App
    location / {
        root /var/www/civiclens/client/build;
        index index.html index.htm;
        try_files $uri $uri/ /index.html;
    }

    # API Proxy
    location /api/ {
        proxy_pass http://localhost:5001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Serve uploaded files
    location /uploads/ {
        alias /var/www/civiclens/server/uploads/;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # Gzip Compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_proxied expired no-cache no-store private must-revalidate auth;
    gzip_types text/plain text/css text/xml text/javascript application/x-javascript application/xml+rss application/javascript;
}
```

### 2. Enable Site
```bash
# Enable site
sudo ln -s /etc/nginx/sites-available/civiclens /etc/nginx/sites-enabled/

# Test configuration
sudo nginx -t

# Restart Nginx
sudo systemctl restart nginx
```

## 🔒 SSL Certificate Setup

### Using Let's Encrypt (Recommended)
```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx

# Obtain certificate
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Auto-renewal
sudo crontab -e
# Add: 0 12 * * * /usr/bin/certbot renew --quiet
```

## 📊 Monitoring & Logging

### 1. Log Management
```bash
# Create log directory
sudo mkdir -p /var/log/civiclens
sudo chown $USER:$USER /var/log/civiclens

# Log rotation
sudo nano /etc/logrotate.d/civiclens
```

Add to logrotate config:
```
/var/log/civiclens/*.log {
    daily
    missingok
    rotate 52
    compress
    delaycompress
    notifempty
    create 644 $USER $USER
    postrotate
        pm2 reload civiclens-api
    endscript
}
```

### 2. Health Monitoring
Create health check endpoint and monitoring script:
```bash
# Health check script
#!/bin/bash
curl -f http://localhost:5001/api/stats > /dev/null 2>&1
if [ $? -ne 0 ]; then
    echo "API is down, restarting..."
    pm2 restart civiclens-api
fi
```

## 🔄 Deployment Automation

### 1. Deployment Script
Create `deploy.sh`:
```bash
#!/bin/bash
set -e

echo "🚀 Starting CivicLens deployment..."

# Pull latest changes
git pull origin main

# Install/update dependencies
cd server && npm install --production
cd ../client && npm install && npm run build

# Restart application
pm2 restart civiclens-api

# Clear Nginx cache if needed
sudo nginx -s reload

echo "✅ Deployment completed successfully!"
```

### 2. Database Backup
```bash
#!/bin/bash
# backup-db.sh
DATE=$(date +%Y%m%d_%H%M%S)
cp /var/www/civiclens/server/civiclens.db /var/backups/civiclens_$DATE.db
find /var/backups -name "civiclens_*.db" -mtime +7 -delete
```

## 🔧 Performance Optimization

### 1. Database Optimization
```sql
-- Add indexes for better performance
CREATE INDEX idx_complaints_timestamp ON complaints(timestamp);
CREATE INDEX idx_complaints_location ON complaints(latitude, longitude);
CREATE INDEX idx_citizens_trust_score ON citizens(trustScore);
```

### 2. Caching Strategy
- Enable Nginx caching for static assets
- Implement Redis for API response caching
- Use CDN for image delivery

### 3. Resource Limits
```bash
# Set file upload limits
echo "client_max_body_size 10M;" >> /etc/nginx/nginx.conf

# PM2 memory limits
pm2 start ecosystem.config.js --max-memory-restart 500M
```

## 🚨 Troubleshooting

### Common Issues
1. **Port conflicts**: Ensure port 5001 is available
2. **File permissions**: Check uploads directory permissions
3. **Database locks**: Monitor SQLite concurrent access
4. **Memory usage**: Monitor PM2 processes

### Debug Commands
```bash
# Check PM2 status
pm2 status
pm2 logs civiclens-api

# Check Nginx status
sudo systemctl status nginx
sudo nginx -t

# Check disk space
df -h

# Monitor system resources
htop
```

## 📈 Scaling Considerations

### Horizontal Scaling
- Load balancer configuration
- Database clustering
- File storage distribution
- Session management

### Vertical Scaling
- Increase server resources
- Optimize database queries
- Implement caching layers
- CDN integration

---

This deployment guide ensures a robust, secure, and scalable production deployment of CivicLens.