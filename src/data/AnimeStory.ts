/** searchShoboiTitles の候補（しょぼいカレンダーのタイトル検索結果） */
export interface ShoboiTitleCandidate {
  tid: number;
  title: string;
  titleYomi: string;
  /** 放送開始年（文字列。例 "2026"） */
  firstYear: string;
  /** 放送開始月（文字列。例 "10"） */
  firstMonth: string;
  /** 放送終了年（未定なら空文字） */
  firstEndYear: string;
  /** 放送終了月（未定なら空文字） */
  firstEndMonth: string;
  /** 開始チャンネル */
  firstCh: string;
  /** 公式サイトURL（無ければ空文字） */
  url: string;
  /** DB に概要が登録済みかどうか */
  registered: boolean;
}

/** getAnimeStoryList の about（アニメ概要） */
export interface AnimeAbout {
  tid: number;
  title: string;
  chName: string;
  url: string;
  hashTag: string;
  characterURL: string;
  publicURL: string;
  /** Muse 要約ページの URL（未登録なら null） */
  summaryUrl?: string | null;
  /** 原リストページの URL（未登録なら null） */
  sourceUrl?: string | null;
  /** サムネイルのファイル名（未登録なら null。配信URLはレビュー結合形の thumbnail を使う） */
  thumbnail?: string | null;
}

/** getAnimeStoryList の story（各話情報） */
export interface AnimeStory {
  id: number;
  tid: number;
  count: number;
  /** サブタイトル（未登録なら空文字や null） */
  subTitle: string | null;
  /** 放送開始（Unix 秒） */
  stTime: number;
  /** 放送終了（Unix 秒） */
  edTime: number;
  lastUpdate: number;
  /** 0: 見逃し（未視聴）, 1: 視聴済み */
  minogashi: number;
  comment: string | null;
}

export interface AnimeStoryList {
  about: AnimeAbout;
  story: AnimeStory[];
}
