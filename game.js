/**
 * 2048 Game - Complete Implementation
 */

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
        
        // DOM elements
        this.tileContainer = document.getElementById('tile-container');
        this.scoreDisplay = document.getElementById('score');
        this.bestScoreDisplay = document.getElementById('best-score');
        this.scoreAddition = document.getElementById('score-addition');
        this.gameOverOverlay = document.getElementById('game-over-overlay');
        this.winOverlay = document.getElementById('win-overlay');
        this.finalScoreDisplay = document.getElementById('final-score');
        
        // Initialize
        this.init();
        this.setupEventListeners();
    }
    
    init() {
        // Reset state
        this.grid = Array(this.gridSize).fill(null).map(() => Array(this.gridSize).fill(null));
        this.score = 0;
        this.gameOver = false;
        this.won = false;
        this.keepPlaying = false;
        
        // Clear tiles
        this.tileContainer.innerHTML = '';
        
        // Hide overlays
        this.gameOverOverlay.classList.remove('active');
        this.winOverlay.classList.remove('active');
        
        // Update displays
        this.updateScore(0);
        this.bestScoreDisplay.textContent = this.bestScore;
        
        // Add initial tiles
        this.addRandomTile();
        this.addRandomTile();
    }
    
    setupEventListeners() {
        // Keyboard controls
        document.addEventListener('keydown', (e) => {
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
                e.preventDefault();
                this.handleInput(e.key);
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
        document.getElementById('new-game-btn').addEventListener('click', () => this.init());
        document.getElementById('try-again-btn').addEventListener('click', () => this.init());
        document.getElementById('new-game-win-btn').addEventListener('click', () => this.init());
        document.getElementById('continue-btn').addEventListener('click', () => {
            this.keepPlaying = true;
            this.winOverlay.classList.remove('active');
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
            // Horizontal swipe
            if (deltaX > 0) {
                this.handleInput('ArrowRight');
            } else {
                this.handleInput('ArrowLeft');
            }
        } else {
            // Vertical swipe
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
            setTimeout(() => {
                this.addRandomTile();
                this.checkGameState();
            }, 150);
        }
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
        const value = Math.random() < 0.9 ? 2 : 4;
        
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
        // Check for 2048 tile
        if (!this.won && !this.keepPlaying) {
            for (let row = 0; row < this.gridSize; row++) {
                for (let col = 0; col < this.gridSize; col++) {
                    if (this.grid[row][col] && this.grid[row][col].value === 2048) {
                        this.won = true;
                        this.showWinScreen();
                        return;
                    }
                }
            }
        }
        
        // Check for game over
        if (this.getEmptyCells().length === 0 && !this.canMove()) {
            this.gameOver = true;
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
        this.gameOverOverlay.classList.add('active');
    }
    
    showWinScreen() {
        this.winOverlay.classList.add('active');
    }
}

// Initialize game when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new Game2048();
});
