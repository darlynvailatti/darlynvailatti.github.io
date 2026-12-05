import climbingAr from '../assets/images/projects/climbing-ar.jpg';
import speedApp from '../assets/images/projects/speedapp.jpg';
import sentimentSense from '../assets/images/projects/sentiment-sense.jpg';
import type { SceneKind } from '../scenes/scenes';

export const PROFILE = {
  name: 'Darlyn Vailatti',
  fullName: 'Darlyn Anderson Vailatti',
  handle: 'darlyn.vailatti',
  title: 'Senior Software Engineer',
  location: 'Adelaide, AU',
  status: 'Currently building integration platforms at Shippo',
  email: 'darlynvailatti@gmail.com',
  github: 'https://github.com/darlynvailatti',
  linkedin: 'https://www.linkedin.com/in/darlynvailatti/',
  intro:
    'Senior software engineer with 10+ years designing distributed systems for logistics, finance and e-commerce. Based in Adelaide, shipping across time zones.',
};

export interface Metric {
  label: string;
  value: string;
  unit: string;
  /** SVG polyline points in a 64×18 box. */
  spark: string;
}

export const METRICS: Metric[] = [
  { label: 'THROUGHPUT', value: '7M+', unit: 'logistics messages / month', spark: '0,14 8,12 16,13 24,9 32,10 40,6 48,7 56,3 64,4' },
  { label: 'INTEGRATIONS', value: '1,500+', unit: 'active partner integrations', spark: '0,15 8,14 16,12 24,12 32,9 40,8 48,6 56,5 64,3' },
  { label: 'COST', value: '−20%', unit: 'freight cost, 150+ branches', spark: '0,4 8,5 16,5 24,8 32,9 40,11 48,12 56,13 64,14' },
  { label: 'IN PRODUCTION', value: '13 yrs', unit: 'building and running real systems', spark: '0,9 8,9 16,9 24,9 32,9 40,9 48,9 56,9 64,9' },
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
  figure: string;
  bullets: string[];
  tags: string[];
}

export const JOBS: Job[] = [
  {
    id: 'shippo', scene: 'recipes', company: 'Shippo', role: 'Backend Software Engineer',
    location: 'San Francisco, US · remote', website: 'https://shippo.com/', start: '2025-11',
    figure: 'legacy adapters snap into one recipe-driven layer',
    bullets: [
      'Building an agnostic, recipe-driven integration platform to replace a legacy adapter architecture',
      'Supporting high-throughput e-commerce and freight workflows between shippers, carriers and customers',
      'Owning scalability, reliability and observability as the platform grows',
    ],
    tags: ['Python', 'Django', 'Celery', 'AWS', 'Kubernetes', 'Terraform', 'New Relic'],
  },
  {
    id: 'loadsmart', scene: 'broker', company: 'Loadsmart', role: 'Full-Stack Software Engineer',
    location: 'Chicago, US · remote', website: 'https://loadsmart.com/', start: '2020-11', end: '2025-11',
    figure: 'the broker — throughput rises as you scroll',
    bullets: [
      'Scaled an integration broker handling 7M+ logistics messages a month across 1,500+ active integrations',
      'Built a CLI so engineers define, test and deploy integrations as infrastructure-as-code',
      'Shipped a React self-service onboarding tool that let non-technical users configure integrations',
    ],
    tags: ['Python', 'React', 'AWS', 'Kubernetes', 'Datadog', 'X12 · AS2 · SFTP'],
  },
  {
    id: 'compass', scene: 'services', company: 'Compass UOL', role: 'Full-Stack Software Engineer',
    location: 'Chapecó, Brazil', website: 'https://compassuol.com.br/', start: '2019-10', end: '2020-11',
    figure: 'a monolith separates into independent services',
    bullets: [
      'Built and maintained 30+ integrations around a rewards platform serving 100k+ customers',
      'Delivered Spring Boot microservices with independent deployments',
      'Contributed partner-facing features in Vue.js',
    ],
    tags: ['Java', 'Spring Boot', 'Vue.js', 'Microservices'],
  },
  {
    id: 'cooperalfa', scene: 'routes', company: 'Cooperalfa', role: 'Full-Stack Software Engineer',
    location: 'Chapecó, Brazil', website: 'https://www.cooperalfa.com.br/', start: '2015-08', end: '2019-10',
    figure: 'one depot routing freight to 150+ branches',
    bullets: [
      'Centralised freight operations for 150+ branches, cutting costs by 20%',
      'Built Java EE, Spring and JPA systems for TMS and ERP domains',
      'Introduced CI/CD pipelines for faster, more reliable delivery',
    ],
    tags: ['Java', 'Spring', 'JPA', 'Jenkins'],
  },
  {
    id: 'rotesma', scene: 'factory', company: 'Rotesma', role: 'I.T. Analyst',
    location: 'Chapecó, Brazil', website: 'https://www.rotesma.com.br/', start: '2013-08', end: '2015-08',
    figure: 'the factory floor, tracked and reported',
    bullets: [
      'Ran a full ERP across HR, manufacturing, CRM and accounting',
      'Delivered BI reporting with SQL and iReport',
      'Implemented industrial tracking of production flow',
    ],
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

export const JOURNEY = [
  { years: '2013 — 2020', place: 'Chapecó, BR', what: 'ERP, logistics and the first integrations' },
  { years: '2020 — 2025', place: 'Chicago, US (remote)', what: 'Integration broker at Loadsmart' },
  { years: '2023 — now', place: 'Adelaide, AU', what: 'Master’s in ML, and home base' },
  { years: '2025 — now', place: 'San Francisco, US (remote)', what: 'Integration platform at Shippo' },
];

export const EDUCATION = [
  { years: '2023 — 2025', school: 'Torrens University Australia', title: 'Master’s in Software Engineering', focus: 'Machine learning and neural networks' },
  { years: '2019 — 2021', school: 'UNISINOS', title: 'Post-graduate in Software Engineering', focus: 'Architecture and agile' },
  { years: '2014 — 2017', school: 'UNOESC', title: 'Bachelor’s in Information Systems', focus: 'Computer science, programming marathons' },
];
