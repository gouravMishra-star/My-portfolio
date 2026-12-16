// ---------------------------------------------------------------------------
// EDIT ME: everything personal on the site lives in this one file.
// ---------------------------------------------------------------------------

export const profile = {
  name: 'Gourav Mishra',
  nameJp: 'ゴーラヴ・ミシュラ',
  initials: '桜', // single character shown on the red hanko seal
  role: 'Full Stack Engineer',
  // Canonical origin for the title, Open Graph tags, sitemap, and JSON-LD. No trailing slash.
  site: 'https://my-portfolio-steel-five-49.vercel.app',
  tagline:
    'I craft elegant, user-focused web experiences with clean code and thoughtful design — full stack (MERN) and blockchain.',
  email: '', // no address in the old site; mailto stays hidden until this is set
  // The contact crane POSTs to VITE_FORM_ENDPOINT (Getform). Without it, and with an email above, it opens mailto:.
  socials: [
    { label: 'GitHub', href: 'https://github.com/gourav-mishra551', kanji: '碼' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/gaurav-mishra-3a8a88239', kanji: '縁' },
    { label: 'X', href: 'https://x.com/gouravstack', kanji: '呟' },
  ],
  resume: '',
  about: [
    'I’m Gourav Mishra, a MERN Stack Developer based in New Delhi, India, specializing in scalable, secure, and high-performance web applications.',
    'I work with MongoDB, Express.js, React.js, and Node.js to build responsive frontend interfaces, RESTful APIs, and efficient backend systems.',
    'My technical knowledge extends to web application security audits, AWS Identity and Access Management (IAM), Docker containerization, and cloud deployment.',
    'I focus on writing clean code, optimizing performance, and following security best practices. Beyond development, I enjoy exploring emerging technologies, solving complex problems, and gaming.',
  ],
  facts: [
    { k: '経験', v: '3.2 years', en: 'Experience' },
    { k: '拠点', v: 'New Delhi, India', en: 'Based' },
    { k: '現在', v: 'IDX Solana', en: 'Now' },
  ],
}

export type Skill = { name: string; level: number; kanji: string; note: string }

export const skills: Skill[] = [
  { name: 'React.js & Redux', level: 0.86, kanji: '反', note: 'Hooks, Redux Toolkit, Next.js, SPAs' },
  { name: 'TypeScript & JS', level: 0.84, kanji: '型', note: 'ES6+, static typing, generics, async' },
  { name: 'Modern UI & Tailwind', level: 0.85, kanji: '彩', note: 'Tailwind, styled-components, responsive UI' },
  { name: 'Node.js & Express', level: 0.82, kanji: '核', note: 'REST APIs, WebSockets, JWT, MVC' },
  { name: 'Solana & Web3', level: 0.82, kanji: '鎖', note: 'SPL tokens, wallets, RPC, on-chain logic' },
  { name: 'Databases', level: 0.8, kanji: '庫', note: 'MongoDB, PostgreSQL, MySQL, Mongoose' },
  { name: 'DevOps & Tooling', level: 0.78, kanji: '具', note: 'Git, Linux, Postman, Nginx, PM2' },
  { name: 'Python', level: 0.75, kanji: '蛇', note: 'Automation, data processing, scripting, APIs' },
]

export type Project = {
  title: string
  jp: string
  year: string
  blurb: string
  description: string
  tags: string[]
  href: string
  repo?: string
  app?: string
  hue: number
}

export const projects: Project[] = [
  {
    title: 'IDX Technologies',
    jp: '基盤',
    year: '2025',
    blurb: 'Layer 3 AI Web3 infrastructure for enterprises and developers.',
    description:
      'A full-spectrum Web3 stack: autonomous smart contracts, cross-chain compatibility, AI-enhanced cybersecurity, and decentralized computing. I developed and optimized idxsolana.io with Next.js and Tailwind CSS, improving performance and SEO and raising user engagement by 30%.',
    tags: ['Web3', 'Solana', 'Next.js', 'AI'],
    href: 'https://www.idxsolana.io/',
    hue: 270,
  },
  {
    title: 'IDX AutoBot',
    jp: '自動',
    year: '2025',
    blurb: 'AI engines for automated trading on Solana.',
    description:
      'AI-powered Web3 engines for automated trading on the Solana network — Volume Bot, Holders Maker, Token Burn, Bulk Sender, and more. Traders create, manage, and optimize positions with the platform’s algorithms.',
    tags: ['Solana', 'Web3', 'Trading', 'AI'],
    href: 'https://tools.idxsolana.io/',
    hue: 40,
  },
  {
    title: 'IDX Wallet',
    jp: '財布',
    year: '2025',
    blurb: 'A non-custodial Solana wallet, on the web and on Android.',
    description:
      'A production wallet for sending, swapping, buying, and staking SOL and SPL tokens, with transparent fees and non-custodial control. Asset protection uses AES-256 with IV encryption and a multi-layer security architecture, plus seamless dApp interaction. It ships as a browser extension and as an Android app.',
    tags: ['Web3', 'Solana', 'Wallet', 'Android'],
    href: 'https://chromewebstore.google.com/detail/idx-wallet/gincibbmcbgnadapcecbadihomhdhogp',
    app: 'https://play.google.com/store/apps/details?id=com.jsm.cryptox&hl=en_IN',
    hue: 350,
  },
  {
    title: 'Medisphere Pharma',
    jp: '薬',
    year: '2026',
    blurb: 'A MERN ecommerce site, taken from build through to live orders.',
    description:
      'A MERN stack ecommerce website for Medisphere Pharma. I handled the project end to end, from development through shipment and getting orders, and I also owned the SEO.',
    tags: ['MERN', 'React', 'Node.js', 'SEO'],
    href: 'https://medispherepharma.com/',
    hue: 160,
  },
]

export type Job = {
  company: string
  role: string
  period: string
  location: string
  points: string[]
}

export const experience: Job[] = [
  {
    company: 'IDX Solana',
    role: 'Full Stack Blockchain Developer',
    period: 'Apr 2025 – Present',
    location: 'New Delhi, India',
    points: [
      'Engineered a production-ready Web3 wallet browser extension (swap, send/receive, buy) with AES-256 + IV encryption and multi-layer security architecture, significantly strengthening asset protection.',
      'Developed and optimized idxsolana.io using Next.js & Tailwind CSS, improving performance, SEO, and increasing user engagement by 30%.',
      'Built Solana-based dApps with seamless wallet integration, on-chain transaction handling, and real-time blockchain data processing.',
      'Designed a secure admin dashboard with authentication, RBAC, and live monitoring, enhancing operational efficiency by 35%.',
      'Implemented analytics and monitoring pipelines, reducing issue detection and response time by 25%.',
    ],
  },
  {
    company: 'Ametheus Holdings Pvt. Ltd',
    role: 'MERN Stack Developer',
    period: 'Apr 2024 – Apr 2025',
    location: 'New Delhi, India',
    points: [
      'Enhanced and scaled Assetorix (assetorix.com) by resolving critical issues and implementing new feature modules.',
      'Delivered 6+ production projects within an Agile team of 6 developers.',
      'Optimized ametheushealth.com with improved performance, SEO, API integrations, authentication, and payment gateway — achieving 30% higher engagement and 70% faster load times.',
    ],
  },
  {
    company: 'Molequle',
    role: 'Frontend Developer',
    period: 'Aug 2023 – Nov 2023',
    location: 'Gurugram, India',
    points: [
      'Developed and deployed responsive web interfaces (HTML, CSS, React) for molequle.biz, improving user navigation efficiency by 25%.',
    ],
  },
]
