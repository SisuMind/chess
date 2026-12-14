import { Chess, type Move, type Square } from 'chess.js'

export type AiLevel = 'beginner' | 'easy' | 'medium' | 'hard'
export type EngineMove = { from: Square; to: Square; promotion?: 'q' | 'r' | 'b' | 'n' }

const pieceValue: Record<string, number> = { p: 100, n: 320, b: 335, r: 500, q: 900, k: 0 }
const mateScore = 90000
const nodeLimit = 42000

const levelSettings: Record<AiLevel, { depth: number; randomness: number; variety: number }> = {
  beginner: { depth: 1, randomness: 0.28, variety: 180 },
  easy: { depth: 2, randomness: 0.13, variety: 95 },
  medium: { depth: 3, randomness: 0.035, variety: 35 },
  hard: { depth: 4, randomness: 0, variety: 0 },
}

function squareBonus(move: Move): number {
  const file = move.to.charCodeAt(0) - 97
  const rank = Number(move.to[1]) - 1
  const center = 7 - (Math.abs(file - 3.5) + Math.abs(rank - 3.5))
  let bonus = center * (move.piece === 'n' || move.piece === 'b' ? 5 : 2)
  if (move.piece === 'p') bonus += (move.color === 'w' ? rank : 7 - rank) * 4
  if (move.isPromotion()) bonus += pieceValue[move.promotion || 'q']
  if (move.isCapture()) bonus += (pieceValue[move.captured || 'p'] || 0) - (pieceValue[move.piece] || 0) / 12
  if (move.isKingsideCastle() || move.isQueensideCastle()) bonus += 35
  return bonus
}

function orderedMoves(game: Chess): Move[] {
  return game.moves({ verbose: true }).sort((a, b) => squareBonus(b) - squareBonus(a))
}

function evaluateForSideToMove(game: Chess): number {
  let whiteScore = 0
  const board = game.board()
  for (let rankIndex = 0; rankIndex < 8; rankIndex++) {
    for (let fileIndex = 0; fileIndex < 8; fileIndex++) {
      const piece = board[rankIndex][fileIndex]
      if (!piece) continue
      const sign = piece.color === 'w' ? 1 : -1
      const value = pieceValue[piece.type]
      const center = 7 - (Math.abs(fileIndex - 3.5) + Math.abs(rankIndex - 3.5))
      let positional = 0
      if (piece.type === 'n' || piece.type === 'b') positional += center * 4
      if (piece.type === 'p') positional += (piece.color === 'w' ? 6 - rankIndex : rankIndex - 1) * 5
      if (piece.type === 'q') positional += center * 1.5
      whiteScore += sign * (value + positional)
    }
  }
  return game.turn() === 'w' ? whiteScore : -whiteScore
}

type SearchContext = { nodes: number }
function negamax(game: Chess, depth: number, alpha: number, beta: number, ply: number, context: SearchContext): number {
  context.nodes++
  if (game.isCheckmate()) return -mateScore + ply
  if (game.isDraw() || game.isStalemate() || game.isThreefoldRepetition() || game.isInsufficientMaterial()) return 0
  if (depth <= 0 || context.nodes >= nodeLimit) return evaluateForSideToMove(game)

  let best = -Infinity
  for (const move of orderedMoves(game)) {
    game.move({ from: move.from, to: move.to, promotion: move.promotion })
    const score = -negamax(game, depth - 1, -beta, -alpha, ply + 1, context)
    game.undo()
    if (score > best) best = score
    if (score > alpha) alpha = score
    if (alpha >= beta || context.nodes >= nodeLimit) break
  }
  return best === -Infinity ? evaluateForSideToMove(game) : best
}

export function chooseComputerMove(fen: string, level: AiLevel): EngineMove | null {
  const game = new Chess(fen)
  const settings = levelSettings[level]
  const moves = orderedMoves(game)
  if (!moves.length) return null
  if (Math.random() < settings.randomness) {
    const move = moves[Math.floor(Math.random() * moves.length)]
    return { from: move.from, to: move.to, ...(move.promotion ? { promotion: move.promotion as EngineMove['promotion'] } : {}) }
  }

  const context: SearchContext = { nodes: 0 }
  let alpha = -Infinity
  let best = -Infinity
  const scored: Array<{ move: Move; score: number }> = []
  for (const move of moves) {
    game.move({ from: move.from, to: move.to, promotion: move.promotion })
    const score = -negamax(game, settings.depth - 1, -Infinity, -alpha, 1, context)
    game.undo()
    scored.push({ move, score })
    if (score > best) best = score
    if (score > alpha) alpha = score
    if (context.nodes >= nodeLimit) break
  }
  const choices = scored.filter(entry => entry.score >= best - settings.variety)
  const selected = choices[Math.floor(Math.random() * choices.length)]?.move || scored[0]?.move
  if (!selected) return null
  return { from: selected.from, to: selected.to, ...(selected.promotion ? { promotion: selected.promotion as EngineMove['promotion'] } : {}) }
}
