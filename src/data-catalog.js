(function (global) {
  'use strict';

  const SKILL_GROUPS = {
    'Programming Languages': ['Python', 'Java', 'C', 'C++', 'JavaScript', 'TypeScript'],
    'Web & Backend': ['HTML', 'CSS', 'React', 'Node.js', 'REST APIs', 'Authentication', 'System Design'],
    'AI & Machine Learning': ['NumPy', 'Pandas', 'Scikit-learn', 'Machine Learning', 'Deep Learning', 'PyTorch', 'TensorFlow', 'Transformers', 'LLM Development', 'RAG', 'NLP', 'Computer Vision', 'Model Deployment', 'MLOps'],
    'Data & Databases': ['SQL', 'MongoDB', 'Statistics', 'Data Visualisation', 'Power BI'],
    'Tools, Cloud & Security': ['Git', 'GitHub', 'Docker', 'Kubernetes', 'Cloud Platforms', 'CI/CD', 'Linux', 'Cybersecurity Fundamentals', 'Network Security', 'Penetration Testing'],
    'CS Core': ['DSA', 'OOP', 'DBMS', 'Operating Systems', 'Computer Networks', 'Testing']
  };

  const ALL_SKILLS = Object.values(SKILL_GROUPS).flat();

  const CAREER_ROLES = [
    {
      role: 'AI Engineer',
      domains: ['ai', 'backend'],
      plainDescription: 'Designs and builds applications powered by machine learning, large language models (LLMs), and intelligent APIs.',
      typicalBranches: ['CSE (AI & ML)', 'CSE', 'IT'],
      coreSkills: [
        { skill: 'Python', weight: 1.3, minTarget: 80, level: 'Foundation' },
        { skill: 'Machine Learning', weight: 1.1, minTarget: 75, level: 'Intermediate' },
        { skill: 'SQL', weight: 0.8, minTarget: 70, level: 'Foundation' },
        { skill: 'Git', weight: 0.7, minTarget: 75, level: 'Foundation' },
        { skill: 'Deep Learning', weight: 1.2, minTarget: 75, level: 'Advanced' },
        { skill: 'Transformers', weight: 1.1, minTarget: 70, level: 'Advanced' },
        { skill: 'LLM Development', weight: 1.3, minTarget: 75, level: 'Advanced' },
        { skill: 'RAG', weight: 1.1, minTarget: 70, level: 'Industry Application' },
        { skill: 'REST APIs', weight: 0.9, minTarget: 75, level: 'Industry Application' },
        { skill: 'Model Deployment', weight: 1.1, minTarget: 75, level: 'Industry Application' },
        { skill: 'MLOps', weight: 0.9, minTarget: 65, level: 'Industry Application' }
      ],
      projectIdeas: [
        'Production RAG Assistant with citation grounding, evaluation harness, and FastAPI deployment',
        'Domain-specific LLM API service with latency/cost telemetry and Docker containerisation',
        'Fine-tuned document classifier with automated validation pipeline and model registry'
      ]
    },
    {
      role: 'Machine Learning Engineer',
      domains: ['ai', 'data'],
      plainDescription: 'Trains, optimises, evaluates, and deploys machine learning models reliably at production scale.',
      typicalBranches: ['CSE (AI & ML)', 'CSE (Data Science)', 'CSE'],
      coreSkills: [
        { skill: 'Python', weight: 1.3, minTarget: 85, level: 'Foundation' },
        { skill: 'NumPy', weight: 0.9, minTarget: 75, level: 'Foundation' },
        { skill: 'Pandas', weight: 0.9, minTarget: 75, level: 'Foundation' },
        { skill: 'Scikit-learn', weight: 1.1, minTarget: 80, level: 'Intermediate' },
        { skill: 'Machine Learning', weight: 1.3, minTarget: 80, level: 'Intermediate' },
        { skill: 'Deep Learning', weight: 1.2, minTarget: 75, level: 'Advanced' },
        { skill: 'PyTorch', weight: 1.1, minTarget: 75, level: 'Advanced' },
        { skill: 'Docker', weight: 0.9, minTarget: 70, level: 'Industry Application' },
        { skill: 'Model Deployment', weight: 1.2, minTarget: 75, level: 'Industry Application' },
        { skill: 'MLOps', weight: 1.2, minTarget: 75, level: 'Industry Application' }
      ],
      projectIdeas: [
        'End-to-end churn prediction pipeline with MLflow experiment tracking and drift alerts',
        'Optimised inference API using ONNX/Docker with benchmarked p95 latency',
        'Automated feature store and model retraining workflow with CI checks'
      ]
    },
    {
      role: 'Full Stack Developer',
      domains: ['web', 'backend', 'systems'],
      plainDescription: 'Builds complete web applications from interactive user interfaces to backend APIs, databases, and cloud deployment.',
      typicalBranches: ['CSE', 'IT', 'CSE (AI & ML)'],
      coreSkills: [
        { skill: 'JavaScript', weight: 1.2, minTarget: 80, level: 'Foundation' },
        { skill: 'HTML', weight: 0.7, minTarget: 75, level: 'Foundation' },
        { skill: 'CSS', weight: 0.7, minTarget: 75, level: 'Foundation' },
        { skill: 'React', weight: 1.2, minTarget: 80, level: 'Intermediate' },
        { skill: 'Node.js', weight: 1.2, minTarget: 75, level: 'Intermediate' },
        { skill: 'REST APIs', weight: 1.1, minTarget: 80, level: 'Intermediate' },
        { skill: 'SQL', weight: 1.0, minTarget: 75, level: 'Foundation' },
        { skill: 'Authentication', weight: 1.0, minTarget: 75, level: 'Industry Application' },
        { skill: 'Git', weight: 0.8, minTarget: 75, level: 'Foundation' },
        { skill: 'System Design', weight: 1.0, minTarget: 70, level: 'Advanced' },
        { skill: 'Docker', weight: 0.8, minTarget: 65, level: 'Industry Application' }
      ],
      projectIdeas: [
        'Multi-tenant SaaS task & analytics workspace with JWT/RBAC auth and PostgreSQL',
        'Real-time collaborative code/notes platform with WebSockets and automated integration tests',
        'Full-stack placement tracker with REST API, role-based access, and Docker Compose setup'
      ]
    },
    {
      role: 'Software Engineer',
      domains: ['systems', 'backend', 'web'],
      plainDescription: 'Designs, codes, tests, and maintains reliable software systems using strong computer science fundamentals.',
      typicalBranches: ['CSE', 'IT', 'CSE (AI & ML)'],
      coreSkills: [
        { skill: 'DSA', weight: 1.4, minTarget: 85, level: 'Intermediate' },
        { skill: 'OOP', weight: 1.1, minTarget: 80, level: 'Foundation' },
        { skill: 'Python', weight: 0.9, minTarget: 75, level: 'Foundation' },
        { skill: 'Java', weight: 0.9, minTarget: 75, level: 'Foundation' },
        { skill: 'SQL', weight: 1.0, minTarget: 75, level: 'Foundation' },
        { skill: 'Operating Systems', weight: 0.9, minTarget: 70, level: 'Intermediate' },
        { skill: 'Computer Networks', weight: 0.9, minTarget: 70, level: 'Intermediate' },
        { skill: 'Git', weight: 0.8, minTarget: 75, level: 'Foundation' },
        { skill: 'Testing', weight: 0.9, minTarget: 70, level: 'Industry Application' },
        { skill: 'System Design', weight: 1.1, minTarget: 70, level: 'Advanced' }
      ],
      projectIdeas: [
        'Distributed rate-limiter or task queue with unit/integration tests and clean architecture',
        'CLI + API developer productivity tool with documented benchmarks and CI pipeline',
        'Scalable URL shortener & analytics backend with caching and load-test report'
      ]
    },
    {
      role: 'Backend Developer',
      domains: ['backend', 'systems'],
      plainDescription: 'Architects server-side APIs, database schemas, authentication, caching, and reliable service integrations.',
      typicalBranches: ['CSE', 'IT'],
      coreSkills: [
        { skill: 'Node.js', weight: 1.1, minTarget: 80, level: 'Intermediate' },
        { skill: 'Python', weight: 1.0, minTarget: 75, level: 'Foundation' },
        { skill: 'SQL', weight: 1.3, minTarget: 80, level: 'Intermediate' },
        { skill: 'REST APIs', weight: 1.3, minTarget: 80, level: 'Intermediate' },
        { skill: 'Authentication', weight: 1.1, minTarget: 75, level: 'Industry Application' },
        { skill: 'MongoDB', weight: 0.8, minTarget: 70, level: 'Intermediate' },
        { skill: 'Docker', weight: 1.0, minTarget: 70, level: 'Industry Application' },
        { skill: 'System Design', weight: 1.2, minTarget: 75, level: 'Advanced' },
        { skill: 'Testing', weight: 0.9, minTarget: 70, level: 'Industry Application' }
      ],
      projectIdeas: [
        'Event-driven order processing API with idempotency keys, PostgreSQL transactions, and Redis',
        'Secure OAuth2/JWT API gateway with rate limiting and OpenAPI specification',
        'High-throughput telemetry ingestion backend with containerised load testing'
      ]
    },
    {
      role: 'Data Scientist',
      domains: ['data', 'ai'],
      plainDescription: 'Extracts actionable insights from complex datasets using statistics, experimentation, and predictive modelling.',
      typicalBranches: ['CSE (Data Science)', 'CSE (AI & ML)', 'CSE'],
      coreSkills: [
        { skill: 'Python', weight: 1.2, minTarget: 80, level: 'Foundation' },
        { skill: 'SQL', weight: 1.2, minTarget: 80, level: 'Foundation' },
        { skill: 'Statistics', weight: 1.3, minTarget: 80, level: 'Intermediate' },
        { skill: 'Pandas', weight: 1.1, minTarget: 80, level: 'Foundation' },
        { skill: 'NumPy', weight: 0.9, minTarget: 75, level: 'Foundation' },
        { skill: 'Scikit-learn', weight: 1.1, minTarget: 75, level: 'Intermediate' },
        { skill: 'Machine Learning', weight: 1.2, minTarget: 80, level: 'Intermediate' },
        { skill: 'Data Visualisation', weight: 1.0, minTarget: 75, level: 'Intermediate' }
      ],
      projectIdeas: [
        'A/B testing and uplift modelling case study on simulated e-commerce funnel data',
        'Customer segmentation & lifetime value forecasting notebook with executive report',
        'Time-series demand forecasting model comparing ARIMA, Prophet, and gradient boosting'
      ]
    },
    {
      role: 'Data Analyst',
      domains: ['data'],
      plainDescription: 'Transforms raw business and product data into clear metrics, dashboards, and decision-ready reports.',
      typicalBranches: ['CSE (Data Science)', 'IT', 'CSE'],
      coreSkills: [
        { skill: 'SQL', weight: 1.4, minTarget: 85, level: 'Foundation' },
        { skill: 'Python', weight: 1.0, minTarget: 70, level: 'Foundation' },
        { skill: 'Pandas', weight: 1.0, minTarget: 75, level: 'Intermediate' },
        { skill: 'Statistics', weight: 1.1, minTarget: 75, level: 'Intermediate' },
        { skill: 'Data Visualisation', weight: 1.2, minTarget: 80, level: 'Intermediate' },
        { skill: 'Power BI', weight: 1.2, minTarget: 75, level: 'Industry Application' }
      ],
      projectIdeas: [
        'Interactive SaaS retention & cohort analysis dashboard in Power BI backed by complex SQL',
        'Supply chain bottleneck audit using window functions and executive KPI scorecard',
        'Public healthcare/education dataset cleaning pipeline and storytelling report'
      ]
    },
    {
      role: 'Cloud Engineer',
      domains: ['cloud', 'systems'],
      plainDescription: 'Designs, provisions, secures, and optimises cloud infrastructure and automated deployment environments.',
      typicalBranches: ['IT', 'CSE'],
      coreSkills: [
        { skill: 'Linux', weight: 1.2, minTarget: 80, level: 'Foundation' },
        { skill: 'Cloud Platforms', weight: 1.4, minTarget: 80, level: 'Intermediate' },
        { skill: 'Docker', weight: 1.2, minTarget: 80, level: 'Intermediate' },
        { skill: 'Kubernetes', weight: 1.1, minTarget: 70, level: 'Advanced' },
        { skill: 'Computer Networks', weight: 1.1, minTarget: 75, level: 'Foundation' },
        { skill: 'CI/CD', weight: 1.0, minTarget: 75, level: 'Industry Application' },
        { skill: 'Python', weight: 0.8, minTarget: 70, level: 'Foundation' }
      ],
      projectIdeas: [
        'Multi-tier web app infrastructure defined with Terraform/IaC, VPC isolation, and monitoring',
        'Containerised microservice deployment on managed Kubernetes with autoscaling',
        'Automated cloud cost & IAM security audit script'
      ]
    },
    {
      role: 'DevOps Engineer',
      domains: ['cloud', 'systems', 'backend'],
      plainDescription: 'Automates build, test, release, observability, and reliability workflows connecting development and operations.',
      typicalBranches: ['IT', 'CSE'],
      coreSkills: [
        { skill: 'Linux', weight: 1.2, minTarget: 80, level: 'Foundation' },
        { skill: 'Git', weight: 1.0, minTarget: 80, level: 'Foundation' },
        { skill: 'Docker', weight: 1.3, minTarget: 80, level: 'Intermediate' },
        { skill: 'CI/CD', weight: 1.4, minTarget: 80, level: 'Intermediate' },
        { skill: 'Kubernetes', weight: 1.2, minTarget: 75, level: 'Advanced' },
        { skill: 'Cloud Platforms', weight: 1.2, minTarget: 75, level: 'Industry Application' },
        { skill: 'Python', weight: 0.8, minTarget: 70, level: 'Foundation' }
      ],
      projectIdeas: [
        'Zero-downtime GitHub Actions CI/CD pipeline with container scanning and staging promotion',
        'Observability stack with Prometheus/Grafana dashboards and SLO alerting rules',
        'Self-healing container cluster demo with automated rollback triggers'
      ]
    },
    {
      role: 'Cybersecurity Analyst',
      domains: ['security', 'systems'],
      plainDescription: 'Protects applications, networks, and cloud systems by finding vulnerabilities, monitoring threats, and hardening defences.',
      typicalBranches: ['Cybersecurity', 'CSE', 'IT'],
      coreSkills: [
        { skill: 'Computer Networks', weight: 1.3, minTarget: 80, level: 'Foundation' },
        { skill: 'Linux', weight: 1.2, minTarget: 80, level: 'Foundation' },
        { skill: 'Cybersecurity Fundamentals', weight: 1.4, minTarget: 80, level: 'Intermediate' },
        { skill: 'Network Security', weight: 1.2, minTarget: 75, level: 'Intermediate' },
        { skill: 'Penetration Testing', weight: 1.1, minTarget: 70, level: 'Advanced' },
        { skill: 'Python', weight: 0.9, minTarget: 70, level: 'Foundation' },
        { skill: 'Operating Systems', weight: 0.9, minTarget: 70, level: 'Foundation' }
      ],
      projectIdeas: [
        'OWASP Top 10 security audit & remediation report on a sample vulnerable web app',
        'Python network log anomaly detector and SIEM alert parser',
        'Home-lab threat detection setup with firewall rules and documented incident playbook'
      ]
    },
    {
      role: 'NLP Engineer',
      domains: ['ai'],
      plainDescription: 'Specialises in language understanding, embeddings, retrieval systems, and fine-tuning language models.',
      typicalBranches: ['CSE (AI & ML)', 'CSE'],
      coreSkills: [
        { skill: 'Python', weight: 1.3, minTarget: 80, level: 'Foundation' },
        { skill: 'NLP', weight: 1.4, minTarget: 80, level: 'Intermediate' },
        { skill: 'Deep Learning', weight: 1.2, minTarget: 75, level: 'Advanced' },
        { skill: 'Transformers', weight: 1.3, minTarget: 80, level: 'Advanced' },
        { skill: 'LLM Development', weight: 1.2, minTarget: 75, level: 'Advanced' },
        { skill: 'RAG', weight: 1.2, minTarget: 75, level: 'Industry Application' },
        { skill: 'PyTorch', weight: 1.0, minTarget: 75, level: 'Intermediate' }
      ],
      projectIdeas: [
        'Hybrid dense+BM25 semantic search and RAG evaluator for academic papers',
        'Multilingual intent classification & NER pipeline with Hugging Face Transformers',
        'Hallucination-detection benchmark on domain Q&A tasks'
      ]
    },
    {
      role: 'Computer Vision Engineer',
      domains: ['ai'],
      plainDescription: 'Builds models that analyse images and video for detection, segmentation, OCR, and visual inspection.',
      typicalBranches: ['CSE (AI & ML)', 'CSE'],
      coreSkills: [
        { skill: 'Python', weight: 1.3, minTarget: 80, level: 'Foundation' },
        { skill: 'Computer Vision', weight: 1.4, minTarget: 80, level: 'Intermediate' },
        { skill: 'Deep Learning', weight: 1.3, minTarget: 80, level: 'Advanced' },
        { skill: 'PyTorch', weight: 1.2, minTarget: 75, level: 'Advanced' },
        { skill: 'Model Deployment', weight: 1.0, minTarget: 70, level: 'Industry Application' },
        { skill: 'Docker', weight: 0.8, minTarget: 65, level: 'Industry Application' }
      ],
      projectIdeas: [
        'Real-time defect or PPE detection pipeline with precision/recall evaluation and edge export',
        'Document OCR + structured extraction service with FastAPI',
        'Semantic segmentation benchmark comparing U-Net and Vision Transformer variants'
      ]
    }
  ];

  const DISCOVERY_QUESTIONS = [
    { id: 'q_web', text: 'Do you enjoy building websites, interfaces, and user-facing applications?', domain: 'web' },
    { id: 'q_data', text: 'Do you enjoy working with datasets, SQL queries, and finding patterns or insights?', domain: 'data' },
    { id: 'q_ai', text: 'Do you like training models or building intelligent AI/LLM-powered systems?', domain: 'ai' },
    { id: 'q_security', text: 'Do you enjoy finding vulnerabilities, securing networks, and solving security puzzles?', domain: 'security' },
    { id: 'q_cloud', text: 'Do you like automating deployments, containers, and cloud infrastructure?', domain: 'cloud' },
    { id: 'q_systems', text: 'Do you enjoy designing backend logic, algorithms, and scalable software architecture?', domain: 'systems' }
  ];

  const ASSESSMENT_BANK = [
    {
      id: 'a1',
      category: 'Logical Reasoning',
      skill: 'DSA',
      question: 'A sorted array of 1,000,000 integers is searched using binary search. Roughly how many comparisons are needed in the worst case?',
      options: ['About 20 comparisons', 'About 500,000 comparisons', 'About 1,000 comparisons', 'Exactly 100 comparisons'],
      correctIndex: 0
    },
    {
      id: 'a2',
      category: 'Programming Fundamentals',
      skill: 'Python',
      question: 'In Python, why is using a mutable default argument like `def add_item(x, items=[]):` usually a bug?',
      options: [
        'Lists cannot be passed as default parameters in Python',
        'The default list is created once at function definition and shared across calls',
        'Python automatically converts default lists into tuples',
        'It causes a SyntaxError in strict mode'
      ],
      correctIndex: 1
    },
    {
      id: 'a3',
      category: 'Databases',
      skill: 'SQL',
      question: 'Which SQL clause filters groups AFTER aggregation (`COUNT`, `AVG`) has been computed?',
      options: ['WHERE', 'ORDER BY', 'HAVING', 'DISTINCT'],
      correctIndex: 2
    },
    {
      id: 'a4',
      category: 'Machine Learning',
      skill: 'Machine Learning',
      question: 'A model achieves 99% accuracy on training data but 64% on unseen validation data. What is the primary issue and first fix to try?',
      options: [
        'Underfitting — increase model depth',
        'Overfitting — add regularisation, more data, or reduce model complexity',
        'Data leakage — remove the test set completely',
        'High bias — decrease regularisation'
      ],
      correctIndex: 1
    },
    {
      id: 'a5',
      category: 'Web & APIs',
      skill: 'REST APIs',
      question: 'Which HTTP status code best indicates a request failed authentication because credentials are missing or invalid?',
      options: ['200 OK', '401 Unauthorized', '404 Not Found', '502 Bad Gateway'],
      correctIndex: 1
    },
    {
      id: 'a6',
      category: 'Problem Solving & Security',
      skill: 'Cybersecurity Fundamentals',
      question: 'What is the safest way to prevent SQL injection when running user-supplied filter values against a database?',
      options: [
        'Remove spaces from the user input string',
        'Use parameterised queries / prepared statements',
        'Encode the SQL query in Base64 before executing',
        'Validate input only on the frontend HTML form'
      ],
      correctIndex: 1
    }
  ];

  // Official, canonical non-fabricated resource references only
  const VERIFIED_RESOURCES = {
    Python: ['Python Official Documentation (docs.python.org)', 'Real Python Intermediate & OOP Guides'],
    SQL: ['PostgreSQL Official Documentation (postgresql.org/docs)', 'Mode SQL Analytics Tutorial'],
    'Machine Learning': ['Scikit-learn Official User Guide (scikit-learn.org)', 'Google Machine Learning Crash Course'],
    'Deep Learning': ['PyTorch Official Tutorials (pytorch.org/tutorials)', 'Fast.ai Practical Deep Learning for Coders'],
    PyTorch: ['PyTorch Documentation & 60-Minute Blitz (pytorch.org/docs)'],
    Transformers: ['Hugging Face LLM Course (huggingface.co/learn)', 'Attention Is All You Need (Vaswani et al.)'],
    'LLM Development': ['OpenAI / Gemini Prompt & Structured Output Docs', 'Hugging Face Transformers & Inference Guides'],
    RAG: ['Evaluating & Grounding Retrieval-Augmented Generation Pipelines (Hugging Face / LlamaIndex Docs)'],
    'Model Deployment': ['FastAPI Official Documentation (fastapi.tiangolo.com)', 'Docker Official Get Started Guide (docs.docker.com)'],
    MLOps: ['Made With ML — MLOps Course (madewithml.com)', 'MLflow Official Documentation'],
    React: ['React Official Documentation (react.dev)'],
    'Node.js': ['Node.js Official Learn & Docs (nodejs.org/en/learn)'],
    'REST APIs': ['MDN Web Docs — HTTP & REST Guides', 'FastAPI / Express Official Routing & Validation Docs'],
    Authentication: ['OWASP Authentication Cheat Sheet (cheatsheetseries.owasp.org)'],
    'System Design': ['ByteByteGo / System Design Primer (GitHub verified reference)', 'Designing Data-Intensive Applications (Kleppmann)'],
    DSA: ['NeetCode / Striver A2Z Topic Progression', 'Visualgo & CP-Algorithms (cp-algorithms.com)'],
    Docker: ['Docker Official Documentation (docs.docker.com)'],
    Kubernetes: ['Kubernetes Official Interactive Tutorials (kubernetes.io/docs/tutorials)'],
    'Cloud Platforms': ['AWS Skill Builder / Google Cloud Skills Boost Official Tracks'],
    'CI/CD': ['GitHub Actions Official Documentation (docs.github.com/actions)'],
    Statistics: ['Khan Academy Statistics & Probability', 'StatQuest Conceptual Guides'],
    'Data Visualisation': ['Matplotlib / Seaborn Official Galleries', 'Storytelling with Data Principles'],
    'Power BI': ['Microsoft Learn — Power BI Data Analyst Path (learn.microsoft.com)'],
    'Cybersecurity Fundamentals': ['OWASP Top 10 Documentation (owasp.org)', 'TryHackMe / PortSwigger Web Security Academy'],
    'Network Security': ['Cloudflare Learning Center — Network Security', 'Wireshark Official User Guide'],
    'Penetration Testing': ['PortSwigger Web Security Academy (portswigger.net/web-security)'],
    NLP: ['Hugging Face NLP Course (huggingface.co/learn/nlp-course)', 'Stanford CS224N Lecture Notes'],
    'Computer Vision': ['PyTorch Torchvision & OpenCV Official Documentation', 'Stanford CS231n Notes'],
    Testing: ['Pytest / Jest Official Documentation']
  };

  const RESOURCE_UPDATES_FEED = [
    {
      id: 'upd-1',
      skills: ['LLM Development', 'RAG', 'Transformers'],
      title: 'Structured JSON Outputs & Evaluation Benchmarks Updated',
      source: 'Official Gemini / OpenAI Developer Docs & Hugging Face',
      note: 'Modern LLM engineering roles emphasise schema-constrained outputs, retrieval precision/recall evals, and latency monitoring over basic prompt chaining.'
    },
    {
      id: 'upd-2',
      skills: ['React', 'JavaScript', 'Full Stack Developer'],
      title: 'React 19 Official Docs & Server Action Patterns',
      source: 'react.dev Official Documentation',
      note: 'Updated official guidance covers Actions, Form status hooks, and modern data-fetching architecture without legacy class lifecycle boilerplate.'
    },
    {
      id: 'upd-3',
      skills: ['Model Deployment', 'MLOps', 'Docker'],
      title: 'Containerised FastAPI + Async Inference Serving Practices',
      source: 'FastAPI & Docker Official Docs',
      note: 'Production ML roles increasingly screen for multi-stage Docker builds, health checks, and request-batching APIs.'
    },
    {
      id: 'upd-4',
      skills: ['Cybersecurity Fundamentals', 'Authentication', 'REST APIs'],
      title: 'OWASP API Security Top 10 Revision Focus',
      source: 'owasp.org',
      note: 'Broken Object Level Authorization (BOLA) and secret hygiene remain the most frequently tested backend security gaps.'
    }
  ];

  const COMPANY_PREP_PRESETS = {
    'Product Engineering (SDE / Full Stack)': [
      'Data Structures and Algorithms (Trees, Graphs, DP, Sliding Window)',
      'Object-Oriented Programming & Clean Code Design',
      'DBMS, Indexing & SQL Query Optimisation',
      'Operating Systems (Processes, Threads, Deadlocks, Virtual Memory)',
      'Computer Networks (HTTP/HTTPS, TCP/IP, DNS, Load Balancing)',
      'Primary Language Mastery & Complexity Analysis',
      '2+ Production-Ready Projects & GitHub Documentation',
      'Aptitude & Logical Reasoning',
      'Technical Mock Interviews (Live Problem Solving)',
      'HR & Behavioural STAR Stories'
    ],
    'AI / ML Engineering Track': [
      'Python Data Structures, Generators & Vectorised NumPy/Pandas',
      'Supervised & Unsupervised ML Maths, Loss Functions & Evaluation Metrics',
      'Deep Learning (Backprop, Regularisation, Attention & Transformers)',
      'LLM Engineering (RAG, Chunking, Embeddings, Structured Outputs, Evals)',
      'Model Deployment (FastAPI, Docker, Latency/Memory Optimisation)',
      'SQL & Data Pipeline Debugging',
      'ML System Design (Offline vs Online Features, Drift Monitoring)',
      'Project Walkthroughs (Architecture Trade-offs & Failure Cases)',
      'Coding Rounds (Medium DSA + String/Graph Problems)',
      'HR & Ownership / Impact Discussions'
    ],
    'Data Analytics / Data Science Track': [
      'Advanced SQL (Window Functions, CTEs, Query Tuning)',
      'Probability, Hypothesis Testing & A/B Experiment Design',
      'Exploratory Data Analysis & Feature Engineering in Pandas',
      'Predictive Modelling & Cross-Validation Pitfalls (Leakage)',
      'BI Dashboards & Stakeholder Storytelling (Power BI / Visualisation)',
      'Case Study & Business Metric Decomposition',
      'Python Coding Fundamentals',
      'Portfolio Case Studies on GitHub',
      'Technical & Case Mock Interviews',
      'HR & Business Communication'
    ]
  };

  function createSampleStudentProfile() {
    return {
      academics: {
        name: 'Aarav Sharma',
        college: 'National Institute of Engineering',
        degree: 'B.Tech',
        branch: 'CSE (AI & ML)',
        yearSemester: '3rd Year / 6th Semester',
        cgpa: '8.6',
        backlogs: '0',
        subjects: 'Data Structures, DBMS, Operating Systems, Machine Learning, Probability & Statistics'
      },
      selfReportedSkills: ['Python', 'SQL', 'Machine Learning', 'React', 'JavaScript', 'Git', 'GitHub', 'NumPy', 'Pandas', 'Scikit-learn'],
      projects: [
        {
          id: 'proj-1',
          title: 'Campus Event & Attendance Analytics Portal',
          problem: 'Department lacked unified registration tracking and attendance insights.',
          technologies: ['React', 'JavaScript', 'SQL', 'Python'],
          contribution: 'Built React frontend components, REST integration, and SQL reporting queries.',
          githubUrl: 'https://github.com/example/campus-analytics'
        },
        {
          id: 'proj-2',
          title: 'Student Placement Predictor & Resume Scorer',
          problem: 'Students needed early indicators on skill alignment using historical academic trends.',
          technologies: ['Python', 'Pandas', 'Scikit-learn', 'Machine Learning', 'Git'],
          contribution: 'Engineered features, trained baseline Random Forest & Logistic Regression models, and built evaluation notebook.',
          githubUrl: 'https://github.com/example/placement-predictor'
        }
      ],
      certifications: [
        { id: 'cert-1', name: 'Machine Learning Specialization', provider: 'Coursera', skills: ['Python', 'Machine Learning', 'Scikit-learn'], link: '' },
        { id: 'cert-2', name: 'Database Management Systems', provider: 'NPTEL', skills: ['SQL', 'DBMS'], link: '' }
      ],
      internships: [],
      hackathons: [
        { id: 'hack-1', name: 'Smart India Hackathon (National Finalist Round)', outcome: 'Qualified Regional Round', skills: ['Python', 'React', 'Machine Learning'] },
        { id: 'hack-2', name: 'Campus FinTech Buildathon', outcome: 'Top 5 Team', skills: ['JavaScript', 'SQL', 'Git'] }
      ],
      openSourceAndResearch: '',
      careerMode: 'known_role',
      preferredRole: 'AI Engineer',
      preferredDomain: 'Artificial Intelligence & LLMs',
      discoveryAnswers: { q_web: 4, q_data: 4, q_ai: 5, q_security: 2, q_cloud: 3, q_systems: 4 },
      assessmentResults: {
        taken: true,
        scorePct: 83,
        verifiedSkills: ['Python', 'SQL', 'Machine Learning', 'DSA'],
        categoryScores: {
          'Logical Reasoning': 85,
          'Programming Fundamentals': 90,
          'Databases': 85,
          'Machine Learning': 80
        }
      }
    };
  }

  function createEmptyStudentProfile() {
    return {
      academics: {
        name: '',
        college: '',
        degree: 'B.Tech',
        branch: 'CSE',
        yearSemester: '',
        cgpa: '',
        backlogs: '0',
        subjects: ''
      },
      selfReportedSkills: [],
      projects: [],
      certifications: [],
      internships: [],
      hackathons: [],
      openSourceAndResearch: '',
      careerMode: 'undecided',
      preferredRole: '',
      preferredDomain: '',
      discoveryAnswers: { q_web: 3, q_data: 3, q_ai: 3, q_security: 3, q_cloud: 3, q_systems: 3 },
      assessmentResults: {
        taken: false,
        scorePct: 0,
        verifiedSkills: [],
        categoryScores: {}
      }
    };
  }

  global.CareerPath = global.CareerPath || {};
  global.CareerPath.Catalog = {
    SKILL_GROUPS,
    ALL_SKILLS,
    CAREER_ROLES,
    DISCOVERY_QUESTIONS,
    ASSESSMENT_BANK,
    VERIFIED_RESOURCES,
    RESOURCE_UPDATES_FEED,
    COMPANY_PREP_PRESETS,
    createSampleStudentProfile,
    createEmptyStudentProfile
  };
})(window);
