
/**
 * Cyber Tetris
 * 赛博朋克风格俄罗斯方块
 * 包含核心游戏逻辑与粒子特效系统
 */

// ==========================================
// 常量与配置
// ==========================================
const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 30;
const CANVAS_WIDTH = COLS * BLOCK_SIZE;
const CANVAS_HEIGHT = ROWS * BLOCK_SIZE;

// 赛博朋克配色方案
const COLORS = [
    null,
    '#00f3ff', // Cyan (I)
    '#bc13fe', // Purple (J)
    '#ff0055', // Red (L)
    '#faff00', // Yellow (O)
    '#00ff66', // Green (S)
    '#ff00cc', // Magenta (T)
    '#ff3300'  // Orange (Z)
];

// 方块形状定义 (I, J, L, O, S, T, Z)
const SHAPES = [
    [],
    [[0,0,0,0], [1,1,1,1], [0,0,0,0], [0,0,0,0]], // I
    [[2,0,0], [2,2,2], [0,0,0]],                   // J
    [[0,0,3], [3,3,3], [0,0,0]],                   // L
    [[4,4], [4,4]],                                // O
    [[0,5,5], [5,5,0], [0,0,0]],                   // S
    [[0,6,0], [6,6,6], [0,0,0]],                   // T
    [[7,7,0], [0,7,7], [0,0,0]]                    // Z
];

// ==========================================
// 粒子系统 (特效)
// ==========================================
class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.color = color;
        // 随机速度
        this.vx = (Math.random() - 0.5) * 10;
        this.vy = (Math.random() - 0.5) * 10;
        this.life = 1.0; // 生命值 1.0 -> 0.0
        this.decay = Math.random() * 0.03 + 0.02; // 衰减速度
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.life -= this.decay;
    }

    draw(ctx) {
        ctx.globalAlpha = this.life;
        ctx.fillStyle = this.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = this.color;
        ctx.fillRect(this.x, this.y, 4, 4); // 小方块粒子
        ctx.globalAlpha = 1.0;
        ctx.shadowBlur = 0;
    }
}

// ==========================================
// 游戏核心类
// ==========================================
class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.nextCanvas = document.getElementById('nextCanvas');
        this.nextCtx = this.nextCanvas.getContext('2d');
        
        this.grid = this.createGrid();
        this.particles = [];
        
        this.score = 0;
        this.level = 1;
        this.gameOver = false;
        this.isRunning = false;
        
        this.dropCounter = 0;
        this.dropInterval = 1000;
        this.lastTime = 0;

        this.player = {
            pos: {x: 0, y: 0},
            matrix: null,
            score: 0,
            colorIndex: 0
        };

        this.nextPiece = null;
        
        // 绑定输入
        document.addEventListener('keydown', this.handleInput.bind(this));
        document.getElementById('startBtn').addEventListener('click', () => {
            if (!this.isRunning) this.start();
        });
    }

    // 创建空网格
    createGrid() {
        return Array.from({length: ROWS}, () => Array(COLS).fill(0));
    }

    // 启动游戏
    start() {
        this.grid = this.createGrid();
        this.score = 0;
        this.level = 1;
        this.gameOver = false;
        this.isRunning = true;
        this.updateScore();
        
        this.playerReset();
        this.playerReset(); // 调用两次以生成 nextPiece 并推入 current
        
        this.animate();
        document.getElementById('startBtn').innerText = "SYSTEM RUNNING...";
    }

    // 生成新方块
    playerReset() {
        // 如果没有下一个方块，先生成一个
        if (!this.nextPiece) {
            this.nextPiece = this.createPiece();
        }
        
        // 将 nextPiece 移交给当前 player
        const piece = this.nextPiece;
        this.player.matrix = piece.matrix;
        this.player.colorIndex = piece.colorIndex;
        
        // 居中放置
        this.player.pos.y = 0;
        this.player.pos.x = (this.grid[0].length / 2 | 0) - (this.player.matrix[0].length / 2 | 0);
        
        // 生成新的 nextPiece
        this.nextPiece = this.createPiece();
        this.drawNextPiece();

        // 检查是否立刻碰撞（游戏结束）
        if (this.collide(this.grid, this.player)) {
            this.gameOver = true;
            this.isRunning = false;
            document.getElementById('startBtn').innerText = "SYSTEM FAILURE - RESTART";
        }
    }

    // 随机创建方块数据
    createPiece() {
        const typeId = (Math.random() * 7 | 0) + 1;
        return {
            matrix: SHAPES[typeId],
            colorIndex: typeId
        };
    }

    // 绘制下一个方块预览
    drawNextPiece() {
        this.nextCtx.fillStyle = '#000';
        this.nextCtx.fillRect(0, 0, this.nextCanvas.width, this.nextCanvas.height);
        
        const matrix = this.nextPiece.matrix;
        const color = COLORS[this.nextPiece.colorIndex];
        const blockSize = 20; // 预览区方块稍小
        const offsetX = (this.nextCanvas.width - matrix[0].length * blockSize) / 2;
        const offsetY = (this.nextCanvas.height - matrix.length * blockSize) / 2;

        matrix.forEach((row, y) => {
            row.forEach((value, x) => {
                if (value !== 0) {
                    this.drawBlock(this.nextCtx, x * blockSize + offsetX, y * blockSize + offsetY, color, blockSize);
                }
            });
        });
    }

    // 绘制单个方块（带霓虹效果）
    drawBlock(ctx, x, y, color, size = BLOCK_SIZE) {
        // 填充
        ctx.fillStyle = color;
        ctx.shadowBlur = 15;
        ctx.shadowColor = color;
        ctx.fillRect(x, y, size, size);
        
        // 内高光
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.fillRect(x + 2, y + 2, size - 4, size - 4);

        // 边框
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, size, size);
    }

    // 游戏主循环
    animate(time = 0) {
        if (!this.isRunning) return;

        const deltaTime = time - this.lastTime;
        this.lastTime = time;

        this.dropCounter += deltaTime;
        if (this.dropCounter > this.dropInterval) {
            this.playerDrop();
        }

        this.draw();
        requestAnimationFrame(this.animate.bind(this));
    }

    // 绘制场景
    draw() {
        // 清空背景
        this.ctx.fillStyle = '#050510';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // 绘制网格中的已固定方块
        this.grid.forEach((row, y) => {
            row.forEach((value, x) => {
                if (value !== 0) {
                    this.drawBlock(this.ctx, x * BLOCK_SIZE, y * BLOCK_SIZE, COLORS[value]);
                }
            });
        });

        // 绘制幽灵方块 (Ghost Piece) - 预测落点
        this.drawGhost();

        // 绘制当前正在下落的方块
        if (this.player.matrix) {
            this.player.matrix.forEach((row, y) => {
                row.forEach((value, x) => {
                    if (value !== 0) {
                        this.drawBlock(
                            this.ctx, 
                            (this.player.pos.x + x) * BLOCK_SIZE, 
                            (this.player.pos.y + y) * BLOCK_SIZE, 
                            COLORS[this.player.colorIndex]
                        );
                    }
                });
            });
        }

        // 绘制并更新粒子
        this.particles.forEach((p, index) => {
            p.update();
            p.draw(this.ctx);
            if (p.life <= 0) {
                this.particles.splice(index, 1);
            }
        });
    }

    // 绘制幽灵方块
    drawGhost() {
        const ghostPos = { x: this.player.pos.x, y: this.player.pos.y };
        
        // 寻找底部
        while (!this.collide(this.grid, { pos: ghostPos, matrix: this.player.matrix })) {
            ghostPos.y++;
        }
        ghostPos.y--; // 回退一格

        this.ctx.globalAlpha = 0.2; // 半透明
        this.player.matrix.forEach((row, y) => {
            row.forEach((value, x) => {
                if (value !== 0) {
                    this.ctx.fillStyle = COLORS[this.player.colorIndex];
                    this.ctx.fillRect(
                        (ghostPos.x + x) * BLOCK_SIZE, 
                        (ghostPos.y + y) * BLOCK_SIZE, 
                        BLOCK_SIZE, BLOCK_SIZE
                    );
                    this.ctx.strokeStyle = COLORS[this.player.colorIndex];
                    this.ctx.strokeRect(
                         (ghostPos.x + x) * BLOCK_SIZE, 
                        (ghostPos.y + y) * BLOCK_SIZE, 
                        BLOCK_SIZE, BLOCK_SIZE
                    );
                }
            });
        });
        this.ctx.globalAlpha = 1.0;
    }

    // 合并方块到网格
    merge(grid, player) {
        player.matrix.forEach((row, y) => {
            row.forEach((value, x) => {
                if (value !== 0) {
                    grid[y + player.pos.y][x + player.pos.x] = player.colorIndex;
                }
            });
        });
    }

    // 旋转矩阵
    rotate(matrix, dir) {
        for (let y = 0; y < matrix.length; ++y) {
            for (let x = 0; x < y; ++x) {
                [matrix[x][y], matrix[y][x]] = [matrix[y][x], matrix[x][y]];
            }
        }
        if (dir > 0) {
            matrix.forEach(row => row.reverse());
        } else {
            matrix.reverse();
        }
    }

    // 玩家旋转操作
    playerRotate(dir) {
        const pos = this.player.pos.x;
        let offset = 1;
        this.rotate(this.player.matrix, dir);
        // 墙踢检测 (Wall Kick) - 简单版
        while (this.collide(this.grid, this.player)) {
            this.player.pos.x += offset;
            offset = -(offset + (offset > 0 ? 1 : -1));
            if (offset > this.player.matrix[0].length) {
                this.rotate(this.player.matrix, -dir);
                this.player.pos.x = pos;
                return;
            }
        }
    }

    // 碰撞检测
    collide(grid, player) {
        const m = player.matrix;
        const o = player.pos;
        for (let y = 0; y < m.length; ++y) {
            for (let x = 0; x < m[y].length; ++x) {
                if (m[y][x] !== 0 &&
                   (grid[y + o.y] && grid[y + o.y][x + o.x]) !== 0) {
                    return true;
                }
            }
        }
        return false;
    }

    // 方块下落
    playerDrop() {
        this.player.pos.y++;
        if (this.collide(this.grid, this.player)) {
            this.player.pos.y--;
            this.merge(this.grid, this.player);
            this.arenaSweep(); // 消除检测
            this.playerReset();
        }
        this.dropCounter = 0;
    }

    // 快速下落（硬降）
    playerHardDrop() {
        while (!this.collide(this.grid, this.player)) {
            this.player.pos.y++;
        }
        this.player.pos.y--; // 回退一步
        this.merge(this.grid, this.player);
        this.arenaSweep();
        this.playerReset();
        this.dropCounter = 0;
    }

    // 玩家移动
    playerMove(dir) {
        this.player.pos.x += dir;
        if (this.collide(this.grid, this.player)) {
            this.player.pos.x -= dir;
        }
    }

    // 消除行检测与特效触发
    arenaSweep() {
        let rowCount = 0;
        outer: for (let y = this.grid.length - 1; y > 0; --y) {
            for (let x = 0; x < this.grid[y].length; ++x) {
                if (this.grid[y][x] === 0) {
                    continue outer;
                }
            }

            // 触发粒子特效
            this.createExplosion(y);

            const row = this.grid.splice(y, 1)[0].fill(0);
            this.grid.unshift(row);
            ++y;
            rowCount++;
        }
        
        if (rowCount > 0) {
            // 分数规则：1行10, 2行30, 3行60, 4行100
            const lineScores = [0, 10, 30, 60, 100];
            this.score += lineScores[rowCount] * this.level;
            this.updateScore();
            
            // 每消除10行升级
            if (this.score > this.level * 200) {
                this.level++;
                this.dropInterval = Math.max(100, 1000 - (this.level - 1) * 100);
            }
        }
    }

    // 创建爆炸粒子
    createExplosion(rowY) {
        const y = rowY * BLOCK_SIZE + BLOCK_SIZE / 2;
        const color = '#fff'; // 爆炸闪光色
        
        // 产生大量粒子
        for (let i = 0; i < 50; i++) {
            const x = Math.random() * CANVAS_WIDTH;
            const p = new Particle(x, y, COLORS[(Math.random() * 7 | 0) + 1]);
            this.particles.push(p);
        }
    }

    // 更新UI
    updateScore() {
        document.getElementById('score').innerText = this.score;
        document.getElementById('level').innerText = this.level;
    }

    // 键盘输入处理
    handleInput(event) {
        if (!this.isRunning) return;
        
        if (event.keyCode === 37) { // Left
            this.playerMove(-1);
        } else if (event.keyCode === 39) { // Right
            this.playerMove(1);
        } else if (event.keyCode === 40) { // Down
            this.playerDrop();
        } else if (event.keyCode === 38) { // Up (Rotate)
            this.playerRotate(1);
        } else if (event.keyCode === 32) { // Space (Hard Drop)
            this.playerHardDrop();
        }
    }
}

// 启动游戏实例
const game = new Game();
