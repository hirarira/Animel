/**
 * 新評価（newRate）用の型定義。
 * 従来評価（rate / AnimeReview.ts の Rank）とは独立した定義で、既存の表示には影響しない。
 *
 * 新評価ページ（pages/NewRateList）は現行の評価ページ（pages/WatchAnimeList）の
 * 実装をベースに、ランク定義と得点の参照先だけを新評価へ差し替えたもの。
 * そのため表示用データの形は AnimeReview に揃え、主スコアを newRate に置いている。
 */

/** GET /getNewRateList が返す1件分（SMA 側の生データ） */
export interface NewRateItem {
  tid: number;
  title: string;
  watchDate: string;
  /** 旧評価（参考表示用） */
  rate: number | null;
  /** 新評価。-1=評価不能 / 0=未評価 / 1〜100 / null=未評価扱い */
  newRate: number | null;
  status: string;
  comment: string | null;
  publicURL: string | null;
  /** サムネイル画像のURL（未設定のアニメでは null） */
  thumbnail?: string | null;
}

/** 新基準のランク（AnimeReview.ts の Rank と同じ形） */
export interface NewRank {
  id: number;
  /** このランクの下限（newRate がこの値以上でこのランク） */
  rank: number;
  /** 漢字評価 */
  name: string;
  /** アルファベットランク */
  alphabet: string;
  color: string;
}

/** 新評価ページの表示用データ（AnimeReview と同形で、主スコアが newRate） */
export interface NewRateReview {
  tid: number;
  title: string;
  watchDate: string;
  /** 旧評価（参考表示用。そのままの値） */
  rate: number | null;
  /** 新評価（主スコア。null は未評価として 0 に正規化済み） */
  newRate: number;
  comment: string;
  publicURL?: string | null;
  rank: NewRank;
  /** 偏差値（newRate から算出） */
  deviation?: number;
  /** サムネイル画像のURL（未設定のアニメでは存在しない） */
  thumbnail?: string;
}
