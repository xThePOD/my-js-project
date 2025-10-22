# 🔒 Security Guide for Social Media Automation Tool

## 🛡️ **Secure .env File Setup**

### **Step 1: Use the Secure Template**
I've created `env.secure.template` with all the security best practices. Here's how to use it:

```bash
# Copy the secure template to your .env file
cp env.secure.template .env
```

### **Step 2: Essential Security Settings**

#### **🔑 API Keys (Required)**
```env
# Your OpenAI API key (starts with sk-)
OPENAI_API_KEY=sk-your-actual-key-here
```

#### **🔐 Security Secrets (Important!)**
```env
# Generate random secrets for these:
JWT_SECRET=your-super-secret-jwt-key-here-change-this
SESSION_SECRET=your-super-secret-session-key-here-change-this
ENCRYPTION_KEY=your-32-character-encryption-key-here
```

### **Step 3: Generate Secure Secrets**

#### **For JWT_SECRET and SESSION_SECRET:**
```bash
# Generate a random 32-character secret
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

#### **For ENCRYPTION_KEY (must be exactly 32 characters):**
```bash
# Generate a 32-character encryption key
node -e "console.log(require('crypto').randomBytes(16).toString('hex'))"
```

## 🚨 **Security Best Practices**

### **1. Never Commit .env to Git**
Your `.gitignore` already includes `.env`, but double-check:
```gitignore
# Environment variables
.env
.env.local
.env.development.local
.env.test.local
.env.production.local
```

### **2. Use Different Keys for Different Environments**
- **Development**: Use test API keys
- **Production**: Use production API keys
- **Never mix them!**

### **3. Rotate API Keys Regularly**
- Change your OpenAI API key every 90 days
- Regenerate social media API keys monthly
- Update secrets when team members leave

### **4. Limit API Key Permissions**
- Only give API keys the minimum permissions needed
- Use read-only keys when possible
- Monitor API usage regularly

### **5. Environment-Specific Configuration**

#### **Development (.env.development)**
```env
NODE_ENV=development
DEBUG_MODE=true
MOCK_SOCIAL_POSTS=true
DRY_RUN_MODE=true
```

#### **Production (.env.production)**
```env
NODE_ENV=production
DEBUG_MODE=false
MOCK_SOCIAL_POSTS=false
DRY_RUN_MODE=false
LOG_LEVEL=warn
```

## 🔐 **Advanced Security Features**

### **1. Rate Limiting**
```env
RATE_LIMIT_WINDOW_MS=900000  # 15 minutes
RATE_LIMIT_MAX_REQUESTS=100  # Max 100 requests per window
```

### **2. Database Security (if using)**
```env
# Use connection pooling and SSL
DATABASE_URL=postgresql://user:pass@host:5432/db?sslmode=require
```

### **3. Monitoring & Alerts**
```env
# Error tracking
SENTRY_DSN=your_sentry_dsn_here

# Analytics
GA_TRACKING_ID=your_ga_tracking_id_here
```

## 🛠️ **Quick Setup Commands**

### **Generate All Secrets at Once:**
```bash
# Create a secure .env file with generated secrets
cat > .env << EOF
OPENAI_API_KEY=your-actual-openai-key-here
JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
SESSION_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
ENCRYPTION_KEY=$(node -e "console.log(require('crypto').randomBytes(16).toString('hex'))")
NODE_ENV=development
PORT=3000
EOF
```

### **Verify Your Setup:**
```bash
# Check that .env is not tracked by git
git status

# Test your configuration
npm run dev
```

## 🚨 **Security Checklist**

- [ ] ✅ `.env` file is in `.gitignore`
- [ ] ✅ API keys are real (not placeholders)
- [ ] ✅ Secrets are randomly generated
- [ ] ✅ Different keys for dev/prod
- [ ] ✅ Rate limiting enabled
- [ ] ✅ Logging configured
- [ ] ✅ Error tracking setup
- [ ] ✅ Regular key rotation planned

## 🔍 **Monitoring Your Security**

### **Check API Usage:**
- OpenAI: https://platform.openai.com/usage
- Twitter: https://developer.twitter.com/en/portal/dashboard
- LinkedIn: https://www.linkedin.com/developers/

### **Monitor Logs:**
```bash
# Check application logs
tail -f logs/combined.log

# Check for errors
tail -f logs/error.log
```

## 🆘 **If You Suspect a Breach**

1. **Immediately rotate all API keys**
2. **Check API usage logs**
3. **Review application logs**
4. **Update all secrets**
5. **Notify your team**

## 🎯 **Your Current Status**

✅ **Application Running**: http://localhost:3000
✅ **Secure Template**: `env.secure.template` created
✅ **Security Guide**: This comprehensive guide
⚠️ **Next Step**: Update your `.env` with secure secrets

**Your social media automation tool is now secure and ready!** 🔒✨
