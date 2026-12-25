export type TrackId = 'research' | 'guides' | 'builds' | 'workflows' | 'snippets';

export type MaturityId = 'seedling' | 'lab-note' | 'field-tested';

export interface TrackDefinition {
  id: TrackId;
  label: string;
  shortLabel: string;
  subtitle: string;
  description: string;
  accentVariant: 'violet' | 'yellow' | 'dual' | 'mono' | 'subtle';
  icon: 'flask' | 'compass' | 'cpu' | 'terminal' | 'spark';
  showBibtexByDefault: boolean;
}

export const TRACKS: Record<TrackId, TrackDefinition> = {
  research: {
    id: 'research',
    label: 'Research',
    shortLabel: 'Research',
    subtitle: 'Field Notes',
    description:
      'Behind-the-scenes research logs, paper dissections, negative results, and mathematical intuition.',
    accentVariant: 'violet',
    icon: 'flask',
    showBibtexByDefault: true,
  },
  guides: {
    id: 'guides',
    label: 'Guides',
    shortLabel: 'Guides',
    subtitle: 'Deep Dives',
    description:
      'Step-by-step technical walkthroughs, conceptual explainers, and reproducible setups.',
    accentVariant: 'yellow',
    icon: 'compass',
    showBibtexByDefault: true,
  },
  builds: {
    id: 'builds',
    label: 'Builds',
    shortLabel: 'Builds',
    subtitle: 'Tinkering',
    description:
      'Software prototypes, hardware hacks, embedded desk gadgets, custom themes, and hands-on experiments.',
    accentVariant: 'dual',
    icon: 'cpu',
    showBibtexByDefault: false,
  },
  workflows: {
    id: 'workflows',
    label: 'Workflows',
    shortLabel: 'Workflows',
    subtitle: 'Tooling & Finds',
    description:
      'Developer & academic stacks, CLI tricks, LaTeX/editor pipelines, and clever corners of the web.',
    accentVariant: 'mono',
    icon: 'terminal',
    showBibtexByDefault: false,
  },
  snippets: {
    id: 'snippets',
    label: 'Snippets',
    shortLabel: 'Snippets',
    subtitle: 'Lab Notes / TIL',
    description:
      'Bite-sized one-minute notes, sharp one-liners, and weird bug fixes straight off the bench.',
    accentVariant: 'subtle',
    icon: 'spark',
    showBibtexByDefault: false,
  },
};

export const TRACK_LIST: TrackDefinition[] = [
  TRACKS.research,
  TRACKS.guides,
  TRACKS.builds,
  TRACKS.workflows,
  TRACKS.snippets,
];

export interface MaturityDefinition {
  id: MaturityId;
  label: string;
  description: string;
}

export const MATURITY: Record<MaturityId, MaturityDefinition> = {
  seedling: {
    id: 'seedling',
    label: 'Seedling',
    description: 'Early rough hypothesis or work-in-progress exploration.',
  },
  'lab-note': {
    id: 'lab-note',
    label: 'Lab Note',
    description: 'Active hands-on log; tested on my bench, may still evolve.',
  },
  'field-tested': {
    id: 'field-tested',
    label: 'Field Tested',
    description: 'Polished, verified write-up or battle-tested workflow.',
  },
};
