import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import TopBar from '../../components/TopBar';
import BottomNav from '../../components/BottomNav';
import { Page } from '../../components/ui/page';
import { naira } from '../../lib/money';

export default function BoardmanPublicProfile() {
  const { t } = useTranslation('better');
  const { id } = useParams();
  const [boardman, setBoardman] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/boardmen/${id}/public`)
      .then((d) => setBoardman(d.boardman))
      .catch((err) => setError(err.message));
  }, [id]);

  if (error) {
    return (
      <>
        <TopBar title={t('boardmanProfile.title')} back="/better/competitions" />
        <Page>
          <div className="error-banner" role="alert">{error}</div>
        </Page>
        <BottomNav role="BETTER" />
      </>
    );
  }

  if (!boardman) return <Page role="status">{t('common:loading')}</Page>;

  const { track } = boardman;

  // FEAT-069: the trust score is the reason this page exists, so it leads
  // in the ink card; the record behind it follows as tiles.
  const tiles = [
    ['completed', track.completedCompetitions],
    ['disputed', track.disputedCompetitions],
    ['overturned', track.resultsOverturned],
    ['cancelled', track.cancelledByBoardman],
  ];

  return (
    <>
      <TopBar title={t('boardmanProfile.title')} back="/better/competitions" />
      <Page>
        <section className="mb-3 flex flex-col gap-1 rounded-3xl bg-ink p-5 text-on-ink">
          <h2 className="m-0 text-[28px] font-extrabold leading-tight">{boardman.name}</h2>
          <p className="m-0 text-sm text-on-ink-muted">{boardman.location}</p>
          {boardman.memberSince && (
            <p className="m-0 text-[13px] text-on-ink-muted">{t('boardmanProfile.memberSince', { date: new Date(boardman.memberSince).toLocaleDateString() })}</p>
          )}
          {boardman.trustScore != null ? (
            <p className="mb-0 mt-3 inline-flex w-fit items-center rounded-xl bg-lime px-3 py-1.5 font-display text-xl font-extrabold text-ink">
              {t('boardmanProfile.trust', { score: boardman.trustScore })}
            </p>
          ) : (
            <p className="mb-0 mt-3 rounded-xl bg-on-ink/10 px-3 py-2 text-[13px] leading-snug text-on-ink-muted">{t('boardmanProfile.noScoreYet')}</p>
          )}
        </section>

        <dl className="m-0 mb-3 grid grid-cols-2 gap-2.5">
          {tiles.map(([key, value]) => (
            <div key={key} className="flex flex-col-reverse gap-1 rounded-[18px] bg-surface p-4">
              <dt className="text-xs leading-snug text-muted">{t(`boardmanProfile.${key}`)}</dt>
              <dd className="m-0 font-display text-[28px] font-extrabold leading-none tabular-nums">{value}</dd>
            </div>
          ))}
          <div className="col-span-2 flex flex-col-reverse gap-1 rounded-[18px] bg-surface p-4">
            <dt className="text-xs text-muted">{t('boardmanProfile.totalStaked')}</dt>
            <dd className="m-0 font-display text-[28px] font-extrabold leading-none tabular-nums">{naira(track.totalStakedOnCompleted)}</dd>
          </div>
        </dl>

        <p className="text-[13px] leading-normal text-muted">{boardman.scoreExplained}</p>
      </Page>
      <BottomNav role="BETTER" />
    </>
  );
}
