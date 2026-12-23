# Rheirs Documentation

Welcome to the Rheirs documentation! This guide will help you understand, develop, and deploy the Rheirs platform.

---

## 📚 Documentation Structure

### 🚀 [01-getting-started/](./01-getting-started/)
New to Rheirs? Start here!
- **setup-guide.md** - Local development environment setup
- **authentication.md** - Understanding Supabase authentication

### ✨ [02-features/](./02-features/)
Feature-specific documentation
- **bookmarks.md** - User bookmarking system
- **feed-api.md** - JSON and RSS feed endpoints
- **feed-api-quick-start.md** - Quick integration guide
- **profile-music-player.md** - YouTube-based profile music player

### 🏗️ [03-architecture/](./03-architecture/)
System design and architecture
- **system-overview.md** - High-level system architecture
- **refactoring-plans.md** - Planned refactoring efforts

### 🔌 [04-api/](./04-api/)
API documentation (coming soon)
- REST API endpoints
- Authentication flows
- Rate limiting

### 🗄️ [05-database/](./05-database/)
Database documentation (coming soon)
- Schema reference
- Migration guide
- RLS policies

### 💾 [06-storage/](./06-storage/)
Storage and file handling (coming soon)
- Cloudflare R2 integration
- Image compression
- Upload flows

### 🔐 [07-security/](./07-security/)
Security documentation and best practices
- **jwt-verification.md** - JWT token verification
- **input-validation.md** - Input validation audit
- **security-checklist.md** - Security considerations
- **content-moderation.md** - Content moderation system
- **reserved-usernames.md** - Protected username list
- **profanity-filtering.md** - Profanity filter implementation

### 🚀 [08-deployment/](./08-deployment/)
Deployment guides
- **monitoring.md** - Monitoring setup
- **rate-limiting.md** - Rate limit configuration

### 📖 [09-guides/](./09-guides/)
How-to guides and tutorials
- **dashboard-editor.md** - Using the dashboard editor
- **public-profile.md** - Profile customization
- **discord-embeds.md** - Discord embed integration
- **content-blocks-quick-start.md** - Working with content blocks
- **adding-new-blocks.md** - Creating custom blocks

### 📅 [10-changelog/](./10-changelog/)
Project history and updates
- **2026-08/** - August 2026 development logs
  - week1-session-summary.md
  - week2-session-summary.md
  - week3-session-summary.md

### 🔧 [11-troubleshooting/](./11-troubleshooting/)
Common issues and solutions (coming soon)
- Bug fixes
- Common errors
- Mobile issues

### 📦 [archive/](./archive/)
Historical documentation
- **detailed-logs/** - Detailed implementation logs
- **old-bugs/** - Resolved bug reports
- **old-features/** - Deprecated feature docs

---

## 🎯 Quick Links

### For New Developers
1. [Setup Guide](./01-getting-started/setup-guide.md)
2. [System Overview](./03-architecture/system-overview.md)
3. [Contributing Guide](../CONTRIBUTING.md)
4. [Git Workflow](../GIT_GUIDE.md)

### For API Integration
1. [Feed API Quick Start](./02-features/feed-api-quick-start.md)
2. [Feed API Full Reference](./02-features/feed-api.md)
3. [Discord Embeds](./09-guides/discord-embeds.md)

### For Security Review
1. [Security Checklist](./07-security/security-checklist.md)
2. [Content Moderation](./07-security/content-moderation.md)
3. [Input Validation](./07-security/input-validation.md)

---

## 📖 Key Concepts

### Content Blocks
Rheirs uses a modular block system for content:
- **TextBlock** - Rich text with markdown
- **ImageBlock** - Single image with caption
- **GalleryBlock** - Multiple images in grid
- **CarouselBlock** - Swipeable image carousel
- **VideoBlock** - YouTube/external video embed
- **AudioBlock** - Audio player with waveform
- **LinkBlock** - Rich preview cards
- **HyperlinkBlock** - Clickable text links

See [Adding New Blocks](./09-guides/adding-new-blocks.md) for implementation details.

### Database Structure
- **profiles** - User profiles and settings
- **sections** - Published collections/portfolios
- **blocks** - Content blocks within sections
- **bookmarks** - User-saved sections
- **categories** - Section categories (art, photography, etc.)
- **tags** - Discoverability and search

### Authentication
- Supabase Auth for user management
- Row Level Security (RLS) for data access
- JWT tokens for API authentication
- Admin role for moderation

---

## 🛠️ Development Workflow

### 1. Setup Local Environment
```bash
git clone <repository>
cd roomlet
npm install
cp .env.example .env.local
# Fill in Supabase keys
npm run dev
```

### 2. Make Changes
- Follow the [Contributing Guide](../CONTRIBUTING.md)
- Write tests for new features
- Update documentation

### 3. Database Migrations
```bash
# Create migration
# Edit db/migrations/XXX_description.sql

# Apply via Supabase Dashboard SQL Editor
# Test thoroughly
```

### 4. Deploy
- Push to main branch
- Vercel auto-deploys
- Monitor for errors

---

## 🔍 Finding Documentation

### By Feature
Look in `02-features/` for feature-specific docs.

### By Task
- **Setting up** → `01-getting-started/`
- **Integrating** → `02-features/` or `04-api/`
- **Understanding code** → `03-architecture/`
- **Securing** → `07-security/`
- **Deploying** → `08-deployment/`
- **Learning how** → `09-guides/`
- **Fixing bugs** → `11-troubleshooting/`

### By Date
Check `10-changelog/YYYY-MM/` for what changed when.

---

## 🤝 Contributing to Docs

### Adding New Documentation
1. Determine the appropriate folder (01-11)
2. Create a descriptive filename (kebab-case)
3. Follow the documentation template
4. Update this README if adding a new section
5. Submit a pull request

### Documentation Standards
- Use clear, descriptive titles
- Include code examples
- Add links to related docs
- Keep it up to date
- Use markdown formatting

### Template Structure
```markdown
# Feature/Topic Name

## Overview
Brief description (1-2 paragraphs)

## Features / Key Points
Bulleted list of capabilities

## Implementation / Usage
Code examples and instructions

## API / Interface
Technical specifications

## Troubleshooting
Common issues and solutions

## Related Documentation
Links to related docs
```

---

## 📞 Support

- **Issues**: [GitHub Issues](https://github.com/yourusername/rheirs/issues)
- **Discussions**: [GitHub Discussions](https://github.com/yourusername/rheirs/discussions)
- **Email**: support@rheirs.app

---

## 📝 License

See [LICENSE](./archive/detailed-logs/LICENSE.md) for details.

---

**Last Updated**: August 2026  
**Documentation Version**: 2.0 (Reorganized Structure)
