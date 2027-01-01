import axios, { AxiosInstance } from 'axios';
import { NewRateItem } from './NewRate';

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
}
