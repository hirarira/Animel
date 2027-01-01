import axios, { AxiosInstance } from 'axios';
import { NewRateItem } from './NewRate';

/** 認証エラー（401）を判別するためのエラー */
export class UnauthorizedError extends Error {
  constructor() {
    super('unauthorized');
    this.name = 'UnauthorizedError';
  }
}

function isUnauthorized(e: unknown): boolean {
  return axios.isAxiosError(e) && e.response?.status === 401;
}

/**
 * 新評価（newRate）用 API。
 * 読み取りは公開、書き込み（setNewRate）はセッショントークン（Bearer）が必須。
 */
export class GetNewRateList {
  host: string;
  instance: AxiosInstance;
  constructor() {
    this.host = 'https://pollux.hirarira.net/';
    this.instance = axios.create({
      baseURL: this.host,
      responseType: 'json'
    });
  }

  /**
   * 新評価（newRate）の一覧を全件取得する
   * SMA の読み取り専用エンドポイント GET /getNewRateList を使う
   */
  async getAll(): Promise<NewRateItem[]> {
    const path = `/showMinogashiAnime/api/getNewRateList`;
    const response = await this.instance.get(path);
    if (response.status !== 200) {
      throw new Error('Response Status is ' + response.status);
    }
    return response.data.body;
  }

  /**
   * 新評価（newRate）を1件更新する（要 Bearer 認証）。
   * サーバー側で更新されるのは animeReview.newRate カラムだけ。
   * newRate は -1（評価不能）/ 0（未評価）/ 1〜100 の整数。
   */
  async setNewRate(token: string, tid: number, newRate: number): Promise<void> {
    const path = `/showMinogashiAnime/api/setNewRate`;
    try {
      const response = await this.instance.post(path, { tid, newRate }, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.data.status !== 'ok') {
        throw new Error('setNewRate failed: ' + JSON.stringify(response.data));
      }
    } catch (e) {
      if (isUnauthorized(e)) throw new UnauthorizedError();
      throw e;
    }
  }
}
