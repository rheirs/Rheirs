# Contributing to Rheirs

Thank you for your interest in contributing to Rheirs! This document provides guidelines for contributing to the project.

## Code of Conduct

- Be respectful and inclusive
- Provide constructive feedback
- Focus on what is best for the community

## How to Contribute

### Reporting Bugs

1. Check if the bug has already been reported in Issues
2. If not, create a new issue with:
   - Clear description of the bug
   - Steps to reproduce
   - Expected vs actual behavior
   - Screenshots if applicable
   - Environment details (OS, browser, etc.)

### Suggesting Features

1. Check if the feature has already been suggested
2. Create a new issue with:
   - Clear description of the feature
   - Use cases and benefits
   - Potential implementation approach (optional)

### Pull Requests

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Make your changes
4. Write/update tests if applicable
5. Ensure code follows the project style
6. Commit your changes (`git commit -m 'Add amazing feature'`)
7. Push to your branch (`git push origin feature/amazing-feature`)
8. Open a Pull Request

## Development Setup

See `README.md` for initial setup instructions.

### Code Style

- Use TypeScript for type safety
- Follow ESLint rules (run `npm run lint`)
- Use Prettier for formatting
- Write descriptive commit messages

### Testing

- Test your changes locally before submitting
- Ensure no TypeScript errors (`npx tsc --noEmit`)
- Check for console errors/warnings

## Project Structure Guidelines

- Place feature-specific code in `src/features/`
- Shared utilities go in `src/shared/`
- Follow existing folder structure and naming conventions

## Questions?

Feel free to open an issue for questions or clarifications.

---

Thank you for contributing! 🎉
