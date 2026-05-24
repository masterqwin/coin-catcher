import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

const GAME_WIDTH = 720;
const GAME_HEIGHT = 520;
const BASKET_WIDTH = 96;
const BASKET_HEIGHT = 58;
const COIN_SIZE = 42;
const BASKET_Y = GAME_HEIGHT - 76;
const BASKET_STEP = 34;
const STARTING_HEARTS = 3;

function randomCoinX() {
  return Math.floor(Math.random() * (GAME_WIDTH - COIN_SIZE));
}

function createCoin() {
  return {
    x: randomCoinX(),
    y: -COIN_SIZE,
    speed: 3.2 + Math.random() * 1.8,
  };
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function useCoinCatcherGame() {
  const [basketX, setBasketX] = useState((GAME_WIDTH - BASKET_WIDTH) / 2);
  const [coin, setCoin] = useState(createCoin);
  const [score, setScore] = useState(0);
  const [hearts, setHearts] = useState(STARTING_HEARTS);
  const [isGameOver, setIsGameOver] = useState(false);
  const keysPressed = useRef(new Set());
  const lastFrame = useRef(0);

  const moveBasket = useCallback((direction) => {
    setBasketX((current) =>
      clamp(current + direction * BASKET_STEP, 0, GAME_WIDTH - BASKET_WIDTH),
    );
  }, []);

  const restartGame = useCallback(() => {
    setBasketX((GAME_WIDTH - BASKET_WIDTH) / 2);
    setCoin(createCoin());
    setScore(0);
    setHearts(STARTING_HEARTS);
    setIsGameOver(false);
    keysPressed.current.clear();
    lastFrame.current = 0;
  }, []);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        keysPressed.current.add(event.key);
        moveBasket(event.key === 'ArrowLeft' ? -1 : 1);
      }

      if (event.key === 'Enter' && isGameOver) {
        restartGame();
      }
    };

    const handleKeyUp = (event) => {
      keysPressed.current.delete(event.key);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [isGameOver, moveBasket, restartGame]);

  useEffect(() => {
    let animationFrame;

    const tick = (time) => {
      if (!lastFrame.current) {
        lastFrame.current = time;
      }

      const delta = Math.min((time - lastFrame.current) / 16.67, 2);
      lastFrame.current = time;

      if (!isGameOver) {
        setBasketX((current) => {
          const left = keysPressed.current.has('ArrowLeft') ? -1 : 0;
          const right = keysPressed.current.has('ArrowRight') ? 1 : 0;
          return clamp(
            current + (left + right) * BASKET_STEP * 0.55 * delta,
            0,
            GAME_WIDTH - BASKET_WIDTH,
          );
        });

        setCoin((currentCoin) => {
          const nextCoin = {
            ...currentCoin,
            y: currentCoin.y + currentCoin.speed * delta,
          };

          const coinCenterX = nextCoin.x + COIN_SIZE / 2;
          const coinBottom = nextCoin.y + COIN_SIZE;
          const basketLeft = basketX + 10;
          const basketRight = basketX + BASKET_WIDTH - 10;
          const basketTop = BASKET_Y + 8;
          const caught =
            coinBottom >= basketTop &&
            nextCoin.y <= BASKET_Y + BASKET_HEIGHT &&
            coinCenterX >= basketLeft &&
            coinCenterX <= basketRight;

          if (caught) {
            setScore((current) => current + 1);
            return createCoin();
          }

          if (nextCoin.y > GAME_HEIGHT) {
            setHearts((current) => {
              const nextHearts = current - 1;
              if (nextHearts <= 0) {
                setIsGameOver(true);
              }
              return Math.max(nextHearts, 0);
            });
            return createCoin();
          }

          return nextCoin;
        });
      }

      animationFrame = requestAnimationFrame(tick);
    };

    animationFrame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animationFrame);
  }, [basketX, isGameOver]);

  return {
    basketX,
    coin,
    score,
    hearts,
    isGameOver,
    moveBasket,
    restartGame,
  };
}

function GameHeader({ score, hearts, onRestart }) {
  return (
    <header className="game-header">
      <h1>
        <span aria-hidden="true">🪙</span>
        Coin Catcher
      </h1>
      <div className="score-card">Score: {score}</div>
      <div className="hearts" aria-label={`${hearts} hearts remaining`}>
        {Array.from({ length: STARTING_HEARTS }, (_, index) => (
          <span className={index >= hearts ? 'lost-heart' : ''} key={index}>
            ❤️
          </span>
        ))}
      </div>
      <button className="restart-button" onClick={onRestart}>
        Restart
      </button>
    </header>
  );
}

function GameArea({ basketX, coin, score, hearts, isGameOver, onRestart }) {
  const styleVars = useMemo(
    () => ({
      '--basket-left': `${(basketX / GAME_WIDTH) * 100}%`,
      '--coin-left': `${(coin.x / GAME_WIDTH) * 100}%`,
      '--coin-top': `${(coin.y / GAME_HEIGHT) * 100}%`,
    }),
    [basketX, coin.x, coin.y],
  );

  return (
    <main className="game-area" style={styleVars}>
      <div className="sun" aria-hidden="true">
        ☀️
      </div>
      <div className="cloud cloud-large" aria-hidden="true" />
      <div className="cloud cloud-small" aria-hidden="true" />
      <div className="coin" aria-label="falling coin">
        🪙
      </div>
      <div className="basket" aria-label="basket">
        🧺
      </div>
      <div className="hill hill-back" aria-hidden="true" />
      <div className="hill hill-front" aria-hidden="true" />

      {isGameOver && (
        <section className="game-over" aria-live="polite">
          <h2>Game Over</h2>
          <p>
            Score: {score} · Hearts: {hearts}
          </p>
          <button onClick={onRestart}>Restart</button>
        </section>
      )}
    </main>
  );
}

function MobileControls({ onMoveLeft, onMoveRight, disabled }) {
  return (
    <nav className="mobile-controls" aria-label="mobile basket controls">
      <button
        aria-label="Move left"
        disabled={disabled}
        onClick={onMoveLeft}
        type="button"
      >
        ←
      </button>
      <button
        aria-label="Move right"
        disabled={disabled}
        onClick={onMoveRight}
        type="button"
      >
        →
      </button>
    </nav>
  );
}

export default function App() {
  const game = useCoinCatcherGame();

  return (
    <div className="app-shell">
      <section className="game-card" aria-label="Coin Catcher game">
        <GameHeader
          score={game.score}
          hearts={game.hearts}
          onRestart={game.restartGame}
        />
        <GameArea
          basketX={game.basketX}
          coin={game.coin}
          score={game.score}
          hearts={game.hearts}
          isGameOver={game.isGameOver}
          onRestart={game.restartGame}
        />
        <MobileControls
          onMoveLeft={() => game.moveBasket(-1)}
          onMoveRight={() => game.moveBasket(1)}
          disabled={game.isGameOver}
        />
      </section>
    </div>
  );
}
