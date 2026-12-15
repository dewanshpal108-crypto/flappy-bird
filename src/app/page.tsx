"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type GameStatus = "ready" | "playing" | "gameover";
type Pipe = { x: number; gapY: number; scored: boolean };

const WORLD_WIDTH = 480;
const WORLD_HEIGHT = 720;
const BIRD_X = 138;
const BIRD_SIZE = 38;
const PIPE_WIDTH = 78;
const PIPE_GAP = 180;
const GROUND_HEIGHT = 78;

export default function Home() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const statusRef = useRef<GameStatus>("ready");
  const birdYRef = useRef(WORLD_HEIGHT * 0.42);
  const birdVRef = useRef(0);
  const pipesRef = useRef<Pipe[]>([]);
  const scoreRef = useRef(0);
  const frameRef = useRef(0);
  const groundOffsetRef = useRef(0);
  const lastTimeRef = useRef(0);
  const [status, setStatus] = useState<GameStatus>("ready");
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() =>
    typeof window === "undefined"
      ? 0
      : Number(window.localStorage.getItem("flappy-best") || 0),
  );

  const resetGame = useCallback(() => {
    birdYRef.current = WORLD_HEIGHT * 0.42;
    birdVRef.current = 0;
    pipesRef.current = [];
    scoreRef.current = 0;
    setScore(0);
  }, []);

  const startOrFlap = useCallback(() => {
    if (statusRef.current === "gameover") {
      resetGame();
      statusRef.current = "playing";
      setStatus("playing");
    } else if (statusRef.current === "ready") {
      statusRef.current = "playing";
      setStatus("playing");
    }
    birdVRef.current = -430;
  }, [resetGame]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === "Space" || event.code === "ArrowUp") {
        event.preventDefault();
        startOrFlap();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [startOrFlap]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = WORLD_WIDTH * dpr;
      canvas.height = WORLD_HEIGHT * dpr;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const draw = (time: number) => {
      const delta = Math.min((time - lastTimeRef.current) / 1000 || 0, 0.032);
      lastTimeRef.current = time;

      if (statusRef.current === "playing") {
        birdVRef.current += 1180 * delta;
        birdYRef.current += birdVRef.current * delta;

        if (pipesRef.current.length === 0 ||
          pipesRef.current[pipesRef.current.length - 1].x < WORLD_WIDTH - 230) {
          const margin = 115;
          const gapY = margin + Math.random() *
            (WORLD_HEIGHT - GROUND_HEIGHT - margin * 2 - PIPE_GAP);
          pipesRef.current.push({ x: WORLD_WIDTH + 20, gapY, scored: false });
        }

        for (const pipe of pipesRef.current) {
          pipe.x -= 190 * delta;
          if (!pipe.scored && pipe.x + PIPE_WIDTH < BIRD_X) {
            pipe.scored = true;
            scoreRef.current += 1;
            setScore(scoreRef.current);
            setBest((current) => {
              if (scoreRef.current <= current) return current;
              window.localStorage.setItem("flappy-best", String(scoreRef.current));
              return scoreRef.current;
            });
          }
        }
        pipesRef.current = pipesRef.current.filter((pipe) => pipe.x + PIPE_WIDTH > -20);

        const birdLeft = BIRD_X - BIRD_SIZE / 2;
        const birdRight = BIRD_X + BIRD_SIZE / 2;
        const birdTop = birdYRef.current - BIRD_SIZE / 2;
        const birdBottom = birdYRef.current + BIRD_SIZE / 2;
        const hitPipe = pipesRef.current.some(
          (pipe) =>
            birdRight > pipe.x &&
            birdLeft < pipe.x + PIPE_WIDTH &&
            (birdTop < pipe.gapY - PIPE_GAP / 2 ||
              birdBottom > pipe.gapY + PIPE_GAP / 2),
        );
        if (hitPipe || birdTop < 0 || birdBottom > WORLD_HEIGHT - GROUND_HEIGHT) {
          statusRef.current = "gameover";
          setStatus("gameover");
        }
      }

      const sky = context.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
      sky.addColorStop(0, "#71c9ef");
      sky.addColorStop(0.7, "#b8edf5");
      sky.addColorStop(1, "#e9f8dc");
      context.fillStyle = sky;
      context.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

      context.fillStyle = "rgba(255,255,255,.62)";
      context.beginPath();
      context.arc(92, 126, 34, 0, Math.PI * 2);
      context.arc(125, 126, 48, 0, Math.PI * 2);
      context.arc(164, 126, 31, 0, Math.PI * 2);
      context.fill();
      context.fillRect(92, 126, 72, 28);

      context.fillStyle = "rgba(255,255,255,.42)";
      context.beginPath();
      context.arc(355, 94, 24, 0, Math.PI * 2);
      context.arc(380, 94, 34, 0, Math.PI * 2);
      context.arc(408, 94, 22, 0, Math.PI * 2);
      context.fill();
      context.fillRect(355, 94, 53, 20);

      for (const pipe of pipesRef.current) {
        const topHeight = pipe.gapY - PIPE_GAP / 2;
        const bottomY = pipe.gapY + PIPE_GAP / 2;
        context.fillStyle = "#43ad57";
        context.fillRect(pipe.x, 0, PIPE_WIDTH, topHeight);
        context.fillStyle = "#78cf63";
        context.fillRect(pipe.x + 7, 0, 14, topHeight);
        context.fillStyle = "#287d45";
        context.fillRect(pipe.x - 7, topHeight - 28, PIPE_WIDTH + 14, 28);
        context.fillStyle = "#43ad57";
        context.fillRect(pipe.x, bottomY, PIPE_WIDTH, WORLD_HEIGHT - GROUND_HEIGHT - bottomY);
        context.fillStyle = "#78cf63";
        context.fillRect(pipe.x + 7, bottomY, 14, WORLD_HEIGHT - GROUND_HEIGHT - bottomY);
        context.fillStyle = "#287d45";
        context.fillRect(pipe.x - 7, bottomY, PIPE_WIDTH + 14, 28);
      }

      context.fillStyle = "#8bc34a";
      context.fillRect(0, WORLD_HEIGHT - GROUND_HEIGHT, WORLD_WIDTH, 18);
      context.fillStyle = "#d9bd72";
      context.fillRect(0, WORLD_HEIGHT - GROUND_HEIGHT + 18, WORLD_WIDTH, GROUND_HEIGHT - 18);
      context.fillStyle = "rgba(255,255,255,.28)";
      groundOffsetRef.current = (groundOffsetRef.current + 1.5 * delta) % 40;
      for (let x = -40 + groundOffsetRef.current; x < WORLD_WIDTH; x += 40) {
        context.beginPath();
        context.moveTo(x, WORLD_HEIGHT - GROUND_HEIGHT + 18);
        context.lineTo(x + 18, WORLD_HEIGHT - GROUND_HEIGHT + 18);
        context.lineTo(x + 2, WORLD_HEIGHT - 18);
        context.lineTo(x - 16, WORLD_HEIGHT - 18);
        context.fill();
      }

      const angle = statusRef.current === "playing"
        ? Math.max(-0.45, Math.min(1.05, birdVRef.current / 700))
        : -0.12;
      context.save();
      context.translate(BIRD_X, birdYRef.current);
      context.rotate(angle);
      context.fillStyle = "#f7cf3b";
      context.beginPath();
      context.ellipse(0, 0, BIRD_SIZE * 0.58, BIRD_SIZE * 0.48, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = "#eaa51c";
      context.beginPath();
      context.ellipse(-10, 8, 17, 8, -0.18, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = "#fff";
      context.beginPath();
      context.arc(12, -9, 10, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = "#26324a";
      context.beginPath();
      context.arc(16, -9, 4, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = "#ef7046";
      context.beginPath();
      context.moveTo(18, 2);
      context.lineTo(35, 8);
      context.lineTo(18, 13);
      context.closePath();
      context.fill();
      context.restore();

      if (statusRef.current === "playing") {
        context.fillStyle = "rgba(38,50,74,.78)";
        context.font = "900 48px Arial";
        context.textAlign = "center";
        context.fillText(String(scoreRef.current), WORLD_WIDTH / 2, 78);
      }

      frameRef.current = requestAnimationFrame(draw);
    };

    frameRef.current = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frameRef.current);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <main className="game-shell" onPointerDown={startOrFlap}>
      <section className="game-card" aria-label="Flappy Bird game">
        <canvas
          ref={canvasRef}
          className="game-canvas"
          width={WORLD_WIDTH}
          height={WORLD_HEIGHT}
          aria-label="Game canvas"
        />

        {status === "ready" && (
          <div className="overlay ready-overlay">
            <div className="brand">
              <span>FLAPPY</span>
              <strong>BIRD</strong>
            </div>
            <button className="play-button" type="button" onClick={(event) => {
              event.stopPropagation();
              startOrFlap();
            }}>
              <span className="play-icon">▶</span>
              Play
            </button>
            <p>Tap, click, or press Space</p>
          </div>
        )}

        {status === "gameover" && (
          <div className="overlay gameover-overlay">
            <div className="gameover-title">Game Over</div>
            <div className="score-card">
              <div><span>Score</span><strong>{score}</strong></div>
              <div><span>Best</span><strong>{best}</strong></div>
            </div>
            <button className="play-button" type="button" onClick={(event) => {
              event.stopPropagation();
              startOrFlap();
            }}>
              <span className="play-icon">↻</span>
              Again
            </button>
          </div>
        )}

        {status === "playing" && <div className="mobile-hint">Tap anywhere to flap</div>}
      </section>
    </main>
  );
}
