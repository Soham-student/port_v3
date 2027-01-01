// Static copy for the hero, about and footer. Projects, experience, skills and
// messages come from the API and are managed in /admin.

export const site = {
  name: 'Soham Dengale',
  first: 'Soham',
  last: 'Dengale',
  initials: 'SD',
  github: 'https://github.com/Soham-student',
  linkedin: 'https://www.linkedin.com/in/soham16/',
  leetcode: 'https://leetcode.com/u/Soham61/',
  codeforces: 'https://codeforces.com/profile/soham4196',
};

export const nav = [
  { id: 'work', label: 'Work' },
  { id: 'stack', label: 'Stack' },
  { id: 'experience', label: 'Experience' },
  { id: 'about', label: 'About' },
];

export const hero = {
  tagline: 'More of a CREATOR  than a CONSUMER .',
  intro:
    "Someone who loves solving problems, whether they're hardware-related, software-related, or even completely non-technical (not that I'm wishing for those problems to happen!).",
  facts: [
    {
      label: 'Currently working with',
      value: 'C++ · Python',
    },
    { label: 'Focus', value: "Engineering Solution's · Problem Solving · UAV's" },
    // {
    //   label: 'Infrastructure',
    //   value: 'Sql/NoSql · Kubernetes · Docker · Supabase',
    // },
    { label: 'Based', value: 'India · working worldwide' },
  ],
};

export const work = {
  title: "Products I've designed, built and shipped.",
  //   sub: 'From backend architecture and data pipelines to AI agents, orchestration and deployment.',
};

export const stack = {
  title: 'Tools I reach for.',
  // sub: 'A cross-disciplinary stack for building, automating and deploying complete systems.',
};

export const activity = { title: 'Consistency, day by day.' };

export const experienceCopy = { title: "Where I've worked." };

export const about = {
  statement: ['Curious by nature,', 'Adaptable by Practicefind .'],
  paragraphs: [
    "I'm Soham Dengale, a Computer Science student at MIT-WPU, Pune. I enjoy understanding how things work, questioning why they work the way they do, and finding ways to make them better.",
    'I"ve never been particularly comfortable limiting myself to one area. I like exploring unfamiliar territory, connecting ideas from different fields and figuring things out along the way. For me, the interesting part isn"t just getting something to work, but understanding the process behind making it work.',
    'I"m still learning, still exploring and constantly looking for the next problem worth solving.',
  ],
};

export const contactCopy = {
  title: ['Get in', 'touch.'],
  body: 'What is the engineering problem you are solving ?',
};
