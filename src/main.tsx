import React, { useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Chess, type Move, type Square } from 'chess.js'
import { chooseComputerMove, type AiLevel } from './engine'
import './style.css'

const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const
const ranks = [8, 7, 6, 5, 4, 3, 2, 1] as const
const symbols: Record<string, string> = { wp: '♙', wn: '♘', wb: '♗', wr: '♖', wq: '♕', wk: '♔', bp: '♟', bn: '♞', bb: '♝', br: '♜', bq: '♛', bk: '♚' }
type GameMode = 'computer' | 'local'
const levelCards: Array<{ id: AiLevel; title: string; description: string; stars: number; face: string }> = [
  { id: 'beginner', title: '小芽', description: '慢慢学会走棋', stars: 1, face: '🐣' },
  { id: 'easy', title: '探险家', description: '会保护自己的棋子', stars: 2, face: '🦊' },
  { id: 'medium', title: '小骑士', description: '开始提前想几步', stars: 3, face: '🦁' },
  { id: 'hard', title: '棋王', description: '认真挑战高手', stars: 4, face: '🐉' },
]

function getEndMessage(game: Chess, mode: GameMode): { title: string; text: string; won: boolean } | null {
  if (!game.isGameOver()) return null
  if (game.isCheckmate()) {
    const winner = game.turn() === 'w' ? '黑' : '白'
    if (mode === 'local') return { title: `${winner}方赢啦！`, text: '精彩的将杀！星星王国为你们欢呼。', won: true }
    return winner === '白'
      ? { title: '你赢啦！', text: '精彩的将杀！星星王国为你欢呼。', won: true }
      : { title: '再来一局？', text: '电脑将军了！别担心，每一步都是新的练习。', won: false }
  }
  return { title: '和棋！', text: '你们打成平手，棋盘上留下了精彩的一局。', won: false }
}

function App() {
  const [fen, setFen] = useState(() => new Chess().fen())
  const [past, setPast] = useState<string[]>([])
  const [moveHistory, setMoveHistory] = useState<Move[]>([])
  const [selected, setSelected] = useState<Square | null>(null)
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null)
  const [mode, setMode] = useState<GameMode>('computer')
  const [orientation, setOrientation] = useState<'w' | 'b'>('w')
  const [level, setLevel] = useState<AiLevel>('beginner')
  const [thinking, setThinking] = useState(false)
  const [promotion, setPromotion] = useState<{ from: Square; to: Square; color: 'w' | 'b' } | null>(null)
  const [showCelebration, setShowCelebration] = useState(false)
  const game = useMemo(() => new Chess(fen), [fen])
  const legalMoves = selected ? game.moves({ square: selected, verbose: true }) : []
  const endMessage = getEndMessage(game, mode)
  const canInteract = !thinking && !game.isGameOver() && (mode === 'local' || game.turn() === 'w')
  const inCheck = game.isCheck()
  const checkKing = inCheck ? game.board().flat().find(piece => piece?.type === 'k' && piece.color === game.turn())?.square : undefined
  const capturedByWhite = moveHistory.filter(move => move.color === 'w' && move.captured).map(move => symbols[`b${move.captured}`])
  const capturedByBlack = moveHistory.filter(move => move.color === 'b' && move.captured).map(move => symbols[`w${move.captured}`])
  const boardRanks = orientation === 'w' ? ranks : [...ranks].reverse()
  const boardFiles = orientation === 'w' ? files : [...files].reverse()
  const topColor = orientation === 'w' ? 'b' : 'w'
  const bottomColor = orientation === 'w' ? 'w' : 'b'
  const playerName = (color: 'w' | 'b') => mode === 'computer'
    ? color === 'w' ? '你' : '奥利'
    : color === 'w' ? '白方' : '黑方'
  const playerDescription = (color: 'w' | 'b') => mode === 'computer'
    ? color === 'w' ? '白棋 · 先手' : '电脑棋友 · 黑棋'
    : color === 'w' ? '白棋 · 先手' : '黑棋 · 后手'
  const capturedPieces = (color: 'w' | 'b') => color === 'w' ? capturedByWhite : capturedByBlack
  const moveRows: Array<{ number: number; white?: string; black?: string }> = []
  for (let index = 0; index < moveHistory.length; index += 2) moveRows.push({ number: index / 2 + 1, white: moveHistory[index]?.san, black: moveHistory[index + 1]?.san })

  useEffect(() => {
    if (mode !== 'computer' || game.turn() !== 'b' || game.isGameOver()) return
    setThinking(true)
    const timeout = window.setTimeout(() => {
      const move = chooseComputerMove(fen, level)
      if (move) {
        const next = new Chess(fen)
        const played = next.move(move)
        if (played) {
          setPast(history => [...history, fen])
          setMoveHistory(history => [...history, played])
          setFen(next.fen())
          setLastMove({ from: played.from, to: played.to })
          if (next.isGameOver()) setShowCelebration(true)
        }
      }
      setThinking(false)
    }, 320)
    return () => window.clearTimeout(timeout)
  }, [fen, mode, level])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') { setPromotion(null); setShowCelebration(false); setSelected(null) } }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  function movePiece(from: Square, to: Square, promote?: 'q' | 'r' | 'b' | 'n') {
    const next = new Chess(fen)
    try {
      const move = next.move({ from, to, ...(promote ? { promotion: promote } : {}) })
      setPast(history => [...history, fen]); setMoveHistory(history => [...history, move]); setFen(next.fen()); setLastMove({ from: move.from, to: move.to })
      setSelected(null); setPromotion(null)
      if (next.isGameOver()) setShowCelebration(true)
    } catch { setSelected(null) }
  }

  function tapSquare(square: Square) {
    if (!canInteract || promotion || showCelebration) return
    const destination = legalMoves.find(move => move.to === square)
    if (selected && destination) {
      if (destination.promotion) setPromotion({ from: selected, to: square, color: game.get(selected)!.color })
      else movePiece(selected, square)
      return
    }
    const piece = game.get(square)
    setSelected(piece?.color === game.turn() ? square : null)
  }

  function newGame() {
    setFen(new Chess().fen()); setPast([]); setMoveHistory([]); setSelected(null); setLastMove(null)
    setPromotion(null); setShowCelebration(false); setThinking(false)
  }

  function undoTurn() {
    if (!past.length || thinking || mode === 'computer' && game.turn() === 'b' && !game.isGameOver()) return
    const plies = mode === 'local' ? 1 : game.turn() === 'w' ? Math.min(2, past.length) : 1
    const targetIndex = past.length - plies
    const nextHistory = moveHistory.slice(0, -plies)
    setFen(past[targetIndex]); setPast(past.slice(0, targetIndex)); setMoveHistory(nextHistory); setSelected(null)
    const previousLast = nextHistory.at(-1)
    setLastMove(previousLast ? { from: previousLast.from, to: previousLast.to } : null)
    setShowCelebration(false)
  }

  function changeLevel(nextLevel: AiLevel) { setLevel(nextLevel) }
  function changeMode(nextMode: GameMode) {
    if (nextMode === mode) return
    setMode(nextMode); setFen(new Chess().fen()); setPast([]); setMoveHistory([]); setSelected(null); setLastMove(null)
    setPromotion(null); setShowCelebration(false); setThinking(false)
  }

  function flipBoard() { setOrientation(current => current === 'w' ? 'b' : 'w') }

  const statusTitle = endMessage?.title || (mode === 'computer' && thinking ? '小伙伴正在想棋…' : inCheck ? (game.turn() === 'w' ? '小心！白方被将军啦' : '小心！黑方被将军啦') : mode === 'local' ? `轮到${game.turn() === 'w' ? '白' : '黑'}方啦` : '轮到你啦')
  const statusText = endMessage?.text || (mode === 'computer' && thinking ? '小骑士正在棋盘上寻找好办法。' : inCheck ? '记得先把自己的国王保护好。' : mode === 'local' ? '两位棋手轮流操作这台设备，点击当前一方的棋子走棋。' : '点击你的白色棋子，再点击要走到的格子。')

  return <div className="app-shell">
    <header className="topbar"><a className="brand" href="#"><span className="brand-emblem">♘</span><span><b>星星棋局</b><small>CHESS ADVENTURE</small></span></a><div className="top-decoration"><span>☁️</span><span>✨</span><span>☁️</span></div><button className="rules-button" onClick={() => setShowCelebration(false)}>♙ <span>国际象棋</span></button></header>
    <main className="main-wrap">
      <section className="hero"><div className="hero-copy"><div className="eyebrow"><span>✦</span> STAR KINGDOM · CHESS CLUB</div><h1>准备好，<em>小棋手</em>？</h1><p>和棋盘上的小伙伴一起冒险，每走一步都更聪明一点。</p></div><div className="hero-mascot" aria-hidden="true"><div className="mascot-orbit orbit-one">✦</div><div className="mascot-orbit orbit-two">✧</div><div className="mascot">🦉</div><div className="mascot-caption">奥利 · 你的棋友</div></div></section>
      <section className="mode-switch" aria-label="选择对战模式"><span className="mode-label">对战模式</span><button className={mode === 'computer' ? 'mode-active' : ''} onClick={() => changeMode('computer')}>🤖 人机对战</button><button className={mode === 'local' ? 'mode-active' : ''} onClick={() => changeMode('local')}>👥 双人对战</button><small>{mode === 'computer' ? '你执白棋，电脑执黑棋' : '白黑双方轮流操作同一设备'}</small></section>
      {mode === 'computer' && <section className="level-strip" aria-label="选择电脑难度">{levelCards.map((card, index) => <button key={card.id} className={`level-card ${level === card.id ? 'active' : ''}`} onClick={() => changeLevel(card.id)}><span className={`level-avatar avatar-${index}`}>{card.face}</span><span className="level-copy"><b>{card.title}</b><small>{card.description}</small></span><span className="level-stars">{'★'.repeat(card.stars)}<i>{'★'.repeat(4-card.stars)}</i></span></button>)}</section>}
      <section className="game-layout">
        <div className="board-card">
          <div className="board-topline"><div className={`player-tag ${topColor === 'w' ? 'player-white' : 'player-black'}`}><span className="player-icon">{topColor === 'w' ? '♔' : '♚'}</span><div><b>{playerName(topColor)}</b><small>{playerDescription(topColor)}</small></div><span className="capture-tray">{capturedPieces(topColor).join(' ')}</span></div><div className="board-top-actions"><button onClick={flipBoard} aria-label="翻转棋盘" aria-pressed={orientation === 'b'}>↻ 翻转</button><div className="turn-badge"><span className={thinking ? 'thinking-dot' : 'turn-dot'}></span>{thinking ? '思考中' : game.isGameOver() ? '本局结束' : mode === 'computer' ? game.turn() === 'w' ? '你的回合' : '电脑回合' : `${game.turn() === 'w' ? '白' : '黑'}方回合`}</div></div></div>
          <div className="chess-board" role="grid" aria-label={`国际象棋棋盘，${orientation === 'w' ? '白方' : '黑方'}在下方`}>{boardRanks.flatMap(rank => boardFiles.map((file, fileIndex) => {
            const square = `${file}${rank}` as Square
            const piece = game.get(square)
            const isLight = (fileIndex + rank) % 2 === 0
            const isSelected = selected === square
            const legal = legalMoves.some(move => move.to === square)
            const isLast = lastMove?.from === square || lastMove?.to === square
            const checked = checkKing === square
            return <button key={square} role="gridcell" aria-label={`${rank}行${file}${piece ? ` ${piece.color === 'w' ? '白' : '黑'}方${piece.type}` : '空格'}`} className={`square ${isLight ? 'square-light' : 'square-dark'} ${isSelected ? 'square-selected' : ''} ${isLast ? 'square-last' : ''} ${checked ? 'king-check' : ''} ${legal ? piece ? 'legal-capture' : 'legal-target' : ''}`} onClick={() => tapSquare(square)} disabled={!canInteract}>
              {fileIndex === 0 && <span className="coord coord-rank">{rank}</span>}{rank === (orientation === 'w' ? 1 : 8) && <span className="coord coord-file">{file}</span>}{piece && <span className={`chess-piece ${piece.color === 'w' ? 'piece-white' : 'piece-black'}`}>{symbols[`${piece.color}${piece.type}`]}</span>}{legal && !piece && <span className="legal-dot" />}{legal && piece && <span className="capture-ring" />}
            </button>
          }))}</div>
          <div className="board-bottomline"><div className={`player-tag ${bottomColor === 'w' ? 'player-white' : 'player-black'}`}><span className="player-icon">{bottomColor === 'w' ? '♔' : '♚'}</span><div><b>{playerName(bottomColor)}</b><small>{playerDescription(bottomColor)}</small></div><span className="capture-tray">{capturedPieces(bottomColor).join(' ')}</span></div><div className="board-controls"><button onClick={undoTurn} disabled={!past.length || thinking || mode === 'computer' && game.turn() === 'b' && !game.isGameOver()}>↶ 悔棋</button><button onClick={newGame}>⟳ 新游戏</button></div></div>
        </div>
        <aside className="coach-panel">
          <div className={`coach-status ${inCheck ? 'status-check' : ''}`}><div className="status-icon">{thinking ? '🤔' : endMessage?.won ? '🥳' : inCheck ? '⚠️' : '💬'}</div><div><b>{statusTitle}</b><p>{statusText}</p></div></div>
          <div className="coach-tip"><div className="tip-heading"><span>💡</span><b>小贴士</b></div><p>{selected ? `${selected} 上的棋子可以走到带小圆点的位置。` : '马走“日”字，象走斜线，车走直线。试着找找它们的路线吧！'}</p></div>
          <div className="move-card"><div className="move-card-head"><div><h2>本局棋谱</h2><small>{moveRows.length} 回合</small></div><span className="move-icon">✎</span></div><div className="move-list">{moveRows.length ? moveRows.slice(-8).map(row => <div className="move-row" key={row.number}><span>{row.number}.</span><b>{row.white}</b><b>{row.black || '…'}</b></div>) : <div className="empty-moves"><span>♙</span><p>棋谱会记下每一步<br/>来开始第一步吧！</p></div>}</div></div>
          <div className="learn-note"><span>🌱</span><span>不着急输赢，享受思考的过程。</span></div>
        </aside>
      </section>
      <footer className="page-footer"><span>星星棋局 · 每一步都是新发现</span><span>规则由国际象棋引擎裁定</span></footer>
    </main>
    {promotion && <div className="modal-backdrop" onClick={() => setPromotion(null)}><section className="promotion-card" role="dialog" aria-modal="true" aria-label="选择升变棋子" onClick={event => event.stopPropagation()}><div className="modal-sparkle">✨</div><h2>小兵升级啦！</h2><p>选择它变成哪位棋子</p><div className="promotion-options">{(['q', 'r', 'b', 'n'] as const).map((type, index) => <button key={type} onClick={() => movePiece(promotion.from, promotion.to, type)}><span>{symbols[`${promotion.color}${type}`]}</span><small>{['皇后', '城堡', '主教', '骑士'][index]}</small></button>)}</div></section></div>}
    {showCelebration && endMessage && <div className="modal-backdrop celebration-backdrop" onClick={() => setShowCelebration(false)}><div className="confetti" aria-hidden="true">{Array.from({ length: 44 }, (_, index) => <i key={index} style={{ left: `${index * 37 % 100}%`, animationDelay: `${index % 11 * .11}s`, background: ['#ffca69','#75cbb0','#ff8e9b','#83aaf1','#e7d878'][index%5] }} />)}</div><section className="victory-card" role="dialog" aria-modal="true" onClick={event => event.stopPropagation()}><button className="close-modal" onClick={() => setShowCelebration(false)}>×</button><div className="victory-crown">{endMessage.won ? '👑' : '🤝'}</div><div className="eyebrow">GAME COMPLETE</div><h2>{endMessage.title}</h2><p>{endMessage.text}</p><div className="victory-stats"><span>♟️<b>{moveHistory.length}</b><small>步棋</small></span><span>⭐<b>{mode === 'computer' ? levelCards.find(card => card.id === level)?.title : '双人对战'}</b><small>{mode === 'computer' ? '难度' : '模式'}</small></span></div><button className="play-again" onClick={newGame}>再来一局 <span>→</span></button></section></div>}
  </div>
}

createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>)
