# Social Media Automation Tool

An AI-powered social media automation tool that integrates with LLMs like ChatGPT to generate and schedule posts across multiple platforms.

## Features

- 🤖 **AI-Powered Content Generation**: Uses OpenAI's GPT models to generate engaging social media posts
- 📅 **Smart Scheduling**: Schedule posts for specific times or set up recurring posts
- 🌐 **Multi-Platform Support**: Post to Twitter, LinkedIn, Facebook, and more
- ⚡ **Real-time Processing**: Immediate post generation and scheduling
- 🔧 **Configurable**: Customize tone, length, and platform-specific settings

## Supported Platforms

- **Twitter** (280 character limit)
- **LinkedIn** (3000 character limit) 
- **Facebook** (63206 character limit)
- More platforms coming soon!

## Quick Start

### 1. Installation

```bash
npm install
```

### 2. Environment Setup

Copy the example environment file and configure your API keys:

```bash
cp env.example .env
```

Edit `.env` and add your API keys:

```env
# OpenAI Configuration
OPENAI_API_KEY=your_openai_api_key_here

# Social Media Platform API Keys
TWITTER_API_KEY=your_twitter_api_key
TWITTER_API_SECRET=your_twitter_api_secret
TWITTER_ACCESS_TOKEN=your_twitter_access_token
TWITTER_ACCESS_TOKEN_SECRET=your_twitter_access_token_secret

LINKEDIN_CLIENT_ID=your_linkedin_client_id
LINKEDIN_CLIENT_SECRET=your_linkedin_client_secret

FACEBOOK_APP_ID=your_facebook_app_id
FACEBOOK_APP_SECRET=your_facebook_app_secret
```

### 3. Run the Application

```bash
# Development mode with auto-restart
npm run dev

# Production mode
npm start
```

The application will start on `http://localhost:3000`

## API Endpoints

### Health Check
```
GET /health
```

### Generate Post
```
POST /api/posts/generate
{
  "topic": "AI and automation",
  "platform": "twitter",
  "tone": "professional",
  "maxLength": 280
}
```

### Schedule Post
```
POST /api/schedule
{
  "topic": "Weekly tech update",
  "platform": "linkedin",
  "scheduleTime": "2024-01-15T10:00:00Z",
  "tone": "informative"
}
```

## Usage Examples

### Generate a Single Post

```javascript
import { llmService } from './src/services/llmService.js';

const post = await llmService.generatePost(
  'The future of AI in social media',
  'twitter',
  'enthusiastic',
  280
);

console.log(post.content);
```

### Schedule a Post

```javascript
import { schedulerService } from './src/services/schedulerService.js';

const result = await schedulerService.schedulePost({
  id: 'unique-post-id',
  topic: 'Weekly tech insights',
  platform: 'linkedin',
  scheduleTime: '2024-01-15T09:00:00Z',
  tone: 'professional'
});
```

### Post to Multiple Platforms

```javascript
import { socialMediaService } from './src/services/socialMediaService.js';

const results = await socialMediaService.postToMultiplePlatforms(
  ['twitter', 'linkedin'],
  'Excited to share our latest AI breakthrough! 🚀',
  { includeHashtags: true }
);
```

## Configuration

### Tone Options
- `professional`: Formal, business-appropriate tone
- `casual`: Friendly, conversational tone  
- `enthusiastic`: Energetic, positive tone
- `informative`: Clear, educational tone

### Platform-Specific Settings
Each platform has optimized settings for:
- Character limits
- Hashtag usage
- Content style
- Engagement strategies

## Development

### Project Structure

```
src/
├── services/          # Core business logic
│   ├── llmService.js      # AI content generation
│   ├── schedulerService.js # Post scheduling
│   └── socialMediaService.js # Platform management
├── platforms/         # Platform-specific implementations
│   ├── twitter.js
│   ├── linkedin.js
│   └── facebook.js
├── utils/            # Utilities and helpers
│   └── logger.js
└── index.js          # Application entry point
```

### Available Scripts

```bash
npm start          # Start the application
npm run dev        # Start with auto-restart
npm test           # Run tests
npm run lint       # Run ESLint
npm run format     # Format code with Prettier
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Roadmap

- [ ] Instagram integration
- [ ] TikTok support
- [ ] Advanced scheduling (recurring patterns)
- [ ] Content analytics
- [ ] Web dashboard
- [ ] Team collaboration features
- [ ] Content templates
- [ ] Performance metrics

## Support

For questions or issues, please open a GitHub issue or contact the development team.
