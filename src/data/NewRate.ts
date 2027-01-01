/**
 * 新評価（newRate）用の型とランク定義。
 * 従来評価（rate / AnimeReview.ts の Rank）とは独立した定義で、既存の表示には影響しない。
 */
export interface NewRateItem {
  tid: number;
  title: string;
  watchDate: string;
  rate: number | null;
  newRate: number | null;
  status: string;
}

export interface NewRank {
  /** アルファベットランク（未評価は '未評価'） */
  alphabet: string;
  /** 漢字評価（未評価は '未評価'） */
  kanji: string;
  /** 新評価の下限 */
  min: number;
  color: string;
}

/**
 * 新評価の帯定義（5点刻み境界）。
 * アルファベット帯と漢字評価は1対1対応。神作は100点限定の特別枠。
 */
export const newRankList: NewRank[] = [
  { alphabet: 'SS', kanji: '神作', min: 100, color: '#ffd700' },
  { alphabet: 'SS', kanji: '秀作', min: 90, color: '#b1dfbb' },
  { alphabet: 'S', kanji: '名作', min: 80, color: '#ffe8a1' },
  { alphabet: 'A+', kanji: '佳作', min: 70, color: '#9fcdff' },
  { alphabet: 'A', kanji: '快作', min: 65, color: '#f1b0b7' },
  { alphabet: 'A-', kanji: '良作', min: 60, color: '#f5c6cb' },
  { alphabet: 'B+', kanji: '健闘作', min: 55, color: '#abdde5' },
  { alphabet: 'B', kanji: '準良作', min: 50, color: '#c3e6cb' },
  { alphabet: 'B-', kanji: '凡作', min: 45, color: '#d4edda' },
  { alphabet: 'C', kanji: '微妙作', min: 30, color: '#c0c0c0' },
  { alphabet: 'D', kanji: '駄作', min: 20, color: '#a9a9a9' },
  { alphabet: 'E', kanji: '問題作', min: 1, color: '#ff7f50' },
];

export const unratedRank: NewRank = { alphabet: '未評価', kanji: '未評価', min: 0, color: '#eeeeee' };

/** 評価不能（newRate = -1）用のランク定義。帯色は無彩色系 */
export const cannotRateRank: NewRank = { alphabet: '評価不能', kanji: '評価不能', min: -1, color: '#bdbdbd' };

/** 評価不能（newRate = -1）かどうか */
export function isCannotRate(newRate: number | null | undefined): boolean {
  return newRate === -1;
}

/** 新評価からランクを求める。評価不能（-1）は cannotRateRank、未評価（0 / null）は unratedRank を返す */
export function getNewRank(newRate: number | null | undefined): NewRank {
  if (isCannotRate(newRate)) {
    return cannotRateRank;
  }
  if (newRate == null || newRate < 1) {
    return unratedRank;
  }
  for (const rank of newRankList) {
    if (newRate >= rank.min) {
      return rank;
    }
  }
  return unratedRank;
}

/**
 * フィルタ用の帯定義（アルファベットと漢字評価は1対1対応なので、フィルタはこの1系統に統合する）。
 * SS帯は90〜100点で、100点の「神作」も SS：秀作 として扱う
 * （神作は隠しパラメータ扱いで、単独のフィルタチップは作らない。一覧の行表示では従来通り「神作」と表示する）。
 */
export interface NewRankBand {
  alphabet: string;
  kanji: string;
  /** 帯の下限（この値以上が対象） */
  min: number;
}

export const bandFilters: NewRankBand[] = [
  { alphabet: 'SS', kanji: '秀作', min: 90 },
  { alphabet: 'S', kanji: '名作', min: 80 },
  { alphabet: 'A+', kanji: '佳作', min: 70 },
  { alphabet: 'A', kanji: '快作', min: 65 },
  { alphabet: 'A-', kanji: '良作', min: 60 },
  { alphabet: 'B+', kanji: '健闘作', min: 55 },
  { alphabet: 'B', kanji: '準良作', min: 50 },
  { alphabet: 'B-', kanji: '凡作', min: 45 },
  { alphabet: 'C', kanji: '微妙作', min: 30 },
  { alphabet: 'D', kanji: '駄作', min: 20 },
  { alphabet: 'E', kanji: '問題作', min: 1 },
];

/**
 * 新評価が属する帯のアルファベットを返す（フィルタ照合用）。
 * 100点（神作）も 'SS' を返す。未評価・評価不能は null。
 */
export function getBandAlphabet(newRate: number | null | undefined): string | null {
  if (newRate == null || newRate < 1) {
    return null;
  }
  for (const band of bandFilters) {
    if (newRate >= band.min) {
      return band.alphabet;
    }
  }
  return null;
}
