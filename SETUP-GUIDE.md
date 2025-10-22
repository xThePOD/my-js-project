# 🚀 Quick Setup Guide

## 🔑 **Step 1: Get Your OpenAI API Key**

1. **Visit**: https://platform.openai.com/api-keys
2. **Sign in** to your OpenAI account (or create one)
3. **Click** "Create new secret key"
4. **Copy** the API key (starts with `sk-`)

## ⚙️ **Step 2: Update Your .env File**

1. **Open** the `.env` file in your project
2. **Replace** this line:
   ```
   OPENAI_API_KEY=your_openai_api_key_here
   ```
   **With** your actual API key:
   ```
   OPENAI_API_KEY=sk-your-actual-api-key-here
   ```

## 🚀 **Step 3: Start the Application**

```bash
npm run dev
```

## 🌐 **Step 4: Open Your Web Dashboard**

Go to: **http://localhost:3000**

## ✅ **What You'll See:**

- **Beautiful web interface** with purple gradient
- **System status** showing all services
- **Generate Post tab** - Create AI content
- **Schedule Post tab** - Set up automated posts
- **Manage Posts tab** - View and cancel scheduled posts

## 🎯 **Try These Features:**

### Generate an AI Post:
1. Go to "Generate Post" tab
2. Enter topic: "AI automation tools"
3. Select platform: Twitter
4. Choose tone: Enthusiastic
5. Click "Generate Post"

### Schedule a Post:
1. Go to "Schedule Post" tab
2. Enter topic: "Weekly tech update"
3. Select platform: LinkedIn
4. Set time for tomorrow at 9 AM
5. Click "Schedule Post"

## 🔧 **Troubleshooting:**

### If you see "LLM Service: Not configured":
- Make sure you've updated the `.env` file with your real API key
- Restart the application: `Ctrl+C` then `npm run dev`

### If you see "Port 3000 already in use":
- The application is already running
- Just go to http://localhost:3000

### If you want to use a different port:
- Change `PORT=3000` to `PORT=3001` in your `.env` file
- Restart the application

## 🎉 **You're Ready!**

Your social media automation tool is now ready to:
- ✅ Generate AI-powered posts
- ✅ Schedule posts for specific times
- ✅ Manage your social media presence
- ✅ Work with Twitter, LinkedIn, and Facebook

**Happy automating!** 🤖✨
