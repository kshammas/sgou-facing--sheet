export interface CourseCatalogEntry {
  code: string;
  title: string;
  semester: string;
  category: string;
  aliases?: string[];
}

export const SGOU_BA_ARABIC_COURSES: CourseCatalogEntry[] = [
  // First Semester
  {
    code: 'B21AR01DC',
    title: 'Basic Structure of Arabic - Course 01',
    semester: 'S1',
    category: 'Discipline Core',
    aliases: ['Basic Structure of Arabic 01', 'Basic Structure of Arabic Course 01'],
  },
  {
    code: 'B21HS21AN',
    title: 'History of Indian National Movement I',
    semester: 'S1',
    category: 'Ancillary Course',
    aliases: ['History of Indian National Movement-I', 'History of Indian National Movement 1'],
  },
  {
    code: 'B21EG01LC',
    title: 'Reading and Writing English',
    semester: 'S1',
    category: 'Language Core Course',
  },
  {
    code: 'B21ES01AC',
    title: 'Environmental Studies',
    semester: 'S1',
    category: 'Ability Enhancement Compulsory Course',
  },

  // Second Semester
  {
    code: 'B21AR02DC',
    title: 'Basic Structure of Arabic - Course 02',
    semester: 'S2',
    category: 'Discipline Core',
    aliases: ['Basic Structure of Arabic 02', 'Basic Structure of Arabic Course 02'],
  },
  {
    code: 'B21JL01AN',
    title: 'Introduction to Mass Communication',
    semester: 'S2',
    category: 'Ancillary Course',
  },
  {
    code: 'B21AR01LC',
    title: 'Functional Arabic',
    semester: 'S2',
    category: 'Modern Indian Languages (MIL)',
  },
  {
    code: 'B21HD01LC',
    title: 'Hindi Gadya Sahitya Aur Samrachana',
    semester: 'S2',
    category: 'Modern Indian Languages (MIL)',
    aliases: ['हिंदी गद्य साहित्य और संरचना'],
  },
  {
    code: 'B21ML01LC',
    title: 'Malayalasahithyam: Kavitha - Kadha - Upanyasam - Novel',
    semester: 'S2',
    category: 'Modern Indian Languages (MIL)',
    aliases: [
      'Malayalasahithyam: Kavita-Kadha-Upanyasam-Novel',
      'മലയാളസാഹിത്യം : കവിത - കഥ - ഉപന്യാസം - നോവൽ',
    ],
  },
  {
    code: 'B21SN01LC',
    title: 'Gadyam Natakam Cha',
    semester: 'S2',
    category: 'Modern Indian Languages (MIL)',
    aliases: ['गद्यं नाटकं च'],
  },
  {
    code: 'B21AR01AC',
    title: 'Communication in Arabic',
    semester: 'S2',
    category: 'Ability Enhancement Compulsory Course',
  },
  {
    code: 'B21EG01AC',
    title: 'English for Communication',
    semester: 'S2',
    category: 'Ability Enhancement Compulsory Course',
  },
  {
    code: 'B21HD01AC',
    title: 'Rozmara Hindi',
    semester: 'S2',
    category: 'Ability Enhancement Compulsory Course',
    aliases: ['रोज़मर्रा हिंदी'],
  },
  {
    code: 'B21ML01AC',
    title: 'Prayogikamalayalam',
    semester: 'S2',
    category: 'Ability Enhancement Compulsory Course',
    aliases: ['Prayogika Malayalam', 'പ്രായോഗികമലയാളം'],
  },
  {
    code: 'B21SN01AC',
    title: 'Vyavaharikasamskrutham',
    semester: 'S2',
    category: 'Ability Enhancement Compulsory Course',
    aliases: ['Vyavaharika Samskrutham', 'व्यावहारिकसंस्कृतम्'],
  },

  // Third Semester
  {
    code: 'B21AR03DC',
    title: 'Appreciation of Modern Arabic Poetry',
    semester: 'S3',
    category: 'Discipline Core',
  },
  {
    code: 'B21HS22AN',
    title: 'History of Indian National Movement II',
    semester: 'S3',
    category: 'Ancillary Course',
    aliases: ['History of Indian National Movement-II', 'History of Indian National Movement 2'],
  },
  {
    code: 'B21EG02LC',
    title: 'Literature and the Contemporary World',
    semester: 'S3',
    category: 'Language Core Course',
  },
  {
    code: 'B21AR01SE',
    title: 'Commercial and Business Arabic',
    semester: 'S3',
    category: 'Skill Enhancement Course',
  },
  {
    code: 'B21UC01SC',
    title: 'Humanism and Logic',
    semester: 'S3',
    category: 'Skill Enhancement Compulsory Course',
    aliases: ['Human Logic', 'Humanism & Logic'],
  },

  // Fourth Semester
  {
    code: 'B21AR04DC',
    title: 'Reading on Modern Arabic Prose',
    semester: 'S4',
    category: 'Discipline Core',
  },
  {
    code: 'B21AR01DE',
    title: 'Spoken Arabic',
    semester: 'S4',
    category: 'Discipline Specific Elective (DE)',
  },
  {
    code: 'B21AR02DE',
    title: 'Media Arabic',
    semester: 'S4',
    category: 'Discipline Specific Elective (DE)',
  },
  {
    code: 'B21JL02AN',
    title: 'News Reporting & Editing',
    semester: 'S4',
    category: 'Ancillary Course',
    aliases: ['News Reporting and Editing'],
  },
  {
    code: 'B21AR02LC',
    title: 'Literature in Arabic',
    semester: 'S4',
    category: 'Modern Indian Languages (MIL)',
  },
  {
    code: 'B21HD02LC',
    title: 'Hindi Padya Sahitya Aur Anuvad',
    semester: 'S4',
    category: 'Modern Indian Languages (MIL)',
    aliases: ['हिंदी पद्य साहित्य और अनुवाद'],
  },
  {
    code: 'B21ML02LC',
    title:
      'Malayala Sahithyamathrukakal: Aathmakadha, Jeevacharitram, Yathravivaranam, Anubhavasahithyam',
    semester: 'S4',
    category: 'Modern Indian Languages (MIL)',
    aliases: [
      'Malayala Sahithyamathrukakal',
      'മലയാള സാഹിത്യ മാതൃകകൾ : ആത്മകഥ, ജീവചരിത്രം, യാത്രാവിവരണം, അനുഭവസാഹിത്യം',
    ],
  },
  {
    code: 'B21SN02LC',
    title: 'Mahakavyam Gadyakavyam Cha',
    semester: 'S4',
    category: 'Modern Indian Languages (MIL)',
    aliases: ['महाकाव्यं गद्यकाव्यं च'],
  },

  // Fifth Semester
  {
    code: 'B21AR05DC',
    title: 'Reading on Classical and Medieval Arabic Prose',
    semester: 'S5',
    category: 'Discipline Core',
  },
  {
    code: 'B21AR03DE',
    title: 'Indian Writings in Arabic',
    semester: 'S5',
    category: 'Discipline Specific Elective (DE)',
  },
  {
    code: 'B21AR04DE',
    title: 'History of Arabic Literature',
    semester: 'S5',
    category: 'Discipline Specific Elective (DE)',
  },
  {
    code: 'B21AR05DE',
    title: 'Introduction to Arabic Literary Criticism',
    semester: 'S5',
    category: 'Discipline Specific Elective (DE)',
  },
  {
    code: 'B21AR06DE',
    title: 'Translation: Theory and Practice',
    semester: 'S5',
    category: 'Discipline Specific Elective (DE)',
  },
  {
    code: 'B21EG01GE',
    title: 'Appreciating Literature',
    semester: 'S5',
    category: 'Generic Electives - I',
  },
  {
    code: 'B21HD01GE',
    title: 'Vyavaharik Hindi',
    semester: 'S5',
    category: 'Generic Electives - I',
    aliases: ['व्यवहारिक हिंदी'],
  },
  {
    code: 'B21ML01GE',
    title: 'Aadhunika Malayalasahithyacharithram',
    semester: 'S5',
    category: 'Generic Electives - I',
    aliases: [
      'Aadhunika Malayala Sahithyacharithram',
      'ആധുനിക മലയാള സാഹിത്യ ചരിത്രം',
    ],
  },
  {
    code: 'B21SN01GE',
    title: 'Samskruthasopanam',
    semester: 'S5',
    category: 'Generic Electives - I',
    aliases: ['संस्कृतसोपानम्'],
  },
  {
    code: 'B21AR02SE',
    title: 'Application of ICT in Arabic',
    semester: 'S5',
    category: 'Skill Enhancement Courses (SE)',
  },

  // Sixth Semester
  {
    code: 'B21AR06DC',
    title: 'Reading on Classical and Medieval Arabic Poetry',
    semester: 'S6',
    category: 'Discipline Core',
  },
  {
    code: 'B21AR07DC',
    title: 'Rhetoric and Prosody',
    semester: 'S6',
    category: 'Discipline Core',
  },
  {
    code: 'B21BB01GE',
    title: 'Entrepreneurship and Startups',
    semester: 'S6',
    category: 'Generic Electives - II',
  },
  {
    code: 'B21CA01GE',
    title: 'Computer Systems and Internet Technologies',
    semester: 'S6',
    category: 'Generic Electives - II',
  },
  {
    code: 'B21CM01GE',
    title: 'Banking',
    semester: 'S6',
    category: 'Generic Electives - II',
  },
  {
    code: 'B21EC01GE',
    title: 'Economics for Everyday Life',
    semester: 'S6',
    category: 'Generic Electives - II',
  },
  {
    code: 'B21HS01GE',
    title: 'Modernization of Kerala',
    semester: 'S6',
    category: 'Generic Electives - II',
  },
  {
    code: 'B21PH01GE',
    title: 'Introduction to the Philosophy of Sreenarayanaguru',
    semester: 'S6',
    category: 'Generic Electives - II',
  },
  {
    code: 'B21SO01GE',
    title: 'Introduction to Sociology',
    semester: 'S6',
    category: 'Generic Electives - II',
  },
  {
    code: 'B21AR01DP',
    title: 'Dissertation / Project',
    semester: 'S6',
    category: 'Dissertation / Project (DP)',
    aliases: ['Dissertation', 'Project'],
  },
];

const LEGACY_CODE_MAP: Record<string, string> = {
  B21HL01SC: 'B21UC01SC',
};

function normalizeText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[&:,\-–—/().]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function findCourseByCode(code: string): CourseCatalogEntry | null {
  const rawTarget = code.trim().toUpperCase();
  if (!rawTarget) return null;
  const target = LEGACY_CODE_MAP[rawTarget] || rawTarget;
  return (
    SGOU_BA_ARABIC_COURSES.find((entry) => entry.code.toUpperCase() === target) ||
    null
  );
}

export function findCourseByTitle(title: string): CourseCatalogEntry | null {
  const norm = normalizeText(title);
  if (!norm) return null;

  for (const entry of SGOU_BA_ARABIC_COURSES) {
    if (normalizeText(entry.title) === norm) {
      return entry;
    }
    if (entry.aliases?.some((alias) => normalizeText(alias) === norm)) {
      return entry;
    }
  }
  return null;
}

export function searchCourses(query: string, limit = 10): CourseCatalogEntry[] {
  const norm = normalizeText(query);
  if (!norm) {
    return SGOU_BA_ARABIC_COURSES.slice(0, limit);
  }

  const tokens = norm.split(' ').filter(Boolean);

  const scored: { entry: CourseCatalogEntry; score: number }[] = [];

  for (const entry of SGOU_BA_ARABIC_COURSES) {
    const codeNorm = normalizeText(entry.code);
    const titleNorm = normalizeText(entry.title);
    const aliasNorms = (entry.aliases || []).map(normalizeText);
    const semNorm = normalizeText(entry.semester);
    const combined = [codeNorm, titleNorm, ...aliasNorms, semNorm].join(' ');

    if (!tokens.every((tok) => combined.includes(tok))) {
      continue;
    }

    let score = 10;
    if (codeNorm === norm || titleNorm === norm) score = 100;
    else if (codeNorm.startsWith(norm)) score = 90;
    else if (titleNorm.startsWith(norm)) score = 80;
    else if (aliasNorms.some((a) => a.startsWith(norm))) score = 70;
    else if (titleNorm.includes(norm)) score = 50;

    scored.push({ entry, score });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.entry);
}
