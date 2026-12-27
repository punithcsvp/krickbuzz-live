import { createFileRoute } from '@tanstack/react-router';
import { queryOptions, useQuery, useSuspenseQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import {
  Activity, ArrowUpRight, Bell, ChevronRight, CircleHelp, Flame, Globe2,
  LayoutGrid, LogOut, MessageCircle, Radio, Send, ShieldCheck, Sparkles,
  Trophy, Users, X, Zap, Check, LockKeyhole,
} from 'lucide-react';
import { getMatch } from '../lib/match.functions';
import { supabase } from '../integrations/supabase/client';
import type { Session } from '@supabase/supabase-js';
import { buckets, nextOver, overs, runRate } from '../lib/cricket';
import type { Bucket } from '../lib/cricket';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '../components/ui/dialog';

const matchQuery = queryOptions({
  queryKey: ['match', 'demo'],
  queryFn: () => getMatch(),
  staleTime: 60000,
});
const demoMatchQuery = queryOptions({
  queryKey: ['demo-match'],
  queryFn: async () => {
    const response = await fetch('/api/matches');

    if (!response.ok) {
      throw new Error('Unable to load demo match');
    }

    const result = await response.json();

    return result.matches?.find((match: any) => match.id === 'demo') ?? null;
  },
  staleTime: 0,
  refetchInterval: 3000,
});
const liveMatchesQuery = queryOptions({
  queryKey: ['cricket', 'live'],
  queryFn: async () => {
    const response = await fetch('/api/cricket/live');

    if (!response.ok) {
      throw new Error('Unable to load live cricket matches');
    }

    return response.json();
  },
  staleTime: 30000,
  refetchInterval: 60000,
});

// Convert cricket overs notation (10.1) into legal balls (61).
function parseCricketOvers(value: unknown): number | null {
  if (value == null || value === '') return null;

  const match = String(value).trim().match(/^(\d+)(?:\.(\d))?$/);

  if (!match) return null;

  const completedOvers = Number(match[1]);
  const balls = Number(match[2] ?? 0);

  if (balls > 5) return null;

  return completedOvers * 6 + balls;
}

// Convert legal balls back into cricket overs notation.
function formatCricketOvers(legalBalls: number): string {
  return `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
}

// Normalize the status supplied by the selected match.
function getMatchStatus(match: any): string {
  if (!match) return 'Match status unavailable';

  const status = match.status;

  const value =
    match.status_text ??
    match.statusText ??
    (typeof status === 'object' && status !== null
      ? status.name ?? status.description ?? status.label
      : status);

  if (value == null || value === '') {
    return 'Match status unavailable';
  }

  const normalized = String(value).trim().toLowerCase();

  const statusLabels: Record<string, string> = {
    live: 'LIVE',
    inprogress: 'LIVE',
    in_progress: 'LIVE',
    finished: 'COMPLETED',
    complete: 'COMPLETED',
    completed: 'COMPLETED',
    ended: 'COMPLETED',
    upcoming: 'UPCOMING',
    scheduled: 'UPCOMING',
    notstarted: 'UPCOMING',
    postponed: 'POSTPONED',
    cancelled: 'CANCELLED',
    canceled: 'CANCELLED',
    abandoned: 'ABANDONED',
    delayed: 'DELAYED',
    suspended: 'SUSPENDED',
  };

  return statusLabels[normalized] ?? String(value);
}

// Format Gemini's Markdown response for readable display.
function formatAiText(text: string) {
  const formatInline = (value: string) => {
    const parts = value.split(/(\*\*.*?\*\*)/g);

    return parts.map((part, index) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={index}>
            {part.slice(2, -2)}
          </strong>
        );
      }

      return part;
    });
  };

  return text
    .replace(/^```(?:markdown|md)?\s*/i, '')
    .replace(/\s*```$/, '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      if (/^###\s/.test(line)) {
        return (
          <h4 key={index}>
            {formatInline(line.replace(/^###\s/, ''))}
          </h4>
        );
      }

      if (/^##\s/.test(line)) {
        return (
          <h3 key={index}>
            {formatInline(line.replace(/^##\s/, ''))}
          </h3>
        );
      }

      if (/^#\s/.test(line)) {
        return (
          <h3 key={index}>
            {formatInline(line.replace(/^#\s/, ''))}
          </h3>
        );
      }

      if (/^[-*]\s/.test(line)) {
        return (
          <div className="ai-answer-bullet" key={index}>
            <span className="ai-bullet-dot" />
            <p>
              {formatInline(line.replace(/^[-*]\s/, ''))}
            </p>
          </div>
        );
      }

      if (/^\d+\.\s/.test(line)) {
        return (
          <div className="ai-answer-bullet" key={index}>
            <span className="ai-bullet-number">
              {line.match(/^\d+/)?.[0]}
            </span>
            <p>
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </p>
          </div>
        );
      }

      return (
        <p key={index}>
          {formatInline(line)}
        </p>
      );
    });
}

// Normalize real provider incidents without creating artificial deliveries.
function normalizeRealIncident(event: any, index: number) {
  const overValue =
    event?.over ??
    event?.over_number ??
    event?.over_no ??
    event?.overNumber;

  const ballValue =
    event?.ball ??
    event?.ball_number ??
    event?.ball_no ??
    event?.ballNumber;

  const runsValue =
    event?.runs ??
    event?.total_runs ??
    event?.run ??
    event?.score;

  const parsedRuns = Number(runsValue ?? 0);
  const runs = Number.isFinite(parsedRuns) ? parsedRuns : 0;

  const wicket = Boolean(
    event?.wicket ??
    event?.is_wicket ??
    event?.isWicket ??
    event?.dismissal,
  );

  const legal =
    event?.legal ??
    event?.is_legal ??
    event?.isLegal ??
    !(event?.wide || event?.no_ball || event?.is_wide || event?.is_no_ball);

  const commentary =
    event?.commentary ??
    event?.description ??
    event?.text ??
    event?.detail ??
    event?.event ??
    '';

  return {
    id: String(event?.id ?? event?.event_id ?? index),
    over: overValue ?? '—',
    ball: ballValue ?? '',
    runs,
    wicket,
    legal: Boolean(legal),
    commentary: String(commentary),
    batter:
      event?.batter?.name ??
      event?.batter ??
      event?.batsman?.name ??
      event?.batsman ??
      '',
    bowler:
      event?.bowler?.name ??
      event?.bowler ??
      '',
  };
}

// Normalize an over summary supplied by the cricket data provider.
function normalizeOverData(overData: any, index: number) {
  if (!overData || typeof overData !== 'object') return null;

  const rawBalls =
    overData.balls ??
    overData.deliveries ??
    overData.events ??
    [];

  const balls = Array.isArray(rawBalls)
    ? rawBalls.map((ball: any, ballIndex: number) =>
        normalizeRealIncident(ball, ballIndex),
      )
    : [];

  const suppliedRuns =
    overData.runs ??
    overData.total_runs ??
    overData.total ??
    overData.score;

  const parsedRuns = Number(suppliedRuns);

  const runs =
    suppliedRuns != null && Number.isFinite(parsedRuns)
      ? parsedRuns
      : balls.reduce((total: number, ball: any) => total + ball.runs, 0);

  const over =
    overData.over ??
    overData.over_number ??
    overData.over_no ??
    overData.overNumber ??
    overData.number ??
    index + 1;

  const suppliedWickets =
    overData.wickets ??
    overData.total_wickets;

  const parsedWickets = Number(suppliedWickets);

  const wickets =
    suppliedWickets != null && Number.isFinite(parsedWickets)
      ? parsedWickets
      : balls.filter((ball: any) => ball.wicket).length;

  const legalBalls = balls.filter((ball: any) => ball.legal).length;

  const explicitlyCompleted =
    overData.completed ??
    overData.is_complete ??
    overData.is_completed ??
    overData.complete;

  return {
    over,
    runs,
    wickets,
    balls,
    legalBalls,
    completed:
      explicitlyCompleted === true ||
      explicitlyCompleted === 1 ||
      legalBalls >= 6,
  };
}

export const Route = createFileRoute('/')({
  validateSearch: (search: Record<string, unknown>): { tab?: string } => ({
    ...(typeof search['tab'] === 'string' ? { tab: search['tab'] } : {}),
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(matchQuery),
  head: () => ({
    meta: [
      { title: 'Krikbuzz Live — Every ball. Every emotion.' },
      {
        name: 'description',
        content: 'Your live cricket match centre. Follow every delivery, predict the next over and join the conversation.',
      },
      { property: 'og:title', content: 'Krikbuzz Live' },
      {
        property: 'og:description',
        content: 'Every ball. Every emotion. A live cricket match centre.',
      },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
  }),
  component: MatchCentre,
  errorComponent: ({ error }) => (
    <div className="error-screen">
      <Radio size={40} />
      <h1>We lost the match feed</h1>
      <p>{error instanceof Error ? error.message : 'Please try again.'}</p>
      <button onClick={() => window.location.reload()}>Reconnect</button>
    </div>
  ),
});

function MatchCentre() {
  const { data, refetch } = useSuspenseQuery(matchQuery);

  const {
    data: liveFeed,
    isLoading: liveMatchesLoading,
    error: liveMatchesError,
  } = useQuery(liveMatchesQuery);
  const { data: demoMatch } = useQuery(demoMatchQuery);

  const { tab = 'commentary' } = Route.useSearch();
  const navigate = Route.useNavigate();

  const [isAdmin, setIsAdmin] = useState(false);
  const [matchSearch, setMatchSearch] = useState('');
  const [aiEnabled, setAiEnabled] = useState(false);
  const [aiPause, setAiPause] = useState<string | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [signup, setSignup] = useState(false);
  const [notice, setNotice] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [connected, setConnected] = useState(false);
  const [paused, setPaused] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [pick, setPick] = useState<Bucket | null>(null);
  const [chosen, setChosen] = useState<{ over: number; innings: number; bucket: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [chat, setChat] = useState('');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [matchCommentary, setMatchCommentary] = useState('');
  const [generatingCommentary, setGeneratingCommentary] = useState(false);
  const [asking, setAsking] = useState(false);
  const [chatBusy, setChatBusy] = useState(false);
  const [notify, setNotify] = useState(false);
  const [selectedLiveMatch, setSelectedLiveMatch] = useState('');

  const [selectedInnings, setSelectedInnings] = useState<number | null>(null);

  const liveMatches = liveFeed?.matches ?? [];
const filteredLiveMatches = liveMatches.filter((match: any) => {
  const searchText = matchSearch.trim().toLowerCase();

  const matchesSearch =
    `${match.home ?? ''} ${match.away ?? ''} ${match.competition ?? ''}`
      .toLowerCase()
      .includes(searchText);

  if (searchText) {
    return matchesSearch;
  }

  return match.coverage_mlive === true;
});
  const selectedMatch =
    liveMatches.find((match: any) => match.url === selectedLiveMatch) ??
    liveMatches[0];

  const selectedMatchSlug = selectedMatch?.url
    ?.split('/')
    .filter(Boolean)
    .pop();

  const selectedMatchTitle = selectedMatch
    ? `${selectedMatch.home} vs ${selectedMatch.away}`
    : 'Live cricket match';

  // Use a unique database match ID for the selected SportScore match.
  const realMatchId = selectedMatchSlug
    ? `sportscore-${selectedMatchSlug}`
    : null;

  // Load the selected match's leaderboard.
  const {
    data: realLeaderboardData,
    isLoading: leaderboardLoading,
    error: leaderboardError,
    refetch: refetchRealLeaderboard,
  } = useQuery({
    queryKey: ['cricket', 'leaderboard', selectedMatchSlug],
    queryFn: async () => {
      const params = new URLSearchParams({
        slug: selectedMatchSlug!,
        title: selectedMatchTitle,
      });

      const response = await fetch(`/api/cricket/leaderboard?${params}`);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error ?? 'Unable to load leaderboard');
      }

      return Array.isArray(result)
        ? result
        : result.leaderboard ?? result.data ?? [];
    },
    enabled: Boolean(selectedMatchSlug),
    refetchInterval: 10000,
  });

  // Load fan chat for the selected real match.
  const {
    data: realChatMessages = [],
    refetch: refetchRealChat,
    isLoading: chatLoading,
  } = useQuery({
    queryKey: ['cricket', 'chat', selectedMatchSlug],
    queryFn: async () => {
      const params = new URLSearchParams({
        slug: selectedMatchSlug!,
        title: selectedMatchTitle,
      });

      const response = await fetch(`/api/cricket/chat?${params}`);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error ?? 'Unable to load fan chat');
      }

      return result.chat ?? [];
    },
    enabled: Boolean(selectedMatchSlug),
    refetchInterval: 15000,
  });

  // Fetch details for the selected real match.
  const {
    data: selectedMatchDetails,
    isLoading: matchDetailsLoading,
    error: matchDetailsError,
  } = useQuery({
    queryKey: ['cricket', 'match', selectedMatchSlug],
    queryFn: async () => {
      const response = await fetch(
        `/api/cricket/match?slug=${encodeURIComponent(selectedMatchSlug!)}`
      );

      if (!response.ok) {
        throw new Error('Unable to load match details');
      }

      return response.json();
    },
    enabled: Boolean(selectedMatchSlug),
    staleTime: 0,
    refetchInterval: 5000,
    refetchIntervalInBackground: true,
  });

  const realMatch =
    selectedMatchDetails?.match ??
    selectedMatchDetails?.data ??
    selectedMatchDetails;

  const realHome = realMatch?.home ?? selectedMatch?.home;
  const realAway = realMatch?.away ?? selectedMatch?.away;

  const realHomeScore =
    realMatch?.home_score_text ??
    realMatch?.home_score ??
    (realMatch?.cricket?.home
      ? `${realMatch.cricket.home.runs}/${realMatch.cricket.home.wickets}`
      : selectedMatch?.home_score_text ?? selectedMatch?.home_score ?? '—');

  const realAwayScore =
    realMatch?.away_score_text ??
    realMatch?.away_score ??
    (realMatch?.cricket?.away
      ? `${realMatch.cricket.away.runs}/${realMatch.cricket.away.wickets}`
      : selectedMatch?.away_score_text ?? selectedMatch?.away_score ?? '—');

  const realVenue =
    realMatch?.venue ??
    realMatch?.ground ??
    realMatch?.stadium ??
    '';

  const realCity = realMatch?.city ?? '';

  const realCompetition =
    realMatch?.competition?.name ??
    realMatch?.competition ??
    selectedMatch?.competition ??
    'Cricket match';

  // Always use the selected match's status, not the demo match status.
  const realStatus = getMatchStatus(realMatch ?? selectedMatch);

  const realInnings = Array.isArray(realMatch?.scorecard?.innings)
    ? realMatch.scorecard.innings
    : [];
    console.log('REAL INNINGS DATA:', realInnings);

  const activeInningsNumber = realInnings.length
    ? Number(
        realInnings[realInnings.length - 1]?.inning ??
        realInnings.length
      )
    : 1;

  const displayedInningsNumber =
    selectedInnings ?? activeInningsNumber;

  const displayedInnings =
    realInnings.find(
      (innings: any, index: number) =>
        Number(innings.inning ?? index + 1) === displayedInningsNumber,
    ) ?? realInnings[0];

  useEffect(() => {
    setSelectedInnings(null);
  }, [selectedMatchSlug]);

  // Determine which team is currently batting.
  const statusText = realStatus.toLowerCase();

  const battingSide = statusText.includes('away')
    ? 'away'
    : statusText.includes('home')
      ? 'home'
      : null;

  const homeInnings = realMatch?.cricket?.home;
  const awayInnings = realMatch?.cricket?.away;

  const liveInnings =
    battingSide === 'home'
      ? homeInnings
      : battingSide === 'away'
        ? awayInnings
        : homeInnings?.overs != null
          ? homeInnings
          : awayInnings?.overs != null
            ? awayInnings
            : null;

  // Use the live cricket score object, not potentially delayed scorecard totals.
  const liveRuns = Number(liveInnings?.runs ?? 0);
  const liveWickets = Number(liveInnings?.wickets ?? 0);
  const liveOversText = liveInnings?.overs;
  const liveLegalBalls = parseCricketOvers(liveOversText);

  const liveRunRate =
    liveLegalBalls != null && liveLegalBalls > 0
      ? ((liveRuns / liveLegalBalls) * 6).toFixed(2)
      : '—';

  // Determine the innings limit only when the provider or match format supports it.
  const formatText = [
    realCompetition,
    realMatch?.format,
    realMatch?.match_type,
    realMatch?.type,
  ].filter(Boolean).join(' ').toLowerCase();

  const oversLimit = Number(
    realMatch?.overs_limit ??
    realMatch?.max_overs ??
    realMatch?.cricket?.overs_limit ??
    (/\bt20\b/.test(formatText) ? 20 : 0)
  );

  const liveBallsRemaining =
    liveLegalBalls != null && oversLimit > 0
      ? Math.max(0, oversLimit * 6 - liveLegalBalls)
      : null;

  // Do not allow predictions after a match has ended or before it starts.
  const matchUnavailableForPredictions =
    /completed|finished|ended|abandoned|cancelled|canceled|upcoming|scheduled|not started|postponed/i.test(realStatus);

  // The target over is calculated from the selected real match's legal balls.
  // nextOver() returns a zero-based over number, matching the predictions table.
  const realTargetOver =
    selectedMatchSlug &&
    liveLegalBalls !== null &&
    !matchUnavailableForPredictions
      ? nextOver(liveLegalBalls)
      : null;

  // Predictions always use the active innings, not the scorecard tab selection.
  const realPredictionInnings = activeInningsNumber;

  // Real delivery events are only shown when the provider supplies them.
  const rawRealIncidents =
    realMatch?.incidents ??
    realMatch?.cricket?.incidents ??
    realMatch?.events ??
    realMatch?.ball_by_ball ??
    realMatch?.balls ??
    [];

  const realBallEvents = Array.isArray(rawRealIncidents)
    ? rawRealIncidents.map((event: any, index: number) =>
        normalizeRealIncident(event, index),
      )
    : [];

  /*
   * PREVIOUS OVER DATA
   *
   * First, look for delivery events grouped by over.
   * If individual deliveries are unavailable, use the provider's
   * over-summary data when available.
   */
  const rawOverData =
    realMatch?.overs ??
    realMatch?.over_summary ??
    realMatch?.over_scores ??
    realMatch?.over_by_over ??
    realMatch?.cricket?.overs ??
    [];

  const overDataArray = Array.isArray(rawOverData)
    ? rawOverData
    : rawOverData && typeof rawOverData === 'object'
      ? Object.entries(rawOverData).map(([key, value]) => ({
          ...(typeof value === 'object' && value !== null ? value : {}),
          over:
            (value as any)?.over ??
            (value as any)?.over_number ??
            key,
        }))
      : [];

  const realOverData = overDataArray
    .map((over: any, index: number) => normalizeOverData(over, index))
    .filter((over: any) => over !== null);

  // Group real delivery events by their over number.
  const groupedOverMap = realBallEvents.reduce(
    (groups: Record<string, any>, ball: any) => {
      const overText = String(ball.over);

      if (overText === '—') return groups;

      const overNumber = Number(overText.split('.')[0]);

      if (!Number.isFinite(overNumber)) return groups;

      const key = String(overNumber);

      if (!groups[key]) {
        groups[key] = {
          over: overNumber,
          runs: 0,
          wickets: 0,
          balls: [],
          legalBalls: 0,
          completed: false,
        };
      }

      groups[key].runs += ball.runs;
      groups[key].wickets += ball.wicket ? 1 : 0;
      groups[key].legalBalls += ball.legal ? 1 : 0;
      groups[key].balls.push(ball);

      return groups;
    },
    {},
  );

  const groupedOverData = Object.values(groupedOverMap);

  // Prefer actual delivery information because it contains individual ball results.
  const availableOverData =
    groupedOverData.length > 0
      ? groupedOverData
      : realOverData;

  // An over is considered complete when the provider confirms it,
  // six legal balls have been recorded, or it is before the current over.
  const completedOvers =
    liveLegalBalls != null
      ? Math.floor(liveLegalBalls / 6)
      : null;

  const completedOverData = availableOverData.filter((over: any) => {
    if (over.completed || over.legalBalls >= 6) {
      return true;
    }

    const overNumber = Number(over.over);

    return (
      completedOvers != null &&
      Number.isFinite(overNumber) &&
      overNumber > 0 &&
      overNumber <= completedOvers
    );
  });

  // Select the most recent completed over.
  const previousOverData =
    completedOverData.length > 0
      ? [...completedOverData].sort(
          (a: any, b: any) => Number(b.over) - Number(a.over),
        )[0]
      : null;

  const realLastSix = realBallEvents.slice(-6);

  const realCoverageAvailable =
    Boolean(selectedMatch?.coverage_mlive) ||
    realBallEvents.length > 0 ||
    realOverData.length > 0;

  const m = data.match;
  const target = nextOver(m.legal_balls);
  const lastSeq = useRef(m.seq);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
  setHydrated(true);

  const { data: listener } = supabase.auth.onAuthStateChange(
    (_event, s) => {
      setSession(s);

      if (_event === 'SIGNED_IN' && s?.user?.email_confirmed_at) {
        const params = new URLSearchParams(window.location.search);

        if (params.get('email_confirmed') === '1') {
          setNotice('EMAIL_CONFIRMED');
          window.history.replaceState({}, document.title, window.location.pathname);
        }
      }
    },
  );

  void supabase.auth.getUser().then(({ data: u }) => {
    if (u.user) {
      void supabase.auth.getSession().then(({ data: s }) => {
        setSession(s.session);

        const params = new URLSearchParams(window.location.search);

        if (
          params.get('email_confirmed') === '1' &&
          u.user?.email_confirmed_at
        ) {
          setNotice('EMAIL_CONFIRMED');
          window.history.replaceState({}, document.title, window.location.pathname);
        }
      });
    }
  });

  return () => listener.subscription.unsubscribe();
}, []);

  useEffect(() => {
    if (paused) return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    let fetching = false;

    const refresh = () => {
      if (timer || fetching) return;

      timer = setTimeout(() => {
        timer = undefined;
        fetching = true;
        void refetch().finally(() => {
          fetching = false;
        });
      }, 100);
    };

    const channel = supabase
      .channel(`match-demo-${crypto.randomUUID()}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'balls', filter: 'match_id=eq.demo' },
        refresh,
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'matches', filter: 'id=eq.demo' },
        refresh,
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'chat', filter: 'match_id=eq.demo' },
        refresh,
      )
      .subscribe((status) => {
        setConnected(status === 'SUBSCRIBED');
        if (status === 'SUBSCRIBED') refresh();
      });

    const fallback = setInterval(refresh, 3000);
    const online = () => refresh();

    window.addEventListener('online', online);

    return () => {
      if (timer) clearTimeout(timer);
      clearInterval(fallback);
      window.removeEventListener('online', online);
      void supabase.removeChannel(channel);
    };
  }, [paused, refetch]);

  useEffect(() => {
    if (m.seq > lastSeq.current) {
      if (
        notify &&
        data.balls.at(-1)?.wicket &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        new Notification('Wicket!', {
          body: data.balls.at(-1)?.commentary ?? 'A wicket has fallen.',
        });
      }

      lastSeq.current = m.seq;
    }
  }, [m.seq, data.balls, notify]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [realChatMessages.length]);

  // Load the signed-in user's prediction for the selected real match.
  useEffect(() => {
    setChosen(null);
    setPick(null);

    if (
      !session ||
      !realMatchId ||
      realTargetOver === null
    ) {
      return;
    }

    let cancelled = false;

    async function loadPrediction() {
      const { data: prediction, error } = await supabase
        .from('predictions')
        .select('over_no,innings,bucket')
        .eq('match_id', realMatchId!)
        .eq('user_id', session!.user.id)
        .eq('innings', realPredictionInnings)
        .eq('over_no', realTargetOver!)
        .maybeSingle();

      if (cancelled) return;

      if (error) {
        setNotice('Unable to check your existing prediction.');
        return;
      }

      setChosen(
        prediction
          ? {
              over: prediction.over_no,
              innings: prediction.innings,
              bucket: prediction.bucket,
            }
          : null,
      );
    }

    void loadPrediction();

    return () => {
      cancelled = true;
    };
  }, [
    session,
    realMatchId,
    realTargetOver,
    realPredictionInnings,
  ]);

  useEffect(() => {
    setIsAdmin(false);
    if (!session) return;

    void supabase.rpc('has_role', {
      _user_id: session.user.id,
      _role: 'admin',
    }).then(({ data: admin }) => {
      setIsAdmin(!!admin);

      if (admin) {
        void fetch('/api/matches/demo/commentary-settings', {
          headers: { Authorization: `Bearer ${session.access_token}` },
        })
          .then((r) => r.json())
          .then((r) => {
            setAiEnabled(!!r.enabled);
            setAiPause(r.pause_reason ?? null);
          });
      }
    });
  }, [session]);

  async function request(action: string, body: unknown) {
    const res = await fetch(`/api/matches/demo/${action}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}),
      },
      body: JSON.stringify(body),
    });

    const json = await res.json();

    if (!res.ok) throw new Error(json.error ?? 'Please try again');

    return json;
  }

  function requireFan() {
    if (!session) {
      setAuthOpen(true);
      setNotice('');
      return false;
    }

    return true;
  }

  // Submit a prediction for the selected real match and its next over.
  async function submitPrediction() {
    if (!requireFan() || !pick) return;

    if (!selectedMatchSlug || !realMatchId) {
      setNotice('Please select a live match first.');
      return;
    }

    if (realTargetOver === null) {
      setNotice('Live over information is not available yet, or this match has ended.');
      return;
    }

    setBusy(true);

    try {
      const response = await fetch('/api/cricket/predictions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session!.access_token}`,
        },
        body: JSON.stringify({
  slug: selectedMatchSlug,
  title: selectedMatchTitle,
  innings: realPredictionInnings,
  legalBalls: liveLegalBalls,
  over: realTargetOver,
  bucket: pick,
}),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error ?? 'Could not submit prediction');
      }

      setChosen({
        over: realTargetOver,
        innings: realPredictionInnings,
        bucket: pick,
      });

      setNotice('Your prediction is in. Good luck!');

      await refetchRealLeaderboard();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : 'Please try again');
    } finally {
      setBusy(false);
    }
  }

  async function sendChat(e: React.FormEvent) {
    e.preventDefault();

    if (!requireFan() || !chat.trim()) return;

    if (!selectedMatchSlug) {
      setNotice('Select a live match before sending a message.');
      return;
    }

    setChatBusy(true);

    try {
      const response = await fetch('/api/cricket/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session!.access_token}`,
        },
        body: JSON.stringify({
          slug: selectedMatchSlug,
          title: selectedMatchTitle,
          text: chat.trim(),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error ?? 'Could not send message');
      }

      setChat('');
      await refetchRealChat();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : 'Could not send message');
    } finally {
      setChatBusy(false);
    }
  }

  async function ask(q: string) {
    if (!requireFan() || !q.trim()) return;

    if (!selectedMatchSlug) {
      setAnswer('Please select a live match first.');
      return;
    }

    setQuestion(q);
    setAsking(true);
    setAnswer('');

    try {
      const response = await fetch('/api/cricket/ask', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session!.access_token}`,
        },
        body: JSON.stringify({
          slug: selectedMatchSlug,
          title: selectedMatchTitle,
          question: q.trim(),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error ?? 'Unable to answer this question');
      }

      setAnswer(result.answer);
    } catch (e) {
      setAnswer(e instanceof Error ? e.message : 'AI is unavailable');
    } finally {
      setAsking(false);
    }
  }
  useEffect(() => {
  let cancelled = false;

  async function loadCommentary() {
    console.log('[COMMENTARY CHECK]', {
  selectedMatchSlug,
  hasSession: !!session,
  hasAccessToken: !!session?.access_token,
});

if (!selectedMatchSlug || !session?.access_token) {
  setMatchCommentary('');
  return;
}

    setGeneratingCommentary(true);
    setMatchCommentary('');

    try {
      const response = await fetch('/api/cricket/commentary', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          slug: selectedMatchSlug,
          title: selectedMatchTitle,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error ?? 'Unable to load commentary');
      }

      if (!cancelled) {
        setMatchCommentary(result.commentary);
      }
    } catch (error) {
      if (!cancelled) {
        setMatchCommentary(
          error instanceof Error ? error.message : 'AI commentary unavailable',
        );
      }
    } finally {
      if (!cancelled) {
        setGeneratingCommentary(false);
      }
    }
  }

  void loadCommentary();

  return () => {
    cancelled = true;
  };
}, [selectedMatchSlug, selectedMatchTitle, session?.access_token]);

  async function auth(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setAuthBusy(true);
    setNotice('');

    const f = new FormData(e.currentTarget);

    try {
      const email = String(f.get('email'));
      const password = String(f.get('password'));

      if (signup) {
        const { data: r, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { name: String(f.get('name')) },
            emailRedirectTo: `${window.location.origin}/?email_confirmed=1`,
          },
        });

        if (error) throw error;

        if (!r.session) {
          setNotice('Check your email to confirm your account, then sign in.');
          return;
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }

      setAuthOpen(false);
      setNotice('Welcome to the fan zone!');
    } catch (e) {
      setNotice(e instanceof Error ? e.message : 'Could not sign in');
    } finally {
      setAuthBusy(false);
    }
  }

  const balls = [...data.balls].reverse();
  const current = data.inningsBalls;
  const recent = data.balls.slice(-6);

  const batterRows = [...new Set(current.map((b) => b.batter))].map((name) => ({
    name,
    runs: current
      .filter((b) => b.batter === name && b.legal)
      .reduce((a, b) => a + b.runs, 0),
    balls: current.filter((b) => b.batter === name && b.legal).length,
  }));

  const overRuns = Array.from(
    { length: Math.max(6, Math.min(20, Math.ceil(m.legal_balls / 6))) },
    (_, i) => current.filter((b) => b.over_no === i).reduce((a, b) => a + b.runs, 0),
  );

  // Check the prediction against the selected real match's next over.
  const predicted =
    realTargetOver !== null &&
    chosen?.over === realTargetOver &&
    chosen.innings === realPredictionInnings;

  const selectedLeaderboard = selectedMatch
    ? realLeaderboardData ?? []
    : data.leaderboard;
if (notice === 'EMAIL_CONFIRMED') {
  return (
    <div className="app-shell" style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px',
    }}>
      <div className="panel" style={{
        maxWidth: '480px',
        width: '100%',
        textAlign: 'center',
        padding: '40px 28px',
      }}>
        <div style={{ fontSize: '52px', marginBottom: '18px' }}>
          <span role="img" aria-label="Success">✅</span>
        </div>

        <h1>Email Confirmation Successful!</h1>

        <p style={{ margin: '16px 0 26px', lineHeight: 1.7 }}>
          Your email has been verified successfully. You can now log in to
          Krikbuzz Live using your registered credentials.
        </p>

        <button
          className="sign-in"
          onClick={() => {
            setNotice('');
            setAuthOpen(true);
          }}
        >
          Continue to Login
        </button>
      </div>
    </div>
  );
}
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="/" aria-label="Krikbuzz Live home">
          <span className="brand-mark">
            <Zap size={23} fill="currentColor" />
          </span>
          <span>
            krikbuzz<span className="brand-dot">.</span>
            <small>LIVE</small>
          </span>
        </a>

        <div className="nav-label">YOUR CRICKET, LIVE</div>

<button
  className="side-link active"
  onClick={() =>
    navigate({
      to: '.',
      search: { tab: 'commentary' },
      resetScroll: false,
    })
  }
>
  <Radio size={19} /> Match centre <span className="nav-pip" />
</button>

<button
  className="side-link"
  onClick={() =>
    navigate({
      to: '.',
      search: { tab: 'scorecard' },
      resetScroll: false,
    })
  }
>
  <LayoutGrid size={19} /> Scorecard
</button>

<button
  className="side-link"
  onClick={() =>
    document.getElementById('predictions')?.scrollIntoView({ behavior: 'smooth' })
  }
>
  <Zap size={19} /> Predictions <small>PLAY</small>
</button>

<button
  className="side-link"
  onClick={() =>
    navigate({
      to: '.',
      search: { tab: 'leaderboard' },
      resetScroll: false,
    })
  }
>
  <Trophy size={19} /> Leaderboard
</button>
        <div className="nav-label second">THE FAN ZONE</div>
        <button className="side-link" onClick={() => document.getElementById('fan-chat')?.scrollIntoView({ behavior: 'smooth' })}>
          <MessageCircle size={19} /> Fan chat
        </button>
        <button className="side-link" onClick={() => document.getElementById('ask-match')?.scrollIntoView({ behavior: 'smooth' })}>
          <Sparkles size={19} /> Ask the match <span className="ai-mini">AI</span>
        </button>

        <div className="sidebar-bottom">
          <div className="demo-mini">
            <span className="live-dot" />
            <span>
              Always a game on.
              <small>Live demo · new ball every 3s</small>
            </span>
          </div>
          <div className="side-footer">
            <Globe2 size={16} /> Made for the love of cricket
          </div>
          <button
            className="side-link"
            onClick={() => {
              setNotice('Predict the next over of the selected real match: 10 points for a correct bucket, 3 for an adjacent bucket.');
            }}
          >
            <CircleHelp size={17} /> How it works
          </button>
        </div>
      </aside>

      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumb">
            Cricket <ChevronRight size={14} /> <span>Match centre</span>
          </div>
          <div className="top-actions">
            <span
              className={`connection ${
                selectedMatch && !matchDetailsError ? 'good' : ''
              }`}
            >
              <span />
              {selectedMatch
                ? matchDetailsLoading && !realMatch
                  ? 'Loading match status…'
                  : realStatus
                : paused
                  ? 'Demo feed paused'
                  : connected
                    ? 'Demo feed connected'
                    : 'Connecting demo feed…'}
            </span>
            <button
              className="icon-button"
              aria-label="Wicket notifications"
              onClick={async () => {
                if (!('Notification' in window)) {
                  setNotice('This browser does not support notifications.');
                  return;
                }

                const permission = await Notification.requestPermission();
                setNotify(permission === 'granted');
                setNotice(
                  permission === 'granted'
                    ? 'Wicket notifications are on.'
                    : 'Notifications were not enabled.',
                );
              }}
            >
              <Bell size={18} />
              {notify && <span className="notification-dot" />}
            </button>
            {session ? (
              <button className="sign-in" onClick={() => void supabase.auth.signOut()}>
                <LogOut size={15} /> Sign out
              </button>
            ) : (
              <button
                className="sign-in"
                onClick={() => {
                  setNotice('');
                  setAuthOpen(true);
                }}
              >
                {hydrated ? 'Sign in' : 'Join the fans'} <ArrowUpRight size={15} />
              </button>
            )}
          </div>
        </header>

        <main>
          <div className="page-heading">
            <div>
              <div className="eyebrow">
                <span className="live-dot" /> THE GAME NEVER STOPS
              </div>
              <h1>
                Every ball. Every emotion<span>.</span>
              </h1>
              <p>Your front-row seat to the game you love.</p>
            </div>
            <div className="date-label">
              {selectedMatch ? realCompetition : 'DEMO MATCH'}
              <small>
                {selectedMatch
                  ? selectedMatchTitle
                  : 'India vs Australia · Simulated'}
              </small>
            </div>
          </div>
{demoMatch && (
  <button
    key="demo-simulator"
    className="real-match-item demo-simulator-item"
    onClick={() => {
      void navigate({
        to: '/match/$matchId',
        params: { matchId: 'demo' },
      });
    }}
  >
    <div className="real-match-competition">
      <strong>DEMO SIMULATOR — NOT A REAL MATCH</strong>
      <span>SIMULATED LIVE</span>
    </div>

    <div className="real-match-teams">
      <span>{demoMatch.title}</span>
      <strong>
        {demoMatch.runs}/{demoMatch.wickets}
      </strong>
    </div>

    <div className="real-match-footer">
      <span>Automatically simulated cricket match</span>
      <span>
        Overs: {Math.floor(demoMatch.legal_balls / 6)}.
        {demoMatch.legal_balls % 6}
      </span>
    </div>
  </button>
)}

<br /><br />
          {/* Real matches from SportScore API */}
          <section className="panel real-live-matches">
            <div className="panel-heading">
              <h2>
                <Radio size={17} /> Real Live Matches
              </h2>
              <div className="match-search">
  <input
    type="text"
    placeholder="Search teams or competitions..."
    value={matchSearch}
    onChange={(e) => setMatchSearch(e.target.value)}
  />
</div>
              <span className="live-text">
                <span className="live-dot" />
                {liveMatchesLoading
                  ? 'Loading matches'
                  : `${liveMatches.length} matches`}
              </span>
            </div>

            {liveMatchesError && (
              <p className="empty">Unable to load live matches. Please try again.</p>
            )}

            {!liveMatchesLoading && liveMatches.length === 0 && (
              <p className="empty">No live matches are available right now.</p>
            )}

            <div className="real-match-list">
              
              {filteredLiveMatches.map((match: any) => (
                <button
                  key={match.id ?? match.url}
                  className={`real-match-item ${
                    selectedMatch?.url === match.url ? 'selected' : ''
                  }`}
                  onClick={() => {
  const matchId =
    match.id === 'demo'
      ? 'demo'
      : match.url?.split('/').filter(Boolean).pop();

  if (matchId) {
    void navigate({
      to: '/match/$matchId',
      params: { matchId },
    });
  }
}}
                >
                  <div className="real-match-competition">
  {match.id === 'demo'
    ? match.title
    : match.competition}
  <span>
    {match.id === 'demo' ? 'LIVE · DEMO' : getMatchStatus(match)}
  </span>
</div>

{match.id === 'demo' ? (
  <>
    <div className="real-match-teams">
      <span>India</span>
      <strong>{match.runs}/{match.wickets}</strong>
    </div>
    <div className="real-match-teams">
      <span>Overs</span>
      <strong>
        {Math.floor(match.legal_balls / 6)}.{match.legal_balls % 6}
      </strong>
    </div>
    <div className="real-match-footer">
      <span>Automatic ball simulator</span>
      <span>Updates every 3 seconds</span>
    </div>
  </>
) : (
  <>
    <div className="real-match-teams">
      <span>{match.home}</span>
      <strong>{match.home_score_text || match.home_score}</strong>
    </div>
    <div className="real-match-teams">
      <span>{match.away}</span>
      <strong>{match.away_score_text || match.away_score}</strong>
    </div>
    <div className="real-match-footer">
      <span>
        {match.coverage_mlive
          ? 'Live coverage available'
          : 'Limited live coverage'}
      </span>
      <span>{getMatchStatus(match)}</span>
    </div>
  </>
)}
                </button>
              ))}
            </div>
          </section>

            {/* Real match scoreboard */}
            {selectedMatch && (
              <section className="panel real-match-details">
                <div className="panel-heading">
                  <h2>
                    <Activity size={17} /> Real Match Scoreboard
                  </h2>
                  <span className="live-text">
                    <span className="live-dot" />
                    {matchDetailsLoading ? 'Loading details' : 'SportScore feed'}
                  </span>
                </div>

                {matchDetailsError && (
                  <p className="empty">
                    Could not load detailed match information. The live match list is still available.
                  </p>
                )}

                {matchDetailsLoading && !realMatch && (
                  <p className="empty">Loading the selected match scorecard…</p>
                )}

                {realMatch && (
                  <>
                    <div className="real-score-header">
                      <div className="real-competition">
                        {realCompetition}
                      </div>

                      <div className="real-score-teams">
                        <div className="real-score-team">
                          {realMatch.home_logo && (
                            <img src={realMatch.home_logo} alt="" />
                          )}
                          <strong>{realHome}</strong>
                          <span>{realHomeScore}</span>
                          {homeInnings?.overs != null && (
                            <small>{homeInnings.overs} overs</small>
                          )}
                        </div>

                        <div className="real-score-vs">VS</div>

                        <div className="real-score-team">
                          {realMatch.away_logo && (
                            <img src={realMatch.away_logo} alt="" />
                          )}
                          <strong>{realAway}</strong>
                          <span>{realAwayScore}</span>
                          {awayInnings?.overs != null && (
                            <small>{awayInnings.overs} overs</small>
                          )}
                        </div>
                      </div>

                      <div className="real-match-status">
                        {realStatus}
                      </div>

                      {(realVenue || realCity) && (
                        <div className="real-match-venue">
                          <Globe2 size={14} />
                          {[realVenue, realCity].filter(Boolean).join(', ')}
                        </div>
                      )}
                    </div>

                    {/* Real live innings statistics */}
                    <div className="real-live-stats">
                      <div className="panel-heading">
                        <h3>Live innings statistics</h3>
                        <span className="muted">
                          {battingSide
                            ? `${battingSide === 'home' ? realHome : realAway} batting`
                            : 'Current innings'}
                        </span>
                      </div>

                      <div className="quick-stats">
                        <div>
                          <small>CURRENT SCORE</small>
                          <strong>
                            {liveInnings
                              ? `${liveRuns}/${liveWickets}`
                              : '—'}
                          </strong>
                        </div>

                        <div>
                          <small>CURRENT RUN RATE</small>
                          <strong>
                            {liveRunRate}
                            <span> RPO</span>
                          </strong>
                        </div>

                        <div>
                          <small>OVERS</small>
                          <strong>
                            {liveOversText ?? '—'}
                            <span>{oversLimit > 0 ? ` / ${oversLimit}` : ''}</span>
                          </strong>
                        </div>

                        <div>
                          <small>OVERS REMAINING</small>
                          <strong>
                            {liveBallsRemaining != null
                              ? formatCricketOvers(liveBallsRemaining)
                              : '—'}
                          </strong>
                        </div>
                      </div>

                    </div>

                    {realInnings.length > 0 && (
                      <div className="real-scorecard">
                        <div className="panel-heading">
                          <h3>Match scorecard</h3>
                          <span className="muted">
                            {realInnings.length} innings
                          </span>
                        </div>

                        <div
                          className={`real-innings-tabs ${
                            displayedInningsNumber ===
                            Number(realInnings[1]?.inning ?? 2)
                              ? 'second-active'
                              : ''
                          }`}
                          role="tablist"
                          aria-label="Select innings"
                        >
                          <span
                            className="real-innings-indicator"
                            aria-hidden="true"
                          />

                          {realInnings.map((innings: any, index: number) => {
                            const inningsNumber = Number(
                              innings.inning ?? index + 1
                            );

                            const isSelected =
                              displayedInningsNumber === inningsNumber;

                            return (
                              <button
                                key={inningsNumber}
                                type="button"
                                role="tab"
                                aria-selected={isSelected}
                                className={`real-innings-tab ${
                                  isSelected ? 'selected' : ''
                                }`}
                                onClick={() =>
                                  setSelectedInnings(inningsNumber)
                                }
                              >
                                {inningsNumber === 1
                                  ? '1st Innings'
                                  : inningsNumber === 2
                                    ? '2nd Innings'
                                    : `${inningsNumber}th Innings`}
                              </button>
                            );
                          })}
                        </div>

                        {displayedInnings && (() => {
                          const innings = displayedInnings;

                          const batting = Array.isArray(innings.batting)
                            ? innings.batting
                            : Array.isArray(innings.batsmen)
                              ? innings.batsmen
                              : [];

                          const bowling = Array.isArray(innings.bowling)
                            ? innings.bowling
                            : Array.isArray(innings.bowlers)
                              ? innings.bowlers
                              : [];

                          const inningsTeam =
                            innings.team ??
                            innings.name ??
                            innings.team_name ??
                            `Innings ${displayedInningsNumber}`;

                          return (
                            <div
                              className="real-innings"
                              key={displayedInningsNumber}
                            >
                              <div className="real-innings-heading">
                                <strong>{inningsTeam}</strong>

                                {innings.runs != null && (
                                  <span>
                                    {innings.runs}/{innings.wickets ?? 0}
                                    {innings.overs != null &&
                                      ` (${innings.overs} ov)`}
                                  </span>
                                )}
                              </div>

                              {batting.length > 0 && (
                                <>
                                  <h4>Batting</h4>
                                  <div className="real-table-scroll">
                                    <table>
                                      <thead>
                                        <tr>
                                          <th>Batter</th>
                                          <th>R</th>
                                          <th>B</th>
                                          <th>4s</th>
                                          <th>6s</th>
                                          <th>SR</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {batting.map((player: any, playerIndex: number) => (
                                          <tr
                                            key={`${
                                              player.name ??
                                              player.player ??
                                              'batter'
                                            }-${playerIndex}`}
                                          >
                                            <td>
                                              <strong>
                                                {player.name ??
                                                  player.player ??
                                                  player.batsman ??
                                                  '—'}
                                              </strong>
                                              {player.dismissal && (
                                                <small className="real-dismissal">
                                                  {player.dismissal}
                                                </small>
                                              )}
                                            </td>
                                            <td>{player.runs ?? player.score ?? 0}</td>
                                            <td>{player.balls ?? 0}</td>
                                            <td>{player.fours ?? player['4s'] ?? 0}</td>
                                            <td>{player.sixes ?? player['6s'] ?? 0}</td>
                                            <td>{player.strike_rate ?? player.sr ?? '—'}</td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                </>
                              )}

                              {bowling.length > 0 && (
                                <>
                                  <h4>Bowling</h4>
                                  <div className="real-table-scroll">
                                    <table>
                                      <thead>
                                        <tr>
                                          <th>Bowler</th>
                                          <th>O</th>
                                          <th>M</th>
                                          <th>R</th>
                                          <th>W</th>
                                          <th>Econ</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {bowling.map((player: any, playerIndex: number) => (
                                          <tr
                                            key={`${
                                              player.name ??
                                              player.player ??
                                              'bowler'
                                            }-${playerIndex}`}
                                          >
                                            <td>
                                              {player.name ?? player.player ?? '—'}
                                            </td>
                                            <td>{player.overs ?? player.o ?? '—'}</td>
                                            <td>{player.maidens ?? player.m ?? 0}</td>
                                            <td>{player.runs ?? player.r ?? 0}</td>
                                            <td>{player.wickets ?? player.w ?? 0}</td>
                                            <td>{player.economy ?? player.eco ?? '—'}</td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                </>
                              )}

                              {batting.length === 0 && bowling.length === 0 && (
                                <p className="empty">
                                  Detailed player scorecard is not available for this innings.
                                </p>
                              )}
                            </div>
                          );
                        })()}
                      </div>
                    )}

                    {realInnings.length === 0 && (
                      <p className="empty">
                        The provider has not supplied a detailed innings scorecard for this match.
                      </p>
                    )}

                    <div className="real-data-note">
                      <ShieldCheck size={13} />
                      Real match information supplied by SportScore. Refreshes automatically.
                    </div>
                  </>
                )}
              </section>
            )}

            {isAdmin && (
              <section className="panel admin-controls">
                <div>
                  <ShieldCheck size={16} />
                  <strong>Admin match controls</strong>
                  <span>
                    {aiPause
                      ? `AI paused: ${aiPause}`
                      : aiEnabled
                        ? 'AI commentary enabled · External worker required'
                        : 'AI commentary off · Verified feed active'}
                  </span>
                </div>
                <button
                  onClick={async () => {
                    try {
                      await request('simulate', {});
                      await refetch();
                    } catch (e) {
                      setNotice(e instanceof Error ? e.message : 'Please try again');
                    }
                  }}
                >
                  Simulate delivery
                </button>
                <button
                  onClick={async () => {
                    try {
                      await request('commentary-settings', { enabled: !aiEnabled });
                      setAiEnabled(!aiEnabled);
                      setAiPause(null);
                    } catch (e) {
                      setNotice(e instanceof Error ? e.message : 'Please try again');
                    }
                  }}
                >
                  {aiEnabled ? 'Disable AI commentary' : 'Enable AI commentary'}
                </button>
                {aiEnabled && (
                  <button
                    onClick={async () => {
                      try {
                        const result = await request('commentary', {});
                        setNotice(
                          result.processed
                            ? 'One commentary line generated.'
                            : 'No queued work or worker is busy.',
                        );
                        await refetch();
                      } catch (e) {
                        setNotice(e instanceof Error ? e.message : 'Commentary paused');
                      }
                    }}
                  >
                    Process one commentary
                  </button>
                )}
              </section>
            )}

            <div className="dashboard-grid">
              <div className="match-column">
                {/* Real-match statistics are separate from the demo match. */}
                <div className="quick-stats">
                  {selectedMatch ? (
                    <>
                      <div>
                        <small>REAL MATCH RUN RATE</small>
                        <strong>
                          {liveRunRate}
                          <span> RPO</span>
                        </strong>
                      </div>
                      <div>
                        <small>LAST 6 REAL BALLS</small>
                        {realLastSix.length > 0 ? (
                          <div className="ball-chips">
                            {realLastSix.map((b: any) => (
                              <span
                                key={b.id}
                                className={`ball-chip ${
                                  b.wicket ? 'wicket' : b.runs >= 4 ? 'boundary' : ''
                                }`}
                                title={`${b.over !== '—' ? b.over : 'Delivery'}${
                                  b.ball ? `.${b.ball}` : ''
                                } · ${b.commentary || 'Provider delivery event'}`}
                              >
                                {b.wicket ? 'W' : !b.legal ? 'EX' : b.runs}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <strong className="stats-unavailable">Unavailable</strong>
                        )}
                      </div>
                      <div>
                        <small>REAL OVERS REMAINING</small>
                        <strong>
                          {liveBallsRemaining != null
                            ? formatCricketOvers(liveBallsRemaining)
                            : '—'}
                          <span>
                            {oversLimit > 0 ? ` / ${oversLimit}` : ''}
                          </span>
                        </strong>
                      </div>
                    </>
                  ) : (
                    <>
                      <div>
                        <small>DEMO RUN RATE</small>
                        <strong>
                          {runRate(m.runs, m.legal_balls)}
                          <span> RPO</span>
                        </strong>
                      </div>
                      <div>
                        <small>DEMO LAST 6 BALLS</small>
                        <div className="ball-chips">
                          {recent.map((b) => (
                            <span
                              key={b.seq}
                              className={`ball-chip ${b.wicket ? 'wicket' : b.runs >= 4 ? 'boundary' : ''}`}
                            >
                              {b.wicket ? 'W' : !b.legal ? 'wd' : b.runs}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div>
                        <small>DEMO OVERS REMAINING</small>
                        <strong>
                          {overs(Math.max(0, 120 - m.legal_balls))}
                          <span> / 20</span>
                        </strong>
                      </div>
                    </>
                  )}
                </div>

                <div className="tabs" role="tablist" aria-label="Match information">
                  {[
                    ['commentary', 'Commentary'],
                    ['scorecard', 'Scorecard'],
                    ['stats', 'Match stats'],
                    ['leaderboard', 'Leaderboard'],
                  ].map(([key, label]) => (
                    <button
                      key={key}
                      role="tab"
                      aria-selected={tab === key}
                      className={tab === key ? 'selected' : ''}
                      onClick={() =>
  navigate({
    to: '.',
    search: { tab: key ?? 'commentary' },
    resetScroll: false,
  })
}
                    >
                      {label}
                      {key === 'commentary' && <span className="tab-dot" />}
                    </button>
                  ))}
                </div>

                
  {tab === 'commentary' && (
    <section className="panel commentary ai-match-commentary">
      <div className="panel-heading">
        <h2>
          <Sparkles size={18} /> AI Match Commentary
          <span className="ai-mini">AI</span>
        </h2>
        <span className="live-text">
          <span className="live-dot" />
          {selectedMatch ? 'LIVE MATCH' : 'DEMO MATCH'}
        </span>
      </div>

      <p className="panel-description">
        Live match updates and insights powered by AI.
      </p>

      {selectedMatch ? (
        <div className="ai-commentary-text" aria-live="polite">
          {generatingCommentary ? (
            <p className="muted">
              <Activity size={16} /> Analysing the latest match data...
            </p>
          ) : matchCommentary ? (
            <p>{matchCommentary}</p>
          ) : (
            <p className="muted">Waiting for match commentary...</p>
          )}
        </div>
      ) : (
        <div className="empty">
          <Sparkles size={28} />
          <p>Select a real match to view AI commentary.</p>
        </div>
      )}
    </section>
  )}


                
  {tab === 'scorecard' && (
    <section className="panel scorecard-panel">
      {selectedMatch ? (
        displayedInnings ? (
          <>
            <div className="panel-heading">
              <h2>
                {selectedMatchTitle} · Innings{' '}
                {displayedInnings.inning ?? selectedInnings + 1}
              </h2>

              <span className="live-text">
                <span className="live-dot" />
                REAL MATCH
              </span>
            </div>

            <h3 className="scorecard-section-title">
                  Current Batting
            </h3>

            <div className="scorecard-table-wrap">
              <table className="scorecard-data-table">
                <thead>
                  <tr>
                    <th className="batter-column">BATTER</th>
                    <th>R</th>
                    <th>B</th>
                    <th>4s</th>
                    <th>6s</th>
                    <th>SR</th>
                  </tr>
                </thead>

                <tbody>
                  {(displayedInnings.batting ??
                    displayedInnings.batsmen ??
                    [])
                    .filter((b: any) => b.out === false)
                    .map((b: any, index: number) => (
                      <tr
                        key={`${b.name ?? b.player ?? 'batter'}-${index}`}
                      >
                        <td className="batter-name">
                          {b.name ?? b.player ?? b.batsman ?? 'Unknown'}
                          <span className="not-out-indicator">
                            not out
                          </span>
                        </td>

                        <td className="batting-runs">
                          {b.runs ?? b.score ?? 0}
                        </td>
                        <td>{b.balls ?? 0}</td>
                        <td>{b.fours ?? b['4s'] ?? 0}</td>
                        <td>{b.sixes ?? b['6s'] ?? 0}</td>
                        <td>{b.sr ?? b.strike_rate ?? '—'}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            <div className="scorecard-total">
    Total
    <strong>
      {liveInnings ? `${liveRuns}/${liveWickets}` : '—'}
    </strong>
    <span>
      {liveInnings ? `${liveOversText} overs` : '—'}
    </span>
  </div>  
          </>
        ) : (
          <p className="muted">Scorecard data is not available for this innings.</p>
        )
      ) : (
        <p className="muted">Select a live match to view its scorecard.</p>
      )}
    </section>
  )}


                {tab === 'stats' && (
    <section className="panel stats-analysis-panel">
      <div className="panel-heading">
        <h2>Batting Analysis</h2>
        <span className="live-text">
          <span className="live-dot" />
          REAL MATCH
        </span>
      </div>

      {displayedInnings ? (() => {
        const batters =
          displayedInnings.batting ??
          displayedInnings.batsmen ??
          [];

        const totalBatterRuns = batters.reduce(
          (sum: number, b: any) =>
            sum + Number(b.runs ?? b.score ?? 0),
          0
        );

        const totalFours = batters.reduce(
          (sum: number, b: any) =>
            sum + Number(b.fours ?? b['4s'] ?? 0),
          0
        );

        const totalSixes = batters.reduce(
          (sum: number, b: any) =>
            sum + Number(b.sixes ?? b['6s'] ?? 0),
          0
        );

        const totalBalls = batters.reduce(
          (sum: number, b: any) =>
            sum + Number(b.balls ?? 0),
          0
        );

        return batters.length > 0 ? (
          <>
            <div className="stats-analysis-grid">
              <div className="stats-analysis-card">
                <small>BATTER RUNS</small>
                <strong>{totalBatterRuns}</strong>
              </div>

              <div className="stats-analysis-card">
                <small>BOUNDARIES</small>
                <strong>{totalFours + totalSixes}</strong>
                <span>{totalFours} fours · {totalSixes} sixes</span>
              </div>

              <div className="stats-analysis-card">
                <small>BALLS FACED</small>
                <strong>{totalBalls}</strong>
              </div>

              <div className="stats-analysis-card">
                <small>BOUNDARY RUNS</small>
                <strong>{totalFours * 4 + totalSixes * 6}</strong>
              </div>
            </div>

            <h3 className="stats-analysis-title">
              Batter-wise Performance
            </h3>

            <div className="scorecard-table-wrap">
              <table className="scorecard-data-table stats-batter-table">
                <thead>
                  <tr>
                    <th className="batter-column">BATTER</th>
                    <th>RUNS</th>
                    <th>BALLS</th>
                    <th>4s</th>
                    <th>6s</th>
                    <th>SR</th>
                    <th>SHARE</th>
                  </tr>
                </thead>

                <tbody>
                  {batters.map((b: any, index: number) => {
                    const runs = Number(b.runs ?? b.score ?? 0);
                    const share = totalBatterRuns > 0
                      ? (runs / totalBatterRuns) * 100
                      : 0;

                    return (
                      <tr key={`${b.name ?? b.player ?? 'batter'}-${index}`}>
                        <td className="batter-name">
                          {b.name ?? b.player ?? b.batsman ?? 'Unknown'}
                        </td>
                        <td className="batting-runs">{runs}</td>
                        <td>{b.balls ?? 0}</td>
                        <td>{b.fours ?? b['4s'] ?? 0}</td>
                        <td>{b.sixes ?? b['6s'] ?? 0}</td>
                        <td>{b.sr ?? b.strike_rate ?? '—'}</td>
                        <td>{share.toFixed(1)}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <h3 className="stats-analysis-title">
              Boundary Contribution
            </h3>

            <div className="boundary-analysis">
              <div className="boundary-row">
                <span>Runs through fours</span>
                <strong>{totalFours * 4}</strong>
              </div>

              <div className="boundary-row">
                <span>Runs through sixes</span>
                <strong>{totalSixes * 6}</strong>
              </div>

              <div className="boundary-row">
                <span>Total boundary runs</span>
                <strong>
                  {totalFours * 4 + totalSixes * 6}
                </strong>
              </div>
            </div>
          </>
        ) : (
          <p className="muted">
            Batting statistics are not available.
          </p>
        );
      })() : (
        <p className="muted">
          Select a match to view batting statistics.
        </p>
      )}
    </section>
  )}

                {tab === 'leaderboard' && (
                  <section className="panel">
                    <div className="panel-heading">
                      <h2>
                        <Trophy size={17} /> The sharpest cricket minds
                      </h2>
                      <span className="muted">
                        {selectedMatch ? 'Selected match points' : 'Demo points'}
                      </span>
                    </div>

                    {selectedMatch && leaderboardLoading ? (
                      <div className="empty">
                        <Activity size={25} />
                        <p>Loading leaderboard for {selectedMatchTitle}…</p>
                      </div>
                    ) : leaderboardError && selectedMatch ? (
                      <div className="empty">
                        <Trophy size={28} />
                        <h3>Unable to load this match leaderboard</h3>
                        <p>
                          {leaderboardError instanceof Error
                            ? leaderboardError.message
                            : 'Please try again.'}
                        </p>
                        <button
                          className="primary-button"
                          onClick={() => void refetchRealLeaderboard()}
                        >
                          Retry
                        </button>
                      </div>
                    ) : selectedLeaderboard.length ? (
                      selectedLeaderboard.map((f: any, i: number) => (
                        <div className="leaderboard-row" key={`${f.name}-${i}`}>
                          <span className="rank">{i + 1}</span>
                          <div className="avatar">{String(f.name ?? 'F').slice(0, 1)}</div>
                          <div>
                            <strong>{f.name ?? 'Fan'}</strong>
                            <small>{f.picks ?? 0} predictions</small>
                          </div>
                          <b>
                            {f.points ?? 0}
                            <small>pts</small>
                          </b>
                        </div>
                      ))
                    ) : (
                      <div className="empty">
                        <Trophy size={32} />
                        <h3>The leaderboard is wide open</h3>
                        <p>
                          {selectedMatch
                            ? 'Make a prediction for this match to get in the game.'
                            : 'Make a prediction to get in the game.'}
                        </p>
                        <button
                          className="primary-button"
                          onClick={() => document.getElementById('predictions')?.scrollIntoView({ behavior: 'smooth' })}
                        >
                          Make your first prediction
                        </button>
                      </div>
                    )}
                  </section>
                )}

                <section className="panel ask-panel" id="ask-match">
                  <div className="panel-heading">
                    <h2>
                      <Sparkles size={18} /> Ask the match <span className="ai-mini">AI</span>
                    </h2>
                    <ShieldCheck size={16} />
                  </div>

                  <p className="panel-description">
                    Curious about the game? Get answers, not guesses.
                  </p>

                  <div className="suggestions">
                    {['Who is the top scorer?', 'How many sixes?', 'What is the run rate?'].map((q) => (
                      <button key={q} onClick={() => void ask(q)} disabled={asking}>
                        {q} <ArrowUpRight size={12} />
                      </button>
                    ))}
                  </div>

                  <form
                    className="ask-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void ask(question);
                    }}
                  >
                    <Sparkles size={17} />
                    <input
                      aria-label="Ask a question about the match"
                      placeholder="Ask anything about this match…"
                      value={question}
                      onChange={(e) => setQuestion(e.target.value)}
                      maxLength={300}
                      
                    />
                    <button aria-label="Ask the match" disabled={asking || !question.trim()}>
                      {asking ? <Activity size={18} /> : <ArrowUpRight size={18} />}
                    </button>
                  </form>

                  {(answer || asking) && (
                    <div
                      className={`ai-answer ${asking ? 'ai-answer-loading' : ''}`}
                      role="status"
                      aria-live="polite"
                      aria-busy={asking}
                    >
                      {asking ? (
                        <div className="ai-loading-content">
                          <span className="ai-loading-spinner" />
                          <div>
                            <strong>Analysing the match</strong>
                            <p>Checking the latest available match data…</p>
                          </div>
                        </div>
                      ) : (
                        <div className="ai-answer-content">
                          <div className="ai-answer-label">
                            <Sparkles size={15} />
                            MATCH INSIGHTS
                          </div>
                          <div className="ai-answer-formatted">
                            {formatAiText(answer)}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="ai-footnote">
                    <ShieldCheck size={12} /> Grounded in this match. Nothing made up.
                  </div>
                </section>
              </div>

              <div className="fan-column">
                <section className="panel prediction-panel" id="predictions">
                  <div className="panel-heading">
                    <h2>
                      <Zap size={17} /> Call the next over
                    </h2>
                    <span className="points-pill">+10 PTS</span>
                  </div>
                  <p className="panel-description">Your cricket instinct. Your moment.</p>

                  <div className="prediction-round">
                    <span>
                      {selectedMatch
                        ? realTargetOver !== null
                          ? `REAL MATCH · OVER ${realTargetOver + 1}`
                          : 'LIVE OVER UNAVAILABLE'
                        : 'SELECT A LIVE MATCH'}
                    </span>
                    <span>
                      <LockKeyhole size={12} /> Locks at first ball
                    </span>
                  </div>

                  <h3>How many runs in the next over?</h3>

                  {selectedMatch && realTargetOver === null && (
                    <p className="empty">
                      {matchUnavailableForPredictions
                        ? 'Predictions are closed because this match is not currently in progress.'
                        : 'Waiting for the selected match’s live over information from SportScore.'}
                    </p>
                  )}

                  {!selectedMatch && (
                    <p className="empty">
                      Select an available live match above to make a prediction.
                    </p>
                  )}

                  <div className="bucket-options">
                    {buckets.map((b, i) => (
                      <button
                        className={(predicted ? chosen.bucket === b : pick === b) ? 'picked' : ''}
                        key={b}
                        onClick={() => setPick(b)}
                        disabled={!selectedMatch || realTargetOver === null || predicted || busy}
                      >
                        <span>{b}</span>
                        <small>{['Steady', 'Building', 'Big over'][i]}</small>
                        {(predicted ? chosen.bucket === b : pick === b) && <Check size={13} />}
                      </button>
                    ))}
                  </div>

                  <button
                    className="primary-button predict-submit"
                    onClick={() => void submitPrediction()}
                    disabled={
                      busy ||
                      predicted ||
                      !selectedMatch ||
                      realTargetOver === null ||
                      (!pick && !!session)
                    }
                  >
                    {predicted ? (
                      <>
                        <Check size={15} /> Prediction locked in
                      </>
                    ) : busy ? (
                      'Locking your pick…'
                    ) : (
                      <>
                        {session ? 'Lock my prediction' : 'Sign in to predict'}
                        <ArrowUpRight size={16} />
                      </>
                    )}
                  </button>
                  <div className="prediction-note">
                    Correct pick <strong>10 pts</strong>
                    <span>·</span> Close call <strong>3 pts</strong>
                  </div>
                </section>

                <section className="panel fan-chat" id="fan-chat">
                  <div className="panel-heading">
                    <h2>
                      <MessageCircle size={17} /> Fan chat
                    </h2>
                    <span className="chat-live">
                      <span className="live-dot" /> LIVE
                    </span>
                  </div>
                  <div className="chat-caption">
                    <Users size={13} /> One match. A million emotions.
                  </div>
                  <div className="chat-messages" ref={scrollRef} aria-label="Fan messages">
                    {!selectedMatchSlug ? (
                      <div className="chat-empty">
                        <MessageCircle size={28} />
                        <strong>Select a live match.</strong>
                        <p>Choose a match above to join its fan conversation.</p>
                      </div>
                    ) : chatLoading && realChatMessages.length === 0 ? (
                      <div className="chat-empty">
                        <Activity size={24} />
                        <strong>Loading fan chat…</strong>
                      </div>
                    ) : !realChatMessages.length ? (
                      <div className="chat-empty">
                        <MessageCircle size={28} />
                        <strong>The stands are open.</strong>
                        <p>Be the first to cheer your team on.</p>
                        <div className="welcome-message">
                          <span>👋</span> Keep it friendly. Keep it cricket.
                        </div>
                      </div>
                    ) : (
                      realChatMessages.map((c: any) => (
                        <div className="chat-message" key={c.id}>
                          <span className="avatar">
                            {c.profiles?.name?.slice(0, 1) ?? c.name?.slice(0, 1) ?? 'F'}
                          </span>
                          <div>
                            <div className="chat-name">
                              <strong>{c.profiles?.name ?? c.name ?? 'Fan'}</strong>
                              <small>
                                {new Date(c.created_at).toLocaleTimeString('en-IN', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                  timeZone: 'Asia/Kolkata',
                                })}
                              </small>
                            </div>
                            <p>{c.text}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="chat-input-wrap">
                    <form onSubmit={sendChat}>
                      <input
                        aria-label="Chat message"
                        placeholder={
                          !selectedMatchSlug
                            ? 'Select a live match first'
                            : session
                              ? 'Say it from the stands…'
                              : 'Sign in to join the conversation'
                        }
                        value={chat}
                        onChange={(e) => setChat(e.target.value)}
                        maxLength={300}
                        disabled={!selectedMatchSlug}
                      />
                      <button
                        aria-label="Send chat message"
                        disabled={chatBusy || !selectedMatchSlug || !chat.trim()}
                        onClick={() => {
                          if (!session) requireFan();
                        }}
                      >
                        <Send size={16} />
                      </button>
                    </form>
                    <span>
                      <ShieldCheck size={11} /> AI-moderated · Good vibes only
                    </span>
                  </div>
                </section>

                <section className="mini-leaderboard">
                  <div>
                    <Trophy size={18} />
                    <h3>Got a feel for the game?</h3>
                  </div>
                  <p>Predict. Climb the ranks. Brag a little.</p>
                 <button
  onClick={() =>
    navigate({
      to: '.',
      search: { tab: 'leaderboard' },
      resetScroll: false,
    })
  }
>
                    View leaderboard <ArrowUpRight size={15} />
                  </button>
                </section>

                <div className="demo-disclaimer">
                  <Radio size={14} />
                  <p>
                    Real match scores from SportScore.
                    <br />
                    Predictions and leaderboard are linked to the selected real match.
                  </p>
                </div>
              </div>
            </div>

            <footer className="main-footer">
              <span className="footer-brand">
                krikbuzz<span>.</span>
              </span>
              <span>Built for fans. Powered by the game.</span>
              <span>
                <span className="live-dot" /> Every 3 seconds, a new story.
              </span>
            </footer>
          </main>
        </div>

        {notice && !authOpen && (
          <div className="toast" role="status">
            {notice}
            <button aria-label="Dismiss message" onClick={() => setNotice('')}>
              <X size={16} />
            </button>
          </div>
        )}

        <Dialog open={authOpen} onOpenChange={setAuthOpen}>
          <DialogContent className="auth-dialog">
            <div className="auth-mark">
              <Zap size={25} />
            </div>
            <DialogTitle>{signup ? 'Join the fan zone' : 'Welcome back, cricket fan.'}</DialogTitle>
            <DialogDescription>
              {signup
                ? 'One account. Every ball. All the banter.'
                : 'Sign in to make predictions, chat and ask the match.'}
            </DialogDescription>
            <form onSubmit={auth}>
              {signup && (
                <label>
                  Fan name
                  <input
                    name="name"
                    required
                    minLength={1}
                    maxLength={50}
                    placeholder="Your display name"
                    autoComplete="nickname"
                  />
                </label>
              )}
              <label>
                Email
                <input name="email" type="email" required placeholder="you@example.com" autoComplete="email" />
              </label>
              <label>
                Password
                <input
                  name="password"
                  type="password"
                  required
                  minLength={8}
                  maxLength={128}
                  placeholder="At least 8 characters"
                  autoComplete={signup ? 'new-password' : 'current-password'}
                />
              </label>
              {notice && <p className="auth-notice" role="status">{notice}</p>}
              <button className="primary-button" disabled={authBusy}>
                {authBusy ? 'Please wait…' : signup ? 'Create fan account' : 'Sign in'}
              </button>
            </form>
            <button
              className="auth-switch"
              onClick={() => {
                setSignup(!signup);
                setNotice('');
              }}
            >
              {signup ? 'Already a fan? Sign in' : 'New here? Create an account'}
              <ArrowUpRight size={13} />
            </button>
            <div className="ai-footnote">
              <ShieldCheck size={12} /> Your predictions. Your account. Always secure.
            </div>
          </DialogContent>
        </Dialog>
      </div>
    );
  }
