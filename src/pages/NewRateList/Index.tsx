import React, { useEffect, useMemo, useState } from "react";
import {
  Alert, Button, Chip, FormControlLabel, Paper, Skeleton, Stack, Switch,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  TextField, ToggleButton, ToggleButtonGroup, Typography
} from '@mui/material';
import Header from "../../common/Header";
import { GetNewRateList } from "../../data/getNewRateList";
import { NewRateItem, getNewRank, isCannotRate, alphabetFilters, kanjiFilters } from "../../data/NewRate";

const styles = {
  main: {
    margin: '10px',
    width: 'calc(100% - 20px)'
  },
  title: {
    fontSize: '20px'
  }
};

type SortMode = 'new' | 'old';

const PAGE_SIZE = 200;

/**
 * 新評価（newRate）専用の一覧ページ。
 * 従来の一覧（WatchAnimeList）とは独立しており、従来評価の表示には影響しない。
 */
const NewRateList: React.FC = () => {
  const [items, setItems] = useState<NewRateItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchText, setSearchText] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('new');
  const [showUnrated, setShowUnrated] = useState(false);
  const [showCannotRate, setShowCannotRate] = useState(false);
  const [cannotRateOnly, setCannotRateOnly] = useState(false);
  const [alphabetFilter, setAlphabetFilter] = useState<string | null>(null);
  const [kanjiFilter, setKanjiFilter] = useState<string | null>(null);
  const [displayLimit, setDisplayLimit] = useState(PAGE_SIZE);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const list = await new GetNewRateList().getAll();
        setItems(list);
        setError(null);
      } catch {
        setError('新評価データの取得に失敗しました。時間をおいて再試行してください。');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  useEffect(() => {
    setDisplayLimit(PAGE_SIZE);
  }, [searchText, sortMode, showUnrated, showCannotRate, cannotRateOnly, alphabetFilter, kanjiFilter]);

  const counts = useMemo(() => {
    const alphabet = new Map<string, number>();
    const kanji = new Map<string, number>();
    let cannotRate = 0;
    for (const item of items) {
      if (isCannotRate(item.newRate)) {
        cannotRate += 1;
        continue;
      }
      const rank = getNewRank(item.newRate);
      if (rank.alphabet === '未評価') {
        continue;
      }
      alphabet.set(rank.alphabet, (alphabet.get(rank.alphabet) ?? 0) + 1);
      kanji.set(rank.kanji, (kanji.get(rank.kanji) ?? 0) + 1);
    }
    return { alphabet, kanji, cannotRate };
  }, [items]);

  const filtered = useMemo(() => {
    const keyword = searchText.trim();
    const result = items.filter((item) => {
      const rank = getNewRank(item.newRate);
      const cannotRate = isCannotRate(item.newRate);
      const rated = !cannotRate && rank.alphabet !== '未評価';
      if (cannotRateOnly) {
        if (!cannotRate) {
          return false;
        }
      } else if (cannotRate) {
        if (!showCannotRate) {
          return false;
        }
      } else if (!rated && !showUnrated) {
        return false;
      }
      if (alphabetFilter && rank.alphabet !== alphabetFilter) {
        return false;
      }
      if (kanjiFilter && rank.kanji !== kanjiFilter) {
        return false;
      }
      if (keyword && !item.title.includes(keyword)) {
        return false;
      }
      return true;
    });
    result.sort((a, b) => {
      // 評価済み → 評価不能 → 未評価の順に並べ、評価不能と未評価は末尾側に置く
      const groupOf = (item: NewRateItem) => {
        if (isCannotRate(item.newRate)) {
          return 1;
        }
        return (item.newRate ?? 0) >= 1 ? 0 : 2;
      };
      const aGroup = groupOf(a);
      const bGroup = groupOf(b);
      if (aGroup !== bGroup) {
        return aGroup - bGroup;
      }
      const aKey = sortMode === 'new' ? (a.newRate ?? 0) : (a.rate ?? 0);
      const bKey = sortMode === 'new' ? (b.newRate ?? 0) : (b.rate ?? 0);
      if (aKey !== bKey) {
        return bKey - aKey;
      }
      // 同点はもう一方の評価が高い順、それでも同じなら tid 順で安定させる
      const aSub = sortMode === 'new' ? (a.rate ?? 0) : (a.newRate ?? 0);
      const bSub = sortMode === 'new' ? (b.rate ?? 0) : (b.newRate ?? 0);
      if (aSub !== bSub) {
        return bSub - aSub;
      }
      return a.tid - b.tid;
    });
    return result;
  }, [items, searchText, sortMode, showUnrated, showCannotRate, cannotRateOnly, alphabetFilter, kanjiFilter]);

  const visible = filtered.slice(0, displayLimit);

  return (
    <div>
      <Header />
      <div style={styles.main}>
        <Typography style={styles.title} sx={{ marginBottom: 1 }}>
          新評価リスト
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ marginBottom: 2 }}>
          新評価（newRate）と新ランクでの一覧です。従来評価も併記しています。このページは新評価専用で、従来の一覧表示には影響しません。
        </Typography>

        <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 4, padding: 2, marginBottom: 2 }}>
          <Stack spacing={1.5}>
            <Stack direction="row" spacing={2} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
              <TextField
                size="small"
                label="タイトル検索"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                sx={{ minWidth: 220 }}
              />
              <ToggleButtonGroup
                size="small"
                exclusive
                value={sortMode}
                onChange={(_, value: SortMode | null) => { if (value) setSortMode(value); }}
                aria-label="並び替え"
              >
                <ToggleButton value="new">新評価順</ToggleButton>
                <ToggleButton value="old">旧評価順</ToggleButton>
              </ToggleButtonGroup>
              <FormControlLabel
                control={<Switch checked={showUnrated} onChange={(e) => setShowUnrated(e.target.checked)} />}
                label="未評価も表示"
              />
              <FormControlLabel
                control={<Switch checked={showCannotRate} onChange={(e) => setShowCannotRate(e.target.checked)} />}
                label="評価不能も表示"
              />
              <Typography variant="body2" color="text.secondary">
                表示中 {filtered.length} 件 / 全 {items.length} 件
              </Typography>
            </Stack>
            <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, marginRight: 0.5 }}>ランク</Typography>
              {alphabetFilters.map((name) => (
                <Chip
                  key={name}
                  label={`${name} (${counts.alphabet.get(name) ?? 0})`}
                  size="small"
                  color={alphabetFilter === name ? 'primary' : 'default'}
                  variant={alphabetFilter === name ? 'filled' : 'outlined'}
                  onClick={() => setAlphabetFilter(alphabetFilter === name ? null : name)}
                />
              ))}
            </Stack>
            <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, marginRight: 0.5 }}>漢字評価</Typography>
              {kanjiFilters.map((name) => (
                <Chip
                  key={name}
                  label={`${name} (${counts.kanji.get(name) ?? 0})`}
                  size="small"
                  color={kanjiFilter === name ? 'primary' : 'default'}
                  variant={kanjiFilter === name ? 'filled' : 'outlined'}
                  onClick={() => setKanjiFilter(kanjiFilter === name ? null : name)}
                />
              ))}
            </Stack>
            <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, marginRight: 0.5 }}>その他</Typography>
              <Chip
                label={`評価不能 (${counts.cannotRate})`}
                size="small"
                color={cannotRateOnly ? 'primary' : 'default'}
                variant={cannotRateOnly ? 'filled' : 'outlined'}
                onClick={() => setCannotRateOnly(!cannotRateOnly)}
              />
            </Stack>
          </Stack>
        </Paper>

        {error && <Alert severity="error" sx={{ marginBottom: 2 }}>{error}</Alert>}
        {loading ? (
          <Skeleton variant="rectangular" height={400} />
        ) : (
          <>
            <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 4 }}>
              <Table size="small" stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell>タイトル</TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>視聴時期</TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>旧評価</TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>新評価</TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>ランク</TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>漢字評価</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {visible.map((item) => {
                    const rank = getNewRank(item.newRate);
                    const cannotRate = isCannotRate(item.newRate);
                    const rated = !cannotRate && rank.alphabet !== '未評価';
                    return (
                      <TableRow key={item.tid} hover>
                        <TableCell>{item.title}</TableCell>
                        <TableCell sx={{ whiteSpace: 'nowrap' }}>{item.watchDate}</TableCell>
                        <TableCell align="right">{item.rate == null ? '-' : item.rate}</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700 }}>{rated ? item.newRate : (cannotRate ? '評価不能' : '未評価')}</TableCell>
                        <TableCell>
                          {rated
                            ? <Chip label={rank.alphabet} size="small" sx={{ backgroundColor: rank.color }} />
                            : (cannotRate
                              ? <Chip label="評価不能" size="small" sx={{ backgroundColor: rank.color }} />
                              : <Chip label="未評価" size="small" variant="outlined" />)}
                        </TableCell>
                        <TableCell>{rated ? rank.kanji : (cannotRate ? '評価不能' : '未評価')}</TableCell>
                      </TableRow>
                    );
                  })}
                  {visible.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} align="center">該当するアニメがありません</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            {filtered.length > displayLimit && (
              <Stack sx={{ alignItems: 'center', marginTop: 2 }}>
                <Button variant="outlined" onClick={() => setDisplayLimit(displayLimit + PAGE_SIZE)}>
                  さらに表示（残り {filtered.length - displayLimit} 件）
                </Button>
              </Stack>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default NewRateList;
