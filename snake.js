// ============================================
// SECTION 1: GAME CONSTANTS & CONFIGURATION
// ============================================
// These constants define the basic game dimensions and timing.
// They control how the game board is structured and how fast the game runs.

const GRID_SIZE = 20;           // Size of each grid cell in pixels (400px canvas / 20 tiles = 20px per tile)
const TILE_COUNT = 400 / GRID_SIZE; // Total number of tiles per side (20 tiles x 20 tiles grid)
const INITIAL_SPEED = 100;      // Initial game speed in milliseconds between updates (lower = faster)
const OBSTACLE_COUNT = 5;       // Number of obstacles to generate in each game

// ============================================
// SECTION 2: CANVAS & RENDERING SETUP
// ============================================
// These variables handle the HTML5 Canvas where the game is drawn.
// The context (ctx) is used to draw shapes, colors, and text on the canvas.

const canvas = document.getElementById('gameCanvas');  // Get the canvas element from HTML
const ctx = canvas.getContext('2d');                  // Get 2D drawing context for rendering

// ============================================
// SECTION 3: GAME STATE VARIABLES
// ============================================
// These variables track the current state of the game during play.
// They change as the player moves, eats food, and the game progresses.

// Game state variables
let snake = [
    { x: 10, y: 10 }               // Array of snake segments; starts with just the head at center
];
let food = { x: 15, y: 15 };       // Current food position on the grid
let obstacles = [];                // Array of obstacles (walls) that block the snake and cause game over
let score = 0;                      // Player's current score (increases by 10 per food)
let highScore = localStorage.getItem('snakeHighScore') || 0;  // Best score from previous games
let gameRunning = false;            // Flag to check if game is currently active
let gamePaused = false;             // Flag to check if game is paused (but still running)
let nextDirection = { x: 1, y: 0 }; // Next direction the snake will move (input buffering)
let currentDirection = { x: 1, y: 0 }; // Current direction the snake is actually moving
let gameSpeed = INITIAL_SPEED;      // Current speed (in milliseconds) - decreases as score increases
let gameLoop;                       // Stores the interval ID for the game update loop

// ============================================
// SECTION 4: DOM ELEMENT REFERENCES
// ============================================
// These variables store references to HTML elements for easy manipulation.
// We use them to update the display and add event listeners for user interaction.

const scoreDisplay = document.getElementById('score');      // Display element for current score
const highScoreDisplay = document.getElementById('highScore'); // Display element for high score
const startBtn = document.getElementById('startBtn');        // Start/Resume game button
const pauseBtn = document.getElementById('pauseBtn');        // Pause/Resume game button
const resetBtn = document.getElementById('resetBtn');        // Reset game button

// ============================================
// SECTION 5: INITIALIZATION
// ============================================
// This code runs when the page first loads.
// It sets up the initial display (showing saved high score) and waits for user interaction.

document.addEventListener('DOMContentLoaded', () => {
    highScoreDisplay.textContent = highScore;  // Show the saved high score from localStorage
});

// ============================================
// SECTION 6: EVENT LISTENERS
// ============================================
// These listeners detect user input and trigger game actions.
// They respond to button clicks and keyboard presses.

startBtn.addEventListener('click', startGame);           // Click Start button to begin/resume game
pauseBtn.addEventListener('click', togglePause);         // Click Pause button to pause/unpause
resetBtn.addEventListener('click', resetGame);           // Click Reset button to clear and start fresh
document.addEventListener('keydown', handleKeyPress);   // Listen for arrow key presses to control snake

// ============================================
// SECTION 7: GAME CONTROL FUNCTIONS
// ============================================
// These functions handle the core game lifecycle: starting, pausing, and resetting.

// Start game
// Purpose: Initialize a new game session and start the game loop
// Called when: User clicks "Start Game" button or presses spacebar
function startGame() {
    if (!gameRunning) {
        gameRunning = true;
        gamePaused = false;
        
        // Generate obstacles on game start
        if (obstacles.length === 0) {
            generateObstacles();
        }
        
        startBtn.textContent = 'Resume';
        pauseBtn.disabled = false;
        gameLoop = setInterval(update, gameSpeed);
    }
}

// Toggle pause
// Purpose: Pause and unpause the game while keeping the state intact
// Called when: User clicks "Pause" button during gameplay
function togglePause() {
    if (!gameRunning) return;
    
    gamePaused = !gamePaused;
    
    if (gamePaused) {
        clearInterval(gameLoop);
        pauseBtn.textContent = 'Resume';
    } else {
        pauseBtn.textContent = 'Pause';
        gameLoop = setInterval(update, gameSpeed);
    }
}

// Reset game
// Purpose: Clear all game state and return to initial configuration
// Called when: User clicks "Reset" button or game is over
function resetGame() {
    clearInterval(gameLoop);
    snake = [{ x: 10, y: 10 }];
    food = { x: 15, y: 15 };
    obstacles = [];                 // Clear all obstacles
    score = 0;
    gameRunning = false;
    gamePaused = false;
    nextDirection = { x: 1, y: 0 };
    currentDirection = { x: 1, y: 0 };
    gameSpeed = INITIAL_SPEED;
    
    scoreDisplay.textContent = score;
    startBtn.textContent = 'Start Game';
    pauseBtn.textContent = 'Pause';
    pauseBtn.disabled = true;
    
    draw();
}

// ============================================
// SECTION 8: USER INPUT HANDLING
// ============================================
// These functions process keyboard input from the player.
// Arrow keys control snake direction, spacebar starts the game.

// Handle keyboard input
// Purpose: Detect arrow key presses and update the next direction
// Prevents the snake from reversing into itself (e.g., can't go left if moving right)
// Called when: User presses any key on the keyboard
function handleKeyPress(e) {
    switch (e.key) {
        case 'ArrowUp':
            // Only allow direction change if snake isn't already moving vertically
            if (currentDirection.y === 0) nextDirection = { x: 0, y: -1 };
            e.preventDefault();
            break;
        case 'ArrowDown':
            // Only allow direction change if snake isn't already moving vertically
            if (currentDirection.y === 0) nextDirection = { x: 0, y: 1 };
            e.preventDefault();
            break;
        case 'ArrowLeft':
            // Only allow direction change if snake isn't already moving horizontally
            if (currentDirection.x === 0) nextDirection = { x: -1, y: 0 };
            e.preventDefault();
            break;
        case 'ArrowRight':
            // Only allow direction change if snake isn't already moving horizontally
            if (currentDirection.x === 0) nextDirection = { x: 1, y: 0 };
            e.preventDefault();
            break;
        case ' ':
            // Spacebar can start the game even if game isn't running
            startGame();
            e.preventDefault();
            break;
    }
}

// ============================================
// SECTION 9: OBSTACLE LOGIC
// ============================================
// These functions handle obstacle placement and collision detection.
// Obstacles are static walls that the snake cannot pass through.

// Generate obstacles
// Purpose: Create random obstacles on the game board that don't overlap with snake or food
// Called when: Game starts (if no obstacles exist yet)
function generateObstacles() {
    obstacles = [];
    
    while (obstacles.length < OBSTACLE_COUNT) {
        const newObstacle = {
            x: Math.floor(Math.random() * TILE_COUNT),
            y: Math.floor(Math.random() * TILE_COUNT)
        };
        
        // Check if obstacle overlaps with snake head or food
        const overlapsSnake = snake.some(segment => 
            segment.x === newObstacle.x && segment.y === newObstacle.y
        );
        const overlapsFood = food.x === newObstacle.x && food.y === newObstacle.y;
        
        // Only add if no overlap
        if (!overlapsSnake && !overlapsFood) {
            obstacles.push(newObstacle);
        }
    }
}

// ============================================
// SECTION 10: FOOD & COLLISION LOGIC
// ============================================
// These functions handle food placement and collision detection.
// They ensure food doesn't spawn on the snake or obstacles.

// Generate random food position
// Purpose: Create a new food at a random location that isn't on the snake's body or obstacles
// Returns: Object with x and y coordinates for the new food
function generateFood() {
    let newFood;
    let foodOnSnake = true;
    
    while (foodOnSnake) {
        // Generate random coordinates within the grid
        newFood = {
            x: Math.floor(Math.random() * TILE_COUNT),
            y: Math.floor(Math.random() * TILE_COUNT)
        };
        
        // Check if the random position overlaps with any snake segment
        foodOnSnake = snake.some(segment => 
            segment.x === newFood.x && segment.y === newFood.y
        );
        
        // Also check if it overlaps with obstacles
        const foodOnObstacle = obstacles.some(obstacle =>
            obstacle.x === newFood.x && obstacle.y === newFood.y
        );
        
        if (foodOnObstacle) foodOnSnake = true;  // Treat obstacle overlap like snake overlap
    }
    
    return newFood;
}

// ============================================
// SECTION 11: GAME UPDATE LOGIC
// ============================================
// These functions run every frame and update the game state.
// They handle movement, collision detection, and scoring.

// Update game state
// Purpose: Main game loop - moves snake, checks collisions, updates score, and triggers redraw
// Called: Every GAME_SPEED milliseconds by the setInterval
function update() {
    // Apply the next direction input (handles input buffering)
    currentDirection = nextDirection;
    
    // The new head is one tile ahead in the current direction
    let head = { 
        x: snake[0].x + currentDirection.x, 
        y: snake[0].y + currentDirection.y 
    };
    
    // Wrap around the grid if snake goes through walls (using modulo operator)
    // This allows the snake to exit one side and reappear on the opposite side
    head.x = (head.x + TILE_COUNT) % TILE_COUNT;
    head.y = (head.y + TILE_COUNT) % TILE_COUNT;
    
    // If the head overlaps with any body segment, the game ends
    if (snake.some(segment => segment.x === head.x && segment.y === head.y)) {
        endGame();
        return;
    }
    
    // Check if the head hits an obstacle
    if (obstacles.some(obstacle => obstacle.x === head.x && obstacle.y === head.y)) {
        endGame();
        return;
    }
    
    // Insert the new head at the beginning of the snake array
    snake.unshift(head);
    
    // If the head is at the same position as food, the snake grows and score increases
    if (head.x === food.x && head.y === food.y) {
        score += 10;
        scoreDisplay.textContent = score;
        food = generateFood();
        
        // Every 100 points, decrease the game speed by 5ms (up to a minimum of 50ms)
        if (score % 100 === 0 && gameSpeed > 50) {
            gameSpeed -= 5;
            clearInterval(gameLoop);
            gameLoop = setInterval(update, gameSpeed);
        }
    } else {
        // Remove tail to keep snake length constant (unless food was eaten)
        snake.pop();
    }
    
    draw();
}

// ============================================
// SECTION 12: RENDERING & GRAPHICS
// ============================================
// These functions handle all visual elements drawn on the canvas.
// They render the background, grid, snake, food, obstacles, and game borders.

// Draw game
// Purpose: Render all visual elements of the game to the canvas
// This includes: background, grid, snake, food, obstacles, and border
// Called: Every game update cycle (after snake moves)
function draw() {
    // Clear canvas
    // Fill the entire canvas with black background
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw grid (optional)
    // Creates a subtle grid pattern for better tile visibility
    ctx.strokeStyle = '#222';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= TILE_COUNT; i++) {
        const pos = i * GRID_SIZE;
        // Draw vertical lines
        ctx.beginPath();
        ctx.moveTo(pos, 0);
        ctx.lineTo(pos, canvas.height);
        ctx.stroke();
        
        // Draw horizontal lines
        ctx.beginPath();
        ctx.moveTo(0, pos);
        ctx.lineTo(canvas.width, pos);
        ctx.stroke();
    }
    
    // Draw obstacles
    // Obstacles are drawn as dark gray/brown squares
    ctx.fillStyle = 'blue';
    obstacles.forEach(obstacle => {
        ctx.fillRect(
            obstacle.x * GRID_SIZE + 1,
            obstacle.y * GRID_SIZE + 1,
            GRID_SIZE - 2,
            GRID_SIZE - 2
        );
        
        // Add a border to make obstacles stand out
        ctx.strokeStyle = '#666';
        ctx.lineWidth = 1;
        ctx.strokeRect(
            obstacle.x * GRID_SIZE + 1,
            obstacle.y * GRID_SIZE + 1,
            GRID_SIZE - 2,
            GRID_SIZE - 2
        );
    });
    
    // Draw snake
    // The head is bright green, body segments use a gradient of green
    snake.forEach((segment, index) => {
        if (index === 0) {
            // Head: Bright green (most visible)
            ctx.fillStyle = '#00ff00';
        } else {
            // Body: Darker green with gradient effect (darker towards tail)
            ctx.fillStyle = `hsl(120, 100%, ${35 + (index * 2)}%)`;
        }
        
        // Draw the square segment with 1px padding
        ctx.fillRect(
            segment.x * GRID_SIZE + 1,
            segment.y * GRID_SIZE + 1,
            GRID_SIZE - 2,
            GRID_SIZE - 2
        );
    });
    
    // Draw food
    // Food is drawn as a red circle in the center of its grid tile
    ctx.fillStyle = '#ff0000';
    ctx.beginPath();
    ctx.arc(
        food.x * GRID_SIZE + GRID_SIZE / 2,
        food.y * GRID_SIZE + GRID_SIZE / 2,
        GRID_SIZE / 2 - 1,
        0,
        Math.PI * 2
    );
    ctx.fill();
    
    // Draw border
    // Green border around the game area
    ctx.strokeStyle = '#00ff00';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, canvas.width, canvas.height);
}

// ============================================
// SECTION 13: GAME OVER & CLEANUP
// ============================================
// These functions handle what happens when the game ends.
// They update high scores, save data, and reset the UI.

// End game
// Purpose: Handle game over conditions, update high score, and show results
// Called when: Snake hits wall, hits itself, hits obstacle, or game is manually ended
function endGame() {
    gameRunning = false;
    clearInterval(gameLoop);
    
    // If current score is better than previous high score, save it to browser storage
    if (score > highScore) {
        highScore = score;
        highScoreDisplay.textContent = highScore;
        localStorage.setItem('snakeHighScore', highScore);
    }
    
    // Reset button text to show game is over
    startBtn.textContent = 'Start Game';
    pauseBtn.textContent = 'Pause';
    pauseBtn.disabled = true;
    
    // Show game over message with final and high scores
    alert(`Game Over! Final Score: ${score}\nHigh Score: ${highScore}`);
    resetGame();
}

// ============================================
// SECTION 14: PAGE INITIALIZATION
// ============================================
// This code runs immediately when the script loads.
// It prepares the game for the first time and displays the initial board state.

// Display the empty game board when page first loads
draw();
// Disable pause button until game starts (can't pause if not running)
pauseBtn.disabled = true;
