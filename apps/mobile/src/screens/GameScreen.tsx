import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  BackHandler,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import Svg, { Path } from "react-native-svg";
import {
  BASE_PROGRESS,
  finalStandings,
  getRuleset,
  legalMoves,
  type MatchState,
} from "@ludo/game-engine";
import { GameBackground } from "../components/game/GameBackground";
import { GameEffects, type BurstEffect } from "../components/game/GameEffects";
import {
  BoardTokenLayer,
  LudoBoard,
  type BoardToken,
} from "../components/game/LudoBoard";
import {
  DICE_ROLL_DURATION_MS,
  PlayerCard,
} from "../components/game/PlayerCard";
import { buildBoard, tokenPoint, type BoardGeometry } from "../game/boardGeom";
import { haptic, playSfx, setSoundEnabled } from "../game/sound";
import { useMoveAnimation, type CaptureInput } from "../game/useMoveAnimation";
import { GameSession } from "../ws/GameSession";
import type { RoomPlayerView } from "../ws/GameSession";
import { palette } from "../theme";
import { TopBanner } from "../components/ui/TopBanner";

/** Seat palette matching the classic corners: TL red, TR green, BR yellow, BL blue. */
const PLAYER_COLORS = [
  "#E53946",
  "#22A858",
  "#FFD21F",
  "#2BA3F5",
  "#9B5DE5",
  "#FF8A3C",
];

export type Standing = {
  place: number;
  name: string;
  color: string;
  home: string;
  isUser: boolean;
};

type Props = {
  state: Record<string, unknown>;
  mySeat: number | null;
  players: RoomPlayerView[];
  error?: string | null;
  onLeave: () => void;
  onMatchEnd: (standings: Standing[]) => void;
};

function asMatchState(state: Record<string, unknown>): MatchState {
  return state as unknown as MatchState;
}

/** Card rows: seats 0..topCount above the board, the rest below. */
function cardRows(count: number): { top: number[]; bottom: number[] } {
  const topCount = Math.ceil(count / 2);
  const top: number[] = [];
  for (let seat = 0; seat < topCount; seat++) top.push(seat);
  const bottom: number[] = [];
  for (let seat = count - 1; seat >= topCount; seat--) bottom.push(seat);
  return { top, bottom };
}

/** True when `progress` lands the seat's token on a star (safe) track square. */
function landsOnStar(
  board: BoardGeometry,
  seat: number,
  progress: number,
): boolean {
  if (progress < 0 || progress >= board.trackLength) return false;
  const index = (board.starts[seat] + progress) % board.trackLength;
  const cell = board.cells.find((c) => c.kind !== "home" && c.index === index);
  return cell?.kind === "track" && cell.safe === true;
}

function progressOf(state: MatchState, seat: number, tokenId: number): number {
  const player = state.players.find((p) => p.seat === seat);
  const token = player?.tokens.find((t) => t.id === tokenId);
  if (!token) return -1;
  return token.progress === BASE_PROGRESS ? -1 : Number(token.progress);
}

/** One client-visible move: the token that advanced plus any captured tokens. */
type MoveDiff = {
  seat: number;
  tokenId: number;
  fromProgress: number;
  toProgress: number;
  captures: CaptureInput[];
};

function diffMoves(before: MatchState, after: MatchState): MoveDiff | null {
  let best: MoveDiff | null = null;
  for (const player of after.players) {
    const prevPlayer = before.players.find((p) => p.seat === player.seat);
    if (!prevPlayer) continue;
    for (const token of player.tokens) {
      const prev = prevPlayer.tokens.find((t) => t.id === token.id);
      if (!prev) continue;
      const from = prev.progress === BASE_PROGRESS ? -1 : Number(prev.progress);
      const to = token.progress === BASE_PROGRESS ? -1 : Number(token.progress);
      if (to <= from) continue;
      if (!best || to - from > best.toProgress - best.fromProgress) {
        best = {
          seat: player.seat,
          tokenId: token.id,
          fromProgress: from,
          toProgress: to,
          captures: [],
        };
      }
    }
  }
  if (!best) return null;
  for (const player of after.players) {
    const prevPlayer = before.players.find((p) => p.seat === player.seat);
    if (!prevPlayer) continue;
    for (const token of player.tokens) {
      if (token.progress !== BASE_PROGRESS) continue;
      const prev = prevPlayer.tokens.find((t) => t.id === token.id);
      if (!prev || prev.progress === BASE_PROGRESS) continue;
      best.captures.push({
        id: `${player.seat}-${token.id}`,
        seat: player.seat,
        fromProgress: Number(prev.progress),
      });
    }
  }
  return best;
}

function IconButton({
  onPress,
  size,
  children,
  label,
}: {
  onPress?: () => void;
  size: number;
  children: React.ReactNode;
  label: string;
}): React.ReactElement {
  return (
    <TouchableOpacity
      onPress={onPress}
      accessibilityLabel={label}
      style={[
        styles.iconButton,
        { width: size, height: size, borderRadius: size / 2 },
      ]}
    >
      {children}
    </TouchableOpacity>
  );
}

export function GameScreen({
  state: rawState,
  mySeat,
  players,
  error,
  onLeave,
  onMatchEnd,
}: Props): React.ReactNode {
  const state = asMatchState(rawState);
  const { width, height } = useWindowDimensions();
  const playerCount = state.playerCount;
  const board = useMemo(() => buildBoard(playerCount), [playerCount]);
  const totalDistance = getRuleset(state.rulesetId)?.totalDistance ?? 57;
  const seatColors = PLAYER_COLORS;
  const paletteFor = (seat: number) =>
    seatColors[seat % seatColors.length] ?? palette.blue;
  const nameOf = (seat: number): string => {
    const found = players.find((p) => p.seat === seat);
    if (found && found.displayName.trim().length > 0)
      return found.displayName.trim();
    return `Player ${seat + 1}`;
  };

  const [lastDiceValue, setLastDiceValue] = useState<number | null>(null);
  const [rollingSeat, setRollingSeat] = useState<number | null>(null);
  const [resultHoldSeat, setResultHoldSeat] = useState<number | null>(null);
  const [stepHighlight, setStepHighlight] = useState<{
    x: number;
    y: number;
    color: string;
    key: number;
  } | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [bursts, setBursts] = useState<BurstEffect[]>([]);
  const [banner, setBanner] = useState<string | null>(null);
  const [showMenu, setShowMenu] = useState(false);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const burstId = useRef(0);
  const stepId = useRef(0);
  const rollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bannerTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rollKey = useRef<string | null>(null);
  const lastSeat = useRef<number | null>(null);
  const winPlayed = useRef(false);
  const starLanding = useRef(false);
  const captureBonus = useRef(false);
  const prevState = useRef<MatchState | null>(null);
  const pendingDiff = useRef<MoveDiff | null>(null);

  const currentSeat = state.turn.seat;
  const phase = state.turn.phase;
  const finished = state.status !== "IN_PROGRESS";
  const myTurn = mySeat !== null && currentSeat === mySeat && !finished;

  /* ---- responsive game stack: safe area, controls, panels, square board ---- */
  const s = width / 390;
  const safeTop = StatusBar.currentHeight ?? 0;
  const safeBottom = 24 * s;
  const topControlsH = 44 * s;
  const panelH = 72 * s;
  const gap = 6 * s;
  const cardMargin = 4 * s;
  const topBarY = safeTop;
  const layoutTop = topBarY + topControlsH + gap;
  /* First pass reserves the minimum gap; the second matches the panel gap
     above and below the board using the resulting cell size. */
  const reservedBase = safeTop + safeBottom + topControlsH + 2 * panelH;
  const maxByWidth = Math.max(0, width - 2 * cardMargin);
  let boardSize = Math.min(
    maxByWidth,
    Math.max(0, height - reservedBase - 2 * gap),
  );
  let pxPerUnit = boardSize / board.units;
  let cellPx = board.cell * pxPerUnit;
  let boardGap = Math.max(gap, 1.1 * cellPx);
  boardSize = Math.min(
    maxByWidth,
    Math.max(0, height - reservedBase - 2 * boardGap),
  );
  pxPerUnit = boardSize / board.units;
  cellPx = board.cell * pxPerUnit;
  boardGap = Math.max(gap, 1.1 * cellPx);
  const bottomPanelGap = boardGap;
  const boardLeft = (width - boardSize) / 2;
  const frameBorder = 1.4 * s;
  const cardGap = gap;
  const clusterHeight = 2 * panelH + boardSize + boardGap + bottomPanelGap;
  const freeVerticalSpace = Math.max(
    0,
    height - safeBottom - layoutTop - clusterHeight,
  );
  const clusterTop = layoutTop + freeVerticalSpace / 2;
  const cardsTopY = clusterTop;
  const boardY = cardsTopY + panelH + boardGap;
  const cardsBottomY = boardY + boardSize + bottomPanelGap;
  const rows = cardRows(playerCount);
  const maxPerRow = Math.max(rows.top.length, rows.bottom.length, 1);
  const desiredCardWidth =
    (playerCount <= 2 ? 200 : playerCount <= 4 ? 138 : 118) * s;
  // Panels carry the player name, so they use the widest width the row allows.
  const cardWidth = Math.min(
    desiredCardWidth,
    (boardSize - cardGap * (maxPerRow - 1)) / maxPerRow,
  );

  const addBurst = useCallback(
    (seat: number, progress: number, color: string, strength?: number) => {
      setBursts((prev) => {
        const point = tokenPoint(board, seat, progress, 0);
        const next: BurstEffect = {
          id: ++burstId.current,
          x: point.x * pxPerUnit,
          y: point.y * pxPerUnit,
          color,
          strength,
        };
        return [...prev.slice(-4), next];
      });
    },
    [board, pxPerUnit],
  );

  const { overrides, animating, runMove, clear } = useMoveAnimation({
    onStep: (progress, seat) => {
      const point = tokenPoint(board, seat, progress, 0);
      setStepHighlight({
        x: point.x * pxPerUnit,
        y: point.y * pxPerUnit,
        color: paletteFor(seat),
        key: ++stepId.current,
      });
      playSfx("tick");
      haptic("tick");
    },
    onCapture: () => {
      playSfx("capture");
      haptic("medium");
    },
    onHomeArrival: () => {
      playSfx("home");
      haptic("success");
    },
    onDone: () => {
      setStepHighlight(null);
      setSelectedId(null);
      if (starLanding.current) {
        starLanding.current = false;
        playSfx("star");
        haptic("light");
      }
      if (captureBonus.current) {
        captureBonus.current = false;
        setBanner("Captured — roll again!");
        if (bannerTimer.current) clearTimeout(bannerTimer.current);
        bannerTimer.current = setTimeout(() => {
          setBanner(null);
          bannerTimer.current = null;
        }, 1600);
      }
    },
  });

  const moves = useMemo(() => {
    if (
      !myTurn ||
      mySeat === null ||
      phase !== "MOVE" ||
      state.turn.roll === null ||
      animating ||
      rollingSeat !== null
    ) {
      return [];
    }
    return legalMoves(state, mySeat, state.turn.roll);
  }, [myTurn, mySeat, phase, state, animating, rollingSeat]);

  /* ---- authoritative state arrives already applied: animate the delta ---- */
  const flushMove = useCallback(() => {
    const diff = pendingDiff.current;
    if (!diff || animating || rollingSeat !== null) return;
    pendingDiff.current = null;
    const reachedHome = diff.toProgress >= totalDistance;
    starLanding.current =
      diff.captures.length === 0 &&
      !reachedHome &&
      landsOnStar(board, diff.seat, diff.toProgress);
    captureBonus.current = diff.captures.length > 0;
    if (diff.fromProgress >= 0) {
      addBurst(
        diff.seat,
        Math.max(diff.fromProgress, 0),
        paletteFor(diff.seat),
        1.1,
      );
    }
    if (reachedHome) {
      addBurst(diff.seat, diff.toProgress, "#FFD75E", 2.7);
      setBanner(`${nameOf(diff.seat)} token home!`);
    }
    diff.captures.forEach((capture) => {
      addBurst(
        capture.seat,
        capture.fromProgress,
        paletteFor(capture.seat),
        2.3,
      );
    });
    void runMove({
      tokenId: `${diff.seat}-${diff.tokenId}`,
      seat: diff.seat,
      fromProgress: diff.fromProgress,
      toProgress: diff.toProgress,
      captures: diff.captures,
      reachedHome,
    });
    // nameOf/paletteFor/addBurst are stable per render of board geometry.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    animating,
    rollingSeat,
    board,
    totalDistance,
    addBurst,
    runMove,
    players,
  ]);

  useEffect(() => {
    const before = prevState.current;
    prevState.current = state;
    if (!before || before.matchSequence === state.matchSequence) return;
    const diff = diffMoves(before, state);
    if (!diff || diff.fromProgress === diff.toProgress) return;
    pendingDiff.current = diff;
    flushMove();
  }, [state, flushMove]);

  useEffect(() => {
    if (pendingDiff.current) flushMove();
  }, [animating, rollingSeat, flushMove]);

  /* ---- dice: server roll → roll animation → settled value ---- */
  useEffect(() => {
    if (phase !== "MOVE" || state.turn.roll === null) return;
    const key = `${state.matchSequence}:${state.turn.seat}:${state.turn.roll}`;
    if (rollKey.current === key) return;
    rollKey.current = key;
    const seat = state.turn.seat;
    setRollingSeat(seat);
    playSfx("dice");
    haptic("diceRoll");
    if (rollTimer.current) clearTimeout(rollTimer.current);
    rollTimer.current = setTimeout(() => {
      setLastDiceValue(state.turn.roll);
      setRollingSeat(null);
      rollTimer.current = null;
    }, DICE_ROLL_DURATION_MS + 40);
  }, [phase, state.matchSequence, state.turn.roll, state.turn.seat]);

  /* ---- pass hold: the roll produced no legal move (server passed the turn) ---- */
  useEffect(() => {
    if (phase !== "ROLL" || state.turn.roll !== null) return;
    if (rollKey.current === null) return;
    const key = `pass:${state.matchSequence}`;
    if (rollKey.current === key) return;
    rollKey.current = key;
    const passedSeat = (state.turn.seat + playerCount - 1) % playerCount;
    if (state.players.find((p) => p.seat === passedSeat)?.forfeited) return;
    setResultHoldSeat(passedSeat);
    setBanner("No legal move — passing turn");
    if (bannerTimer.current) clearTimeout(bannerTimer.current);
    bannerTimer.current = setTimeout(() => {
      setBanner(null);
      bannerTimer.current = null;
    }, 2200);
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = setTimeout(() => {
      setResultHoldSeat(null);
      holdTimer.current = null;
    }, 900);
  }, [
    phase,
    state.matchSequence,
    state.turn.roll,
    state.turn.seat,
    state.players,
    playerCount,
  ]);

  useEffect(() => {
    if (finished) return;
    if (lastSeat.current === null) {
      lastSeat.current = currentSeat;
      return;
    }
    if (lastSeat.current !== currentSeat) {
      if (!animating && rollingSeat === null && resultHoldSeat === null) {
        playSfx("turn");
        lastSeat.current = currentSeat;
      }
    }
  }, [currentSeat, animating, rollingSeat, resultHoldSeat, finished]);

  useEffect(() => {
    if (finished && !winPlayed.current) {
      winPlayed.current = true;
      playSfx("win");
      haptic("success");
      setShowResult(true);
    }
  }, [finished]);

  useEffect(
    () => () => {
      if (rollTimer.current) clearTimeout(rollTimer.current);
      if (bannerTimer.current) clearTimeout(bannerTimer.current);
      if (holdTimer.current) clearTimeout(holdTimer.current);
      clear();
    },
    [clear],
  );

  const canRoll =
    myTurn && phase === "ROLL" && rollingSeat === null && !animating;

  const doRoll = useCallback(() => {
    if (!canRoll || mySeat === null) return;
    setSelectedId(null);
    setBanner(null);
    setRollingSeat(mySeat);
    playSfx("dice");
    haptic("diceRoll");
    GameSession.roll(mySeat, state.matchSequence);
  }, [canRoll, mySeat, state.matchSequence]);

  const sendMove = useCallback(
    (tokenId: number) => {
      if (mySeat === null || state.turn.roll === null) return;
      setSelectedId(`${mySeat}-${tokenId}`);
      playSfx("pickup");
      haptic("selection");
      GameSession.move(mySeat, tokenId, state.turn.roll, state.matchSequence);
    },
    [mySeat, state.matchSequence, state.turn.roll],
  );

  const handleTokenPress = useCallback(
    (id: string) => {
      if (!myTurn || animating || rollingSeat !== null) return;
      if (!moves.some((tokenId) => `${mySeat}-${tokenId}` === id)) return;
      const tokenId = Number(id.split("-")[1]);
      if (!Number.isFinite(tokenId)) return;
      sendMove(tokenId);
    },
    [myTurn, animating, rollingSeat, moves, mySeat, sendMove],
  );

  /* Only one legal move: play it without waiting for a tap. */
  const autoPickedKey = useRef<string | null>(null);
  const autoPickTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (moves.length !== 1) return;
    if (animating || rollingSeat !== null || resultHoldSeat !== null) return;
    const key = `${state.matchSequence}:${moves[0]}`;
    if (autoPickedKey.current === key) return;
    autoPickedKey.current = key;
    if (autoPickTimer.current) clearTimeout(autoPickTimer.current);
    autoPickTimer.current = setTimeout(() => {
      autoPickTimer.current = null;
      sendMove(moves[0]!);
    }, 420);
    return () => {
      if (autoPickTimer.current) {
        clearTimeout(autoPickTimer.current);
        autoPickTimer.current = null;
      }
    };
  }, [
    moves,
    animating,
    rollingSeat,
    resultHoldSeat,
    state.matchSequence,
    sendMove,
  ]);

  useEffect(() => {
    if (!showMenu && !showLeaveConfirm) return;
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        if (showLeaveConfirm) setShowLeaveConfirm(false);
        else setShowMenu(false);
        return true;
      },
    );
    return () => subscription.remove();
  }, [showLeaveConfirm, showMenu]);

  const onDiceSettled = useCallback(() => {
    playSfx("diceLand");
    haptic("diceLand");
  }, []);

  const boardTokens: BoardToken[] = useMemo(() => {
    return state.players
      .filter((p) => !p.forfeited)
      .flatMap((p) =>
        p.tokens.map((t) => {
          const id = `${p.seat}-${t.id}`;
          const engineProgress =
            t.progress === BASE_PROGRESS ? -1 : Number(t.progress);
          const ov = overrides[id];
          return {
            id,
            seat: p.seat,
            progress: ov ? ov.progress : engineProgress,
            slot: t.id,
            stepDuration: ov?.stepDuration ?? 0,
            stepKind: ov?.stepKind,
          };
        }),
      );
  }, [state, overrides]);

  const legalIds = useMemo(() => {
    const set = new Set<string>();
    if (mySeat === null) return set;
    for (const tokenId of moves) set.add(`${mySeat}-${tokenId}`);
    return set;
  }, [moves, mySeat]);

  const boardNames = useMemo(
    () =>
      Array.from({ length: Math.max(board.n, playerCount) }, (_, seat) => {
        const player = state.players.find(
          (candidate) => candidate.seat === seat,
        );
        if (!player) return "";
        return nameOf(seat);
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }),
    [board.n, playerCount, state.players, players],
  );

  const standings = useMemo<Standing[]>(() => {
    if (state.status !== "COMPLETED") return [];
    return finalStandings(state).map((seat, index) => {
      const player = state.players.find((candidate) => candidate.seat === seat);
      const homeCount =
        player?.tokens.filter((token) => token.progress === totalDistance)
          .length ?? 0;
      return {
        place: index + 1,
        name: nameOf(seat),
        color: paletteFor(seat),
        home: `${homeCount}/4 home`,
        isUser: seat === mySeat,
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, totalDistance, mySeat, players]);

  const visibleTurnSeat = resultHoldSeat ?? rollingSeat ?? currentSeat;
  const bannerMessage = error ?? banner;
  const bannerTone = error
    ? "error"
    : banner && /Captured|home!/.test(banner)
      ? "success"
      : banner && banner.startsWith("No legal")
        ? "warn"
        : "info";

  const renderCard = (
    seat: number,
    index: number,
    rowLength: number,
    forceMirror = false,
  ) => {
    if (seat >= playerCount) return <View key={seat} style={{ flex: 1 }} />;
    const departed =
      state.players.find((player) => player.seat === seat)?.forfeited === true;
    const active = seat === visibleTurnSeat && !finished && !departed;
    const mirrored =
      forceMirror || (rowLength > 1 && index >= Math.ceil(rowLength / 2));
    const isMine = seat === mySeat;
    return (
      <PlayerCard
        key={seat}
        name={nameOf(seat)}
        color={paletteFor(seat)}
        active={active}
        diceValue={active ? lastDiceValue : null}
        rolling={rollingSeat === seat}
        diceDisabled={
          !isMine ||
          !active ||
          finished ||
          animating ||
          rollingSeat !== null ||
          resultHoldSeat !== null ||
          phase !== "ROLL"
        }
        departed={departed}
        pulsing={
          active &&
          isMine &&
          rollingSeat === null &&
          resultHoldSeat === null &&
          phase === "ROLL"
        }
        onDicePress={isMine && canRoll ? doRoll : undefined}
        onDiceSettled={active ? onDiceSettled : undefined}
        mirrored={mirrored}
        width={cardWidth}
        scale={s}
      />
    );
  };

  return (
    <GameBackground>
      <View style={[styles.root, { paddingTop: StatusBar.currentHeight ?? 0 }]}>
        <TopBanner
          message={bannerMessage}
          tone={bannerTone}
          top={topBarY + topControlsH + gap}
          onDismiss={() => setBanner(null)}
          scale={s}
        />
        <View
          style={[styles.topBar, { top: topBarY, left: 16 * s, right: 16 * s }]}
        >
          <IconButton
            onPress={() => setShowMenu(true)}
            size={44 * s}
            label="Menu"
          >
            <Svg width={22 * s} height={22 * s} viewBox="0 0 24 24">
              <Path
                d="M4 6h16M4 12h16M4 18h16"
                stroke="#FFFFFF"
                strokeWidth={2.4}
                strokeLinecap="round"
              />
            </Svg>
          </IconButton>
          <View style={styles.pill}>
            <Text style={styles.pillText} numberOfLines={1}>
              Online · {playerCount} players
            </Text>
          </View>
          <IconButton
            onPress={() => {
              setSoundOn((on) => {
                setSoundEnabled(!on);
                return !on;
              });
            }}
            size={44 * s}
            label={soundOn ? "Mute sound" : "Unmute sound"}
          >
            <Svg width={22 * s} height={22 * s} viewBox="0 0 24 24">
              <Path
                d="M4 9v6h4l5 4V5L8 9zM17 9a4 4 0 0 1 0 6"
                stroke={soundOn ? "#FFFFFF" : "#8FA3C8"}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
              {!soundOn ? (
                <Path
                  d="M4 4l16 16"
                  stroke="#FFFFFF"
                  strokeWidth={2}
                  strokeLinecap="round"
                />
              ) : null}
            </Svg>
          </IconButton>
        </View>

        <View
          style={[
            styles.cardRow,
            {
              top: cardsTopY,
              left: boardLeft,
              right: width - boardLeft - boardSize,
              gap: cardGap,
              justifyContent: "space-between",
            },
          ]}
        >
          {rows.top.map((seat, i) => renderCard(seat, i, rows.top.length))}
        </View>

        <View
          style={[
            styles.boardWrap,
            {
              top: boardY - frameBorder,
              left: boardLeft - frameBorder,
              width: boardSize + frameBorder * 2,
              height: boardSize + frameBorder * 2,
              borderWidth: frameBorder,
              borderRadius: 10 * s,
              borderColor: "#DDBB59",
              backgroundColor: "#102B5D",
            },
          ]}
        >
          <View
            style={{
              width: boardSize,
              height: boardSize,
              borderRadius: 8 * s,
              overflow: "hidden",
            }}
          >
            <LudoBoard
              board={board}
              size={boardSize}
              seatColors={seatColors}
              names={boardNames}
              tokens={boardTokens}
              legalIds={legalIds}
              selectedId={selectedId}
              activeSeat={finished ? -1 : visibleTurnSeat}
              diceValue={lastDiceValue}
              totalDistance={totalDistance}
              onTokenPress={handleTokenPress}
              showTokens={false}
              stepHighlight={stepHighlight}
            />
            <GameEffects
              size={boardSize}
              cell={cellPx}
              effects={bursts}
              onDone={(id) =>
                setBursts((prev) => prev.filter((b) => b.id !== id))
              }
            />
          </View>
        </View>

        <View
          pointerEvents="box-none"
          style={{
            position: "absolute",
            top: boardY,
            left: boardLeft,
            width: boardSize,
            height: boardSize,
            zIndex: 40,
          }}
        >
          <BoardTokenLayer
            board={board}
            size={boardSize}
            seatColors={seatColors}
            tokens={boardTokens}
            legalIds={legalIds}
            selectedId={selectedId}
            totalDistance={totalDistance}
            onTokenPress={handleTokenPress}
          />
        </View>

        <View
          style={[
            styles.cardRow,
            {
              top: cardsBottomY,
              left: boardLeft,
              right: width - boardLeft - boardSize,
              gap: cardGap,
              justifyContent:
                playerCount === 2 && rows.bottom.length === 1
                  ? "flex-end"
                  : "space-between",
            },
          ]}
        >
          {rows.bottom.map((seat, i) =>
            renderCard(
              seat,
              i,
              rows.bottom.length,
              playerCount === 2 && rows.bottom.length === 1,
            ),
          )}
        </View>

        {showResult && (
          <View style={styles.overlay}>
            <View style={styles.menuCard}>
              <Text style={styles.saveTitle}>
                {standings[0]?.isUser ? "YOU WIN!" : "MATCH OVER"}
              </Text>
              {standings.map((row) => (
                <View key={row.place} style={styles.standingRow}>
                  <Text style={styles.standingPlace}>{row.place}</Text>
                  <View
                    style={[styles.standingDot, { backgroundColor: row.color }]}
                  />
                  <Text style={styles.standingName} numberOfLines={1}>
                    {row.name}
                  </Text>
                  <Text style={styles.standingHome}>{row.home}</Text>
                </View>
              ))}
              <TouchableOpacity
                style={[styles.menuButton, styles.resumeButton]}
                onPress={() => onMatchEnd(standings)}
              >
                <Text style={styles.menuButtonText}>Continue</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {showMenu && (
          <View style={styles.overlay}>
            <TouchableOpacity
              style={styles.overlayBackdrop}
              activeOpacity={1}
              onPress={() => setShowMenu(false)}
              accessibilityLabel="Close game menu"
            />
            <View style={styles.menuCard}>
              <Text style={styles.saveTitle}>GAME MENU</Text>
              <TouchableOpacity
                style={styles.menuButton}
                onPress={() => {
                  setShowMenu(false);
                  setSoundOn((on) => {
                    setSoundEnabled(!on);
                    return !on;
                  });
                }}
              >
                <Text style={styles.menuButtonText}>
                  {soundOn ? "Turn sound off" : "Turn sound on"}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.menuButton, styles.leaveButton]}
                onPress={() => {
                  setShowMenu(false);
                  setShowLeaveConfirm(true);
                }}
              >
                <Text style={styles.leaveButtonText}>Leave game</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.menuButton, styles.resumeButton]}
                onPress={() => setShowMenu(false)}
              >
                <Text style={styles.menuButtonText}>Resume</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {showLeaveConfirm && (
          <View style={styles.overlay}>
            <TouchableOpacity
              style={styles.overlayBackdrop}
              activeOpacity={1}
              onPress={() => setShowLeaveConfirm(false)}
              accessibilityLabel="Cancel leaving game"
            />
            <View style={styles.menuCard}>
              <Text style={styles.saveTitle}>
                {finished ? "Exit game?" : "Leave this match?"}
              </Text>
              <Text style={styles.leaveMessage}>
                {finished
                  ? "This match is over. Return to the home screen?"
                  : `${mySeat !== null ? nameOf(mySeat) : "You"} will leave. Their tokens are removed and the remaining players continue — leaving forfeits your seat and you finish last.`}
              </Text>
              <View style={styles.saveRow}>
                <TouchableOpacity
                  style={styles.saveCancel}
                  onPress={() => setShowLeaveConfirm(false)}
                >
                  <Text style={styles.saveCancelText}>Stay</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.leaveButton} onPress={onLeave}>
                  <Text style={styles.leaveButtonText}>
                    {finished ? "Exit" : "Leave"}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      </View>
    </GameBackground>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topBar: {
    position: "absolute",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  iconButton: {
    backgroundColor: "#0A1F57",
    borderWidth: 2,
    borderColor: "#F5B82E",
    alignItems: "center",
    justifyContent: "center",
  },
  pill: { flex: 1, marginHorizontal: 10, alignItems: "center" },
  pillText: {
    backgroundColor: "#0A1F57",
    color: "#DCE8FF",
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 13,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    overflow: "hidden",
  },
  cardRow: {
    position: "absolute",
    flexDirection: "row",
    alignItems: "center",
  },
  boardWrap: { position: "absolute" },
  boardFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderTopColor: "#DDBB59",
    backgroundColor: "#0E2551",
  },
  turnDot: {},
  toastText: {
    flex: 1,
    color: "#EAF2FF",
    fontFamily: "Nunito_800ExtraBold",
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 120,
  },
  overlayBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(4,12,30,0.72)",
  },
  menuCard: {
    width: "82%",
    backgroundColor: "#0F2A5C",
    borderRadius: 18,
    borderWidth: 2,
    borderColor: "#F5B82E",
    padding: 18,
    gap: 10,
  },
  saveTitle: {
    color: "#FFFFFF",
    fontFamily: "LilitaOne_400Regular",
    fontSize: 22,
    textAlign: "center",
  },
  menuButton: {
    backgroundColor: "#1B3E79",
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
  },
  menuButtonText: {
    color: "#FFFFFF",
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 15,
  },
  resumeButton: { backgroundColor: "#2BA3F5" },
  leaveButton: {
    backgroundColor: "#E53946",
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
  },
  leaveButtonText: {
    color: "#FFFFFF",
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 15,
  },
  leaveMessage: {
    color: "#DCE8FF",
    fontFamily: "Nunito_700Bold",
    fontSize: 13,
    textAlign: "center",
  },
  saveRow: { flexDirection: "row", gap: 10, justifyContent: "center" },
  saveCancel: {
    flex: 1,
    backgroundColor: "#1B3E79",
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
  },
  saveCancelText: {
    color: "#FFFFFF",
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 15,
  },
  standingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#0A1F57",
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  standingPlace: {
    color: "#F5B82E",
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 15,
    width: 18,
  },
  standingDot: { width: 10, height: 10, borderRadius: 5 },
  standingName: {
    flex: 1,
    color: "#FFFFFF",
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 14,
  },
  standingHome: {
    color: "#BFD3F7",
    fontFamily: "Nunito_700Bold",
    fontSize: 12,
  },
});
