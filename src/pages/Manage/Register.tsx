import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Link,
  Paper,
  Snackbar,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import Header from '../../common/Header';
import ManageNav from './ManageNav';
import { useAuth } from '../../auth/AuthContext';
import { ShoboiTitleCandidate } from '../../data/AnimeStory';
import { GetAnimeStory, UnauthorizedError } from '../../data/getAnimeStory';

/** 放送時期の表示（例: 2026年10月〜2027年3月 / 終了未定なら 2026年10月〜） */
function periodLabel(c: ShoboiTitleCandidate): string {
  if (!c.firstYear || !c.firstMonth) return '';
  const start = `${c.firstYear}年${c.firstMonth}月`;
  if (c.firstEndYear && c.firstEndMonth) {
    return `${start}〜${c.firstEndYear}年${c.firstEndMonth}月`;
  }
  return `${start}〜`;
}

/**
 * アニメ登録ページ。
 * しょぼいカレンダーでタイトル検索し、未登録のアニメを Animel に登録するための画面。
 * 検索・登録のどちらも Google サインイン（Bearer 認証）が必要。
 */
const ManageRegister: React.FC = () => {
  const navigate = useNavigate();
  const { auth, isSignedIn, expireSession } = useAuth();
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const [candidates, setCandidates] = useState<ShoboiTitleCandidate[]>([]);
  const [registeringTid, setRegisteringTid] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const api = useMemo(() => new GetAnimeStory(), []);

  const handleSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!auth) return;
    const q = query.trim();
    if (q.length < 2) {
      setToast('検索キーワードは2文字以上で入力してください。');
      return;
    }
    setSearching(true);
    try {
      const results = await api.searchShoboiTitles(auth.token, q);
      setCandidates(results);
      setSearched(true);
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        expireSession();
        setToast('認証の有効期限が切れました。再度サインインしてから操作してください。');
      } else {
        setToast('検索に失敗しました。時間をおいて再試行してください。');
      }
    } finally {
      setSearching(false);
    }
  };

  const handleRegister = async (candidate: ShoboiTitleCandidate) => {
    if (!auth) return;
    setRegisteringTid(candidate.tid);
    try {
      const result = await api.getNoRegistStories(auth.token, candidate.tid);
      if (result.status !== 'ok') {
        setToast(`登録に失敗しました：${result.comment || '不明なエラー'}`);
        return;
      }
      setToast(`「${candidate.title}」を登録しました。話数ページへ移動します。`);
      navigate(`/story/${candidate.tid}`);
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        expireSession();
        setToast('認証の有効期限が切れました。再度サインインしてから操作してください。');
      } else {
        setToast('登録に失敗しました。時間をおいて再試行してください。');
      }
    } finally {
      setRegisteringTid(null);
    }
  };

  return (
    <>
      <Header />
      <Box sx={{ margin: '10px', textAlign: 'left', maxWidth: 960, marginX: 'auto', paddingX: 1 }}>
        <ManageNav />
        <Typography variant="h5" component="h1" sx={{ fontWeight: 700, marginBottom: 0.5 }}>
          アニメ登録
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ marginBottom: 2 }}>
          しょぼいカレンダーでタイトルを検索して、Animel に未登録のアニメを登録する画面です。
          リアルタイム視聴していない作品でも、ここから登録すれば既読管理ができるようになります。
        </Typography>

        {!isSignedIn && (
          <Alert severity="info" sx={{ marginBottom: 2 }}>
            検索と登録には、右上のボタンから Google サインインが必要です。
          </Alert>
        )}

        <Box component="form" onSubmit={handleSearch} sx={{ display: 'flex', gap: 1, marginBottom: 2 }}>
          <TextField
            label="タイトルの一部で検索"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            size="small"
            fullWidth
            disabled={!isSignedIn || searching}
            placeholder="例：塩対応の佐藤"
          />
          <Button
            type="submit"
            variant="contained"
            startIcon={searching ? <CircularProgress size={16} color="inherit" /> : <SearchIcon />}
            disabled={!isSignedIn || searching}
            sx={{ whiteSpace: 'nowrap' }}
          >
            検索
          </Button>
        </Box>

        {searched && (
          <Typography variant="body2" color="text.secondary" sx={{ marginBottom: 1 }}>
            {candidates.length} 件の候補が見つかりました。
            {candidates.length >= 50 && '（上限の50件まで表示しています。キーワードを絞ってください）'}
          </Typography>
        )}

        <Stack spacing={1}>
          {candidates.map((c) => {
            const period = periodLabel(c);
            return (
              <Paper
                key={c.tid}
                elevation={0}
                sx={{
                  border: '1px solid',
                  borderColor: 'divider',
                  borderRadius: 3,
                  padding: '10px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.5,
                  flexWrap: 'wrap',
                }}
              >
                <Box sx={{ flexGrow: 1, minWidth: 220 }}>
                  <Typography variant="body1" sx={{ fontWeight: 600 }}>
                    {c.title}
                  </Typography>
                  {c.titleYomi && (
                    <Typography variant="caption" color="text.secondary">
                      {c.titleYomi}
                    </Typography>
                  )}
                  <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap', marginTop: 0.5 }}>
                    {period && <Chip label={period} size="small" variant="outlined" />}
                    {c.firstCh && <Chip label={c.firstCh} size="small" variant="outlined" />}
                    <Chip label={`TID ${c.tid}`} size="small" variant="outlined" />
                    {c.url && (
                      <Chip
                        label="公式サイト"
                        size="small"
                        variant="outlined"
                        icon={<OpenInNewIcon fontSize="small" />}
                        component={Link}
                        href={c.url}
                        target="_blank"
                        rel="noreferrer"
                        clickable
                      />
                    )}
                  </Stack>
                </Box>
                {c.registered ? (
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    <Chip label="登録済み" color="success" size="small" />
                    <Button size="small" variant="outlined" onClick={() => navigate(`/story/${c.tid}`)}>
                      話数ページへ
                    </Button>
                  </Stack>
                ) : (
                  <Button
                    size="small"
                    variant="contained"
                    disabled={registeringTid !== null}
                    onClick={() => handleRegister(c)}
                    startIcon={
                      registeringTid === c.tid ? <CircularProgress size={14} color="inherit" /> : undefined
                    }
                  >
                    {registeringTid === c.tid ? '登録中…' : '登録'}
                  </Button>
                )}
              </Paper>
            );
          })}
          {searched && candidates.length === 0 && (
            <Typography variant="body2" color="text.secondary">
              該当するアニメが見つかりませんでした。キーワードを変えて試してください。
            </Typography>
          )}
        </Stack>

        <Snackbar
          open={Boolean(toast)}
          autoHideDuration={3500}
          onClose={() => setToast(null)}
          message={toast ?? ''}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        />
      </Box>
    </>
  );
};

export default ManageRegister;
