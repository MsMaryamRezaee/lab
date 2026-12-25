export interface EcosystemLink {
  id: string;
  label: string;
  domain: string;
  url: string;
  tagline: string;
  current?: boolean;
}

export interface SocialLink {
  label: string;
  href: string;
  icon: 'github' | 'scholar' | 'orcid' | 'telegram' | 'mail' | 'rss';
}

export const SITE = {
  title: 'Maryam Lab',
  wordmark: 'lab.maryamrezaee.me',
  shortWordmark: 'maryam.lab',
  url: 'https://lab.maryamrezaee.me',
  description:
    'Notes from the bench — trustworthy AI research logs, deep-dive guides, hardware & software builds, and workflow rabbit holes.',
  heroTagline:
    'Notes from the bench — AI interpretability, weird bugs, hardware tinkering, and workflow rabbit holes.',
  heroSubline:
    'An informal academic notebook by Maryam Rezaee. Rigorous when the math demands it, playful everywhere else.',
  author: {
    name: 'Maryam Rezaee',
    bibtexName: 'Rezaee, Maryam',
    handle: 'msmrexe',
    email: 'ms.maryamrezaee@gmail.com',
    location: 'Tehran, Iran',
    bio: 'Computer science researcher in trustworthy AI by trade; coder, designer, poet, and relentless tinkerer by curiosity.',
  },
  labStatus: {
    label: 'Currently tinkering with',
    text: 'Energy-based LLM interpretability & tactile e-ink desk gadgets',
  },
  ecosystem: [
    {
      id: 'hub',
      label: 'Academia & Hub',
      domain: 'maryamrezaee.me',
      url: 'https://maryamrezaee.me',
      tagline: 'Research, publications, CV & talks',
    },
    {
      id: 'lab',
      label: 'Academic Tech Blog',
      domain: 'lab.maryamrezaee.me',
      url: 'https://lab.maryamrezaee.me',
      tagline: 'Research logs, guides, builds & workflows',
      current: true,
    },
    {
      id: 'me',
      label: 'Personal Blog',
      domain: 'me.maryamrezaee.me',
      url: 'https://me.maryamrezaee.me',
      tagline: 'Poetry, photography & quiet stories',
    },
    {
      id: 'design',
      label: 'Design Portfolio',
      domain: 'design.maryamrezaee.me',
      url: 'https://design.maryamrezaee.me',
      tagline: 'Visual systems & UI experiments',
    },
  ] as EcosystemLink[],
  nav: [
    { label: 'Posts', href: '/posts' },
    { label: 'Tracks', href: '/tracks' },
    { label: 'Series', href: '/series' },
    { label: 'About', href: '/about' },
  ],
  socials: [
    { label: 'GitHub', href: 'https://github.com/msmrexe', icon: 'github' },
    { label: 'Google Scholar', href: 'https://scholar.google.com/citations?user=XZh5E7IAAAAJ', icon: 'scholar' },
    { label: 'ORCID', href: 'https://orcid.org/0009-0001-9170-4921', icon: 'orcid' },
    { label: 'Telegram', href: 'https://t.me/msmrexe', icon: 'telegram' },
    { label: 'Email', href: 'mailto:ms.maryamrezaee@gmail.com', icon: 'mail' },
    { label: 'RSS', href: '/rss.xml', icon: 'rss' },
  ] as SocialLink[],
  colophon: 'Built with Astro · 100% self-hosted assets · Styled with caffeine & soft shadows',
} as const;
