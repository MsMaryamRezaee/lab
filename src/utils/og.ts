import fs from 'node:fs';
import path from 'node:path';
import satori, { type Font } from 'satori';
import { Resvg } from '@resvg/resvg-js';
import { OG_TOKENS } from '@/config/ogTokens';
import { SITE } from '@/config/site';
import { TRACKS, type TrackId } from '@/config/tracks';

export interface OgCardOptions {
  title: string;
  description: string;
  eyebrow?: string;
  track?: TrackId;
  labId?: string;
  dateText?: string;
  tags?: string[];
}

interface SatoriNode {
  type: string;
  props: {
    style?: Record<string, string | number>;
    children?: SatoriNode | SatoriNode[] | string | null;
  };
}

let cachedFonts: Font[] | null = null;

function loadFontBuffer(pkgDir: string, preferredFile: string, weightHint: string): Buffer {
  const filesDir = path.resolve(process.cwd(), 'node_modules', '@fontsource', pkgDir, 'files');
  const preferredPath = path.join(filesDir, preferredFile);

  if (fs.existsSync(preferredPath)) {
    return fs.readFileSync(preferredPath);
  }

  const candidates = fs
    .readdirSync(filesDir)
    .filter((name) => name.endsWith('.woff') && name.includes('latin') && !name.includes('latin-ext'));

  const matched =
    candidates.find((name) => name.includes(`-${weightHint}-normal.woff`)) ??
    candidates[0];

  if (!matched) {
    throw new Error(`No .woff font found in ${filesDir}`);
  }

  return fs.readFileSync(path.join(filesDir, matched));
}

function getOgFonts(): Font[] {
  if (cachedFonts) return cachedFonts;

  const spaceGroteskBold = loadFontBuffer(
    'space-grotesk',
    'space-grotesk-latin-700-normal.woff',
    '700',
  );
  const ibmPlexMonoMed = loadFontBuffer(
    'ibm-plex-mono',
    'ibm-plex-mono-latin-500-normal.woff',
    '500',
  );
  const ibmPlexSansReg = loadFontBuffer(
    'ibm-plex-sans',
    'ibm-plex-sans-latin-400-normal.woff',
    '400',
  );

  cachedFonts = [
    {
      name: 'Space Grotesk',
      data: spaceGroteskBold,
      weight: 700,
      style: 'normal',
    },
    {
      name: 'IBM Plex Mono',
      data: ibmPlexMonoMed,
      weight: 500,
      style: 'normal',
    },
    {
      name: 'IBM Plex Sans',
      data: ibmPlexSansReg,
      weight: 400,
      style: 'normal',
    },
  ];

  return cachedFonts;
}

function clampText(text: string, maxLength: number): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) return normalized;
  return `${normalized.slice(0, maxLength - 1).trimEnd()}…`;
}

function getTrackAccentColor(track?: TrackId): string {
  if (!track) return OG_TOKENS.accentYellow;
  const variant = TRACKS[track].accentVariant;
  if (variant === 'violet') return OG_TOKENS.accentViolet;
  if (variant === 'yellow' || variant === 'dual') return OG_TOKENS.accentYellow;
  return OG_TOKENS.textSecondary;
}

export async function renderOgPng(options: OgCardOptions): Promise<Uint8Array> {
  const titleText = clampText(options.title, 105);
  const descText = clampText(options.description, 170);
  const titleSize = titleText.length > 68 ? 44 : titleText.length > 48 ? 52 : 58;
  const trackLabel = options.track
    ? `${TRACKS[options.track].label.toUpperCase()} · ${TRACKS[options.track].subtitle.toUpperCase()}`
    : (options.eyebrow ?? 'ACADEMIC TECH LAB').toUpperCase();
  const trackAccent = getTrackAccentColor(options.track);
  const displayTags = (options.tags ?? []).slice(0, 3);

  const tree: SatoriNode = {
    type: 'div',
    props: {
      style: {
        width: '1200px',
        height: '630px',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: OG_TOKENS.bgCanvas,
        color: OG_TOKENS.textPrimary,
        fontFamily: 'IBM Plex Sans',
        position: 'relative',
      },
      children: [
        // Top dual-accent bar
        {
          type: 'div',
          props: {
            style: {
              width: '100%',
              height: '8px',
              display: 'flex',
              backgroundImage: `linear-gradient(90deg, ${OG_TOKENS.accentYellow} 0%, ${OG_TOKENS.accentViolet} 100%)`,
            },
            children: null,
          },
        },
        // Main card container
        {
          type: 'div',
          props: {
            style: {
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              padding: '48px 56px 46px 56px',
            },
            children: [
              // Top bar: Wordmark + Track & Lab ID badges
              {
                type: 'div',
                props: {
                  style: {
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    width: '100%',
                  },
                  children: [
                    {
                      type: 'div',
                      props: {
                        style: {
                          display: 'flex',
                          alignItems: 'center',
                          gap: '14px',
                        },
                        children: [
                          {
                            type: 'div',
                            props: {
                              style: {
                                width: '14px',
                                height: '14px',
                                borderRadius: '9999px',
                                backgroundImage: `linear-gradient(135deg, ${OG_TOKENS.accentYellow}, ${OG_TOKENS.accentViolet})`,
                              },
                              children: null,
                            },
                          },
                          {
                            type: 'div',
                            props: {
                              style: {
                                fontFamily: 'IBM Plex Mono',
                                fontSize: '22px',
                                fontWeight: 500,
                                color: OG_TOKENS.textPrimary,
                                letterSpacing: '-0.02em',
                              },
                              children: SITE.wordmark,
                            },
                          },
                        ],
                      },
                    },
                    {
                      type: 'div',
                      props: {
                        style: {
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                        },
                        children: [
                          ...(options.labId
                            ? [
                                {
                                  type: 'div',
                                  props: {
                                    style: {
                                      display: 'flex',
                                      alignItems: 'center',
                                      padding: '8px 16px',
                                      borderRadius: '9999px',
                                      backgroundColor: OG_TOKENS.bgRecessed,
                                      border: `1px solid ${OG_TOKENS.borderSubtle}`,
                                      fontFamily: 'IBM Plex Mono',
                                      fontSize: '17px',
                                      color: OG_TOKENS.textMuted,
                                      letterSpacing: '0.06em',
                                    },
                                    children: options.labId,
                                  },
                                },
                              ]
                            : []),
                          {
                            type: 'div',
                            props: {
                              style: {
                                display: 'flex',
                                alignItems: 'center',
                                padding: '8px 18px',
                                borderRadius: '9999px',
                                backgroundColor: OG_TOKENS.bgSurface,
                                border: `1.5px solid ${trackAccent}`,
                                fontFamily: 'IBM Plex Mono',
                                fontSize: '17px',
                                color: trackAccent,
                                letterSpacing: '0.04em',
                              },
                              children: trackLabel,
                            },
                          },
                        ],
                      },
                    },
                  ],
                },
              },

              // Middle block: Title + Description inside crisp surface
              {
                type: 'div',
                props: {
                  style: {
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '22px',
                    padding: '34px 38px',
                    borderRadius: '20px',
                    backgroundColor: OG_TOKENS.bgSurface,
                    border: `1px solid ${OG_TOKENS.borderSubtle}`,
                  },
                  children: [
                    {
                      type: 'div',
                      props: {
                        style: {
                          fontFamily: 'Space Grotesk',
                          fontSize: `${titleSize}px`,
                          fontWeight: 700,
                          lineHeight: 1.14,
                          letterSpacing: '-0.03em',
                          color: OG_TOKENS.textPrimary,
                        },
                        children: titleText,
                      },
                    },
                    {
                      type: 'div',
                      props: {
                        style: {
                          fontFamily: 'IBM Plex Sans',
                          fontSize: '24px',
                          fontWeight: 400,
                          lineHeight: 1.48,
                          color: OG_TOKENS.textSecondary,
                        },
                        children: descText,
                      },
                    },
                  ],
                },
              },

              // Bottom metadata strip
              {
                type: 'div',
                props: {
                  style: {
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    width: '100%',
                    padding: '14px 22px',
                    borderRadius: '14px',
                    backgroundColor: OG_TOKENS.bgRecessed,
                    border: `1px solid ${OG_TOKENS.borderSubtle}`,
                  },
                  children: [
                    {
                      type: 'div',
                      props: {
                        style: {
                          display: 'flex',
                          alignItems: 'center',
                          gap: '16px',
                        },
                        children: [
                          {
                            type: 'div',
                            props: {
                              style: {
                                fontFamily: 'IBM Plex Mono',
                                fontSize: '19px',
                                color: OG_TOKENS.textPrimary,
                              },
                              children: SITE.author.name,
                            },
                          },
                          ...(displayTags.length > 0
                            ? [
                                {
                                  type: 'div',
                                  props: {
                                    style: {
                                      fontFamily: 'IBM Plex Mono',
                                      fontSize: '17px',
                                      color: OG_TOKENS.textMuted,
                                    },
                                    children: displayTags.map((t) => `#${t}`).join('  '),
                                  },
                                },
                              ]
                            : []),
                        ],
                      },
                    },
                    {
                      type: 'div',
                      props: {
                        style: {
                          fontFamily: 'IBM Plex Mono',
                          fontSize: '19px',
                          color: OG_TOKENS.accentYellow,
                          letterSpacing: '0.04em',
                        },
                        children: options.dateText ?? SITE.shortWordmark,
                      },
                    },
                  ],
                },
              },
            ],
          },
        },
      ],
    },
  };

  // Cast matches satori's ReactNode parameter without needing React types
  const svg = await satori(tree as unknown as Parameters<typeof satori>[0], {
    width: 1200,
    height: 630,
    fonts: getOgFonts(),
  });

  const resvg = new Resvg(svg, {
    fitTo: {
      mode: 'width',
      value: 1200,
    },
  });

  return new Uint8Array(resvg.render().asPng());
}
