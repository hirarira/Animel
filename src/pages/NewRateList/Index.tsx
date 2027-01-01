import React, { useEffect, useMemo, useRef, useState } from "react";
import { Alert, Button, Grid, Skeleton, Stack, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import ViewListIcon from '@mui/icons-material/ViewList';
import ViewModuleIcon from '@mui/icons-material/ViewModule';
import Header from "../../common/Header";
import { GetNewRateList } from "../../data/getNewRateList";
import { NewRateItem, NewRateReview, NewRank } from "../../data/NewRate";
import AnimeGrid from "./AnimeGrid";
import AnimeCards from "./AnimeCards";
import AnimeDetailDrawer from "./AnimeDetailDrawer";
import FilterBar, { FilterMode, rankBand } from "./FilterBar";
import { loadThumbnailMap, ThumbnailMap } from "./thumbnail";
import { useLocation } from "react-router-dom";

const styles = {
  main: {
    margin: '10px',
    width: 'calc(100% - 20px)'
  },
  title: {
    fontSize: '20px'
  },
  section: {
    width: '100%'
  },
}

/**
 * 新基準のランク定義（現行ページの rankList と同じ形で、閾値と名前を新基準に差し替えたもの）。
 * 帯は5点刻み境界。神作は100点限定の特別枠。
 */
export const newRankList: NewRank[] = [
  {id: 0,  rank: 100, name:"神作",     alphabet: 'SS', color: '#ffd700'},
  {id: 1,  rank: 90,  name:"秀作",     alphabet: 'SS', color: '#b1dfbb'},
  {id: 2,  rank: 80,  name:"名作",     alphabet: 'S',  color: '#ffe8a1'},
  {id: 3,  rank: 70,  name:"佳作",     alphabet: 'A+', color: '#9fcdff'},
  {id: 4,  rank: 65,  name:"快作",     alphabet: 'A',  color: '#f1b0b7'},
  {id: 5,  rank: 60,  name:"良作",     alphabet: 'A-', color: '#f5c6cb'},
  {id: 6,  rank: 55,  name:"健闘作",   alphabet: 'B+', color: '#abdde5'},
  {id: 7,  rank: 50,  name:"準良作",   alphabet: 'B',  color: '#c3e6cb'},
  {id: 8,  rank: 45,  name:"凡作",     alphabet: 'B-', color: '#d4edda'},
  {id: 9,  rank: 30,  name:"微妙作",   alphabet: 'C',  color: '#c0c0c0'},
  {id: 10, rank: 20,  name:"駄作",     alphabet: 'D',  color: '#a9a9a9'},
  {id: 11, rank: 1,   name:"問題作",   alphabet: 'E',  color: '#ff7f50'},
  {id: 12, rank: 0,   name:"未評価",   alphabet: '',   color: '#ffffff'},
  {id: 13, rank: -1,  name:"評価不能", alphabet: '',   color: '#bbbbbb'},
];

/** URLパラメータの季節表記（英語・日本語）→ 内部の季節表記 */
const SEASON_PARAM_TO_VALUE: Record<string, string> = {
  winter: '冬', spring: '春', summer: '夏', autumn: '秋', fall: '秋',
  '冬': '冬', '春': '春', '夏': '夏', '秋': '秋',
};
/** 内部の季節表記 → URLパラメータ表記（cool=autumn など） */
const SEASON_VALUE_TO_PARAM: Record<string, string> = {
  '冬': 'winter', '春': 'spring', '夏': 'summer', '秋': 'autumn',
};

/** watchDate（"2026年秋" など）から年を取り出す。取れなければ null */
const yearOf = (watchDate: string | null | undefined): number | null => {
  const m = (watchDate ?? '').match(/(\d{4})年/);
  return m ? Number(m[1]) : null;
};

/** 季節パラメータを解釈する。未指定なら null、通年なら ''、解釈できない値も null */
function seasonFromParam(raw: string | null): string | null {
  if (raw === null) return null;
  const key = raw.trim().toLowerCase();
  if (key === '' || key === 'all') return '';
  return SEASON_PARAM_TO_VALUE[key] ?? null;
}

/**
 * 新評価（newRate）版の視聴アニメリスト。
 * 現行の評価ページ（WatchAnimeList）の実装をベースに、ランク定義と
 * 得点の参照先（rate → newRate）だけを差し替えたもの。
 * データは /getNewRateList で全件取得し、絞り込みはクライアント側で行う
 * （現行ページはモードごとにサーバーへ問い合わせる点だけが内部実装の違い）。
 */
const NewRateList: React.FC = (()=>{
  const location = useLocation();
  // デフォルト表示年は、データ取得後に「データが存在する最新の年」へ差し替える
  // （今年のデータがまだ無い間は空表示になるため。フォールバックは現在の年）
  const defaultYear = String(new Date().getFullYear());
  // 共有用URLパラメータ（例: ?year=2026&cool=autumn&type=card）
  // cool が本命で、month / season も別名として受け付ける
  const urlParams = new URLSearchParams(location.search);
  const paramYearRaw = urlParams.get('year');
  const paramYear = paramYearRaw && /^\d{4}$/.test(paramYearRaw) ? paramYearRaw : null;
  const paramSeason = seasonFromParam(urlParams.get('cool') ?? urlParams.get('month') ?? urlParams.get('season'));
  const paramType = (urlParams.get('type') ?? urlParams.get('view') ?? '').toLowerCase();
  const hasPeriodParam = paramYear !== null || paramSeason !== null;
  const [watchYear, setWatchYear] = useState<string>(paramYear ?? defaultYear);
  const [watchSeason, setWatchSeason] = useState<string>(paramSeason ?? '');
  // 評価モードの初期範囲は新基準の「名作以上」（現行ページの初期表示＝名作だけ、に対応）
  const [highRate, setHighRate] = useState<number>(100);
  const [lowRate, setLowRate] = useState<number>(80);
  // 期間モード専用の評価フィルター（[low, high]）。初期値は全範囲＝絞り込みなしで、
  // 期間モードの従来表示（その期間の全件）を変えない。評価モードの範囲とは独立に保つ
  const [periodRateRange, setPeriodRateRange] = useState<[number, number]>([0, 100]);
  const [animeReviewList, setAnimeReviewList] = useState<NewRateReview[]>([]);
  const [loading, switchLoading] = useState(false);
  // 全件取得中か
  const [getAllFlag, setGetAllFlag] = useState<boolean>(false);
  // 絞り込みモード（期間 / 評価 / 全件）。URLに年・季節があれば期間モードで開く
  const [mode, setMode] = useState<FilterMode>(hasPeriodParam ? 'period' : 'rate');
  // タイトル検索（取得済みデータへの絞り込み）
  const [searchText, setSearchText] = useState<string>('');
  // 一覧の表示形式（グリッド / カード）。URLの type=card / type=list で初期値を指定できる
  const [view, setView] = useState<'grid' | 'cards'>(paramType === 'card' || paramType === 'cards' ? 'cards' : 'grid');
  // 詳細ドロワーで表示中のアニメ
  const [selected, setSelected] = useState<NewRateReview | null>(null);
  // 取得エラー
  const [error, setError] = useState<string | null>(null);
  // サムネイル対応表（外部JSONから読み込み）
  const [thumbnails, setThumbnails] = useState<ThumbnailMap>(new Map());
  // 取得した全件（ランク帯チップの件数表示用）
  const [allItems, setAllItems] = useState<NewRateItem[]>([]);
  const getNewRateList = new GetNewRateList();
  // /getNewRateList で取得した全件（絞り込み前の生データ）
  const rawItemsRef = useRef<NewRateItem[]>([]);
  const loadedRef = useRef<boolean>(false);

  const setRank = (rank: number) => {
    for(let i=0; i<newRankList.length; i++){
      if(rank >= newRankList[i].rank){
        return newRankList[i];
      }
    }
    return newRankList.slice(-1)[0];
  }

  const formatReviewData = (itemList: NewRateItem[]): NewRateReview[] => {
    // 評価を定める（主スコアは newRate。null は未評価として 0 に寄せる）
    let reviewList: NewRateReview[] = itemList.map((item: NewRateItem)=>{
      const setRate = item.newRate ?? 0;
      return {
        tid: item.tid,
        title: item.title,
        watchDate: item.watchDate,
        rate: item.rate,
        newRate: setRate,
        comment: item.comment ?? '',
        publicURL: item.publicURL ?? undefined,
        thumbnail: item.thumbnail ?? undefined,
        rank: setRank(setRate)
      }
    })
    // 評価順に並び替える（評価不能 -1 と未評価 0 は末尾側に沈む）
    reviewList = reviewList.sort((a: NewRateReview, b: NewRateReview)=>{
      if(a.newRate > b.newRate) {
        return -1;
      }
      if(a.newRate < b.newRate) {
        return 1;
      }
      return 0;
    })
    // 標準偏差を求める
    // 1点以上のアニメの数を求める
    const targetAnimeList = reviewList.filter((x)=>{ return x.newRate > 0 });
    const targetAnimeNum = targetAnimeList.length;
    // 平均点を求める
    const average = targetAnimeList.reduce((a, x) => { return a + x.newRate }, 0)/targetAnimeNum;
    // 偏差を求める
    const deviationList = targetAnimeList.map((x)=>{ return Math.pow(x.newRate - average, 2) });
    // 標準偏差
    const standardDeviation = Math.sqrt( deviationList.reduce((a, x) => { return a + x }, 0)/targetAnimeNum );
    // 偏差値を求める
    reviewList.map((x)=>{
      if(x.newRate > 0) {
        x.deviation = (x.newRate - average)/standardDeviation*10+50;
        x.deviation = Math.round(x.deviation*100)/100;
      }
    });
    return reviewList;
  }

  const getWatchDate = (year: string = watchYear, season: string = watchSeason) => {
    // 現行ページはサーバー側で watchDate の部分一致（LIKE）をしている。その等価処理
    const key = `${year}年${season}`;
    setAnimeReviewList(formatReviewData(rawItemsRef.current.filter((item) => (item.watchDate ?? '').includes(key))));
    setGetAllFlag(false);
  }

  const getRate = (high: number, low: number) => {
    setAnimeReviewList(formatReviewData(rawItemsRef.current.filter((item) => item.newRate != null && item.newRate >= low && item.newRate <= high)));
    setGetAllFlag(false);
  }

  const getAll = () => {
    setAnimeReviewList(formatReviewData(rawItemsRef.current));
    setGetAllFlag(true);
  }

  const getSearch = () => {
    const query = searchText.trim();
    if (query.length < 2) {
      setError('検索は2文字以上で入力してください。');
      return;
    }
    setAnimeReviewList(formatReviewData(rawItemsRef.current.filter((item) => item.title.includes(query))));
    setError(null);
    setGetAllFlag(true);
  };

  const handleModeChange = (newMode: FilterMode) => {
    setMode(newMode);
    if (newMode === 'period') {
      getWatchDate();
    } else if (newMode === 'rate') {
      getRate(highRate, lowRate);
    } else if (newMode === 'all') {
      getAll();
    }
    // 'search' は入力待ち（Enter / 検索ボタンで getSearch を実行）
  };

  const handleYearChange = (year: string) => {
    setWatchYear(year);
    getWatchDate(year, watchSeason);
  };

  const handleSeasonChange = (season: string) => {
    setWatchSeason(season);
    getWatchDate(watchYear, season);
  };

  const handleRateRangeChange = (range: [number, number]) => {
    setLowRate(range[0]);
    setHighRate(range[1]);
  };

  const handleRateRangeCommit = (range: [number, number]) => {
    getRate(range[1], range[0]);
  };

  const handleRankSelect = (range: [number, number]) => {
    setMode('rate');
    // 選択中のランク帯（現在の範囲と一致するチップ）を再クリックしたら
    // 解除して全範囲に戻す（トグル）。範囲リセットに連動してチップの
    // 選択表示（FilterBar 側で範囲一致により判定）も消える
    if (lowRate === range[0] && highRate === range[1]) {
      handleRateRangeChange([0, 100]);
      getRate(100, 0);
      return;
    }
    handleRateRangeChange(range);
    getRate(range[1], range[0]);
  };

  // 期間モードの評価フィルターは表示リスト側（displayList）で重ねるため、
  // ハンドラは state の更新だけでよい（再取得・再計算はしない）
  const handlePeriodRateRangeChange = (range: [number, number]) => {
    setPeriodRateRange(range);
  };

  const handlePeriodRateRangeCommit = (range: [number, number]) => {
    setPeriodRateRange(range);
  };

  const handlePeriodRankSelect = (range: [number, number]) => {
    // 期間モードのまま、その期間内でランク帯に絞る（評価モードへは移らない）
    // 選択中のランク帯を再クリックしたら解除して初期状態（全範囲）に戻し、
    // 期間内の全件を表示する（トグル）
    if (periodRateRange[0] === range[0] && periodRateRange[1] === range[1]) {
      setPeriodRateRange([0, 100]);
      return;
    }
    setPeriodRateRange(range);
  };

  // ランク帯ごとの件数（rank.id → 件数）。神作の件数は秀作の帯に含まれる
  const bandCounts = useMemo(() => {
    const counts: Record<number, number> = {};
    newRankList.forEach((rank, idx) => {
      if (rank.rank <= 0 || idx === 0) return;
      const [low, high] = rankBand(idx);
      counts[rank.id] = allItems.filter((item) => {
        const rate = item.newRate ?? 0;
        return rate >= low && rate <= high;
      }).length;
    });
    return counts;
  }, [allItems]);

  // 期間モード用：現在選択中の年・季節に絞ったランク帯ごとの件数
  // （評価モードの bandCounts は全件ベースのまま変えない）
  const periodBandCounts = useMemo(() => {
    const key = `${watchYear}年${watchSeason}`;
    const periodItems = allItems.filter((item) => (item.watchDate ?? '').includes(key));
    const counts: Record<number, number> = {};
    newRankList.forEach((rank, idx) => {
      if (rank.rank <= 0 || idx === 0) return;
      const [low, high] = rankBand(idx);
      counts[rank.id] = periodItems.filter((item) => {
        const rate = item.newRate ?? 0;
        return rate >= low && rate <= high;
      }).length;
    });
    return counts;
  }, [allItems, watchYear, watchSeason]);

  // 表示用リスト。期間モードでは評価フィルター、通常はタイトル検索を、
  // モードごとの絞り込み済みリストに重ねる
  // （search モードでは絞り込み済みなので、そのまま表示する）
  const displayList = useMemo(() => {
    if (mode === 'search') return animeReviewList;
    let list = animeReviewList;
    if (mode === 'period') {
      // 期間で絞った結果に対して、評価範囲でも絞る。
      // スライダーの下限 0 は「下限なし」として扱い、評価不能（-1）と
      // 未評価（0）も含める（従来の期間表示を変えないため）。
      // 下限を 1 以上に上げると、未評価・評価不能は対象から外れる
      const [low, high] = periodRateRange;
      const effectiveLow = low === 0 ? -1 : low;
      list = list.filter((review) => review.newRate >= effectiveLow && review.newRate <= high);
    }
    const keyword = searchText.trim().toLowerCase();
    if (!keyword) return list;
    return list.filter((review) => review.title.toLowerCase().includes(keyword));
  }, [animeReviewList, searchText, mode, periodRateRange]);

  const getTitile = () => {
    return (
      <>
        <div>ひらりん（<a href="https://twitter.com/hirarira617/">@hirarira617</a>）</div>
        <div>視聴したアニメリスト（新評価）</div>
      </>
    )
  }

  useEffect(() => {
    loadThumbnailMap().then(setThumbnails);
  }, []);

  // 全件を取得してから、初期モードで表示する
  const initialLoad = async () => {
    switchLoading(true);
    try {
      rawItemsRef.current = await getNewRateList.getAll();
      setAllItems(rawItemsRef.current);
      loadedRef.current = true;
      setError(null);
      // 期間モードのデフォルト年は「データが存在する最新の年」にする。
      // 今年のアニメがまだ登録されていない間は前年がデフォルトになり、
      // 登録されれば自動で今年に切り替わる。URLで年が指定されていればそちらが優先
      const dataYears = rawItemsRef.current
        .map((item) => yearOf(item.watchDate))
        .filter((y): y is number => y !== null);
      const latestYear = dataYears.length > 0 ? String(Math.max(...dataYears)) : defaultYear;
      if (!paramYear) {
        setWatchYear(latestYear);
      }
      if (hasPeriodParam) {
        // URLで年・季節が指定されていたら、その期間で開く
        getWatchDate(paramYear ?? latestYear, paramSeason ?? '');
      }
      else {
        /** 初回アクセス時に名作だけ読み込む */
        getRate(highRate, lowRate);
      }
    } catch {
      setError('アニメデータの取得に失敗しました。時間をおいて再試行してください。');
    } finally {
      switchLoading(false);
    }
  };

  useEffect(() => {
    initialLoad();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 現在の表示状態をURLに反映する（共有用にアドレスバーのURLをコピーできるように）
  const urlSyncReady = useRef(false);
  useEffect(() => {
    if (!urlSyncReady.current) {
      urlSyncReady.current = true;
      return;
    }
    const p = new URLSearchParams();
    if (mode === 'period') {
      p.set('year', watchYear);
      const cool = SEASON_VALUE_TO_PARAM[watchSeason];
      if (cool) p.set('cool', cool);
    }
    p.set('type', view === 'cards' ? 'card' : 'list');
    const qs = p.toString();
    window.history.replaceState(null, '', `${window.location.pathname}${qs ? `?${qs}` : ''}`);
  }, [mode, watchYear, watchSeason, view])

  return (
    <>
      <Header />
      <Grid container style={styles.main}>
        <Grid size={2} style={styles.title}>
        </Grid>
        <Grid size={8} style={styles.title}>
          {getTitile()}
        </Grid>
        <Grid size={2} style={styles.title}>
        </Grid>
        <Grid size={12}>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textAlign: 'center', margin: '2px 10px 0' }}>
            ランク対応表（新基準）：SS：秀作 90-100（100点は神作）／S：名作 80-89／A+：佳作 70-79／A：快作 65-69／A-：良作 60-64／B+：健闘作 55-59／B：準良作 50-54／B-：凡作 45-49／C：微妙作 30-44／D：駄作 20-29／E：問題作 0-19（このほかステータスとして評価不能・未評価があります）
          </Typography>
        </Grid>
        <Grid size={12}>
          <FilterBar
            mode={mode}
            onModeChange={handleModeChange}
            watchYear={watchYear}
            watchSeason={watchSeason}
            onYearChange={handleYearChange}
            onSeasonChange={handleSeasonChange}
            rateRange={mode === 'period' ? periodRateRange : [lowRate, highRate]}
            onRateRangeChange={mode === 'period' ? handlePeriodRateRangeChange : handleRateRangeChange}
            onRateRangeCommit={mode === 'period' ? handlePeriodRateRangeCommit : handleRateRangeCommit}
            onRankSelect={mode === 'period' ? handlePeriodRankSelect : handleRankSelect}
            bandCounts={mode === 'period' ? periodBandCounts : bandCounts}
            searchText={searchText}
            onSearchTextChange={setSearchText}
            onSearchSubmit={getSearch}
            resultCount={displayList.length}
            totalCount={animeReviewList.length}
          />
        </Grid>

        <Grid size={12}>
          <Stack direction="row" sx={{ justifyContent: 'flex-end', margin: '0 10px 8px' }}>
            <ToggleButtonGroup
              exclusive
              size="small"
              value={view}
              onChange={(_, value: 'grid' | 'cards' | null) => {
                if (value) setView(value);
              }}
              aria-label="表示形式"
            >
              <ToggleButton value="grid" aria-label="グリッド表示">
                <ViewListIcon fontSize="small" />
              </ToggleButton>
              <ToggleButton value="cards" aria-label="カード表示">
                <ViewModuleIcon fontSize="small" />
              </ToggleButton>
            </ToggleButtonGroup>
          </Stack>

          {error && (
            <Alert
              severity="error"
              sx={{ margin: '0 10px 10px', textAlign: 'left' }}
              action={
                <Button color="inherit" size="small" onClick={() => { if (!loadedRef.current) { initialLoad(); } else if (mode === 'search') { getSearch(); } else { handleModeChange(mode); } }}>
                  再試行
                </Button>
              }
            >
              {error}
            </Alert>
          )}

          {view === 'grid' && (
            <AnimeGrid
              reviewList={displayList}
              getAllFlag={getAllFlag}
              loading={loading}
              onSelect={setSelected}
              thumbnails={thumbnails}
            />
          )}
          {view === 'cards' && loading && (
            <Stack spacing={2} sx={{ margin: '0 10px' }}>
              <Skeleton variant="rounded" height={120} />
              <Skeleton variant="rounded" height={120} />
              <Skeleton variant="rounded" height={120} />
            </Stack>
          )}
          {view === 'cards' && !loading && (
            <AnimeCards reviewList={displayList} onSelect={setSelected} thumbnails={thumbnails} />
          )}
        </Grid>
      </Grid>
      <AnimeDetailDrawer review={selected} onClose={() => setSelected(null)} thumbnails={thumbnails} />
    </>
  )
});

export default NewRateList;
