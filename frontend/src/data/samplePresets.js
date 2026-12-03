export const SAMPLE_PRESETS = [
    {
        id: 'backend-python',
        label: 'Python Dev → Backend Engineer',
        targetJobTitle: 'Senior Backend Engineer (Python)',
        resumeText: `Aarav Sharma — Junior Software Developer
Skills: Python, Flask, SQLite, HTML, CSS, Git, Linux Basics
Experience:
- Built REST endpoints for an internal inventory tracker using Flask and SQLite.
- Automated CSV reporting scripts in Python, reducing manual prep time by 4 hours/week.
Projects:
- URL Shortener: Flask + SQLite web app deployed locally with unit tests.`,
        analysisData: {
            match_score: 64,
            current_skills: [
                { name: 'Python', proficiency: 'Intermediate' },
                { name: 'Flask', proficiency: 'Intermediate' },
                { name: 'SQL / SQLite', proficiency: 'Beginner' },
                { name: 'REST APIs', proficiency: 'Intermediate' },
                { name: 'Git & Linux', proficiency: 'Intermediate' },
            ],
            missing_skills: [
                {
                    name: 'FastAPI & Async Python',
                    importance: 'Critical',
                    reason: 'Modern high-throughput Python backends rely on async I/O, Pydantic validation, and OpenAPI schemas.',
                },
                {
                    name: 'PostgreSQL & Query Optimization',
                    importance: 'Critical',
                    reason: 'Production roles expect relational indexing, migrations (Alembic), and connection pooling beyond SQLite.',
                },
                {
                    name: 'Docker & Containerization',
                    importance: 'Critical',
                    reason: 'Standard for reproducible local environments, CI/CD pipelines, and cloud deployments.',
                },
                {
                    name: 'Redis Caching & Task Queues',
                    importance: 'Important',
                    reason: 'Essential for rate limiting, session caching, and asynchronous background workers (Celery/ARQ).',
                },
                {
                    name: 'Observability & Automated Testing',
                    importance: 'Important',
                    reason: 'Pytest fixtures, structured logging, and Prometheus/OpenTelemetry metrics are expected in production teams.',
                },
                {
                    name: 'Kubernetes / Cloud Deployment',
                    importance: 'Nice-to-have',
                    reason: 'Helps you own services end-to-end on AWS, GCP, or Render/Railway.',
                },
            ],
            roadmap: [
                {
                    week: 1,
                    focus: 'FastAPI, Pydantic & Async Foundations',
                    topics: [
                        'Migrate a Flask CRUD service to FastAPI with async endpoints',
                        'Implement strict Pydantic v2 request/response schemas',
                        'Add JWT authentication & dependency injection',
                    ],
                    resources: [
                        'https://fastapi.tiangolo.com/tutorial/',
                        'https://docs.pydantic.dev/latest/',
                        'FastAPI Full Course YouTube freeCodeCamp',
                    ],
                },
                {
                    week: 2,
                    focus: 'PostgreSQL, SQLAlchemy & Migrations',
                    topics: [
                        'Design normalized schemas with foreign keys and composite indexes',
                        'Set up SQLAlchemy 2.0 async engine + Alembic migrations',
                        'Analyze slow queries using EXPLAIN ANALYZE',
                    ],
                    resources: [
                        'https://www.postgresql.org/docs/',
                        'https://alembic.sqlalchemy.org/en/latest/',
                    ],
                },
                {
                    week: 3,
                    focus: 'Docker, Redis & Background Workers',
                    topics: [
                        'Write multi-stage Dockerfiles and Docker Compose stacks',
                        'Add Redis caching and token-bucket rate limiting',
                        'Offload email/PDF jobs to Celery or ARQ workers',
                    ],
                    resources: [
                        'https://docs.docker.com/get-started/',
                        'https://redis.io/docs/latest/',
                    ],
                },
                {
                    week: 4,
                    focus: 'Testing, CI/CD & Production Observability',
                    topics: [
                        'Write integration tests with pytest + httpx AsyncClient',
                        'Set up GitHub Actions lint + test workflow',
                        'Add structured JSON logging and /health readiness probes',
                    ],
                    resources: [
                        'https://docs.pytest.org/en/stable/',
                        'https://docs.github.com/en/actions',
                    ],
                },
            ],
            project_ideas: [
                {
                    title: 'Async Job Queue & Webhook Gateway',
                    description: 'Build a multi-tenant webhook dispatcher with FastAPI, PostgreSQL, Redis rate limiting, exponential backoff retries, and a dead-letter inspector.',
                    technologies: ['FastAPI', 'PostgreSQL', 'Redis', 'Docker', 'Pytest'],
                    difficulty: 'Intermediate',
                },
                {
                    title: 'Distributed URL Analytics Engine',
                    description: 'Upgrade your URL shortener with Redis write-behind click counters, GeoIP parsing, and async batch persistence to Postgres.',
                    technologies: ['Python', 'FastAPI', 'Redis', 'PostgreSQL'],
                    difficulty: 'Intermediate',
                },
                {
                    title: 'Automated API Load & SLA Monitor',
                    description: 'Schedule async health checks against target APIs, store p95 latency metrics, and trigger Discord/Slack alerts on SLA breaches.',
                    technologies: ['FastAPI', 'ARQ', 'Docker', 'GitHub Actions'],
                    difficulty: 'Advanced',
                },
            ],
        },
    },
    {
        id: 'ml-engineer',
        label: 'CS Grad → AI / ML Engineer',
        targetJobTitle: 'Applied AI / ML Engineer',
        resumeText: `Priya Nair — B.Tech Computer Science Graduate
Skills: Python, NumPy, Pandas, Scikit-learn, Jupyter Notebook, Git
Projects:
- House Price Prediction using Linear Regression & Random Forest in scikit-learn.
- Sentiment Classifier on IMDB dataset using TF-IDF + Logistic Regression.`,
        analysisData: {
            match_score: 58,
            current_skills: [
                { name: 'Python', proficiency: 'Intermediate' },
                { name: 'NumPy & Pandas', proficiency: 'Intermediate' },
                { name: 'Scikit-learn', proficiency: 'Intermediate' },
                { name: 'Classical ML', proficiency: 'Intermediate' },
                { name: 'Git', proficiency: 'Beginner' },
            ],
            missing_skills: [
                {
                    name: 'PyTorch & Deep Learning',
                    importance: 'Critical',
                    reason: 'Industry AI roles require custom neural architectures, fine-tuning, and GPU training workflows in PyTorch.',
                },
                {
                    name: 'LLM Orchestration & RAG',
                    importance: 'Critical',
                    reason: 'Production GenAI apps depend on embeddings, vector search, chunking strategies, and grounded retrieval.',
                },
                {
                    name: 'Model Serving (FastAPI + Docker)',
                    importance: 'Critical',
                    reason: 'Bridges notebook experiments into low-latency inference APIs with batching and schema validation.',
                },
                {
                    name: 'Evaluation & Experiment Tracking',
                    importance: 'Important',
                    reason: 'Systematic eval harnesses (MLflow/W&B, RAGAS) prevent regressions when iterating on prompts or weights.',
                },
                {
                    name: 'Vector Databases (pgvector / Qdrant)',
                    importance: 'Important',
                    reason: 'Enables hybrid semantic + keyword retrieval at scale.',
                },
            ],
            roadmap: [
                {
                    week: 1,
                    focus: 'PyTorch Fundamentals & Fine-Tuning',
                    topics: [
                        'Build custom Dataset/DataLoader pipelines and training loops',
                        'Fine-tune a transformer classifier with Hugging Face Transformers',
                        'Track loss, F1, and confusion matrices in Weights & Biases',
                    ],
                    resources: [
                        'https://pytorch.org/tutorials/',
                        'https://huggingface.co/learn/nlp-course',
                    ],
                },
                {
                    week: 2,
                    focus: 'Embeddings, Vector Search & RAG',
                    topics: [
                        'Compare chunking strategies and dense + BM25 hybrid retrieval',
                        'Index documents into Qdrant or PostgreSQL pgvector',
                        'Add citation grounding and hallucination guardrails',
                    ],
                    resources: [
                        'https://ai.google.dev/gemini-api/docs',
                        'https://qdrant.tech/documentation/',
                    ],
                },
                {
                    week: 3,
                    focus: 'LLM Evals & Structured Outputs',
                    topics: [
                        'Create a 50-case golden evaluation dataset',
                        'Benchmark latency, cost, and accuracy across model tiers',
                        'Enforce JSON schemas for reliable downstream tool calls',
                    ],
                    resources: [
                        'https://docs.confident-ai.com/',
                        'LLM Evaluation Best Practices YouTube',
                    ],
                },
                {
                    week: 4,
                    focus: 'Production Inference & Containerization',
                    topics: [
                        'Wrap model inference in an async FastAPI streaming service',
                        'Containerize with Docker and add automated pytest eval checks',
                    ],
                    resources: [
                        'https://fastapi.tiangolo.com/',
                        'https://docs.docker.com/',
                    ],
                },
            ],
            project_ideas: [
                {
                    title: 'Citation-Grounded Codebase Q&A RAG',
                    description: 'Index GitHub repositories using AST-aware chunking + pgvector hybrid search and return verifiable line-level citations.',
                    technologies: ['Python', 'Gemini API', 'pgvector', 'FastAPI'],
                    difficulty: 'Intermediate',
                },
                {
                    title: 'Automated LLM Prompt Eval Harness',
                    description: 'CLI + dashboard that runs regression suites over prompt versions, scoring faithfulness, JSON validity, and latency.',
                    technologies: ['Python', 'PyTorch', 'FastAPI', 'React'],
                    difficulty: 'Intermediate',
                },
                {
                    title: 'Real-Time Audio Support Triage',
                    description: 'Transcribe customer voice notes, classify urgency with a fine-tuned transformer, and draft CRM summaries.',
                    technologies: ['PyTorch', 'Hugging Face', 'FastAPI', 'Docker'],
                    difficulty: 'Advanced',
                },
            ],
        },
    },
    {
        id: 'fullstack-react',
        label: 'Frontend Dev → Full-Stack Engineer',
        targetJobTitle: 'Full-Stack Product Engineer',
        resumeText: `Jordan Lee — Frontend Developer (1.5 yrs)
Skills: React, JavaScript, Tailwind CSS, HTML5, CSS3, Figma, Git
Experience:
- Built responsive marketing pages and interactive forms in React + Tailwind.
- Integrated third-party REST APIs using Axios.`,
        analysisData: {
            match_score: 71,
            current_skills: [
                { name: 'React', proficiency: 'Advanced' },
                { name: 'JavaScript (ES6+)', proficiency: 'Intermediate' },
                { name: 'Tailwind CSS', proficiency: 'Advanced' },
                { name: 'REST Integration', proficiency: 'Intermediate' },
                { name: 'UI/UX & Figma', proficiency: 'Intermediate' },
            ],
            missing_skills: [
                {
                    name: 'TypeScript',
                    importance: 'Critical',
                    reason: 'Almost all modern full-stack teams mandate end-to-end type safety across API contracts and UI components.',
                },
                {
                    name: 'Backend API Design (Node / FastAPI)',
                    importance: 'Critical',
                    reason: 'Full-stack ownership requires designing auth, validation, pagination, and error handling server-side.',
                },
                {
                    name: 'Relational Databases & ORMs',
                    importance: 'Critical',
                    reason: 'Data modeling, transactions, and migrations with PostgreSQL + Prisma/Drizzle.',
                },
                {
                    name: 'Auth & Security (JWT / OAuth)',
                    importance: 'Important',
                    reason: 'Secure cookie sessions, RBAC permissions, and CSRF/XSS protections.',
                },
                {
                    name: 'End-to-End Testing (Playwright)',
                    importance: 'Nice-to-have',
                    reason: 'Ensures critical checkout/auth flows stay unbroken across releases.',
                },
            ],
            roadmap: [
                {
                    week: 1,
                    focus: 'TypeScript Mastery for React & APIs',
                    topics: [
                        'Migrate an existing React app to strict TypeScript',
                        'Share Zod schemas between form validation and API payloads',
                    ],
                    resources: [
                        'https://www.typescriptlang.org/docs/',
                        'https://zod.dev/',
                    ],
                },
                {
                    week: 2,
                    focus: 'Node/Express or Next.js API + PostgreSQL',
                    topics: [
                        'Design REST endpoints with Prisma + PostgreSQL',
                        'Implement cursor pagination and transactional updates',
                    ],
                    resources: [
                        'https://www.prisma.io/docs',
                        'https://nextjs.org/docs',
                    ],
                },
                {
                    week: 3,
                    focus: 'Authentication, RBAC & File Uploads',
                    topics: [
                        'Implement OAuth + HTTP-only session cookies',
                        'Add presigned S3/R2 uploads and role-based route guards',
                    ],
                    resources: [
                        'https://authjs.dev/',
                        'OWASP Authentication Cheat Sheet',
                    ],
                },
                {
                    week: 4,
                    focus: 'Playwright E2E & Production Deployment',
                    topics: [
                        'Write Playwright tests for signup, CRUD, and error states',
                        'Deploy full-stack app with CI preview environments',
                    ],
                    resources: [
                        'https://playwright.dev/docs/intro',
                    ],
                },
            ],
            project_ideas: [
                {
                    title: 'Collaborative Sprint Retro Board',
                    description: 'Real-time team retrospective app with TypeScript, WebSockets, Postgres persistence, and exportable action items.',
                    technologies: ['TypeScript', 'React', 'Node.js', 'PostgreSQL'],
                    difficulty: 'Intermediate',
                },
                {
                    title: 'SaaS Feature Flag & Rollout Console',
                    description: 'Full-stack dashboard to toggle percentage rollouts per environment with audit logs and SDK evaluation endpoint.',
                    technologies: ['TypeScript', 'Next.js', 'Prisma', 'Redis'],
                    difficulty: 'Intermediate',
                },
                {
                    title: 'Invoice & Milestone Client Portal',
                    description: 'Multi-role client workspace with Stripe test webhooks, PDF receipts, and Playwright E2E coverage.',
                    technologies: ['TypeScript', 'React', 'FastAPI', 'PostgreSQL'],
                    difficulty: 'Advanced',
                },
            ],
        },
    },
]
