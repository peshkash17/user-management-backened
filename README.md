# User Management App - Backend

<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

## Description

A comprehensive **NestJS backend application** for user management with educational features including:

- 🔐 **Authentication** with Clerk
- 📄 **PDF Upload & Processing** with vector embeddings
- 💬 **AI-Powered Chat** using RAG (Retrieval Augmented Generation)
- 📝 **Quiz Generation** from PDF content
- 📊 **Progress Tracking** system
- 🎥 **YouTube Video Recommendations**
- ⚡ **Attempt Limiting** (2 attempts per service)
- 🗄️ **PostgreSQL** database with Prisma ORM
- 🚀 **Supabase** integration for storage and vector search

## 🚀 Features

- **User Authentication**: Secure authentication using Clerk
- **PDF Management**: Upload, process, and extract text from PDFs
- **AI Chat System**: Chat with your PDFs using OpenAI GPT models
- **Quiz Generation**: Generate MCQ, SAQ, and LAQ from PDF content
- **Progress Tracking**: Track learning progress by topics
- **YouTube Integration**: Get relevant video recommendations
- **Vector Search**: Semantic search through document content
- **Attempt Limiting**: Fair usage with 2 attempts per service
- **Swagger Documentation**: Complete API documentation

## 🛠️ Tech Stack

- **Framework**: NestJS (Node.js)
- **Database**: PostgreSQL with Prisma ORM
- **Storage**: Supabase (Database + File Storage + Vector Search)
- **AI/ML**: OpenAI GPT-3.5-turbo, LangChain
- **Authentication**: Clerk
- **Documentation**: Swagger/OpenAPI
- **Language**: TypeScript

## 📋 Prerequisites

Before running this project, make sure you have:

1. **Node.js** (v18 or higher)
2. **npm** or **yarn**
3. **PostgreSQL** database (or Supabase account)
4. **OpenAI API Key**
5. **Clerk Account** for authentication
6. **Supabase Account** for database and storage

## ⚙️ Environment Setup

Create a `.env` file in the root directory with the following variables:

```env
# Database Configuration
DATABASE_URL="postgresql://username:password@host:port/database?pgbouncer=true"
DIRECT_URL="postgresql://username:password@host:port/database"

# Supabase Configuration
SUPABASE_URL="https://your-project.supabase.co"
SUPABASE_ANON_KEY="your-anon-key"
SUPABASE_SERVICE_KEY="your-service-key"

# OpenAI Configuration
OPENAI_API_KEY="sk-your-openai-api-key"

# Clerk Authentication
CLERK_PUBLISHABLE_KEY="pk_test_your-clerk-publishable-key"
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="pk_test_your-clerk-publishable-key"
CLERK_SECRET_KEY="sk_test_your-clerk-secret-key"

# Optional: Disable vector storage for troubleshooting
DISABLE_VECTOR_STORAGE=false
```

## 🗄️ Database Setup

### Option 1: Using Supabase (Recommended)

1. Create a [Supabase](https://supabase.com) account
2. Create a new project
3. Get your database URL, anon key, and service key
4. Run the database setup SQL scripts:

```sql
-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Run the setup scripts provided in the project
-- Execute: setup-documents-simple.sql
-- Execute: grant-schema-permissions.sql
```

### Option 2: Local PostgreSQL

1. Install PostgreSQL locally
2. Create a database
3. Update the `DATABASE_URL` in your `.env` file
4. Install the vector extension: `CREATE EXTENSION vector;`

## 📦 Installation & Setup

### 1. Clone the repository
```bash
git clone <repository-url>
cd user-management-app/backend
```

### 2. Install dependencies
```bash
npm install
```

### 3. Set up environment variables
```bash
cp .env.example .env
# Edit .env with your actual values
```

### 4. Set up the database
```bash
# Generate Prisma client
npx prisma generate

# Run database migrations
npx prisma migrate dev --name initial_setup

# (Optional) Seed the database
npx prisma db seed
```

### 5. Set up Supabase tables
Run these SQL scripts in your Supabase SQL Editor:
- `setup-documents-simple.sql`
- `grant-schema-permissions.sql`

## 🚀 Running the Application

### Development Mode
```bash
npm run start:dev
```

### Production Mode
```bash
npm run build
npm run start:prod
```

### Watch Mode
```bash
npm run start:dev
```

The application will start on `http://localhost:4000`

## 📚 API Documentation

Once the application is running, you can access:

- **Swagger UI**: `http://localhost:4000/api`
- **API Endpoints**: `http://localhost:4000/api-json`

## 🔌 API Endpoints

### Authentication
- `POST /auth/login` - User login
- `POST /auth/logout` - User logout
- `GET /auth/profile` - Get user profile

### PDF Management
- `GET /pdf` - List all PDFs
- `POST /pdf/upload` - Upload a PDF file
- `GET /pdf/:id` - Get specific PDF
- `DELETE /pdf/:id` - Delete PDF

### Chat System
- `POST /chat/query` - Send a chat message
- `GET /chat/history` - Get chat history
- `GET /chat/:chatId` - Get specific chat
- `DELETE /chat/:chatId` - Delete chat

### Quiz System
- `POST /quiz/generate` - Generate quiz from PDFs
- `POST /quiz/submit` - Submit quiz answers
- `GET /quiz/attempts` - Get quiz attempts

### Progress Tracking
- `GET /progress` - Get user progress
- `GET /progress/:topic` - Get progress for specific topic

### YouTube Integration
- `POST /youtube/recommend` - Get video recommendations

### User Attempts
- `GET /attempts/count` - Get remaining attempts for all services

## 🎯 Usage Examples

### Upload and Chat with PDF
```bash
# 1. Upload a PDF
curl -X POST http://localhost:4000/pdf/upload \
  -H "Authorization: Bearer your-clerk-token" \
  -F "file=@document.pdf"

# 2. Chat with the PDF
curl -X POST http://localhost:4000/chat/query \
  -H "Authorization: Bearer your-clerk-token" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "What is this document about?",
    "pdfIds": ["pdf-id-from-upload"]
  }'
```

### Generate Quiz
```bash
curl -X POST http://localhost:4000/quiz/generate \
  -H "Authorization: Bearer your-clerk-token" \
  -H "Content-Type: application/json" \
  -d '{
    "count": 5,
    "types": {
      "MCQ": true,
      "SAQ": true,
      "LAQ": false
    },
    "pdfIds": ["pdf-id"]
  }'
```

## 🔧 Configuration

### Attempt Limits
Each user gets 2 attempts for:
- Chat queries
- Quiz generations  
- PDF uploads
- Video recommendations

### Vector Storage
The app uses Supabase vector storage for semantic search. If you encounter permission issues, you can temporarily disable it:

```env
DISABLE_VECTOR_STORAGE=true
```

## 🚨 Troubleshooting

### Common Issues

1. **Database Connection Error**
   - Verify your `DATABASE_URL` is correct
   - Check if your database is running
   - Ensure Prisma client is generated: `npx prisma generate`

2. **Vector Storage Permission Error**
   - Run the `grant-schema-permissions.sql` script
   - Ensure your Supabase service key has proper permissions
   - Temporarily set `DISABLE_VECTOR_STORAGE=true`

3. **Clerk Authentication Issues**
   - Verify your Clerk keys are correct
   - Check if your Clerk application is properly configured
   - Ensure the publishable key matches between frontend and backend

4. **OpenAI API Errors**
   - Verify your OpenAI API key is valid
   - Check your OpenAI account has sufficient credits
   - Ensure rate limits are not exceeded

### Debug Mode
```bash
# Run with detailed logging
DEBUG=* npm run start:dev
```

## 🧪 Testing

```bash
# Unit tests
npm run test

# E2E tests
npm run test:e2e

# Test coverage
npm run test:cov
```

## 🚀 Deployment

### Environment Variables for Production

```env
NODE_ENV=production
PORT=4000
DATABASE_URL="your-production-database-url"
SUPABASE_URL="your-production-supabase-url"
# ... other production variables
```

### Docker Deployment (Optional)

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 4000
CMD ["npm", "run", "start:prod"]
```

### Platform Deployment Options

1. **Vercel/Netlify** - For serverless deployment
2. **Railway/Render** - For easy full-stack deployment  
3. **AWS/GCP/Azure** - For enterprise deployment
4. **Digital Ocean** - For VPS deployment

## 📁 Project Structure

```
src/
├── auth/                 # Authentication module
├── chat/                 # Chat system
├── pdf/                  # PDF processing
├── quiz/                 # Quiz generation
├── progress/             # Progress tracking
├── youtube/              # YouTube integration
├── users/                # User management
├── prisma/               # Database service
├── decorators/           # Custom decorators
├── filters/              # Exception filters
└── providers/            # Service providers

prisma/
├── schema.prisma         # Database schema
└── migrations/           # Database migrations

uploads/                  # Temporary file uploads
```

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🔗 Resources & Documentation

### Project Documentation
- [Swagger API Docs](http://localhost:4000/api) (when running locally)
- [Attempt Limiting Guide](./ATTEMPT_LIMITING_README.md)

### Technology Documentation
- [NestJS Documentation](https://docs.nestjs.com)
- [Prisma Documentation](https://www.prisma.io/docs)
- [Supabase Documentation](https://supabase.com/docs)
- [OpenAI API Documentation](https://platform.openai.com/docs)
- [Clerk Documentation](https://clerk.com/docs)
- [LangChain Documentation](https://js.langchain.com/docs)

## 🆘 Support & Help

If you encounter any issues:

1. Check the [Troubleshooting](#🚨-troubleshooting) section
2. Review the [Issues](https://github.com/your-username/user-management-app/issues) page
3. Create a new issue with detailed information about your problem

## 📊 Development Stats

- **Language**: TypeScript
- **Framework**: NestJS v10+
- **Database**: PostgreSQL with Prisma ORM
- **AI Integration**: OpenAI GPT-3.5-turbo + LangChain
- **Authentication**: Clerk
- **Storage**: Supabase
- **Documentation**: Swagger/OpenAPI

---

Built with ❤️ using NestJS and modern web technologies.
