/**
 * 2048 Game - Enhanced Implementation
 * Features: Difficulty Levels, Undo, Timer, Stats, Themes, Auto-Save
 */

// Difficulty configurations
const DIFFICULTY_CONFIG = {
    easy: {
        name: 'Easy',
        chance2: 0.95,      // 95% chance of spawning 2
        undoLimit: 5,       // 5 undos per game
        timerEnabled: false
    },
    medium: {
        name: 'Medium',
        chance2: 0.9,       // 90% chance of spawning 2
        undoLimit: 3,       // 3 undos per game
        timerEnabled: false
    },
    hard: {
        name: 'Hard',
        chance2: 0.7,       // 70% chance of spawning 2
        undoLimit: 1,       // 1 undo per game
        timerEnabled: true  // Timer creates pressure
    }
};

class Game2048 {
    constructor() {
        this.gridSize = 4;
        this.grid = [];
        this.score = 0;
        this.bestScore = parseInt(localStorage.getItem('bestScore2048')) || 0;
        this.gameOver = false;
        this.won = false;
        this.keepPlaying = false;
        this.tileId = 0;

        // New properties
        this.difficulty = localStorage.getItem('difficulty2048') || 'medium';
        this.moveCount = 0;
        this.undosRemaining = DIFFICULTY_CONFIG[this.difficulty].undoLimit;
        this.previousStates = [];
        this.timer = 0;
        this.timerInterval = null;
        this.theme = localStorage.getItem('theme2048') || 'dark';
        this.stats = this.loadStats();

        // DOM elements
        this.tileContainer = document.getElementById('tile-container');
        this.scoreDisplay = document.getElementById('score');
        this.bestScoreDisplay = document.getElementById('best-score');
        this.scoreAddition = document.getElementById('score-addition');
        this.gameOverOverlay = document.getElementById('game-over-overlay');
        this.winOverlay = document.getElementById('win-overlay');
        this.finalScoreDisplay = document.getElementById('final-score');
        this.moveCountDisplay = document.getElementById('move-count');
        this.timerDisplay = document.getElementById('timer');
        this.undosRemainingDisplay = document.getElementById('undos-remaining');
        this.undoBtn = document.getElementById('undo-btn');
        this.themeBtn = document.getElementById('theme-btn');
        this.themeIcon = document.getElementById('theme-icon');

        // Initialize
        this.applyTheme();
        this.updateDifficultyUI();
        this.updateStatsPanel();
        this.init();
        this.setupEventListeners();

        // Try to load saved game
        this.loadGame();
    }

    init() {
        // Stop any existing timer
        this.stopTimer();

        // Reset state
        this.grid = Array(this.gridSize).fill(null).map(() => Array(this.gridSize).fill(null));
        this.score = 0;
        this.gameOver = false;
        this.won = false;
        this.keepPlaying = false;
        this.moveCount = 0;
        this.timer = 0;
        this.previousStates = [];
        this.undosRemaining = DIFFICULTY_CONFIG[this.difficulty].undoLimit;

        // Clear tiles
        this.tileContainer.innerHTML = '';

        // Hide overlays
        this.gameOverOverlay.classList.remove('active');
        this.winOverlay.classList.remove('active');

        // Update displays
        this.updateScore(0);
        this.bestScoreDisplay.textContent = this.bestScore;
        this.updateMoveCount();
        this.updateTimerDisplay();
        this.updateUndoButton();

        // Add initial tiles
        this.addRandomTile();
        this.addRandomTile();

        // Start timer
        this.startTimer();

        // Clear saved game
        localStorage.removeItem('savedGame2048');
    }

    setupEventListeners() {
        // Keyboard controls
        document.addEventListener('keydown', (e) => {
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
                e.preventDefault();
                this.handleInput(e.key);
            }
            // Undo with Ctrl+Z
            if (e.key === 'z' && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                this.undo();
            }
        });

        // Touch controls
        let touchStartX = 0;
        let touchStartY = 0;
        let touchEndX = 0;
        let touchEndY = 0;

        const gameBoard = document.getElementById('game-board');

        gameBoard.addEventListener('touchstart', (e) => {
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
        }, { passive: true });

        gameBoard.addEventListener('touchend', (e) => {
            touchEndX = e.changedTouches[0].clientX;
            touchEndY = e.changedTouches[0].clientY;
            this.handleSwipe(touchStartX, touchStartY, touchEndX, touchEndY);
        }, { passive: true });

        // Button controls
        document.getElementById('new-game-btn').addEventListener('click', () => {
            this.updateStats('gamesPlayed');
            this.init();
        });
        document.getElementById('try-again-btn').addEventListener('click', () => this.init());
        document.getElementById('new-game-win-btn').addEventListener('click', () => this.init());
        document.getElementById('continue-btn').addEventListener('click', () => {
            this.keepPlaying = true;
            this.winOverlay.classList.remove('active');
        });

        // Undo button
        this.undoBtn.addEventListener('click', () => this.undo());

        // Theme toggle
        this.themeBtn.addEventListener('click', () => this.toggleTheme());

        // Difficulty buttons
        document.querySelectorAll('.difficulty-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const newDifficulty = btn.dataset.difficulty;
                this.setDifficulty(newDifficulty);
            });
        });

        // Stats panel toggle
        document.getElementById('stats-toggle').addEventListener('click', () => {
            document.getElementById('stats-panel').classList.toggle('open');
        });

        // Save game on page unload
        window.addEventListener('beforeunload', () => {
            if (!this.gameOver && !this.won) {
                this.saveGame();
            }
        });
    }

    setDifficulty(level) {
        if (this.difficulty !== level) {
            this.difficulty = level;
            localStorage.setItem('difficulty2048', level);
            this.updateDifficultyUI();
            this.updateStats('gamesPlayed');
            this.init();
        }
    }

    updateDifficultyUI() {
        document.querySelectorAll('.difficulty-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.difficulty === this.difficulty);
        });
    }

    handleSwipe(startX, startY, endX, endY) {
        const deltaX = endX - startX;
        const deltaY = endY - startY;
        const minSwipeDistance = 50;

        if (Math.abs(deltaX) < minSwipeDistance && Math.abs(deltaY) < minSwipeDistance) {
            return;
        }

        if (Math.abs(deltaX) > Math.abs(deltaY)) {
            if (deltaX > 0) {
                this.handleInput('ArrowRight');
            } else {
                this.handleInput('ArrowLeft');
            }
        } else {
            if (deltaY > 0) {
                this.handleInput('ArrowDown');
            } else {
                this.handleInput('ArrowUp');
            }
        }
    }

    handleInput(direction) {
        if (this.gameOver) return;
        if (this.won && !this.keepPlaying) return;

        // Save state before move (for undo)
        this.saveState();

        let moved = false;

        switch (direction) {
            case 'ArrowUp':
                moved = this.moveUp();
                break;
            case 'ArrowDown':
                moved = this.moveDown();
                break;
            case 'ArrowLeft':
                moved = this.moveLeft();
                break;
            case 'ArrowRight':
                moved = this.moveRight();
                break;
        }

        if (moved) {
            this.moveCount++;
            this.updateMoveCount();
            this.updateStats('totalMoves');

            setTimeout(() => {
                this.addRandomTile();
                this.checkGameState();
            }, 150);
        } else {
            // Remove the saved state if no move was made
            this.previousStates.pop();
        }
    }

    saveState() {
        const state = {
            grid: JSON.parse(JSON.stringify(this.grid)),
            score: this.score,
            moveCount: this.moveCount
        };
        this.previousStates.push(state);

        // Keep only last 5 states (for memory)
        if (this.previousStates.length > 5) {
            this.previousStates.shift();
        }
    }

    undo() {
        if (this.undosRemaining <= 0 || this.previousStates.length === 0 || this.gameOver) {
            return;
        }

        const previousState = this.previousStates.pop();
        this.grid = previousState.grid;
        this.score = previousState.score;
        this.moveCount = previousState.moveCount;
        this.undosRemaining--;

        // Update displays
        this.scoreDisplay.textContent = this.score;
        this.updateMoveCount();
        this.updateUndoButton();
        this.renderBoard();
    }

    updateUndoButton() {
        this.undosRemainingDisplay.textContent = this.undosRemaining;
        this.undoBtn.disabled = this.undosRemaining <= 0 || this.previousStates.length === 0;
    }

    updateMoveCount() {
        this.moveCountDisplay.textContent = this.moveCount;
    }

    startTimer() {
        this.timerInterval = setInterval(() => {
            this.timer++;
            this.updateTimerDisplay();
        }, 1000);
    }

    stopTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    }

    updateTimerDisplay() {
        const minutes = Math.floor(this.timer / 60);
        const seconds = this.timer % 60;
        this.timerDisplay.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }

    formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }

    toggleTheme() {
        this.theme = this.theme === 'dark' ? 'light' : 'dark';
        localStorage.setItem('theme2048', this.theme);
        this.applyTheme();
    }

    applyTheme() {
        document.documentElement.setAttribute('data-theme', this.theme);
        this.themeIcon.textContent = this.theme === 'dark' ? '🌙' : '☀️';
    }

    getEmptyCells() {
        const emptyCells = [];
        for (let row = 0; row < this.gridSize; row++) {
            for (let col = 0; col < this.gridSize; col++) {
                if (!this.grid[row][col]) {
                    emptyCells.push({ row, col });
                }
            }
        }
        return emptyCells;
    }

    addRandomTile() {
        const emptyCells = this.getEmptyCells();
        if (emptyCells.length === 0) return;

        const { row, col } = emptyCells[Math.floor(Math.random() * emptyCells.length)];
        const config = DIFFICULTY_CONFIG[this.difficulty];
        const value = Math.random() < config.chance2 ? 2 : 4;

        this.grid[row][col] = {
            value,
            id: this.tileId++,
            merged: false
        };

        this.renderTile(row, col, value, true);
    }

    renderTile(row, col, value, isNew = false, merging = false) {
        const tile = document.createElement('div');
        const tileClass = value <= 2048 ? `tile-${value}` : 'tile-super';

        tile.className = `tile ${tileClass}`;
        if (isNew) tile.classList.add('new');
        if (merging) tile.classList.add('merge');

        tile.textContent = value;
        tile.dataset.id = this.grid[row][col].id;

        // Position
        tile.style.left = `${col * (getComputedStyle(document.documentElement).getPropertyValue('--cell-size').trim().replace('px', '') * 1 + getComputedStyle(document.documentElement).getPropertyValue('--cell-gap').trim().replace('px', '') * 1)}px`;
        tile.style.top = `${row * (getComputedStyle(document.documentElement).getPropertyValue('--cell-size').trim().replace('px', '') * 1 + getComputedStyle(document.documentElement).getPropertyValue('--cell-gap').trim().replace('px', '') * 1)}px`;

        this.tileContainer.appendChild(tile);
    }

    getTilePosition(row, col) {
        const cellSize = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--cell-size'));
        const cellGap = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--cell-gap'));
        return {
            left: col * (cellSize + cellGap),
            top: row * (cellSize + cellGap)
        };
    }

    updateTilePosition(tileElement, row, col) {
        const pos = this.getTilePosition(row, col);
        tileElement.style.left = `${pos.left}px`;
        tileElement.style.top = `${pos.top}px`;
    }

    moveLine(line) {
        // Remove empty cells
        let filtered = line.filter(cell => cell !== null);

        // Merge tiles
        const mergedPoints = [];
        for (let i = 0; i < filtered.length - 1; i++) {
            if (filtered[i] && filtered[i + 1] && filtered[i].value === filtered[i + 1].value) {
                filtered[i] = {
                    value: filtered[i].value * 2,
                    id: filtered[i].id,
                    merged: true
                };
                mergedPoints.push(filtered[i].value);
                filtered.splice(i + 1, 1);
            }
        }

        // Add score for merges
        const points = mergedPoints.reduce((sum, val) => sum + val, 0);
        if (points > 0) {
            this.updateScore(points);
        }

        // Pad with nulls
        while (filtered.length < this.gridSize) {
            filtered.push(null);
        }

        return filtered;
    }

    moveLeft() {
        let moved = false;

        for (let row = 0; row < this.gridSize; row++) {
            const line = [...this.grid[row]];
            const newLine = this.moveLine(line);

            for (let col = 0; col < this.gridSize; col++) {
                if (JSON.stringify(this.grid[row][col]) !== JSON.stringify(newLine[col])) {
                    moved = true;
                }
                this.grid[row][col] = newLine[col];
            }
        }

        if (moved) this.renderBoard();
        return moved;
    }

    moveRight() {
        let moved = false;

        for (let row = 0; row < this.gridSize; row++) {
            const line = [...this.grid[row]].reverse();
            const newLine = this.moveLine(line).reverse();

            for (let col = 0; col < this.gridSize; col++) {
                if (JSON.stringify(this.grid[row][col]) !== JSON.stringify(newLine[col])) {
                    moved = true;
                }
                this.grid[row][col] = newLine[col];
            }
        }

        if (moved) this.renderBoard();
        return moved;
    }

    moveUp() {
        let moved = false;

        for (let col = 0; col < this.gridSize; col++) {
            const line = [];
            for (let row = 0; row < this.gridSize; row++) {
                line.push(this.grid[row][col]);
            }

            const newLine = this.moveLine(line);

            for (let row = 0; row < this.gridSize; row++) {
                if (JSON.stringify(this.grid[row][col]) !== JSON.stringify(newLine[row])) {
                    moved = true;
                }
                this.grid[row][col] = newLine[row];
            }
        }

        if (moved) this.renderBoard();
        return moved;
    }

    moveDown() {
        let moved = false;

        for (let col = 0; col < this.gridSize; col++) {
            const line = [];
            for (let row = this.gridSize - 1; row >= 0; row--) {
                line.push(this.grid[row][col]);
            }

            const newLine = this.moveLine(line);

            for (let row = this.gridSize - 1; row >= 0; row--) {
                const newIndex = this.gridSize - 1 - row;
                if (JSON.stringify(this.grid[row][col]) !== JSON.stringify(newLine[newIndex])) {
                    moved = true;
                }
                this.grid[row][col] = newLine[newIndex];
            }
        }

        if (moved) this.renderBoard();
        return moved;
    }

    renderBoard() {
        // Clear container
        this.tileContainer.innerHTML = '';

        // Render all tiles
        for (let row = 0; row < this.gridSize; row++) {
            for (let col = 0; col < this.gridSize; col++) {
                const cell = this.grid[row][col];
                if (cell) {
                    this.renderTile(row, col, cell.value, false, cell.merged);
                    // Reset merged flag
                    cell.merged = false;
                }
            }
        }

        this.updateUndoButton();
    }

    updateScore(points) {
        this.score += points;
        this.scoreDisplay.textContent = this.score;

        // Show score addition animation
        if (points > 0) {
            this.scoreAddition.textContent = `+${points}`;
            this.scoreAddition.classList.remove('animate');
            void this.scoreAddition.offsetWidth; // Trigger reflow
            this.scoreAddition.classList.add('animate');
        }

        // Update best score
        if (this.score > this.bestScore) {
            this.bestScore = this.score;
            this.bestScoreDisplay.textContent = this.bestScore;
            localStorage.setItem('bestScore2048', this.bestScore);
        }
    }

    checkGameState() {
        // Find highest tile
        let highestTile = 0;
        for (let row = 0; row < this.gridSize; row++) {
            for (let col = 0; col < this.gridSize; col++) {
                if (this.grid[row][col] && this.grid[row][col].value > highestTile) {
                    highestTile = this.grid[row][col].value;
                }
            }
        }

        // Update stats for highest tile
        if (highestTile > (this.stats.highestTile || 0)) {
            this.stats.highestTile = highestTile;
            this.saveStats();
            this.updateStatsPanel();
        }

        // Check for 2048 tile
        if (!this.won && !this.keepPlaying) {
            for (let row = 0; row < this.gridSize; row++) {
                for (let col = 0; col < this.gridSize; col++) {
                    if (this.grid[row][col] && this.grid[row][col].value === 2048) {
                        this.won = true;
                        this.stopTimer();
                        this.updateStats('gamesWon');
                        this.showWinScreen();
                        return;
                    }
                }
            }
        }

        // Check for game over
        if (this.getEmptyCells().length === 0 && !this.canMove()) {
            this.gameOver = true;
            this.stopTimer();
            this.updateStats('gamesPlayed');
            this.showGameOverScreen();
        }
    }

    canMove() {
        // Check if any adjacent tiles can merge
        for (let row = 0; row < this.gridSize; row++) {
            for (let col = 0; col < this.gridSize; col++) {
                const current = this.grid[row][col];
                if (!current) continue;

                // Check right
                if (col < this.gridSize - 1) {
                    const right = this.grid[row][col + 1];
                    if (right && right.value === current.value) return true;
                }

                // Check down
                if (row < this.gridSize - 1) {
                    const down = this.grid[row + 1][col];
                    if (down && down.value === current.value) return true;
                }
            }
        }
        return false;
    }

    showGameOverScreen() {
        this.finalScoreDisplay.textContent = this.score;
        document.getElementById('final-moves').textContent = this.moveCount;
        document.getElementById('final-time').textContent = this.formatTime(this.timer);
        this.gameOverOverlay.classList.add('active');
    }

    showWinScreen() {
        document.getElementById('win-moves').textContent = this.moveCount;
        document.getElementById('win-time').textContent = this.formatTime(this.timer);
        this.winOverlay.classList.add('active');
    }

    // Statistics functions
    loadStats() {
        const savedStats = localStorage.getItem('stats2048');
        return savedStats ? JSON.parse(savedStats) : {
            gamesPlayed: 0,
            gamesWon: 0,
            highestTile: 0,
            totalMoves: 0
        };
    }

    saveStats() {
        localStorage.setItem('stats2048', JSON.stringify(this.stats));
    }

    updateStats(stat) {
        if (stat === 'totalMoves') {
            this.stats.totalMoves++;
        } else if (stat === 'gamesPlayed') {
            this.stats.gamesPlayed++;
        } else if (stat === 'gamesWon') {
            this.stats.gamesWon++;
        }
        this.saveStats();
        this.updateStatsPanel();
    }

    updateStatsPanel() {
        document.getElementById('games-played').textContent = this.stats.gamesPlayed;
        document.getElementById('games-won').textContent = this.stats.gamesWon;
        document.getElementById('highest-tile').textContent = this.stats.highestTile || 0;
        document.getElementById('total-moves').textContent = this.stats.totalMoves;
    }

    // Auto-save functions
    saveGame() {
        const gameState = {
            grid: this.grid,
            score: this.score,
            moveCount: this.moveCount,
            timer: this.timer,
            difficulty: this.difficulty,
            undosRemaining: this.undosRemaining,
            tileId: this.tileId
        };
        localStorage.setItem('savedGame2048', JSON.stringify(gameState));
    }

    loadGame() {
        const savedGame = localStorage.getItem('savedGame2048');
        if (savedGame) {
            try {
                const gameState = JSON.parse(savedGame);
                this.grid = gameState.grid;
                this.score = gameState.score;
                this.moveCount = gameState.moveCount;
                this.timer = gameState.timer;
                this.difficulty = gameState.difficulty;
                this.undosRemaining = gameState.undosRemaining;
                this.tileId = gameState.tileId;

                // Update displays
                this.scoreDisplay.textContent = this.score;
                this.updateMoveCount();
                this.updateTimerDisplay();
                this.updateDifficultyUI();
                this.updateUndoButton();
                this.renderBoard();

                // Start timer
                this.startTimer();

                // Clear saved game
                localStorage.removeItem('savedGame2048');
            } catch (e) {
                console.error('Failed to load saved game:', e);
            }
        }
    }
}

// Initialize game when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new Game2048();
});
