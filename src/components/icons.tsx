/**
 * Icons and logos, in one place.
 * Brand marks come from Simple Icons / Font Awesome (via react-icons, tree-shaken per icon);
 * concept icons come from Lucide. Every icon is decorative: the text next to it carries the meaning.
 */
import type { IconType } from 'react-icons';
import { FaAws, FaGithub, FaJava, FaLinkedin } from 'react-icons/fa6';
import {
  LuArrowRightLeft,
  LuAward,
  LuBot,
  LuBoxes,
  LuBraces,
  LuBrain,
  LuChartLine,
  LuClock,
  LuCloud,
  LuCode,
  LuDatabase,
  LuFileCode,
  LuGitBranch,
  LuGraduationCap,
  LuLayers,
  LuNetwork,
  LuPlug,
  LuRotateCcw,
  LuShieldCheck,
  LuSparkles,
  LuTrendingDown,
  LuUserCheck,
  LuWorkflow,
  LuZap,
} from 'react-icons/lu';
import {
  SiArduino,
  SiCelery,
  SiClaude,
  SiDatadog,
  SiDjango,
  SiDocker,
  SiFastapi,
  SiFlask,
  SiGitlab,
  SiJenkins,
  SiJupyter,
  SiKubernetes,
  SiNewrelic,
  SiNumpy,
  SiPandas,
  SiPostgresql,
  SiPython,
  SiRabbitmq,
  SiRaspberrypi,
  SiReact,
  SiScikitlearn,
  SiSpring,
  SiSpringboot,
  SiTensorflow,
  SiTerraform,
  SiTypescript,
  SiVuedotjs,
} from 'react-icons/si';

import shippo from '../assets/images/logos/shippo.png';
import loadsmart from '../assets/images/logos/loadsmart.png';
import compass from '../assets/images/logos/compass.webp';
import cooperalfa from '../assets/images/logos/cooperalfa.png';
import rotesma from '../assets/images/logos/rotesma.jpg';
import torrens from '../assets/images/logos/torrens.jpg';
import unisinos from '../assets/images/logos/unisinos.png';
import unoesc from '../assets/images/logos/unoesc.png';

export { FaGithub as GithubIcon, FaLinkedin as LinkedinIcon };

/** Technology, practice or concept → icon. Names match the tag text in content.ts. */
const TECH: Record<string, IconType> = {
  // Languages
  Python: SiPython,
  Java: FaJava,
  TypeScript: SiTypescript,
  SQL: LuDatabase,
  // AI & ML
  'AI agents': LuBot,
  'Agentic workflows': LuWorkflow,
  'LLM code generation': LuSparkles,
  LLMs: LuSparkles,
  'Claude Code': SiClaude,
  Claude: SiClaude,
  'OpenAI API': LuSparkles,
  'Multi-agent': LuNetwork,
  'Human in the loop': LuUserCheck,
  TensorFlow: SiTensorflow,
  'scikit-learn': SiScikitlearn,
  Pandas: SiPandas,
  NumPy: SiNumpy,
  Jupyter: SiJupyter,
  ML: LuBrain,
  // Cloud & data
  AWS: FaAws,
  Kubernetes: SiKubernetes,
  Terraform: SiTerraform,
  Docker: SiDocker,
  'Isolated containers': LuBoxes,
  PostgreSQL: SiPostgresql,
  Datadog: SiDatadog,
  'New Relic': SiNewrelic,
  RabbitMQ: SiRabbitmq,
  Celery: SiCelery,
  // Frameworks
  Django: SiDjango,
  FastAPI: SiFastapi,
  'Spring Boot': SiSpringboot,
  Spring: SiSpring,
  JPA: LuDatabase,
  React: SiReact,
  'Vue.js': SiVuedotjs,
  Flask: SiFlask,
  Microservices: LuBoxes,
  // Integration & delivery
  REST: LuArrowRightLeft,
  SOAP: LuBraces,
  'X12 · EDI': LuFileCode,
  'AS2 · SFTP': LuShieldCheck,
  'CI/CD': LuGitBranch,
  Jenkins: SiJenkins,
  GitLab: SiGitlab,
  Agile: LuRotateCcw,
  BI: LuChartLine,
  ERP: LuLayers,
  // Hardware
  'Raspberry Pi': SiRaspberrypi,
  Arduino: SiArduino,
};

/** The small icon that leads a tag; renders nothing for names without one. */
export function TechIcon({ name }: { name: string }) {
  const Icon = TECH[name];
  return Icon ? <Icon className="ic ic--tag" aria-hidden="true" focusable="false" /> : null;
}

/** A tag with its icon. */
export function Tag({ name, as: As = 'span' }: { name: string; as?: 'span' | 'li' }) {
  return (
    <As className="tag">
      <TechIcon name={name} />
      {name}
    </As>
  );
}

export const SKILL_GROUP_ICONS: Record<string, IconType> = {
  'AI & ML': LuBrain,
  Languages: LuCode,
  'Cloud & data': LuCloud,
  Frameworks: LuLayers,
  'Integration & delivery': LuPlug,
};

export const METRIC_ICONS: Record<string, IconType> = {
  'AI LEVERAGE': LuBot,
  SCALE: LuZap,
  COST: LuTrendingDown,
  EXPERIENCE: LuClock,
};

export { LuAward as AwardIcon, LuGraduationCap as GraduationIcon };

/** Company and school logos, keyed by the names used in content.ts. */
const LOGOS: Record<string, string> = {
  Shippo: shippo,
  Loadsmart: loadsmart,
  'Compass UOL': compass,
  Cooperalfa: cooperalfa,
  Rotesma: rotesma,
  'Torrens University Australia': torrens,
  UNISINOS: unisinos,
  UNOESC: unoesc,
};

/** An organisation's logo in a rounded tile; decorative, since its name is always shown beside it. */
export function Logo({ name, size = 40 }: { name: string; size?: number }) {
  const src = LOGOS[name];
  if (!src) return null;
  return (
    <span className="logo" style={{ width: size, height: size }}>
      <img src={src} alt="" width={size} height={size} loading="lazy" decoding="async" />
    </span>
  );
}
