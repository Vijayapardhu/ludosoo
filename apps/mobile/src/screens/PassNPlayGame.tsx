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
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import Svg, { Path } from "react-native-svg";
import {
  BASE_PROGRESS,
  applyForfeit,
  applyMove,
  applyRoll,
  createMatch,
  getRuleset,
  legalMoves,
  type MatchState,
  type RulesetId,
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
import { TopBanner } from "../components/ui/TopBanner";
import {
  defaultSaveId,
  saveGame,
  serializeMatchForSave,
} from "../offline/passNPlaySave";

/** Seat palette matching the classic corners: TL red, TR green, BR yellow, BL blue. */
const PLAYER_COLORS = [
  "#E53946",
  "#22A858",
  "#FFD21F",
  "#2BA3F5",
  "#9B5DE5",
  "#FF8A3C",
];

/** Ruleset per player count (engine rulesets are versioned; never invented here). */
function rulesetFor(count: number): RulesetId {
  if (count <= 4) return "classic-v1";
  if (count === 5) return "extended-5p-on-6p";
  return "extended-6p-v1";
}

type Props = {
  players: string[];
  seatColors?: string[];
  rulesetId?: RulesetId;
  initialState?: MatchState;
  onExit: () => void;
};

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

/** Card rows: seats 0..topCount above the board, the rest below (right side mirrored). */
function cardRows(count: number): { top: number[]; bottom: number[] } {
  const topCount = Math.ceil(count / 2);
  const top: number[] = [];
  for (let seat = 0; seat < topCount; seat++) top.push(seat);
  const bottom: number[] = [];
  for (let seat = count - 1; seat >= topCount; seat--) bottom.push(seat);
  return { top, bottom };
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

export function PassNPlayGame({
  players,
  seatColors,
  rulesetId,
  initialState,
  onExit,
}: Props): React.ReactNode {
  const playerCount = players.length;
  const activeRuleset = rulesetId ?? rulesetFor(playerCount);

  const [state, setState] = useState<MatchState | null>(() => {
    if (initialState) return initialState;
    const result = createMatch({
      rulesetId: activeRuleset,
      playerIds: players,
    });
    return result.ok ? result.value : null;
  });
  const [lastDiceValue, setLastDiceValue] = useState<number | null>(
    () => initialState?.turn.roll ?? null,
  );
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
  const [showSavePanel, setShowSavePanel] = useState(false);
  const [saveId, setSaveId] = useState(defaultSaveId());
  const [soundOn, setSoundOn] = useState(true);
  const burstId = useRef(0);
  const stepId = useRef(0);
  const rollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resultHoldTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bannerTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingMoveState = useRef<MatchState | null>(null);
  const pendingForfeitSeat = useRef<number | null>(null);
  const winPlayed = useRef(false);
  const lastSeat = useRef<number | null>(null);
  const starLanding = useRef(false);
  const captureBonus = useRef(false);

  const { width, height } = useWindowDimensions();

  const board = useMemo(() => buildBoard(playerCount), [playerCount]);
  const totalDistance = getRuleset(activeRuleset)?.totalDistance ?? 57;

  const currentSeat = state?.turn.seat ?? 0;
  const phase = state?.turn.phase ?? "ROLL";
  const finished = state ? state.status !== "IN_PROGRESS" : false;
  const onDiceSettled = useCallback(() => {
    playSfx("diceLand");
    haptic("diceLand");
  }, []);
  const palette =
    seatColors && seatColors.length > 0 ? seatColors : PLAYER_COLORS;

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

  /* Reserve every fixed element first; the square board uses only the space
     left by both the usable width and the vertical gameplay stack. The panel
     gap above and below the board must match, so solve it in two passes. */
  const reservedBase = safeTop + safeBottom + topControlsH + 2 * panelH;
  const maxByWidth = Math.max(0, width - 2 * cardMargin);
  let boardSize = Math.min(
    maxByWidth,
    Math.max(0, height - reservedBase - 2 * gap),
  );
  let pxPerUnit = boardSize / board.units;
  let cellPx = board.cell * pxPerUnit;
  /* A pin standing on the top row rises past the board edge; keep that
     headroom free so the cards are never covered. */
  let boardGap = Math.max(gap, 1.1 * cellPx);
  boardSize = Math.min(
    maxByWidth,
    Math.max(0, height - reservedBase - 2 * boardGap),
  );
  pxPerUnit = boardSize / board.units;
  cellPx = board.cell * pxPerUnit;
  boardGap = Math.max(gap, 1.1 * cellPx);
  const boardLeft = (width - boardSize) / 2;
  const frameBorder = 1.4 * s;
  const cardWidth = (playerCount === 4 ? 138 : 120) * s;
  const cardGap = gap;
  const bottomPanelGap = boardGap;

  const clusterHeight = 2 * panelH + boardSize + boardGap + bottomPanelGap;
  const freeVerticalSpace = Math.max(
    0,
    height - safeBottom - layoutTop - clusterHeight,
  );
  const clusterTop = layoutTop + freeVerticalSpace / 2;
  const cardsTopY = clusterTop;
  const boardY = cardsTopY + panelH + boardGap;
  const cardsBottomY = boardY + boardSize + bottomPanelGap;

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

  const forfeitSeat = useCallback(
    (source: MatchState, seat: number): void => {
      const result = applyForfeit(source, seat);
      if (!result.ok) return;
      setState(result.value);
      setSelectedId(null);
      setBanner(`${players[seat] ?? `Player ${seat + 1}`} left the match`);
      if (bannerTimer.current) clearTimeout(bannerTimer.current);
      bannerTimer.current = setTimeout(() => {
        setBanner(null);
        bannerTimer.current = null;
      }, 2200);
    },
    [players],
  );

  const { overrides, animating, runMove, clear } = useMoveAnimation({
    onStep: (progress, seat) => {
      const point = tokenPoint(board, seat, progress, 0);
      setStepHighlight({
        x: point.x * pxPerUnit,
        y: point.y * pxPerUnit,
        color:
          palette[seat % palette.length] ??
          PLAYER_COLORS[seat % PLAYER_COLORS.length]!,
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
      const completedState = pendingMoveState.current;
      const leavingSeat = pendingForfeitSeat.current;
      pendingMoveState.current = null;
      pendingForfeitSeat.current = null;
      setStepHighlight(null);
      if (starLanding.current) {
        starLanding.current = false;
        playSfx("star");
        haptic("light");
      }
      if (completedState && leavingSeat !== null) {
        forfeitSeat(completedState, leavingSeat);
      } else if (completedState) {
        setState(completedState);
      }
      setSelectedId(null);
      if (leavingSeat !== null) return;
      if (captureBonus.current) {
        captureBonus.current = false;
        setBanner("Captured — roll again!");
        if (bannerTimer.current) clearTimeout(bannerTimer.current);
        bannerTimer.current = setTimeout(() => {
          setBanner(null);
          bannerTimer.current = null;
        }, 1600);
        return;
      }
      setBanner(null);
    },
  });

  const moves =
    state &&
    phase === "MOVE" &&
    state.turn.roll !== null &&
    !animating &&
    rollingSeat === null
      ? legalMoves(state, currentSeat, state.turn.roll)
      : [];

  const boardTokens: BoardToken[] = useMemo(() => {
    if (!state) return [];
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
    if (!state || animating) return new Set<string>();
    const set = new Set<string>();
    for (const tokenId of moves) set.add(`${currentSeat}-${tokenId}`);
    return set;
  }, [moves, currentSeat, animating, state]);

  // turn-change feedback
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
      return;
    }
  }, [currentSeat, animating, rollingSeat, resultHoldSeat, finished]);

  // victory feedback
  useEffect(() => {
    if (finished && !winPlayed.current) {
      winPlayed.current = true;
      playSfx("win");
      haptic("success");
    }
  }, [finished]);

  useEffect(
    () => () => {
      if (rollTimer.current) clearTimeout(rollTimer.current);
      if (resultHoldTimer.current) clearTimeout(resultHoldTimer.current);
      if (bannerTimer.current) clearTimeout(bannerTimer.current);
      clear();
    },
    [clear],
  );

  const doRoll = useCallback(() => {
    if (!state || animating || rollingSeat !== null || resultHoldSeat !== null)
      return;
    if (state.turn.phase !== "ROLL" || state.status !== "IN_PROGRESS") return;
    const seat = state.turn.seat;
    // Offline pass-and-play supplies the roll locally; the engine validates it.
    const value = 1 + Math.floor(Math.random() * 6);
    const result = applyRoll(state, { type: "ROLL", seat, roll: value });
    if (!result.ok) return;
    setSelectedId(null);
    setBanner(null);
    setResultHoldSeat(null);
    if (resultHoldTimer.current) clearTimeout(resultHoldTimer.current);
    setState(result.value);
    setRollingSeat(seat);
    playSfx("dice");
    haptic("diceRoll");
    if (rollTimer.current) clearTimeout(rollTimer.current);
    rollTimer.current = setTimeout(() => {
      setLastDiceValue(value);
      setRollingSeat(null);
      rollTimer.current = null;
      const leavingSeat = pendingForfeitSeat.current;
      if (leavingSeat !== null) {
        pendingForfeitSeat.current = null;
        forfeitSeat(result.value, leavingSeat);
        return;
      }
      const passed =
        result.value.turn.phase === "ROLL" && result.value.turn.seat !== seat;
      if (passed) {
        setResultHoldSeat(seat);
        setBanner("No legal move — passing turn soon");
        if (bannerTimer.current) clearTimeout(bannerTimer.current);
        bannerTimer.current = setTimeout(() => {
          setBanner(null);
          bannerTimer.current = null;
        }, 2200);
        if (resultHoldTimer.current) clearTimeout(resultHoldTimer.current);
        resultHoldTimer.current = setTimeout(() => {
          setResultHoldSeat(null);
          resultHoldTimer.current = null;
        }, 900);
      }
    }, DICE_ROLL_DURATION_MS + 40);
  }, [state, animating, rollingSeat, resultHoldSeat, forfeitSeat]);

  const doMove = useCallback(
    (tokenId: number) => {
      if (!state || animating || pendingMoveState.current) return;
      const seat = state.turn.seat;
      const before = state;
      const result = applyMove(state, { type: "MOVE", seat, tokenId });
      if (!result.ok) return;
      const after = result.value;

      const tokenProgress = (s: MatchState, tokenIdToFind: number) => {
        const player = s.players.find((p) => p.seat === seat);
        const token = player?.tokens.find((t) => t.id === tokenIdToFind);
        if (!token) return -1;
        return token.progress === BASE_PROGRESS ? -1 : Number(token.progress);
      };

      const fromProgress = tokenProgress(before, tokenId);
      const toProgress = Math.max(0, tokenProgress(after, tokenId));

      const captures: CaptureInput[] = [];
      for (const player of after.players) {
        if (player.seat === seat) continue;
        const prevPlayer = before.players.find((p) => p.seat === player.seat);
        for (const token of player.tokens) {
          if (token.progress !== BASE_PROGRESS) continue;
          const prev = prevPlayer?.tokens.find((t) => t.id === token.id);
          if (prev && prev.progress !== BASE_PROGRESS) {
            captures.push({
              id: `${player.seat}-${token.id}`,
              seat: player.seat,
              fromProgress: Number(prev.progress),
            });
          }
        }
      }

      const reachedHome = toProgress >= totalDistance;
      starLanding.current =
        captures.length === 0 &&
        !reachedHome &&
        landsOnStar(board, seat, toProgress);
      captureBonus.current =
        captures.length > 0 &&
        after.status === "IN_PROGRESS" &&
        after.turn.seat === seat &&
        after.turn.phase === "ROLL";

      if (fromProgress >= 0) {
        addBurst(
          seat,
          Math.max(fromProgress, 0),
          palette[seat % palette.length],
          1.1,
        );
      }
      if (reachedHome) {
        addBurst(seat, toProgress, "#FFD75E", 2.7);
      }
      captures.forEach((capture) => {
        const seatOfCapture = Number(capture.id.split("-")[0]);
        addBurst(
          seatOfCapture,
          capture.fromProgress,
          palette[seatOfCapture % palette.length],
          2.3,
        );
      });

      pendingMoveState.current = after;
      setSelectedId(null);
      if (reachedHome) setBanner(`${players[seat] ?? "Player"} token home!`);
      void runMove({
        tokenId: `${seat}-${tokenId}`,
        seat,
        fromProgress,
        toProgress,
        captures,
        reachedHome,
      });
    },
    [
      state,
      animating,
      totalDistance,
      palette,
      players,
      addBurst,
      runMove,
      board,
    ],
  );

  const handleTokenPress = useCallback(
    (id: string) => {
      if (!legalIds.has(id) || animating || pendingMoveState.current) return;
      const tokenId = Number(id.split("-")[1]);
      if (!Number.isFinite(tokenId)) return;
      setSelectedId(id);
      playSfx("pickup");
      haptic("selection");
      doMove(tokenId);
    },
    [legalIds, animating, doMove],
  );

  /* Only one token can move: pick it automatically instead of waiting for a tap. */
  const autoPickedKey = useRef<string | null>(null);
  const autoPickTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!state || moves.length !== 1) return;
    if (animating || rollingSeat !== null || resultHoldSeat !== null) return;
    if (pendingMoveState.current) return;
    const key = `${state.matchSequence}:${currentSeat}:${moves[0]}`;
    if (autoPickedKey.current === key) return;
    autoPickedKey.current = key;
    if (autoPickTimer.current) clearTimeout(autoPickTimer.current);
    autoPickTimer.current = setTimeout(() => {
      autoPickTimer.current = null;
      handleTokenPress(`${currentSeat}-${moves[0]}`);
    }, 420);
    return () => {
      if (autoPickTimer.current) {
        clearTimeout(autoPickTimer.current);
        autoPickTimer.current = null;
      }
    };
  }, [
    state,
    moves,
    animating,
    rollingSeat,
    resultHoldSeat,
    currentSeat,
    handleTokenPress,
  ]);

  const openSavePanel = useCallback(() => {
    if (animating || rollingSeat !== null || resultHoldSeat !== null) return;
    setSaveId(defaultSaveId());
    setShowSavePanel(true);
  }, [animating, rollingSeat, resultHoldSeat]);

  const openGameMenu = useCallback(() => {
    if (pendingForfeitSeat.current !== null) return;
    setShowMenu(true);
  }, []);

  const confirmLeave = useCallback(() => {
    if (!state || finished) {
      setShowLeaveConfirm(false);
      setShowMenu(false);
      onExit();
      return;
    }
    const leavingSeat = resultHoldSeat ?? rollingSeat ?? currentSeat;
    setShowLeaveConfirm(false);
    setShowMenu(false);
    if (resultHoldTimer.current) clearTimeout(resultHoldTimer.current);
    setResultHoldSeat(null);
    if (animating || rollingSeat !== null || pendingMoveState.current) {
      pendingForfeitSeat.current = leavingSeat;
      return;
    }
    forfeitSeat(state, leavingSeat);
  }, [
    state,
    finished,
    onExit,
    rollingSeat,
    resultHoldSeat,
    currentSeat,
    animating,
    forfeitSeat,
  ]);

  useEffect(() => {
    if (!showMenu && !showSavePanel && !showLeaveConfirm) return;
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        if (showLeaveConfirm) setShowLeaveConfirm(false);
        else if (showSavePanel) setShowSavePanel(false);
        else setShowMenu(false);
        return true;
      },
    );
    return () => subscription.remove();
  }, [showLeaveConfirm, showMenu, showSavePanel]);

  const confirmSave = useCallback(async () => {
    if (!state) return onExit();
    await saveGame({
      id: saveId.trim() || defaultSaveId(),
      matchStateJson: serializeMatchForSave(state),
      playerNames: players,
    });
    onExit();
  }, [state, players, onExit, saveId]);

  if (!state) {
    return (
      <View style={styles.root}>
        <Text style={styles.err}>Could not start game.</Text>
      </View>
    );
  }

  const rows = cardRows(state.players.length);
  const boardSeatColors = Array.from(
    { length: board.n },
    (_, seat) => palette[seat % palette.length],
  );
  const visibleTurnSeat = resultHoldSeat ?? rollingSeat ?? currentSeat;
  const renderCard = (
    seat: number,
    index: number,
    rowLength: number,
    forceMirror = false,
  ) => {
    if (seat >= playerCount) return <View key={seat} style={{ flex: 1 }} />;
    const departed =
      state.players.find((player) => player.seat === seat)?.forfeited === true;
    const visibleSeat = visibleTurnSeat;
    const active = seat === visibleSeat && !finished && !departed;
    const mirrored =
      forceMirror || (rowLength > 1 && index >= Math.ceil(rowLength / 2));
    return (
      <PlayerCard
        key={seat}
        color={palette[seat % palette.length]}
        active={active}
        diceValue={active ? lastDiceValue : null}
        rolling={rollingSeat === seat}
        diceDisabled={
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
          rollingSeat === null &&
          resultHoldSeat === null &&
          phase === "ROLL"
        }
        onDicePress={active ? doRoll : undefined}
        onDiceSettled={active ? onDiceSettled : undefined}
        mirrored={mirrored}
        width={cardWidth}
        scale={s}
      />
    );
  };

  const bannerTone =
    banner && /Captured|home!/.test(banner)
      ? "success"
      : banner && banner.startsWith("No legal")
        ? "warn"
        : banner && banner.includes("left the match")
          ? "warn"
          : "info";

  return (
    <GameBackground>
      <View style={[styles.root, { paddingTop: StatusBar.currentHeight ?? 0 }]}>
        <TopBanner
          message={banner}
          tone={bannerTone}
          top={topBarY + topControlsH + gap}
          onDismiss={() => setBanner(null)}
          scale={s}
        />
        {/* top bar: menu · mode pill · sound */}
        <View
          style={[styles.topBar, { top: topBarY, left: 16 * s, right: 16 * s }]}
        >
          <IconButton onPress={openGameMenu} size={44 * s} label="Menu">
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
              Pass N Play · {playerCount} players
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

        {/* top player cards */}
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

        {/* board */}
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
              shadowColor: "#06142B",
              shadowOpacity: 0.28,
              shadowRadius: 8,
              shadowOffset: { width: 0, height: 4 },
              elevation: 5,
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
              seatColors={boardSeatColors}
              names={players}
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

        {/* token layer: outside the clipped frame so edge pins are never cut */}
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
            seatColors={boardSeatColors}
            tokens={boardTokens}
            legalIds={legalIds}
            selectedId={selectedId}
            totalDistance={totalDistance}
            onTokenPress={handleTokenPress}
          />
        </View>

        {/* bottom player cards */}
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

        {finished && (
          <View style={styles.victory}>
            <Text style={styles.victoryTitle}>VICTORY!</Text>
            <Text style={styles.victorySub}>
              {state.placements
                .map((seat) => players[seat] ?? `P${seat + 1}`)
                .join("  ›  ") || "—"}
            </Text>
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
                disabled={animating || rollingSeat !== null}
                onPress={() => {
                  setShowMenu(false);
                  openSavePanel();
                }}
              >
                <Text style={styles.menuButtonText}>Save game</Text>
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
                  ? "This match is over. Return to the game menu?"
                  : `${players[rollingSeat ?? currentSeat] ?? `Player ${(rollingSeat ?? currentSeat) + 1}`} will leave. Their tokens are removed and the remaining players continue.`}
              </Text>
              <View style={styles.saveRow}>
                <TouchableOpacity
                  style={styles.saveCancel}
                  onPress={() => setShowLeaveConfirm(false)}
                >
                  <Text style={styles.saveCancelText}>Stay</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.leaveButton}
                  onPress={confirmLeave}
                >
                  <Text style={styles.leaveButtonText}>
                    {finished ? "Exit" : "Leave"}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}

        {showSavePanel && (
          <View style={styles.overlay}>
            <View style={styles.saveCard}>
              <Text style={styles.saveTitle}>
                Do you want to save the game?
              </Text>
              <Text style={styles.saveLabel}>Save name</Text>
              <TextInput
                style={styles.saveInput}
                value={saveId}
                onChangeText={setSaveId}
                placeholder="DDMMYY-HH:MM"
                placeholderTextColor="#9CC2FF"
              />
              <Text style={styles.saveHint}>
                Default format DDMMYY-HH:MM · you can change it
              </Text>
              <View style={styles.saveRow}>
                <TouchableOpacity
                  style={styles.saveCancel}
                  onPress={() => setShowSavePanel(false)}
                >
                  <Text style={styles.saveCancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.saveSkip} onPress={onExit}>
                  <Text style={styles.saveSkipText}>Don't save</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.saveConfirm}
                  onPress={confirmSave}
                >
                  <Text style={styles.saveConfirmText}>Save</Text>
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
  err: { color: "#fff", padding: 24, fontFamily: "Nunito_700Bold" },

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
  pill: {
    flex: 1,
    marginHorizontal: 10,
    alignItems: "center",
  },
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
    borderTopColor: "rgba(245,184,46,0.5)",
    overflow: "hidden",
  },
  turnDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  toastText: {
    flex: 1,
    color: "#FFFFFF",
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 13,
  },
  rollHintText: {
    color: "#F5B82E",
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 12,
  },

  victory: {
    position: "absolute",
    top: "38%",
    alignSelf: "center",
    paddingHorizontal: 26,
    paddingVertical: 18,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: "#FFD75E",
    backgroundColor: "rgba(9,20,44,0.94)",
    alignItems: "center",
    shadowColor: "#FFD75E",
    shadowOpacity: 0.6,
    shadowRadius: 18,
    elevation: 12,
  },
  victoryTitle: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 30,
    color: "#FFD75E",
    letterSpacing: 2,
  },
  victorySub: {
    fontFamily: "Nunito_700Bold",
    fontSize: 13,
    color: "#DCE8FF",
    marginTop: 6,
  },

  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(2,6,16,0.72)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    /* above the board token layer (zIndex 40) so tokens never paint on the menu */
    zIndex: 120,
    elevation: 24,
  },
  overlayBackdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  menuCard: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: "#122A5C",
    borderRadius: 20,
    borderWidth: 2,
    borderColor: "#DDBB59",
    padding: 20,
    gap: 10,
  },
  menuButton: {
    minHeight: 46,
    flex: 1,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "#7797D0",
    backgroundColor: "#173F9E",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
  },
  menuButtonText: {
    color: "#FFFFFF",
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 14,
  },
  leaveButton: {
    flex: 1,
    minHeight: 46,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "#FF8A96",
    backgroundColor: "#732B43",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
  },
  leaveButtonText: {
    color: "#FFE0E4",
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 14,
  },
  leaveMessage: {
    color: "#DCE8FF",
    fontFamily: "Nunito_700Bold",
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
    marginBottom: 8,
  },
  resumeButton: {
    borderColor: "#DDBB59",
    backgroundColor: "#1B4D9C",
  },
  saveCard: {
    width: "100%",
    backgroundColor: "#122A5C",
    borderRadius: 20,
    borderWidth: 3,
    borderColor: "#FFD75E",
    padding: 20,
  },
  saveTitle: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 18,
    color: "#FFD75E",
    textAlign: "center",
    marginBottom: 14,
  },
  saveLabel: {
    color: "#DCE8FF",
    fontFamily: "Nunito_700Bold",
    fontSize: 12,
    marginBottom: 6,
  },
  saveInput: {
    height: 48,
    borderRadius: 12,
    backgroundColor: "#F4F7FF",
    paddingHorizontal: 12,
    color: "#12203a",
    fontFamily: "Nunito_700Bold",
    borderWidth: 2,
    borderColor: "#7FA4F5",
  },
  saveHint: {
    color: "#A9C0EA",
    fontFamily: "Nunito_700Bold",
    fontSize: 11,
    marginTop: 6,
    marginBottom: 14,
  },
  saveRow: { flexDirection: "row", gap: 8 },
  saveCancel: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#7FA4F5",
    backgroundColor: "#173F9E",
    alignItems: "center",
    justifyContent: "center",
  },
  saveCancelText: { color: "#fff", fontFamily: "Nunito_700Bold" },
  saveSkip: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#FF8A96",
    backgroundColor: "#173F9E",
    alignItems: "center",
    justifyContent: "center",
  },
  saveSkipText: { color: "#FF8A96", fontFamily: "Nunito_700Bold" },
  saveConfirm: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#FFF3C2",
    backgroundColor: "#FFD75E",
    alignItems: "center",
    justifyContent: "center",
  },
  saveConfirmText: { color: "#3A2705", fontFamily: "Nunito_700Bold" },
});
