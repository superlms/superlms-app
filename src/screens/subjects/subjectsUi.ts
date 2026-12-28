import constant from '../../utils/constant';

// Subject images come from the same host as the API but outside the /api/v1 prefix.
const FILE_ORIGIN = constant.API_BASE_URL.replace(/\/api\/v\d+\/?$/, '');

export const resolveFileUrl = (url?: string | null): string | undefined => {
  if (!url) return undefined;
  if (/^https?:\/\//i.test(url)) return url;
  return `${FILE_ORIGIN}/${url.replace(/^\/+/, '')}`;
};

// How much of a syllabus its teacher has marked complete. The percentage is
// rounded down, so 100 is only ever all of it.
export const syllabusDone = (chapters: { completed?: boolean }[]) => {
  const total = chapters.length;
  const done = chapters.filter(c => c.completed).length;
  return { done, total, pct: total > 0 ? Math.floor((done / total) * 100) : 0 };
};

// "1 chapter", "10 chapters".
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
