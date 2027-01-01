import React from "react";
import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Chip, Divider, Drawer, IconButton, Stack, Typography } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { NewRateReview } from "../../data/NewRate";
import { rankList } from "../WatchAnimeList/Index";
import AnimeThumbnail from "./AnimeThumbnail";
import { resolveThumbnailUrl, ThumbnailMap } from "./thumbnail";

interface Props {
  review: NewRateReview | null;
  onClose: () => void;
  thumbnails: ThumbnailMap;
}

/** 旧評価のランク名（現行ページの rankList で判定する。参考表示用） */
const oldRankName = (rate: number): string => {
  for (let i = 0; i < rankList.length; i++) {
    if (rate >= rankList[i].rank) {
      return rankList[i].name;
    }
  }
  return rankList[rankList.length - 1].name;
};

/** 旧評価の参考表示テキスト */
const oldRateText = (rate: number | null): string => {
  if (rate == null) {
    return '―';
  }
  if (rate >= 1) {
    return `${rate}（${oldRankName(rate)}）`;
  }
  if (rate === -1) {
    return '評価不能';
  }
  return '未評価';
};

const AnimeDetailDrawer: React.FC<Props> = ((props: Props) => {
  const review = props.review;
  const shoboiURL = review ? `https://cal.syoboi.jp/tid/${review.tid}` : '';
  return (
    <Drawer anchor="right" open={review !== null} onClose={props.onClose}>
      <Box sx={{ width: { xs: '90vw', sm: 400 }, padding: '20px', textAlign: 'left' }} role="presentation">
        {review && (
          <Stack spacing={2}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start', justifyContent: 'space-between' }}>
              <Typography variant="h6" component="div" sx={{ lineHeight: 1.4 }}>
                {review.title}
              </Typography>
              <IconButton aria-label="閉じる" onClick={props.onClose} size="small">
                <CloseIcon />
              </IconButton>
            </Stack>

            <AnimeThumbnail
              src={resolveThumbnailUrl(review, props.thumbnails)}
              sx={{ width: '100%', aspectRatio: '16 / 9', borderRadius: 1 }}
            />

            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }} useFlexGap>
              <Chip
                size="small"
                label={review.rank.name}
                sx={{ backgroundColor: review.rank.color, color: '#212121' }}
              />
              <Typography variant="body1">
                評価：{review.newRate > 0 ? review.newRate : (review.newRate === -1 ? '評価不能' : '未評価')}
              </Typography>
              {review.deviation !== undefined && review.newRate > 0 && (
                <Typography variant="body2" color="text.secondary">
                  偏差値：{review.deviation}
                </Typography>
              )}
            </Stack>

            <Divider />

            <Box>
              <Typography variant="caption" color="text.secondary">視聴時期</Typography>
              <Typography variant="body2">{review.watchDate}</Typography>
            </Box>

            <Box>
              <Typography variant="caption" color="text.secondary">旧評価（参考）</Typography>
              <Typography variant="body2">{oldRateText(review.rate)}</Typography>
            </Box>

            <Box>
              <Typography variant="caption" color="text.secondary">コメント</Typography>
              <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                {review.comment ? review.comment : '（コメントなし）'}
              </Typography>
            </Box>

            <Divider />

            <Stack spacing={1}>
              {review.publicURL && (
                <Button
                  variant="outlined"
                  href={review.publicURL}
                  target="_blank"
                  rel="noreferrer"
                  endIcon={<OpenInNewIcon />}
                >
                  公式サイト
                </Button>
              )}
              <Button
                variant="outlined"
                href={shoboiURL}
                target="_blank"
                rel="noreferrer"
                endIcon={<OpenInNewIcon />}
              >
                しょぼいカレンダー
              </Button>
              <Button
                variant="contained"
                component={RouterLink}
                to={review ? `/story/${review.tid}` : '/'}
                onClick={props.onClose}
              >
                既読管理
              </Button>
            </Stack>
          </Stack>
        )}
      </Box>
    </Drawer>
  );
});

export default AnimeDetailDrawer;
