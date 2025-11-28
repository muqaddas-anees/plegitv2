# Plegit 2.0 - Faith-Based Fundraising Platform

## Overview
Plegit is a PWA-first fundraising platform designed for faith-based organizations. Its primary goal is to streamline fundraising, manage donations, campaigns, and events efficiently, and foster community engagement. Key capabilities include instant QR code donations, AI-assisted campaign management, donor relationship management, multi-currency event ticketing with check-in, Livestream Giving, and a modular marketplace. The platform aims to provide modern digital tools for enhanced community interaction and simplified donation processes.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### UI/UX
The frontend is built using React 18, TypeScript, Vite, Wouter, shadcn/ui (Radix UI), and Tailwind CSS. It supports both light and dark modes, and aims for a clean, intuitive, PWA-enabled user experience, drawing inspiration from platforms like Stripe, GoFundMe, Notion, and Linear.

### Technical Implementation
The backend is developed with Express.js, TypeScript, and Node.js, utilizing a RESTful, multi-tenant architecture. Core features include:
-   **Campaign Management**: CRUD operations with AI-powered content generation and a registry-driven page builder.
-   **Peer-to-Peer (P2P) Fundraising**: Manages participants, invitations, milestone tracking, gamification, leaderboards, chat, and document sharing.
-   **Events Management**: Supports various event types with AI-powered descriptions, multi-currency options, QR code check-in, and ticketing, including speaker and sponsor management.
-   **Livestream Giving**: Integrates real-time donations with streaming platforms.
-   **Modular Marketplace**: Allows organizations to activate features like Events, Livestream, Analytics, QR Donations, and Prayer Timetable.
-   **Donations Module**: Manages donation journals, receipt uploads, automated thank-you emails, and religion-based categorization with idempotency.
-   **Donors & Contacts Modules**: CRM functionalities for managing profiles, tagging, and tracking interactions.
-   **AI Chatbot**: Provides organization-specific answers on public landing pages, powered by GPT-5.
-   **Sermon & Media Library**: Manages sermons with AI-powered search and multi-platform video integration.
-   **Volunteer & Beneficiaries Management**: Tools for coordinating volunteers, tracking hours, and managing beneficiaries.
-   **Activities Management**: Manages classes and courses with scheduling and attendance tracking.
-   **Landing Page Customization**: Enables customization of public landing pages.
-   **Subscription & Billing System**: Implements a freemium model with multi-currency support and Stripe integration for secure transactions and subscription management.
-   **Stripe Connect Integration**: Organizations can connect their Stripe accounts via OAuth 2.0 for direct donation reception.
-   **Email Template System**: Provides customizable, placeholder-driven email templates for thank-yous and ticket confirmations.
-   **Analytics Dashboard**: Offers a customizable dashboard with 7 widgets for key metrics across modules, featuring date range filters.

### System Design
-   **Data Layer**: PostgreSQL via Neon Serverless with Drizzle ORM.
-   **Schema**: Multi-tenant model with `organizations` as the root entity.
-   **Authentication & Security**: Dual portal architecture with audience-based access control via server-side middleware and frontend guards.

## External Dependencies
-   **Payment Gateway**: Stripe API (including Stripe Connect)
-   **Database Service**: Neon Serverless PostgreSQL
-   **AI Services**: OpenAI (direct API via `OPENAI_API_KEY`, optional `OPENAI_BASE_URL`)
-   **Prayer Times API**: AlAdhan API
-   **Email Service**: Resend API (configured with `RESEND_API_KEY` and `RESEND_FROM_EMAIL`)
-   **Font Delivery**: Google Fonts

## Environment Variables
-   `RESEND_API_KEY`: Required for transactional, ticketing, and campaign emails.
-   `RESEND_FROM_EMAIL`: Sender email used across Resend integrations (defaults to `noreply@plegit.app`).
-   `OPENAI_API_KEY`: Required for GPT-5 powered assistants and generators.
-   `OPENAI_BASE_URL`: Optional override for OpenAI-compatible providers.