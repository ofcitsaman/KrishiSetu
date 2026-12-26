# Security Notes

KrishiSetu is a student/hackathon prototype, not a production service. Do not use it with real personal, financial, or commercially sensitive information.

## Before publishing or deploying

- Keep API keys, tokens, passwords, and private environment files out of Git.
- Store the data.gov.in key only in `server/.env` or a deployment secret manager.
- Do not commit SQLite database files. The application can initialize a local database from `server/src/db/schema.sql` and seed demonstration records.
- Configure `CORS_ORIGINS` to the exact frontend origin(s) used by your deployment.
- Implement password-based authentication, secure sessions or token handling, server-side role checks, input validation, rate limiting, and production database controls before handling real users.
- Review logs and seeded data to ensure no personal information is included.

## Reporting a security issue

Do not publish active credentials or sensitive personal data in an issue. Contact the repository maintainer privately through the contact method listed on their GitHub profile.
