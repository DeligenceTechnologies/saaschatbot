# AI-Powered Multi-Tenant SaaS Chatbot Platform

## Overview

An intelligent, customizable SaaS platform that enables organizations
to create, train, manage, and deploy AI-powered chatbots using their
own business knowledge and documents.

The platform combines Large Language Models (LLMs),
Retrieval-Augmented Generation (RAG), semantic search, cloud storage,
asynchronous document processing, and multi-tenant infrastructure
within a centralized application.

## Project Objectives

- Enable businesses to create knowledge-driven AI assistants.
- Provide centralized management of multiple organizations.
- Maintain secure separation of organization-specific data.
- Support customizable and embeddable website chatbots.
- Optimize AI processing, storage, and infrastructure utilization.
- Establish a foundation for subscription-based SaaS commercialization.
- Support scalable and maintainable enterprise deployments.

## Core Features

### 1. Organization and User Management

- User registration and authentication.
- Multiple organization management.
- Organization-specific memberships.
- Role-based access control.
- Owner, administrator, and member roles.
- Organization invitation infrastructure.
- Organization-specific subscription plans and resource limits.

### 2. Chatbot Management

- Create and manage multiple AI chatbots.
- Configure chatbot names and welcome messages.
- Customize system prompts and chatbot instructions.
- Configure chatbot colors, themes, fonts, and message styles.
- Draft and published chatbot states.
- Public widget keys.
- Allowed website domain configuration.

### 3. Knowledge Base Management

- Upload business documents for chatbot training.
- Direct-to-cloud document uploads using Amazon S3.
- Asynchronous document processing.
- Document parsing and text extraction.
- Intelligent text chunking.
- OpenAI embedding generation.
- Pinecone vector indexing.
- Semantic knowledge retrieval.
- Document processing status and error tracking.

### 4. AI Conversation Engine

The platform uses Retrieval-Augmented Generation (RAG)
to generate contextual responses based on organization-specific
knowledge.

The conversation workflow includes:

1. Receive the user's question.
2. Generate semantic embeddings.
3. Retrieve relevant knowledge from Pinecone.
4. Construct a contextual AI prompt.
5. Generate a response using OpenAI.
6. Maintain conversation records.
7. Record AI resource consumption.

LangGraph provides the orchestration layer for the
retrieval and response-generation workflow.

### 5. Embeddable Website Widget

- Integrate chatbots into external websites.
- JavaScript-based widget integration.
- Customizable chatbot appearance.
- Public visitor conversations.
- Domain-based access restrictions.
- Conversation identification and history.
- Request rate-limiting infrastructure.

### 6. Analytics and Usage Monitoring

- Chatbot statistics.
- Knowledge file counts.
- Conversation counts.
- Lead tracking infrastructure.
- AI token consumption.
- Vector operation tracking.
- Organization-level usage monitoring.

### 7. Subscription and Resource Management

The platform includes infrastructure for:

- Organization-specific subscription plans.
- Chatbot creation limits.
- Knowledge file limits.
- Storage limits.
- Monthly message allowances.
- Usage metering.
- Resource consumption guardrails.

Automated payment collection and complete commercial billing
remain part of the development roadmap.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | Next.js, React |
| Application Routing | Next.js Pages Router |
| Backend | Node.js, Next.js API Routes |
| Relational Database | PostgreSQL |
| Vector Database | Pinecone |
| AI Models | OpenAI |
| AI Orchestration | LangGraph |
| Semantic Embeddings | OpenAI Embeddings |
| Cloud Storage | Amazon S3 |
| Caching | Redis |
| Background Jobs | BullMQ |
| Authentication | Session-based Authentication |
| Version Control | Git and GitHub |

## System Architecture

```mermaid
flowchart TD
    A[Organization Dashboard] --> B[Next.js Application]
    W[External Website Widget] --> B
    B --> C[Authentication and Authorization]
    C --> D[Tenant Data Access Layer]
    D --> E[(PostgreSQL)]
    B --> F[(Redis)]
    B --> G[Amazon S3]
    B --> H[BullMQ Queue]
    H --> I[Ingestion Worker]
    G --> I
    I --> J[Document Parsing and Chunking]
    J --> K[OpenAI Embeddings]
    K --> L[(Pinecone)]
    I --> D
    B --> M[LangGraph RAG Engine]
    M --> L
    M --> N[OpenAI LLM]
    N --> B
    B --> O[Usage Metering and Analytics]
    O --> D
```

## Multi-Tenant Architecture

The platform is designed to support multiple independent
organizations within a shared SaaS application.

### Current Architecture

The current implementation uses:

- Organization-specific identifiers.
- Organization membership-based authorization.
- Tenant-aware PostgreSQL transactions.
- PostgreSQL Row Level Security infrastructure.
- Organization-scoped cloud storage paths.
- Organization-scoped Pinecone namespaces.
- Organization-specific usage records.

Complete tenant isolation requires further security validation
across all application APIs and background workers.

### Target Architecture: Schema per Organization

The planned database architecture provides a dedicated PostgreSQL
schema for every organization.

Common platform tables remain centralized, while organization-specific
operational data resides within dedicated tenant schemas.

```text
PostgreSQL Database
|
|-- public
|   |-- users
|   |-- organizations
|   |-- organization_members
|   |-- organization_invites
|   |-- subscription_plans
|
|-- org_<organization_uuid_1>
|   |-- chatbots
|   |-- knowledge_files
|   |-- knowledge_chunks
|   |-- conversations
|   |-- conversation_messages
|   |-- leads
|   |-- usage_logs
|   |-- chatbot_stats
|
|-- org_<organization_uuid_2>
|   |-- chatbots
|   |-- knowledge_files
|   |-- knowledge_chunks
|   |-- conversations
|   |-- conversation_messages
|   |-- leads
|   |-- usage_logs
|   |-- chatbot_stats
```

The target architecture is intended to support:

- Automatic schema provisioning during organization creation.
- Dedicated tables for each organization.
- Tenant-specific database operations.
- Organization-level data export and deletion.
- Version-controlled tenant schema migrations.
- Database privilege-based isolation.
- Independent tenant data lifecycle management.

Schema-per-organization provisioning and migration are planned
enhancements and are not represented as completed functionality.

## Document Ingestion Pipeline

```mermaid
flowchart LR
    A[Document Upload] --> B[Presigned S3 URL]
    B --> C[Amazon S3]
    C --> D[BullMQ Queue]
    D --> E[Background Worker]
    E --> F[Text Extraction]
    F --> G[Text Chunking]
    G --> H[Embedding Generation]
    H --> I[Pinecone Indexing]
    I --> J[PostgreSQL Storage]
    J --> K[Usage Metering]
    K --> L[Processing Complete]
```

## Performance Optimization

The application architecture incorporates:

- PostgreSQL connection pooling.
- Redis-based caching.
- Frontend session-level state management.
- Direct-to-S3 file uploads.
- Background document ingestion.
- Asynchronous processing.
- Aggregated chatbot statistics.
- API and worker performance instrumentation.

These mechanisms are intended to improve application responsiveness
and reduce unnecessary infrastructure operations.

## Security Architecture

Security mechanisms implemented or being hardened include:

- Session-based authentication.
- Organization membership verification.
- Role-based authorization.
- Tenant-aware database transactions.
- PostgreSQL Row Level Security.
- Organization-scoped S3 storage.
- Presigned upload URLs.
- Tenant-aware vector retrieval.
- Widget domain restrictions.
- API rate limiting.
- Environment-based credential management.

Production deployment requires comprehensive cross-tenant security
testing, database privilege validation, and infrastructure hardening.

## Getting Started

### Prerequisites

- Node.js compatible with the project's Next.js version.
- npm.
- PostgreSQL database.
- Redis instance.
- OpenAI API credentials.
- Pinecone account and index.
- AWS S3 bucket and authorized credentials.
- Git.

### Installation

Clone the repository:

```bash
git clone <ORGANIZATIONAL_REPOSITORY_URL>
cd saaschatbot
npm ci
```

### Environment Configuration

Create a local environment configuration file:

```bash
cp .env.example .env.local
```

Configure the required PostgreSQL, Redis, OpenAI, Pinecone,
AWS S3, and authentication credentials.

Never commit actual credentials to the repository.

### Database Setup

Apply the required PostgreSQL database schema and migrations
before starting the application.

Database setup procedures must match the current application version.

### Available Commands

Inspect the available application scripts:

```bash
npm run
```

Start the development application:

```bash
npm run dev
```

Start the background ingestion worker using the corresponding
worker script defined in package.json, if it is not started
automatically by the development command.

Create a production build:

```bash
npm run build
```

## Advantages

### Business Advantages

- Reduces the effort required to build custom AI assistants.
- Supports multiple organizations through a centralized platform.
- Enables businesses to use their own proprietary knowledge.
- Supports branded website chatbot deployments.
- Provides a foundation for recurring SaaS revenue.
- Supports multiple industries and business use cases.

### Technical Advantages

- Modular and extensible architecture.
- Knowledge-grounded AI responses using RAG.
- Asynchronous document ingestion.
- Scalable cloud document storage.
- Semantic vector search.
- Redis-based caching.
- Centralized usage monitoring.
- Customizable chatbot behavior.
- Extensible tenant isolation architecture.

## Limitations and Trade-offs

- Dependency on external cloud services.
- AI responses may occasionally be inaccurate or incomplete.
- Response quality depends on knowledge quality and retrieval relevance.
- Large document collections can increase embedding and storage costs.
- External API latency can affect response times.
- Schema-per-organization architecture increases migration complexity.
- Separate tenant schemas complicate cross-organization analytics.
- Distributed storage requires coordinated failure recovery.
- Background workers require independent operational monitoring.
- Production billing requires accurate and concurrency-safe metering.
- Enterprise readiness requires security, performance, and recovery testing.

## Potential Use Cases

- Customer support assistants.
- Internal business knowledge assistants.
- Real estate and property management.
- Educational and training assistants.
- Employee onboarding.
- Product documentation assistants.
- Lead qualification.
- Professional services knowledge portals.

## Development Roadmap

### Multi-Tenant Infrastructure

- [ ] Automatic organization-specific schema provisioning.
- [ ] Tenant schema migration framework.
- [ ] Migration of existing organizations.
- [ ] Tenant-specific database privilege enforcement.
- [ ] Cross-tenant isolation testing.
- [ ] Organization-specific backup and restoration.

### AI and Knowledge Management

- [ ] Advanced conversational memory.
- [ ] Knowledge source citations.
- [ ] Improved retrieval and reranking.
- [ ] Additional document formats.
- [ ] Website knowledge ingestion.
- [ ] Automated response quality evaluation.

### Commercial SaaS

- [ ] Automated subscription payments.
- [ ] Usage-based billing.
- [ ] Concurrency-safe resource quotas.
- [ ] Advanced analytics.
- [ ] White-label customization.
- [ ] Enterprise audit logging.

### Production Operations

- [ ] Automated CI/CD pipelines.
- [ ] Infrastructure monitoring.
- [ ] Automated integration and security tests.
- [ ] Worker retry and recovery improvements.
- [ ] Production load testing.
- [ ] Disaster recovery procedures.

## Project Status

Active development and production hardening.

The project includes application components for organization
management, chatbot management, knowledge ingestion,
AI conversations, and usage monitoring.

Schema-per-organization isolation, commercial billing,
comprehensive security testing, and operational hardening
remain development priorities.


## License

This project is licensed under the MIT License.

The software may be used, modified, distributed, and
commercialized in accordance with the terms of the MIT License.

See the [LICENSE](LICENSE) file for complete licensing terms.

Third-party libraries, frameworks, and dependencies remain
subject to their respective licenses.

## Copyright

Copyright (c) 2026 Deligence Technologies Inc. - co-creating digital solutions.
