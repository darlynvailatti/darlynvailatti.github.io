import climbingAr from '../assets/images/projects/climbing-ar.jpg';
import speedApp from '../assets/images/projects/speedapp.jpg';
import sentimentSense from '../assets/images/projects/sentiment-sense.jpg';
import type { SceneKind } from '../scenes/scenes';
import { nowYears, toYears } from '../lib/time';

/** When the career began (the first job's start). Every "N years" on the page counts from here. */
export const CAREER_START = '2013-08';
export const CAREER_YEARS = Math.floor(nowYears() - toYears(CAREER_START));

export const PROFILE = {
  name: 'Darlyn Vailatti',
  fullName: 'Darlyn Anderson Vailatti',
  handle: 'darlyn.vailatti',
  title: 'Senior Software Engineer',
  focus: 'Backend, ML & LLM systems',
  location: 'Adelaide, AU',
  status: 'Shipping LLM and agentic systems to production',
  email: 'darlynvailatti@gmail.com',
  github: 'https://github.com/darlynvailatti',
  linkedin: 'https://www.linkedin.com/in/darlynvailatti/',
  intro:
    `Senior software engineer with ${CAREER_YEARS} years designing and scaling distributed systems and integration platforms for logistics, finance and e-commerce, with a Master’s in Software Engineering (Machine Learning). I bring LLMs and agentic engineering into production, and measure them by what they deliver.`,
};

export interface Metric {
  label: string;
  value: string;
  unit: string;
  source: string;
  /** SVG polyline points in a 64×18 box. */
  spark: string;
}

export const METRICS: Metric[] = [
  { label: 'AI LEVERAGE', value: '6×', unit: 'faster carrier integrations, 1.5 months → 1 week', source: 'Shippo', spark: '0,15 8,15 16,14 24,13 32,11 40,8 48,5 56,3 64,2' },
  { label: 'SCALE', value: '7M+', unit: 'business transactions a month across 1,500+ integrations', source: 'Loadsmart', spark: '0,14 8,12 16,13 24,9 32,10 40,6 48,7 56,3 64,4' },
  { label: 'COST', value: '−20%', unit: 'freight cost across 150+ branches', source: 'Cooperalfa', spark: '0,4 8,5 16,5 24,8 32,9 40,11 48,12 56,13 64,14' },
  { label: 'EXPERIENCE', value: `${CAREER_YEARS} yrs`, unit: 'building and running production systems', source: `since ${CAREER_START.slice(0, 4)}`, spark: '0,9 8,9 16,9 24,9 32,9 40,9 48,9 56,9 64,9' },
];

/** Featured AI work: each is a short problem → approach → outcome case. */
export interface AiCase {
  id: string;
  company: string;
  years: string;
  title: string;
  summary: string;
  /** The pipeline, in the order of the case's diagram nodes: one label per node. */
  flow: string[];
  /** What powers the pipeline, labelled on its own node after the flow (e.g. the engine driving it). */
  driver?: string;
  scene: SceneKind;
  outcome: { value: string; label: string };
  tags: string[];
}

export const AI_WORK: AiCase[] = [
  {
    id: 'agentic-factory',
    company: 'Shippo',
    years: '2025 — now',
    title: 'An agentic carrier-integration factory',
    summary:
      'Using only the multi-agent capabilities Claude already offers, we built our own framework and harness, with Claude as the engine that moves a pipeline. Agents do the heavy lifting, taking each new carrier spec through build and validation in isolated containers, and people approve along the way. It works like a factory: machines do the heavy work, and humans validate and adjust only when needed. I designed the execution layer, and its output feeds a recipe-driven integration platform.',
    flow: ['carrier spec', 'agents build', 'agents validate', 'human approves', 'recipe platform'],
    driver: 'Claude harness',
    scene: 'agents',
    outcome: { value: '6×', label: 'faster delivery, from 1.5 months to 1 week per carrier' },
    tags: ['Claude', 'Multi-agent', 'Human in the loop', 'Isolated containers', 'Python', 'Kubernetes'],
  },
  {
    id: 'llm-translators',
    company: 'Loadsmart',
    years: '2020 — 2025',
    title: 'LLM-generated deterministic translators',
    summary:
      'One of the company’s first LLM applications, built in the early years of LLMs. Instead of calling a model on every business transaction, we used OpenAI’s API to turn EDI X12 specs into Python code. That code became a deterministic artifact that translates X12 into canonical JSON our systems can easily work with. The same approach produced translators for human-written, non-linear quote emails, deployed and monitored in production.',
    flow: ['X12 spec', 'LLM writes Python', 'business transactions', 'Python translator', 'canonical JSON'],
    scene: 'translators',
    outcome: { value: 'Automated', label: 'quoting, and it became a selling point for the product' },
    tags: ['LLM code generation', 'OpenAI API', 'X12 · EDI', 'Python', 'Datadog'],
  },
];

export interface Job {
  id: string;
  scene: SceneKind;
  company: string;
  role: string;
  location: string;
  website: string;
  /** Year-month, e.g. "2025-11". `end` omitted means present. */
  start: string;
  end?: string;
  /** The headline delivery for this role. */
  impact?: { value: string; label: string };
  bullets: string[];
  /** Short captions pinned inside this role's scene, in the order the scene places them. */
  captions: string[];
  tags: string[];
}

export const JOBS: Job[] = [
  {
    id: 'shippo', scene: 'recipes', company: 'Shippo', role: 'Senior Backend Software Engineer',
    location: 'San Francisco, US · remote', website: 'https://shippo.com/', start: '2025-11',
    impact: { value: '6×', label: 'faster carrier integrations' },
    bullets: [
      'Designed the execution layer of an agentic carrier-integration factory: on top of Claude’s multi-agent capabilities we built our own framework and harness, with Claude as the engine moving a pipeline where agents take each new carrier spec through build and validation in isolated containers, and people approve along the way',
      'Cut carrier integration delivery from 1.5 months to 1 week',
      'The factory feeds a recipe-driven, platform-agnostic integration platform that replaced a legacy adapter-based architecture',
      'Supported high-throughput e-commerce and freight workflows connecting shippers, carriers and customers',
    ],
    captions: ['legacy adapters', 'recipe engine', 'integration platform', 'carriers'],
    tags: ['AI agents', 'Claude', 'Python', 'Django', 'Celery', 'AWS', 'Kubernetes', 'Terraform', 'New Relic'],
  },
  {
    id: 'loadsmart', scene: 'broker', company: 'Loadsmart', role: 'Senior Full-Stack Software Engineer',
    location: 'Chicago, US · remote', website: 'https://loadsmart.com/', start: '2020-11', end: '2025-11',
    impact: { value: '7M+', label: 'business transactions a month, 1,500+ integrations' },
    bullets: [
      'Led one of the company’s first LLM applications: we used OpenAI’s API to turn EDI X12 specs into Python code, kept as deterministic translators from X12 to canonical JSON, and applied the same approach to human-written quote emails. Deployed and monitored with Datadog, it automated quoting and became a selling point',
      'Scaled a high-throughput integration broker processing 7M+ logistics business transactions a month across 1,500+ active integrations',
      'Built a CLI so engineers define, test and deploy integrations as infrastructure-as-code',
      'Delivered a React self-service onboarding tool so non-technical users configure integrations themselves, taking that work off engineering and support',
      'Interoperability across FTP, SFTP, AS2 and HTTP with X12, XML, JSON and CSV over REST and SOAP',
    ],
    captions: ['integration broker', '1,500+ integrations', 'FTP · AS2 · HTTP', '7M+ transactions / mo'],
    tags: ['LLMs', 'OpenAI API', 'Python', 'React', 'AWS', 'Kubernetes', 'Datadog', 'Terraform'],
  },
  {
    id: 'compass', scene: 'services', company: 'Compass UOL', role: 'Full-Stack Software Engineer',
    location: 'Chapecó, Brazil', website: 'https://compassuol.com.br/', start: '2019-10', end: '2020-11',
    impact: { value: '30+', label: 'integrations for 100k+ customers' },
    bullets: [
      'Built and maintained 30+ system integrations for a rewards platform used by 100k+ customers',
      'Implemented Spring Boot microservices for scalability, resilience and independent deployment',
      'Contributed partner-facing features in Vue.js',
    ],
    captions: ['Spring Boot services', '30+ partner systems', '100k+ customers'],
    tags: ['Java', 'Spring Boot', 'Vue.js', 'Microservices'],
  },
  {
    id: 'cooperalfa', scene: 'routes', company: 'Cooperalfa', role: 'Full-Stack Software Engineer',
    location: 'Chapecó, Brazil', website: 'https://www.cooperalfa.com.br/', start: '2015-08', end: '2019-10',
    impact: { value: '−20%', label: 'freight cost across 150+ branches' },
    bullets: [
      'Built a centralised logistics platform managing freight for 150+ branches, cutting costs by 20%',
      'Developed Java EE applications (Spring, JPA) for logistics and finance, including TMS and ERP systems',
      'Introduced CI/CD pipelines with Jenkins for logistics and finance systems',
    ],
    captions: ['point-to-point freight', 'central logistics', '150+ branches', 'freight cost −20%'],
    tags: ['Java', 'Spring', 'JPA', 'Jenkins'],
  },
  {
    id: 'rotesma', scene: 'factory', company: 'Rotesma', role: 'IT Analyst',
    location: 'Chapecó, Brazil', website: 'https://www.rotesma.com.br/', start: '2013-08', end: '2015-08',
    bullets: [
      'Managed a full ERP system across HR, manufacturing, CRM and accounting',
      'Delivered BI reports with SQL and iReport, and bridged business and technical teams as a business analyst',
      'Built an industrial tracking system to monitor production flow',
    ],
    captions: ['production line', 'tracking gate', 'BI reports'],
    tags: ['Java', 'SQL', 'BI', 'ERP'],
  },
];

export interface Project {
  title: string;
  kind: string;
  years: string;
  image: string;
  alt: string;
  description: string;
  tags: string[];
  cta: string;
  url: string;
}

export const PROJECTS: Project[] = [
  {
    title: 'Climbing AR', kind: 'Hardware + ML', years: '2022 — 2023', image: climbingAr,
    alt: 'Climbing wall with projected augmented-reality targets',
    description: 'Gamified indoor climbing: video capture and machine learning track climbers and project challenges onto the wall.',
    tags: ['ML', 'Python', 'React', 'AR'], cta: 'Watch demo', url: 'https://www.youtube.com/watch?v=B4RD-9RwN6M',
  },
  {
    title: 'SpeedApp', kind: 'IoT', years: '2015 — 2016', image: speedApp,
    alt: 'SpeedApp photoelectric sensor kit and dashboard',
    description: 'Photoelectric sensors and a platform to collect, manage and test sports teams’ performance.',
    tags: ['Python', 'Django', 'Raspberry Pi', 'Arduino'], cta: 'Watch demo', url: 'https://www.youtube.com/watch?v=gk41hN5K648',
  },
  {
    title: 'Sentiment Sense', kind: 'Neural networks', years: '2024', image: sentimentSense,
    alt: 'Sentiment Sense dashboard of customer review sentiment',
    description: 'Sentiment analysis of customer reviews with a neural network, turning text into business insight.',
    tags: ['TensorFlow', 'Pandas', 'Flask', 'Python'], cta: 'View code', url: 'https://github.com/darlynvailatti/sentiment_sense',
  },
];

export const SKILLS: { group: string; items: string[] }[] = [
  { group: 'AI & ML', items: ['Agentic workflows', 'LLM code generation', 'Claude Code', 'TensorFlow', 'scikit-learn', 'Pandas', 'NumPy', 'Jupyter'] },
  { group: 'Languages', items: ['Python', 'Java', 'TypeScript', 'SQL'] },
  { group: 'Cloud & data', items: ['AWS', 'Kubernetes', 'Terraform', 'Docker', 'PostgreSQL', 'Datadog', 'New Relic', 'RabbitMQ', 'Celery'] },
  { group: 'Frameworks', items: ['Django', 'FastAPI', 'Spring Boot', 'React', 'Vue.js', 'Flask'] },
  { group: 'Integration & delivery', items: ['REST', 'SOAP', 'X12 · EDI', 'AS2 · SFTP', 'CI/CD', 'Jenkins', 'GitLab', 'Agile'] },
];

export const CERTIFICATIONS = [
  { title: 'Data Scientist & Machine Learning', issuer: 'Codecademy', date: '07/2024' },
  { title: 'Microservices with Spring Cloud', issuer: 'Software Development Conference', date: '05/2020' },
  { title: 'TDC — The Developer’s Conference', issuer: 'Florianópolis · Porto Alegre', date: '2019 · 2016' },
  { title: 'APF — Software Analysis Measurement', issuer: 'Fatto Consultoria', date: '05/2015' },
];

export const JOURNEY = [
  { years: '2013 — 2020', place: 'Chapecó, BR', what: 'ERP, logistics and the first integrations' },
  { years: '2020 — 2025', place: 'Chicago, US (remote)', what: 'Integration broker and first LLM app at Loadsmart' },
  { years: '2025 — now', place: 'San Francisco, US (remote)', what: 'Agentic integration factory at Shippo' },
  { years: '2023 — now', place: 'Adelaide, AU', what: 'Master’s in ML, and home base' },
];

export const EDUCATION = [
  { years: '2023 — 2025', school: 'Torrens University Australia', title: 'Master’s in Software Engineering (Machine Learning)', focus: 'Neural networks in TensorFlow for sentiment analysis of raw text, plus classic ML algorithms' },
  { years: '2019 — 2021', school: 'UNISINOS', title: 'Postgraduate in Software Engineering', focus: 'Architecture and agile' },
  { years: '2014 — 2017', school: 'UNOESC', title: 'Bachelor’s in Information Systems', focus: 'Computer science, programming marathons' },
];
