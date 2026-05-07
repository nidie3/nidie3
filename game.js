const CONFIG = {
    CANVAS_WIDTH: 960,
    CANVAS_HEIGHT: 540,
    GROUND_Y: 460,
    GRAVITY: 0.8,
    FRICTION: 0.85,
    
    DEFENSE_REDUCTION: 0.5,
    INVINCIBILITY_DURATION: 300,
    ATTACK_COOLDOWN: 500,
    JUMP_COOLDOWN: 800,
    ATTACK_RANGE: 80,
    
    COUNTDOWN_DURATION: 3,
    GAME_TIME_LIMIT: 90000,
    
    SCREEN_SHAKE_INTENSITY: 8,
    SCREEN_SHAKE_DURATION: 150
};

const MECH_CONFIGS = {
    red: {
        name: '红莲机甲',
        primaryColor: '#ff6b6b',
        secondaryColor: '#ffa502',
        darkColor: '#c0392b',
        maxHealth: 100,
        attackDamage: 18,
        moveSpeed: 5,
        jumpForce: 14,
        width: 48,
        height: 64
    },
    blue: {
        name: '蓝钢机甲',
        primaryColor: '#4ecdc4',
        secondaryColor: '#45b7d1',
        darkColor: '#2980b9',
        maxHealth: 120,
        attackDamage: 15,
        moveSpeed: 4,
        jumpForce: 12,
        width: 48,
        height: 64
    }
};

const PALETTE = {
    bg: ['#1a1a2e', '#16213e', '#0f3460'],
    platform: ['#4a4a6a', '#5a5a7a', '#3a3a5a'],
    ui: ['#ffd93d', '#f0f0f0', '#1a1a2e'],
    effects: ['#ffffff', '#ffff00', '#ff00ff']
};

class InputHandler {
    constructor() {
        this.keys = new Set();
        this.setupListeners();
    }

    setupListeners() {
        window.addEventListener('keydown', (e) => {
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
                e.preventDefault();
            }
            this.keys.add(e.key.toLowerCase());
        });

        window.addEventListener('keyup', (e) => {
            this.keys.delete(e.key.toLowerCase());
        });
    }

    isPressed(key) {
        return this.keys.has(key.toLowerCase());
    }

    clear() {
        this.keys.clear();
    }
}

class Mech {
    constructor(type, x, controls) {
        this.type = type;
        this.config = MECH_CONFIGS[type];
        this.x = x;
        this.y = CONFIG.GROUND_Y;
        this.vx = 0;
        this.vy = 0;
        this.controls = controls;
        
        this.health = this.config.maxHealth;
        this.maxHealth = this.config.maxHealth;
        
        this.isGrounded = true;
        this.facing = type === 'red' ? 'right' : 'left';
        this.isDefending = false;
        this.isAttacking = false;
        this.isInvincible = false;
        this.isHit = false;
        
        this.lastAttackTime = 0;
        this.lastJumpTime = 0;
        this.invincibleEndTime = 0;
        this.hitEndTime = 0;
        
        this.animationFrame = 0;
        this.animationTimer = 0;
        
        this.attackEffect = null;
    }

    update(deltaTime, input, other) {
        this.animationTimer += deltaTime;
        if (this.animationTimer > 100) {
            this.animationFrame = (this.animationFrame + 1) % 4;
            this.animationTimer = 0;
        }

        if (this.isAttacking) {
            const now = Date.now();
            if (now - this.lastAttackTime > 200) {
                this.isAttacking = false;
                this.attackEffect = null;
            }
        }

        if (this.isHit) {
            const now = Date.now();
            if (now > this.hitEndTime) {
                this.isHit = false;
            }
        }

        if (this.isInvincible) {
            const now = Date.now();
            if (now > this.invincibleEndTime) {
                this.isInvincible = false;
            }
        }

        this.isDefending = input.isPressed(this.controls.defend);
        if (this.isDefending) {
            this.vx *= CONFIG.FRICTION;
        } else {
            if (input.isPressed(this.controls.left)) {
                this.vx = -this.config.moveSpeed;
                this.facing = 'left';
            } else if (input.isPressed(this.controls.right)) {
                this.vx = this.config.moveSpeed;
                this.facing = 'right';
            } else {
                this.vx *= CONFIG.FRICTION;
            }
        }

        const now = Date.now();
        if (input.isPressed(this.controls.jump) && this.isGrounded && now - this.lastJumpTime > CONFIG.JUMP_COOLDOWN) {
            this.vy = -this.config.jumpForce;
            this.isGrounded = false;
            this.lastJumpTime = now;
        }

        if (input.isPressed(this.controls.attack) && !this.isAttacking && now - this.lastAttackTime > CONFIG.ATTACK_COOLDOWN) {
            this.attack(other);
            this.lastAttackTime = now;
        }

        this.vy += CONFIG.GRAVITY;
        
        this.x += this.vx;
        this.y += this.vy;

        if (this.y >= CONFIG.GROUND_Y) {
            this.y = CONFIG.GROUND_Y;
            this.vy = 0;
            this.isGrounded = true;
        }

        if (this.x < 20) this.x = 20;
        if (this.x > CONFIG.CANVAS_WIDTH - 20 - this.config.width) this.x = CONFIG.CANVAS_WIDTH - 20 - this.config.width;
    }

    attack(other) {
        this.isAttacking = true;
        const attackX = this.facing === 'right' 
            ? this.x + this.config.width 
            : this.x - CONFIG.ATTACK_RANGE;
        
        this.attackEffect = {
            x: attackX,
            y: this.y + this.config.height / 2,
            direction: this.facing,
            timer: 0
        };

        const distance = Math.abs((this.x + this.config.width / 2) - (other.x + other.config.width / 2));
        if (distance < CONFIG.ATTACK_RANGE) {
            let damage = this.config.attackDamage;
            if (other.isDefending) {
                damage *= (1 - CONFIG.DEFENSE_REDUCTION);
                other.attackEffect = { blocked: true, timer: 0 };
            }
            other.takeDamage(damage);
        }
    }

    takeDamage(amount) {
        if (this.isInvincible) return;
        
        this.health -= amount;
        this.isHit = true;
        this.hitEndTime = Date.now() + 200;
        this.isInvincible = true;
        this.invincibleEndTime = Date.now() + CONFIG.INVINCIBILITY_DURATION;
        
        if (this.health < 0) this.health = 0;
    }

    render(ctx) {
        ctx.save();
        
        const alpha = this.isInvincible ? (Math.floor(Date.now() / 50) % 2 ? 0.3 : 1) : 1;
        ctx.globalAlpha = alpha;

        const centerX = this.x + this.config.width / 2;
        const centerY = this.y + this.config.height / 2;

        if (this.isDefending) {
            ctx.fillStyle = 'rgba(112, 161, 255, 0.3)';
            ctx.beginPath();
            ctx.arc(centerX, centerY, 50, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#70a1ff';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(centerX, centerY, 50, 0, Math.PI * 2);
            ctx.stroke();
        }

        const bobOffset = this.isGrounded ? Math.sin(this.animationFrame * Math.PI / 2) * 2 : 0;
        const renderY = this.y + bobOffset;

        ctx.fillStyle = this.config.darkColor;
        ctx.fillRect(this.x + 8, renderY + 10, 32, 40);
        
        ctx.fillStyle = this.config.primaryColor;
        ctx.fillRect(this.x + 12, renderY + 14, 24, 32);
        
        ctx.fillStyle = this.config.secondaryColor;
        ctx.fillRect(this.x + 16, renderY + 18, 16, 24);
        
        const headX = this.x + 16;
        const headY = renderY;
        ctx.fillStyle = this.config.darkColor;
        ctx.fillRect(headX, headY, 20, 14);
        ctx.fillStyle = this.config.primaryColor;
        ctx.fillRect(headX + 2, headY + 2, 16, 10);
        
        const eyeOffsetX = this.facing === 'right' ? 6 : -2;
        ctx.fillStyle = this.type === 'red' ? '#ffd93d' : '#70a1ff';
        ctx.fillRect(headX + 4 + eyeOffsetX, headY + 4, 4, 4);
        
        const legOffset = Math.abs(this.vx) > 0.5 ? Math.sin(this.animationFrame * Math.PI) * 4 : 0;
        ctx.fillStyle = this.config.darkColor;
        ctx.fillRect(this.x + 10, renderY + 50, 10, 14);
        ctx.fillRect(this.x + 28, renderY + 50, 10, 14);
        ctx.fillStyle = this.config.primaryColor;
        ctx.fillRect(this.x + 10, renderY + 50 + legOffset, 10, 14);
        ctx.fillRect(this.x + 28, renderY + 50 - legOffset, 10, 14);

        if (this.isAttacking) {
            const attackX = this.facing === 'right' 
                ? this.x + this.config.width + 10 
                : this.x - CONFIG.ATTACK_RANGE - 10;
            
            const pulseSize = 20 + Math.sin(Date.now() / 50) * 5;
            ctx.fillStyle = this.config.secondaryColor;
            ctx.beginPath();
            ctx.arc(attackX + CONFIG.ATTACK_RANGE / 2, this.y + 35, pulseSize, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(attackX + CONFIG.ATTACK_RANGE / 2, this.y + 35, pulseSize * 0.5, 0, Math.PI * 2);
            ctx.fill();
        }

        if (this.isHit) {
            ctx.fillStyle = 'rgba(255, 71, 87, 0.5)';
            ctx.fillRect(this.x - 5, renderY - 5, this.config.width + 10, this.config.height + 10);
        }

        ctx.restore();
    }
}

class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.vx = (Math.random() - 0.5) * 8;
        this.vy = (Math.random() - 0.5) * 8 - 3;
        this.color = color;
        this.life = 1;
        this.decay = 0.02 + Math.random() * 0.02;
        this.size = 3 + Math.random() * 4;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vy += 0.2;
        this.life -= this.decay;
    }

    render(ctx) {
        ctx.fillStyle = this.color;
        ctx.globalAlpha = this.life;
        ctx.fillRect(this.x, this.y, this.size, this.size);
        ctx.globalAlpha = 1;
    }

    isDead() {
        return this.life <= 0;
    }
}

class Effects {
    constructor() {
        this.particles = [];
        this.screenShake = { x: 0, y: 0, intensity: 0, endTime: 0 };
    }

    createDamageEffect(x, y) {
        const colors = ['#ff4757', '#ff6b6b', '#ffa502', '#ffffff'];
        for (let i = 0; i < 15; i++) {
            this.particles.push(new Particle(x, y, colors[Math.floor(Math.random() * colors.length)]));
        }
        this.triggerScreenShake(CONFIG.SCREEN_SHAKE_INTENSITY);
    }

    createAttackEffect(x, y, color) {
        for (let i = 0; i < 8; i++) {
            this.particles.push(new Particle(x, y, color));
        }
    }

    createDefenseEffect(x, y) {
        for (let i = 0; i < 5; i++) {
            const particle = new Particle(x, y, '#70a1ff');
            particle.vy = -Math.abs(particle.vy) - 2;
            this.particles.push(particle);
        }
    }

    createVictoryEffect(x, y) {
        const colors = ['#ffd93d', '#ff6b6b', '#4ecdc4', '#ffffff', '#ff00ff'];
        for (let i = 0; i < 50; i++) {
            this.particles.push(new Particle(x, y, colors[Math.floor(Math.random() * colors.length)]));
        }
    }

    triggerScreenShake(intensity) {
        this.screenShake.intensity = intensity;
        this.screenShake.endTime = Date.now() + CONFIG.SCREEN_SHAKE_DURATION;
    }

    update() {
        this.particles = this.particles.filter(p => {
            p.update();
            return !p.isDead();
        });

        const now = Date.now();
        if (now < this.screenShake.endTime) {
            this.screenShake.x = (Math.random() - 0.5) * this.screenShake.intensity;
            this.screenShake.y = (Math.random() - 0.5) * this.screenShake.intensity;
        } else {
            this.screenShake.x = 0;
            this.screenShake.y = 0;
        }
    }

    render(ctx) {
        this.particles.forEach(p => p.render(ctx));
    }
}

class GameEngine {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.ctx.imageSmoothingEnabled = false;

        this.input = new InputHandler();
        this.effects = new Effects();

        this.state = 'start';
        this.mechs = {};
        this.countdown = CONFIG.COUNTDOWN_DURATION;
        this.countdownTimer = null;
        this.gameTimer = 0;
        this.winner = null;

        this.lastTime = 0;
        this.startScreen = document.getElementById('startScreen');
        this.gameOverScreen = document.getElementById('gameOverScreen');
        this.winnerText = document.getElementById('winnerText');
        this.winnerMech = document.getElementById('winnerMech');

        this.setupStartListener();
        this.gameLoop = this.gameLoop.bind(this);
        requestAnimationFrame(this.gameLoop);
    }

    setupStartListener() {
        const startHandler = (e) => {
            if (this.state === 'start') {
                e.preventDefault();
                this.startGame();
                window.removeEventListener('keydown', startHandler);
            }
        };
        window.addEventListener('keydown', startHandler);

        const restartHandler = (e) => {
            if (this.state === 'gameover' && e.key === ' ') {
                e.preventDefault();
                this.resetGame();
            }
        };
        window.addEventListener('keydown', restartHandler);
    }

    startGame() {
        this.state = 'countdown';
        this.startScreen.classList.add('hidden');
        
        this.mechs.red = new Mech('red', 150, {
            left: 'a', right: 'd', jump: 'w', attack: 'j', defend: 'k'
        });
        
        this.mechs.blue = new Mech('blue', CONFIG.CANVAS_WIDTH - 200, {
            left: 'arrowleft', right: 'arrowright', jump: 'arrowup', attack: 'n', defend: 'm'
        });

        this.countdown = CONFIG.COUNTDOWN_DURATION;
        this.countdownTimer = setInterval(() => {
            this.countdown--;
            if (this.countdown <= 0) {
                clearInterval(this.countdownTimer);
                this.state = 'playing';
                this.gameTimer = Date.now();
            }
        }, 1000);
    }

    resetGame() {
        this.state = 'start';
        this.mechs = {};
        this.winner = null;
        this.effects.particles = [];
        this.gameOverScreen.classList.add('hidden');
        this.startScreen.classList.remove('hidden');
        this.setupStartListener();
    }

    gameLoop(timestamp) {
        const deltaTime = timestamp - this.lastTime;
        this.lastTime = timestamp;

        this.update(deltaTime);
        this.render();

        requestAnimationFrame(this.gameLoop);
    }

    update(deltaTime) {
        this.effects.update();

        if (this.state === 'playing') {
            this.mechs.red.update(deltaTime, this.input, this.mechs.blue);
            this.mechs.blue.update(deltaTime, this.input, this.mechs.red);

            if (this.mechs.red.isHit) {
                this.effects.createDamageEffect(
                    this.mechs.red.x + this.mechs.red.config.width / 2,
                    this.mechs.red.y + this.mechs.red.config.height / 2
                );
            }
            
            if (this.mechs.blue.isHit) {
                this.effects.createDamageEffect(
                    this.mechs.blue.x + this.mechs.blue.config.width / 2,
                    this.mechs.blue.y + this.mechs.blue.config.height / 2
                );
            }

            if (this.mechs.red.health <= 0) {
                this.endGame('blue');
            } else if (this.mechs.blue.health <= 0) {
                this.endGame('red');
            }
        }
    }

    endGame(winner) {
        this.state = 'gameover';
        this.winner = winner;
        
        this.effects.createVictoryEffect(
            this.mechs[winner].x + this.mechs[winner].config.width / 2,
            this.mechs[winner].y + this.mechs[winner].config.height / 2
        );

        this.winnerText.textContent = this.mechs[winner].config.name + ' 胜利!';
        this.winnerMech.textContent = winner === 'red' ? '红' : '蓝';
        this.winnerMech.style.color = this.mechs[winner].config.primaryColor;
        
        setTimeout(() => {
            this.gameOverScreen.classList.remove('hidden');
        }, 1000);
    }

    render() {
        this.ctx.save();
        
        this.ctx.translate(this.effects.screenShake.x, this.effects.screenShake.y);

        this.renderBackground();
        this.renderPlatform();
        
        if (this.state !== 'start') {
            this.effects.render(this.ctx);
            
            if (this.mechs.red) this.mechs.red.render(this.ctx);
            if (this.mechs.blue) this.mechs.blue.render(this.ctx);
            
            this.renderUI();
        }

        if (this.state === 'countdown') {
            this.renderCountdown();
        }

        this.ctx.restore();
    }

    renderBackground() {
        const gradient = this.ctx.createLinearGradient(0, 0, 0, CONFIG.CANVAS_HEIGHT);
        gradient.addColorStop(0, '#0f3460');
        gradient.addColorStop(0.5, '#16213e');
        gradient.addColorStop(1, '#1a1a2e');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);

        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.02)';
        for (let i = 0; i < 50; i++) {
            const x = (i * 73) % CONFIG.CANVAS_WIDTH;
            const y = (i * 47) % (CONFIG.GROUND_Y - 50);
            const size = 1 + (i % 3);
            this.ctx.fillRect(x, y, size, size);
        }

        this.ctx.fillStyle = '#2d2d4a';
        const buildingY = 100;
        this.ctx.fillRect(50, buildingY, 80, CONFIG.GROUND_Y - buildingY);
        this.ctx.fillRect(160, buildingY + 50, 60, CONFIG.GROUND_Y - buildingY - 50);
        this.ctx.fillRect(400, buildingY + 20, 100, CONFIG.GROUND_Y - buildingY - 20);
        this.ctx.fillRect(600, buildingY + 40, 70, CONFIG.GROUND_Y - buildingY - 40);
        this.ctx.fillRect(750, buildingY + 10, 90, CONFIG.GROUND_Y - buildingY - 10);
        this.ctx.fillRect(870, buildingY + 60, 60, CONFIG.GROUND_Y - buildingY - 60);

        this.ctx.fillStyle = 'rgba(255, 217, 61, 0.3)';
        for (let i = 0; i < 8; i++) {
            const bx = [70, 180, 420, 450, 620, 780, 850, 900][i];
            const by = [120, 180, 80, 150, 130, 90, 160, 130][i];
            const flicker = Math.sin(Date.now() / 500 + i) > 0.5;
            if (flicker) {
                this.ctx.fillRect(bx, by, 6, 8);
            }
        }
    }

    renderPlatform() {
        const platformY = CONFIG.GROUND_Y + this.mechs?.red?.config?.height || 64;
        
        this.ctx.fillStyle = '#3a3a5a';
        this.ctx.fillRect(0, platformY, CONFIG.CANVAS_WIDTH, 40);
        
        this.ctx.fillStyle = '#4a4a6a';
        this.ctx.fillRect(0, platformY, CONFIG.CANVAS_WIDTH, 30);
        
        this.ctx.fillStyle = '#5a5a7a';
        for (let i = 0; i < CONFIG.CANVAS_WIDTH; i += 20) {
            this.ctx.fillRect(i, platformY, 10, 4);
        }

        this.ctx.fillStyle = '#2d2d4a';
        this.ctx.fillRect(0, platformY + 30, CONFIG.CANVAS_WIDTH, 10);
    }

    renderUI() {
        const barWidth = 300;
        const barHeight = 24;
        const barY = 30;
        const padding = 30;

        this.ctx.fillStyle = '#1a1a2e';
        this.ctx.fillRect(padding - 4, barY - 4, barWidth + 8, barHeight + 8);
        this.ctx.fillRect(CONFIG.CANVAS_WIDTH - padding - barWidth - 4, barY - 4, barWidth + 8, barHeight + 8);

        const redHealthPercent = this.mechs.red.health / this.mechs.red.maxHealth;
        this.ctx.fillStyle = '#c0392b';
        this.ctx.fillRect(padding, barY, barWidth, barHeight);
        this.ctx.fillStyle = '#ff6b6b';
        this.ctx.fillRect(padding, barY, barWidth * redHealthPercent, barHeight);
        this.ctx.fillStyle = '#ffa502';
        this.ctx.fillRect(padding + barWidth * redHealthPercent * 0.7, barY, barWidth * redHealthPercent * 0.3, barHeight);
        
        this.ctx.fillStyle = '#ffd93d';
        this.ctx.font = '10px "Press Start 2P"';
        this.ctx.fillText('P1', padding, barY - 8);

        const blueHealthPercent = this.mechs.blue.health / this.mechs.blue.maxHealth;
        this.ctx.fillStyle = '#2980b9';
        this.ctx.fillRect(CONFIG.CANVAS_WIDTH - padding - barWidth, barY, barWidth, barHeight);
        this.ctx.fillStyle = '#4ecdc4';
        this.ctx.fillRect(CONFIG.CANVAS_WIDTH - padding - barWidth * blueHealthPercent, barY, barWidth * blueHealthPercent, barHeight);
        this.ctx.fillStyle = '#45b7d1';
        this.ctx.fillRect(CONFIG.CANVAS_WIDTH - padding - barWidth * blueHealthPercent, barY, barWidth * blueHealthPercent * 0.5, barHeight);

        this.ctx.fillStyle = '#ffd93d';
        this.ctx.textAlign = 'right';
        this.ctx.fillText('P2', CONFIG.CANVAS_WIDTH - padding, barY - 8);
        this.ctx.textAlign = 'left';

        this.ctx.fillStyle = '#ffd93d';
        this.ctx.font = '16px "Press Start 2P"';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('VS', CONFIG.CANVAS_WIDTH / 2, barY + 18);
        this.ctx.textAlign = 'left';
    }

    renderCountdown() {
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        this.ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);

        this.ctx.fillStyle = '#ffd93d';
        this.ctx.font = '80px "Press Start 2P"';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        
        const scale = 1 + Math.sin(Date.now() / 200) * 0.1;
        this.ctx.save();
        this.ctx.translate(CONFIG.CANVAS_WIDTH / 2, CONFIG.CANVAS_HEIGHT / 2);
        this.ctx.scale(scale, scale);
        this.ctx.fillText(this.countdown.toString(), 0, 0);
        this.ctx.restore();
        
        this.ctx.textAlign = 'left';
        this.ctx.textBaseline = 'alphabetic';
    }
}

window.addEventListener('load', () => {
    new GameEngine();
});
