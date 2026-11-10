// Projects and the tiles in each project's grid. Kept deliberately short: a few key moments per product.
//
// App screenshots are picked up automatically:
//   src/assets/tutornote/app/   -> tiles in the Tutornote grid
//   src/assets/cansee/          -> tiles in the Cansee grid
// Drop a .png/.jpg/.webp in, and it appears (sorted by file name). Add a caption for it in CAPTIONS below
// if you want better wording than the file name. Tile numbers (TN_01, TN_02, …) are assigned in order.
import type { ImageMetadata } from 'astro';

import tnWordmark from '../assets/tutornote/wordmark.webp';
import tnPosterDemo from '../assets/tutornote/poster-demo.webp';
import tnPosterSubject from '../assets/tutornote/poster-subject.webp';
import tnPosterChecks from '../assets/tutornote/poster-checks.webp';
import tnPosterBoard from '../assets/tutornote/poster-board.webp';

type Found = Record<string, { default: ImageMetadata }>;
const tutornoteShots = import.meta.glob('../assets/tutornote/app/*.{png,jpg,jpeg,webp,avif}', { eager: true }) as Found;
const canseeShots = import.meta.glob('../assets/cansee/*.{png,jpg,jpeg,webp,avif}', { eager: true }) as Found;

/** Captions for screenshots, keyed by file name without its leading number and extension. */
const CAPTIONS: Record<string, { label: string; alt: string }> = {
  desmosome: {
    label: 'In the app: the board explains a lecture slide',
    alt: 'Tutornote open beside a biology lecture PDF. A board window draws a layered diagram titled “Desmosome connection” while a caption explains how protein filaments hold cells together.',
  },
  exocytosis: {
    label: 'In the app: a slide becomes a three-step diagram',
    alt: 'Tutornote open beside a lecture slide on exocytosis. The board shows three linked steps and a caption reads “Exocytosis is how a cell releases materials to the outside.”',
  },
};

export type LiveKind = 'eye' | 'ladder' | 'answer' | 'score';

type ImageIn = { kind: 'image'; label: string; src: ImageMetadata; alt: string };
type VideoIn = { kind: 'video'; label: string; src: string; poster: ImageMetadata; w: number; h: number; alt: string };
type PhoneIn = { kind: 'phone'; label: string; src: ImageMetadata; alt: string; stage: string };
type LiveIn = { kind: 'live'; label: string; live: LiveKind; tone: 'dark' | 'light'; ar: string; alt: string };
type NoteIn = { kind: 'note'; label: string; tone: 'dark' | 'accent' | 'light'; ar: string; text: string; source?: string; small?: string };
type TileIn = ImageIn | VideoIn | PhoneIn | LiveIn | NoteIn;
export type Tile = TileIn & { file: string };

export type Project = {
  id: string;
  name: string;
  kind: string;
  role: string;
  year: string;
  link?: { href: string; label: string };
  description: string[];
  spec: { k: string; v: string; href?: string }[];
  tiles: Tile[];
};

const EXTENSION = { image: 'PNG', phone: 'PNG', video: 'MP4', live: 'LIVE', note: 'MD' } as const;

/** Numbers the tiles in order: TN_01.PNG, TN_02.MP4, … */
const numbered = (prefix: string, tiles: TileIn[]): Tile[] =>
  tiles.map((tile, i) => ({ ...tile, file: `${prefix}_${String(i + 1).padStart(2, '0')}.${EXTENSION[tile.kind]}` }));

function screenshots(found: Found, product: string): ImageIn[] {
  return Object.keys(found)
    .sort()
    .map((path) => {
      const stem = (path.split('/').pop() ?? '').replace(/\.[^.]+$/, '').replace(/^[\d\s._-]+/, '');
      const words = stem.replace(/[-_]+/g, ' ').trim();
      const known = CAPTIONS[stem.toLowerCase()];
      return {
        kind: 'image',
        src: found[path].default,
        label: known?.label ?? `In the app: ${words}`,
        alt: known?.alt ?? `${product} screenshot: ${words}.`,
      };
    });
}

export const projects: Project[] = [
  {
    id: 'tutornote',
    name: 'Tutornote',
    kind: 'AI tutor',
    role: 'Founder',
    year: '2026',
    link: { href: 'https://tutornote.ai/', label: 'tutornote.ai' },
    description: [
      'Tutornote puts a tutor inside your notes. Drop in notes, slides, a PDF or a YouTube link and each section comes back written up, read aloud line by line, drawn out on a board, and turned into quick checks that find what did not stick.',
      'We built it for the hours in between, when you are studying alone and the urge to skim takes over. In beta on the web and on Windows.',
    ],
    spec: [
      { k: 'Role', v: 'Founder' },
      { k: 'Type', v: 'Web app, Windows app' },
      { k: 'Status', v: 'Beta, waitlist open' },
      { k: 'Live', v: 'tutornote.ai', href: 'https://tutornote.ai/' },
      { k: 'Media', v: 'App screenshots, and demos recorded from the live site' },
    ],
    tiles: numbered('TN', [
      { kind: 'image', label: 'Wordmark', src: tnWordmark, alt: 'The Tutornote wordmark in multicoloured letters on lilac graph paper with faint handwritten formulas.' },
      ...screenshots(tutornoteShots, 'Tutornote'),
      { kind: 'video', label: 'Tutorme, teaching a page of notes', src: '/media/tutornote/demo.mp4', poster: tnPosterDemo, w: 1080, h: 1220, alt: 'Screen recording: a tutor pointer walks through a handwritten page of biology notes, opening a small board that draws each idea while a caption explains it.' },
      { kind: 'video', label: 'The board, drawing as it talks', src: '/media/tutornote/board.mp4', poster: tnPosterBoard, w: 972, h: 616, alt: 'Screen recording: the board draws, in marker, how a password is hashed and stored, step by step.' },
      { kind: 'video', label: 'Click a line, get it explained', src: '/media/tutornote/subject.mp4', poster: tnPosterSubject, w: 878, h: 770, alt: 'Screen recording: a line about market equilibrium is clicked and a supply and demand chart is drawn beside it.' },
      { kind: 'note', label: 'Why it exists', tone: 'dark', ar: '1 / 1', text: 'Everyone keeps notes. Almost nobody goes back to them.', source: 'From the Tutornote manifesto' },
      { kind: 'video', label: 'Quick checks while it teaches', src: '/media/tutornote/checks.mp4', poster: tnPosterChecks, w: 878, h: 770, alt: 'Screen recording: while teaching a chemistry section on ions, the tutor asks short multiple-choice questions and marks the answers.' },
    ]),
  },
  {
    id: 'cansee',
    name: 'Cansee Analytics',
    kind: 'AI visibility',
    role: 'Founder',
    year: '2026',
    description: [
      'Cansee Analytics measures how a company shows up when people ask an AI instead of a search box: whether it gets mentioned, where it ranks against everyone else, and what to change to be seen.',
      'It treats GEO, generative engine optimisation, as something you measure rather than guess at. It is not public yet, so the tiles here are drawn in code with sample data. They are illustrations, not screenshots.',
    ],
    spec: [
      { k: 'Role', v: 'Founder' },
      { k: 'Type', v: 'Analytics platform' },
      { k: 'Status', v: 'Not public yet' },
      { k: 'Media', v: 'Drawn live in code, sample data' },
    ],
    tiles: numbered('CNS', [
      ...screenshots(canseeShots, 'Cansee Analytics'),
      { kind: 'live', label: 'It looks back. Move your cursor', live: 'eye', tone: 'dark', ar: '1 / 1', alt: 'An eye drawn in thin lines that follows the cursor and blinks.' },
      { kind: 'live', label: 'Ask, answer: were you in it?', live: 'answer', tone: 'light', ar: '4 / 5', alt: 'A question is typed, an answer appears as grey bars, and one bar is marked when the brand is mentioned.' },
      { kind: 'live', label: 'Rank, week by week', live: 'ladder', tone: 'light', ar: '4 / 5', alt: 'A ranked list in which the row marked “you” climbs past the others.' },
      { kind: 'live', label: 'One number to watch', live: 'score', tone: 'dark', ar: '1 / 1', alt: 'A large score counting upward above a rising line chart.' },
    ]),
  },
];
