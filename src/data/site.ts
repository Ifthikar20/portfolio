// Everything about the person lives here. Edit this file to change what the site says.
// Facts come from the public LinkedIn profile, the certificates list, and answers given on 10 Nov 2026.

export const site = {
  name: 'Ifthikar Ali',
  domain: 'ifthikarali.dev',
  url: 'https://ifthikarali.dev',
  role: 'Founder and software engineer',
  location: 'Dallas–Fort Worth, Texas',
  locationShort: 'DFW',
  timeZone: 'America/Chicago',
  linkedin: 'https://www.linkedin.com/in/ifthikar-seyed-5946363a5/',
  linkedinLabel: 'linkedin.com/in/ifthikar-seyed',
  description:
    'Ifthikar Ali is a founder and software engineer in Dallas–Fort Worth. He founded Tutornote, an AI tutor that lives inside your notes, and Cansee Analytics, which measures how companies show up in AI answers, and works as a software engineer at Bank of America.',
};

export const nav = [
  { label: 'Information', short: 'Info', href: '/information/' },
  { label: 'LinkedIn', short: 'LinkedIn', href: site.linkedin, external: true },
  { label: 'Contact', short: 'Contact', href: '/contact/' },
];

/** The small sheet beside the opening statement: title first. */
export const now = [
  { k: 'Founder', v: 'Tutornote, Cansee Analytics' },
  { k: 'Software Engineer', v: 'Bank of America Merrill Lynch' },
  { k: 'Studied', v: 'UT Dallas, ’22–’26' },
  { k: 'Certified', v: 'AWS Solutions Architect – Associate' },
  { k: 'Based', v: 'Dallas–Fort Worth, TX' },
];

/** The two or three sentences at the top of the Information page. */
export const summary =
  'Founder of Tutornote, an AI tutor that lives inside your notes, and Cansee Analytics, which measures how companies show up in AI answers. Software engineer at Bank of America Merrill Lynch. Studied at The University of Texas at Dallas.';

/** One entry on the Information page (the résumé). Leave a field out and it is simply not shown. */
export type Entry = {
  role: string;
  org?: string;
  /** Makes the organisation name a link. */
  orgHref?: string;
  when?: string;
  /** Shows a live dot beside the dates. */
  current?: boolean;
  where?: string;
  what?: string;
  href?: string;
};

// TODO(ifthikar): the Bank of America start date and a sentence about the work are not on the public profile.
// Set `when` (for example '2025 – Present') and add `what: '…'`, and they appear on the page.
// The founding year for both products is taken from the sites themselves; correct it here if it is earlier.
export const experience: Entry[] = [
  {
    role: 'Founder',
    org: 'tutornote.ai',
    orgHref: 'https://tutornote.ai/',
    when: '2026 – Present',
    current: true,
    what: 'An AI tutor that lives inside your notes. It writes them up, reads them aloud, draws each idea on a board and checks what stuck. In beta on the web and on Windows.',
    href: '/#tutornote',
  },
  {
    role: 'Founder',
    org: 'Cansee Analytics',
    when: '2026 – Present',
    current: true,
    what: 'Measures how a company shows up in AI answers: whether it is mentioned, where it ranks, and what to change to be seen. Not public yet.',
    href: '/#cansee',
  },
  {
    role: 'Software Engineer',
    org: 'Bank of America Merrill Lynch',
    when: 'Present',
    current: true,
    where: 'Dallas–Fort Worth, Texas',
  },
];

export const education: Entry[] = [
  {
    role: 'The University of Texas at Dallas',
    when: '2022 – 2026',
    where: 'Richardson, Texas',
  },
];

export const focus = [
  'Software engineering',
  'AI products',
  'Cloud architecture on AWS',
  'Generative engine optimisation',
  'Working out what to build',
];

export type Cert = {
  name: string;
  issuer: string;
  issued: string;
  expires?: string;
  id?: string;
  href: string;
  skills?: string[];
};

export const certifications: Cert[] = [
  {
    name: 'AWS Certified Solutions Architect – Associate',
    issuer: 'Amazon Web Services',
    issued: 'Jun 2026',
    expires: 'Jun 2029',
    href: 'https://www.credly.com/badges/c9649714-e2d7-4565-a8ee-e2ee5290a9a5',
    skills: ['Amazon Web Services', 'Cloud computing'],
  },
  {
    name: 'Claude Academy: AI Fluency: Framework and foundations',
    issuer: 'Anthropic',
    issued: 'Nov 2026',
    id: 'f801dea9fac6a9d2383fbec505d193ec',
    href: 'https://academy.claude.com/verify/f801dea9fac6a9d2383fbec505d193ec',
  },
  {
    name: 'Claude Academy: Claude 101',
    issuer: 'Anthropic',
    issued: 'Nov 2026',
    id: '9068792ea36ade62e22aa30c56861359',
    href: 'https://academy.claude.com/verify/9068792ea36ade62e22aa30c56861359',
  },
];

export const writing = [
  {
    title: 'My community engagement experience with Minnie’s Food Pantry',
    where: 'LinkedIn article',
    date: 'Apr 2026',
    href: site.linkedin,
  },
];
