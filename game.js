const GAME_CONFIG = {
    canvasWidth: 900,
    canvasHeight: 650,
    lawnOffsetX: 80,
    lawnOffsetY: 140,
    gridCols: 9,
    gridRows: 5,
    cellWidth: 85,
    cellHeight: 95,
    initialSun: 150,
    maxSun: 9990,
    sunLifetime: 30000,
    skySunDropInterval: 12000,
    totalWaves: 5,
    waveRestTime: 8000
};

const PLANT_CONFIG = {
    sunflower: {
        name: '向日葵',
        cost: 50,
        health: 100,
        sunProductionInterval: 7500,
        sunProductionAmount: 25
    },
    peashooter: {
        name: '豌豆射手',
        cost: 100,
        health: 100,
        damage: 20,
        attackInterval: 1500,
        projectileSpeed: 7
    },
    wallnut: {
        name: '坚果墙',
        cost: 50,
        health: 400
    },
    snowpea: {
        name: '寒冰射手',
        cost: 175,
        health: 100,
        damage: 20,
        attackInterval: 1500,
        projectileSpeed: 7,
        slowAmount: 0.5
    },
    repeater: {
        name: '双发射手',
        cost: 200,
        health: 100,
        damage: 20,
        attackInterval: 1500,
        projectileSpeed: 7,
        shotsPerAttack: 2
    }
};

const ZOMBIE_CONFIG = {
    normal: { name: '普通僵尸', health: 100, speed: 0.4, damage: 100 },
    conehead: { name: '路障僵尸', health: 200, speed: 0.4, damage: 100, accessory: 'cone' },
    buckethead: { name: '铁桶僵尸', health: 400, speed: 0.4, damage: 100, accessory: 'bucket' },
    flag: { name: '旗帜僵尸', health: 100, speed: 0.6, damage: 100, accessory: 'flag' }
};

const WAVE_CONFIG = [
    { count: 5, interval: 8000, types: ['normal'] },
    { count: 8, interval: 6000, types: ['normal', 'conehead'] },
    { count: 12, interval: 5000, types: ['normal', 'conehead'] },
    { count: 15, interval: 4000, types: ['normal', 'conehead', 'buckethead'] },
    { count: 20, interval: 3000, types: ['normal', 'conehead', 'buckethead', 'flag'] }
];

class Plant {
    constructor(type, gridX, gridY) {
        const config = PLANT_CONFIG[type];
        this.type = type;
        this.gridX = gridX;
        this.gridY = gridY;
        this.x = GAME_CONFIG.lawnOffsetX + gridX * GAME_CONFIG.cellWidth + GAME_CONFIG.cellWidth / 2;
        this.y = GAME_CONFIG.lawnOffsetY + gridY * GAME_CONFIG.cellHeight + GAME_CONFIG.cellHeight / 2;
        this.width = 70;
        this.height = 80;
        this.health = config.health;
        this.maxHealth = config.health;
        this.isAlive = true;
        this.attackTimer = 0;
        this.animationFrame = 0;
        this.swayOffset = Math.random() * Math.PI * 2;
        this.shootTimer = 0;
        this.sunTimer = 0;
    }

    update(deltaTime, projectiles, zombies) {
        if (!this.isAlive) return;

        this.animationFrame += deltaTime * 0.003;
        this.swayOffset += deltaTime * 0.002;

        if (this.type === 'sunflower') {
            this.sunTimer += deltaTime;
            if (this.sunTimer >= PLANT_CONFIG.sunflower.sunProductionInterval) {
                this.sunTimer = 0;
                return { type: 'sun', x: this.x, y: this.y - 30 };
            }
        } else if (this.type === 'peashooter' || this.type === 'snowpea' || this.type === 'repeater') {
            const config = PLANT_CONFIG[this.type];
            const rowZombies = zombies.filter(z => z.row === this.gridY && z.isAlive && z.x > this.x);

            if (rowZombies.length > 0) {
                this.shootTimer += deltaTime;
                if (this.shootTimer >= config.attackInterval) {
                    this.shootTimer = 0;
                    const shots = config.shotsPerAttack || 1;
                    const result = [];
                    for (let i = 0; i < shots; i++) {
                        result.push({
                            type: 'projectile',
                            projectile: new Projectile(
                                this.x + 30,
                                this.y,
                                config.projectileSpeed,
                                config.damage,
                                this.type === 'snowpea'
                            )
                        });
                    }
                    return result;
                }
            } else {
                this.shootTimer = config.attackInterval * 0.5;
            }
        }
        return null;
    }

    takeDamage(amount) {
        this.health -= amount;
        if (this.health <= 0) {
            this.isAlive = false;
        }
    }

    render(ctx) {
        if (!this.isAlive) return;

        const sway = Math.sin(this.swayOffset) * 2;
        ctx.save();
        ctx.translate(this.x, this.y + this.height / 2);
        ctx.rotate(sway * Math.PI / 180);

        switch (this.type) {
            case 'sunflower': this.renderSunflower(ctx); break;
            case 'peashooter': this.renderPeashooter(ctx); break;
            case 'wallnut': this.renderWallnut(ctx); break;
            case 'snowpea': this.renderSnowpea(ctx); break;
            case 'repeater': this.renderRepeater(ctx); break;
        }

        ctx.restore();
        this.renderHealthBar(ctx);
    }

    renderSunflower(ctx) {
        ctx.fillStyle = '#ffd700';
        for (let i = 0; i < 12; i++) {
            ctx.save();
            ctx.rotate((i * 30) * Math.PI / 180);
            const petalGrad = ctx.createRadialGradient(0, -18, 0, 0, -18, 15);
            petalGrad.addColorStop(0, '#fff5cc');
            petalGrad.addColorStop(0.5, '#ffd700');
            petalGrad.addColorStop(1, '#daa520');
            ctx.fillStyle = petalGrad;
            ctx.beginPath();
            ctx.ellipse(0, -18, 6, 12, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        const centerGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, 12);
        centerGrad.addColorStop(0, '#8b4513');
        centerGrad.addColorStop(1, '#654321');
        ctx.fillStyle = centerGrad;
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fill();

        const stemGrad = ctx.createLinearGradient(0, 10, 0, 45);
        stemGrad.addColorStop(0, '#228b22');
        stemGrad.addColorStop(1, '#006400');
        ctx.fillStyle = stemGrad;
        ctx.fillRect(-4, 10, 8, 35);
        this.drawLeaf(ctx, -15, 25, -30);
        this.drawLeaf(ctx, 15, 25, 30);
    }

    renderPeashooter(ctx) {
        const bodyGrad = ctx.createRadialGradient(-10, -10, 0, 0, 0, 30);
        bodyGrad.addColorStop(0, '#5d9b4a');
        bodyGrad.addColorStop(1, '#3d6b2a');
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.ellipse(0, 5, 25, 30, 0, 0, Math.PI * 2);
        ctx.fill();

        const headGrad = ctx.createRadialGradient(-5, -20, 0, 0, -15, 20);
        headGrad.addColorStop(0, '#6bb33d');
        headGrad.addColorStop(1, '#4a7c39');
        ctx.fillStyle = headGrad;
        ctx.beginPath();
        ctx.ellipse(0, -15, 20, 22, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#2d5016';
        ctx.beginPath();
        ctx.arc(-8, -20, 5, 0, Math.PI * 2);
        ctx.arc(8, -20, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-8, -20, 2, 0, Math.PI * 2);
        ctx.arc(8, -20, 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#8b0000';
        ctx.beginPath();
        ctx.arc(25, -5, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#5c0000';
        ctx.beginPath();
        ctx.arc(25, -5, 8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#4a7c39';
        ctx.fillRect(-3, 30, 6, 18);
    }

    renderWallnut(ctx) {
        const shellGrad = ctx.createRadialGradient(-5, -5, 0, 0, 0, 35);
        shellGrad.addColorStop(0, '#deb887');
        shellGrad.addColorStop(0.7, '#d2a679');
        shellGrad.addColorStop(1, '#a0522d');
        ctx.fillStyle = shellGrad;
        ctx.beginPath();
        ctx.ellipse(0, 0, 32, 38, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#8b4513';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-20, -5);
        ctx.quadraticCurveTo(-10, 0, -20, 10);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(15, -8);
        ctx.quadraticCurveTo(25, 0, 15, 12);
        ctx.stroke();

        ctx.fillStyle = '#654321';
        ctx.beginPath();
        ctx.arc(-8, -5, 4, 0, Math.PI * 2);
        ctx.arc(8, -5, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-8, -5, 2, 0, Math.PI * 2);
        ctx.arc(8, -5, 2, 0, Math.PI * 2);
        ctx.fill();
    }

    renderSnowpea(ctx) {
        const bodyGrad = ctx.createRadialGradient(-10, -10, 0, 0, 0, 30);
        bodyGrad.addColorStop(0, '#87ceeb');
        bodyGrad.addColorStop(1, '#4682b4');
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.ellipse(0, 5, 25, 30, 0, 0, Math.PI * 2);
        ctx.fill();

        const headGrad = ctx.createRadialGradient(-5, -20, 0, 0, -15, 20);
        headGrad.addColorStop(0, '#b0e0e6');
        headGrad.addColorStop(1, '#6495ed');
        ctx.fillStyle = headGrad;
        ctx.beginPath();
        ctx.ellipse(0, -15, 20, 22, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#191970';
        ctx.beginPath();
        ctx.arc(-8, -20, 5, 0, Math.PI * 2);
        ctx.arc(8, -20, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-8, -20, 2, 0, Math.PI * 2);
        ctx.arc(8, -20, 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#4169e1';
        ctx.beginPath();
        ctx.arc(25, -5, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#6495ed';
        ctx.beginPath();
        ctx.arc(25, -5, 8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#4682b4';
        ctx.fillRect(-3, 30, 6, 18);
    }

    renderRepeater(ctx) {
        ctx.save();
        ctx.translate(-15, 0);
        this.renderPeashooter(ctx);
        ctx.restore();

        ctx.save();
        ctx.translate(15, 0);
        this.renderPeashooter(ctx);
        ctx.restore();

        const stemGrad = ctx.createLinearGradient(0, 30, 0, 45);
        stemGrad.addColorStop(0, '#228b22');
        stemGrad.addColorStop(1, '#006400');
        ctx.fillStyle = stemGrad;
        ctx.fillRect(-5, 30, 10, 15);
    }

    drawLeaf(ctx, x, y, angle) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle * Math.PI / 180);
        const leafGrad = ctx.createLinearGradient(0, 0, 0, 15);
        leafGrad.addColorStop(0, '#228b22');
        leafGrad.addColorStop(1, '#006400');
        ctx.fillStyle = leafGrad;
        ctx.beginPath();
        ctx.ellipse(0, 8, 5, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    renderHealthBar(ctx) {
        if (this.health < this.maxHealth) {
            const barWidth = 50;
            const barHeight = 5;
            const x = this.x - barWidth / 2;
            const y = this.y - this.height / 2 - 10;

            ctx.fillStyle = '#333';
            ctx.fillRect(x, y, barWidth, barHeight);
            ctx.fillStyle = '#4CAF50';
            ctx.fillRect(x, y, barWidth * (this.health / this.maxHealth), barHeight);
        }
    }
}

class Zombie {
    constructor(type, row) {
        const config = ZOMBIE_CONFIG[type];
        this.type = type;
        this.row = row;
        this.x = GAME_CONFIG.canvasWidth + 50;
        this.y = GAME_CONFIG.lawnOffsetY + row * GAME_CONFIG.cellHeight + GAME_CONFIG.cellHeight / 2;
        this.width = 55;
        this.height = 85;
        this.health = config.health;
        this.maxHealth = config.health;
        this.baseSpeed = config.speed;
        this.speed = config.speed;
        this.damage = config.damage;
        this.accessory = config.accessory || null;
        this.isAlive = true;
        this.isEating = false;
        this.slowedTimer = 0;
        this.walkFrame = 0;
        this.armSwing = 0;
    }

    update(deltaTime, plants) {
        if (!this.isAlive) return;

        this.walkFrame += deltaTime * 0.01;
        this.armSwing += deltaTime * 0.005;

        if (this.slowedTimer > 0) {
            this.slowedTimer -= deltaTime;
            this.speed = this.baseSpeed * 0.5;
        } else {
            this.speed = this.baseSpeed;
        }

        const gridX = Math.floor((this.x - GAME_CONFIG.lawnOffsetX) / GAME_CONFIG.cellWidth);
        const gridY = this.row;

        if (gridX >= 0 && gridX < GAME_CONFIG.gridCols && gridY >= 0 && gridY < GAME_CONFIG.gridRows) {
            const plant = plants.find(p => p.gridX === gridX && p.gridY === gridY && p.isAlive);
            if (plant) {
                this.isEating = true;
                plant.takeDamage(this.damage * deltaTime / 1000);
                return;
            }
        }

        this.isEating = false;
        this.x -= this.speed;
    }

    takeDamage(amount, isIce = false) {
        this.health -= amount;
        if (isIce) {
            this.slowedTimer = 3000;
        }

        if (this.type === 'conehead' && this.health <= 100 && this.accessory === 'cone') {
            this.accessory = null;
            this.health = 100;
        } else if (this.type === 'buckethead' && this.health <= 100 && this.accessory === 'bucket') {
            this.accessory = null;
            this.health = 100;
        }

        if (this.health <= 0) {
            this.isAlive = false;
        }
    }

    render(ctx) {
        if (!this.isAlive) return;

        ctx.save();
        ctx.translate(this.x, this.y + this.height / 2);

        const wobble = this.isEating ? Math.sin(this.armSwing * 3) * 5 : Math.sin(this.walkFrame) * 3;
        ctx.rotate(wobble * Math.PI / 180);

        const bodyGrad = ctx.createLinearGradient(-15, -50, 15, -10);
        bodyGrad.addColorStop(0, '#4a5d23');
        bodyGrad.addColorStop(0.5, '#556b2f');
        bodyGrad.addColorStop(1, '#4a5d23');
        ctx.fillStyle = bodyGrad;
        ctx.fillRect(-12, -45, 24, 40);

        if (this.accessory === 'cone') {
            const coneGrad = ctx.createLinearGradient(-10, -75, 10, -45);
            coneGrad.addColorStop(0, '#ff8c00');
            coneGrad.addColorStop(1, '#cc6600');
            ctx.fillStyle = coneGrad;
            ctx.beginPath();
            ctx.moveTo(0, -75);
            ctx.lineTo(-12, -45);
            ctx.lineTo(12, -45);
            ctx.closePath();
            ctx.fill();
        } else if (this.accessory === 'bucket') {
            const bucketGrad = ctx.createLinearGradient(-12, -80, 12, -45);
            bucketGrad.addColorStop(0, '#808080');
            bucketGrad.addColorStop(0.5, '#696969');
            bucketGrad.addColorStop(1, '#505050');
            ctx.fillStyle = bucketGrad;
            ctx.fillRect(-14, -80, 28, 38);
            ctx.fillStyle = '#404040';
            ctx.fillRect(-14, -80, 28, 5);
        } else {
            const skinGrad = ctx.createRadialGradient(-5, -60, 0, 0, -55, 18);
            skinGrad.addColorStop(0, '#7d9b4a');
            skinGrad.addColorStop(1, '#556b2f');
            ctx.fillStyle = skinGrad;
            ctx.beginPath();
            ctx.ellipse(0, -58, 16, 20, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#3d4f24';
            ctx.beginPath();
            ctx.arc(-5, -62, 5, 0, Math.PI * 2);
            ctx.arc(5, -62, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffff00';
            ctx.beginPath();
            ctx.arc(-5, -62, 2, 0, Math.PI * 2);
            ctx.arc(5, -62, 2, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#2a3618';
            ctx.beginPath();
            ctx.ellipse(0, -45, 6, 3, 0, 0, Math.PI * 2);
            ctx.fill();
        }

        if (this.accessory === 'flag') {
            ctx.fillStyle = '#8b0000';
            ctx.fillRect(10, -90, 4, 45);
            ctx.fillStyle = '#ff0000';
            ctx.beginPath();
            ctx.moveTo(14, -90);
            ctx.lineTo(35, -80);
            ctx.lineTo(14, -70);
            ctx.closePath();
            ctx.fill();
        }

        ctx.fillStyle = '#3d4f24';
        ctx.fillRect(-8, -5, 8, 40);
        ctx.fillRect(0, -5, 8, 40);

        ctx.fillStyle = '#2a3618';
        ctx.fillRect(-8, 35, 8, 12);
        ctx.fillRect(0, 35, 8, 12);

        const armAngle = this.isEating ? Math.sin(this.armSwing * 3) * 30 : Math.sin(this.armSwing) * 15;
        ctx.save();
        ctx.translate(-15, -35);
        ctx.rotate((-30 + armAngle) * Math.PI / 180);
        ctx.fillStyle = '#4a5d23';
        ctx.fillRect(-4, 0, 8, 30);
        ctx.fillStyle = '#7d9b4a';
        ctx.beginPath();
        ctx.arc(0, 30, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.translate(15, -35);
        ctx.rotate((30 - armAngle) * Math.PI / 180);
        ctx.fillStyle = '#4a5d23';
        ctx.fillRect(-4, 0, 8, 30);
        ctx.fillStyle = '#7d9b4a';
        ctx.beginPath();
        ctx.arc(0, 30, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (this.slowedTimer > 0) {
            ctx.fillStyle = 'rgba(135, 206, 235, 0.3)';
            ctx.beginPath();
            ctx.ellipse(0, -40, 25, 50, 0, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
        this.renderHealthBar(ctx);
    }

    renderHealthBar(ctx) {
        const barWidth = 45;
        const barHeight = 5;
        const x = this.x - barWidth / 2;
        const y = this.y - this.height / 2 - 15;

        ctx.fillStyle = '#333';
        ctx.fillRect(x, y, barWidth, barHeight);
        const healthPercent = this.health / this.maxHealth;
        ctx.fillStyle = healthPercent > 0.5 ? '#4CAF50' : healthPercent > 0.25 ? '#FFC107' : '#f44336';
        ctx.fillRect(x, y, barWidth * healthPercent, barHeight);
    }
}

class Projectile {
    constructor(x, y, speed, damage, isIce = false) {
        this.x = x;
        this.y = y;
        this.speed = speed;
        this.damage = damage;
        this.isIce = isIce;
        this.radius = 8;
        this.hasHit = false;
    }

    update(deltaTime) {
        this.x += this.speed * deltaTime / 16;
        if (this.x > GAME_CONFIG.canvasWidth + 50) {
            this.hasHit = true;
        }
    }

    render(ctx) {
        if (this.hasHit) return;

        ctx.save();
        ctx.translate(this.x, this.y);

        if (this.isIce) {
            const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, this.radius);
            grad.addColorStop(0, '#e0ffff');
            grad.addColorStop(0.5, '#87ceeb');
            grad.addColorStop(1, '#4169e1');
            ctx.fillStyle = grad;
        } else {
            const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, this.radius);
            grad.addColorStop(0, '#90ee90');
            grad.addColorStop(0.5, '#32cd32');
            grad.addColorStop(1, '#228b22');
            ctx.fillStyle = grad;
        }

        ctx.beginPath();
        ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
        ctx.fill();

        if (this.isIce) {
            ctx.strokeStyle = '#e0ffff';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(-this.radius, 0);
            ctx.lineTo(this.radius, 0);
            ctx.moveTo(0, -this.radius);
            ctx.lineTo(0, this.radius);
            ctx.stroke();
        }

        ctx.restore();
    }

    checkCollision(zombies) {
        for (const zombie of zombies) {
            if (!zombie.isAlive) continue;
            const dx = this.x - zombie.x;
            const dy = this.y - zombie.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            if (distance < this.radius + 25) {
                this.hasHit = true;
                return zombie;
            }
        }
        return null;
    }
}

class Sun {
    constructor(x, y, fromFlower = false) {
        this.x = x;
        this.y = y;
        this.targetY = fromFlower ? y - 30 : Math.min(this.y, 400);
        this.fromFlower = fromFlower;
        this.value = 25;
        this.radius = 20;
        this.lifetime = GAME_CONFIG.sunLifetime;
        this.collected = false;
        this.falling = !fromFlower;
        this.rotation = 0;
        this.bobOffset = Math.random() * Math.PI * 2;
    }

    update(deltaTime) {
        this.rotation += deltaTime * 0.003;
        this.bobOffset += deltaTime * 0.004;

        if (!this.falling) {
            this.y = this.targetY + Math.sin(this.bobOffset) * 3;
        } else if (this.y > this.targetY) {
            this.y += 2;
            if (this.y >= this.targetY) {
                this.y = this.targetY;
                this.falling = false;
            }
        }

        this.lifetime -= deltaTime;
        if (this.lifetime <= 0) {
            return true;
        }
        return false;
    }

    render(ctx) {
        if (this.collected) return;

        ctx.save();
        ctx.translate(this.x, this.y);

        const glowSize = 30 + Math.sin(this.rotation * 2) * 5;
        const glowGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, glowSize);
        glowGrad.addColorStop(0, 'rgba(255, 255, 200, 0.6)');
        glowGrad.addColorStop(0.5, 'rgba(255, 215, 0, 0.3)');
        glowGrad.addColorStop(1, 'rgba(255, 215, 0, 0)');
        ctx.fillStyle = glowGrad;
        ctx.beginPath();
        ctx.arc(0, 0, glowSize, 0, Math.PI * 2);
        ctx.fill();

        ctx.rotate(this.rotation);

        ctx.fillStyle = '#ffd700';
        for (let i = 0; i < 12; i++) {
            ctx.save();
            ctx.rotate((i * 30) * Math.PI / 180);
            ctx.beginPath();
            ctx.ellipse(0, -15, 5, 10, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        const sunGrad = ctx.createRadialGradient(-3, -3, 0, 0, 0, 12);
        sunGrad.addColorStop(0, '#fff5cc');
        sunGrad.addColorStop(1, '#ffd700');
        ctx.fillStyle = sunGrad;
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#daa520';
        ctx.font = 'bold 12px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('+25', 0, 0);

        ctx.restore();
    }

    containsPoint(px, py) {
        const dx = px - this.x;
        const dy = py - this.y;
        return Math.sqrt(dx * dx + dy * dy) < this.radius + 10;
    }
}

class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.startScreen = document.getElementById('startScreen');
        this.gameOverScreen = document.getElementById('gameOverScreen');
        this.resultText = document.getElementById('resultText');
        this.resultIcon = document.getElementById('resultIcon');
        this.finalScore = document.getElementById('finalScore');

        this.gameState = 'menu';
        this.sun = GAME_CONFIG.initialSun;
        this.score = 0;
        this.currentWave = 0;
        this.selectedPlant = null;
        this.hoveredGrid = { x: -1, y: -1 };

        this.plants = [];
        this.zombies = [];
        this.projectiles = [];
        this.suns = [];

        this.waveTimer = 0;
        this.zombiesToSpawn = 0;
        this.spawnInterval = 0;
        this.lastSkySunTime = 0;
        this.skySunDropInterval = GAME_CONFIG.skySunDropInterval;

        this.lastTime = 0;
        this.clouds = this.generateClouds();

        this.setupEventListeners();
        this.gameLoop(0);
    }

    generateClouds() {
        const clouds = [];
        for (let i = 0; i < 5; i++) {
            clouds.push({
                x: Math.random() * GAME_CONFIG.canvasWidth,
                y: 20 + Math.random() * 60,
                width: 80 + Math.random() * 60,
                speed: 0.2 + Math.random() * 0.3
            });
        }
        return clouds;
    }

    setupEventListeners() {
        this.canvas.addEventListener('click', (e) => this.handleClick(e));
        this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        document.addEventListener('keydown', (e) => this.handleKeyDown(e));
        this.startScreen.addEventListener('click', () => this.startGame());
        this.gameOverScreen.addEventListener('click', () => this.resetGame());
    }

    handleClick(e) {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        const x = (e.clientX - rect.left) * scaleX;
        const y = (e.clientY - rect.top) * scaleY;

        if (this.gameState !== 'playing') return;

        for (const sun of this.suns) {
            if (!sun.collected && sun.containsPoint(x, y)) {
                sun.collected = true;
                this.sun += sun.value;
                if (this.sun > GAME_CONFIG.maxSun) this.sun = GAME_CONFIG.maxSun;
                return;
            }
        }

        if (this.selectedPlant && this.hoveredGrid.x >= 0 && this.hoveredGrid.y >= 0) {
            const gridX = this.hoveredGrid.x;
            const gridY = this.hoveredGrid.y;

            if (gridX < GAME_CONFIG.gridCols && gridY < GAME_CONFIG.gridRows) {
                const existingPlant = this.plants.find(p => p.gridX === gridX && p.gridY === gridY && p.isAlive);
                if (!existingPlant) {
                    const config = PLANT_CONFIG[this.selectedPlant];
                    if (this.sun >= config.cost) {
                        this.sun -= config.cost;
                        this.plants.push(new Plant(this.selectedPlant, gridX, gridY));
                        this.selectedPlant = null;
                    }
                }
            }
        }
    }

    handleMouseMove(e) {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        const x = (e.clientX - rect.left) * scaleX;
        const y = (e.clientY - rect.top) * scaleY;

        const gridX = Math.floor((x - GAME_CONFIG.lawnOffsetX) / GAME_CONFIG.cellWidth);
        const gridY = Math.floor((y - GAME_CONFIG.lawnOffsetY) / GAME_CONFIG.cellHeight);

        this.hoveredGrid = { x: gridX, y: gridY };
    }

    handleKeyDown(e) {
        if (this.gameState === 'menu') {
            if (e.code === 'Space' || e.code === 'Enter') {
                this.startGame();
            }
            return;
        }

        if (this.gameState === 'gameover' || this.gameState === 'victory') {
            if (e.code === 'Space' || e.code === 'Enter') {
                this.resetGame();
            }
            return;
        }

        if (e.code === 'Escape') {
            this.selectedPlant = null;
            return;
        }

        const plantTypes = ['sunflower', 'peashooter', 'wallnut', 'snowpea', 'repeater'];
        const keyNum = parseInt(e.key);
        if (keyNum >= 1 && keyNum <= 5) {
            const type = plantTypes[keyNum - 1];
            if (this.sun >= PLANT_CONFIG[type].cost) {
                this.selectedPlant = type;
            }
        }
    }

    startGame() {
        this.gameState = 'playing';
        this.startScreen.classList.add('hidden');
        this.lastSkySunTime = performance.now();
        this.startWave(1);
    }

    resetGame() {
        this.gameState = 'menu';
        this.sun = GAME_CONFIG.initialSun;
        this.score = 0;
        this.currentWave = 0;
        this.selectedPlant = null;
        this.plants = [];
        this.zombies = [];
        this.projectiles = [];
        this.suns = [];
        this.waveTimer = 0;
        this.zombiesToSpawn = 0;
        this.gameOverScreen.classList.add('hidden');
        this.startScreen.classList.remove('hidden');
    }

    startWave(waveNumber) {
        this.currentWave = waveNumber;
        const config = WAVE_CONFIG[waveNumber - 1];
        this.zombiesToSpawn = config.count;
        this.spawnInterval = config.interval;
        this.waveTimer = config.interval;
    }

    spawnZombie() {
        if (this.zombiesToSpawn <= 0) return;

        const config = WAVE_CONFIG[this.currentWave - 1];
        const row = Math.floor(Math.random() * GAME_CONFIG.gridRows);
        let type = config.types[Math.floor(Math.random() * config.types.length)];

        if (this.currentWave === 5 && this.zombiesToSpawn === config.count) {
            type = 'flag';
        }

        this.zombies.push(new Zombie(type, row));
        this.zombiesToSpawn--;
    }

    update(deltaTime) {
        if (this.gameState !== 'playing') return;

        this.updateClouds(deltaTime);

        if (performance.now() - this.lastSkySunTime > this.skySunDropInterval) {
            this.lastSkySunTime = performance.now();
            const x = 100 + Math.random() * (GAME_CONFIG.canvasWidth - 200);
            this.suns.push(new Sun(x, 50, false));
        }

        const events = [];
        for (const plant of this.plants) {
            const result = plant.update(deltaTime, this.projectiles, this.zombies);
            if (result) {
                if (Array.isArray(result)) {
                    events.push(...result);
                } else {
                    events.push(result);
                }
            }
        }

        for (const event of events) {
            if (event.type === 'sun') {
                this.suns.push(new Sun(event.x, event.y, true));
            } else if (event.type === 'projectile') {
                this.projectiles.push(event.projectile);
            }
        }

        for (let i = this.zombies.length - 1; i >= 0; i--) {
            this.zombies[i].update(deltaTime, this.plants);
            if (!this.zombies[i].isAlive) {
                this.score += 100;
                this.zombies.splice(i, 1);
            }
        }

        for (const projectile of this.projectiles) {
            projectile.update(deltaTime);
            const hitZombie = projectile.checkCollision(this.zombies);
            if (hitZombie) {
                hitZombie.takeDamage(projectile.damage, projectile.isIce);
            }
        }
        this.projectiles = this.projectiles.filter(p => !p.hasHit);

        for (let i = this.suns.length - 1; i >= 0; i--) {
            if (this.suns[i].update(deltaTime) || this.suns[i].collected) {
                this.suns.splice(i, 1);
            }
        }

        this.plants = this.plants.filter(p => p.isAlive);

        if (this.zombiesToSpawn > 0) {
            this.waveTimer -= deltaTime;
            if (this.waveTimer <= 0) {
                this.spawnZombie();
                this.waveTimer = this.spawnInterval;
            }
        } else if (this.zombies.filter(z => z.isAlive).length === 0) {
            if (this.currentWave < GAME_CONFIG.totalWaves) {
                this.startWave(this.currentWave + 1);
            } else {
                this.victory();
            }
        }

        for (const zombie of this.zombies) {
            if (zombie.x < GAME_CONFIG.lawnOffsetX - 30) {
                this.gameOver();
                return;
            }
        }
    }

    updateClouds(deltaTime) {
        for (const cloud of this.clouds) {
            cloud.x += cloud.speed;
            if (cloud.x > GAME_CONFIG.canvasWidth + cloud.width) {
                cloud.x = -cloud.width;
            }
        }
    }

    gameOver() {
        this.gameState = 'gameover';
        this.resultText.textContent = '游戏失败';
        this.resultIcon.className = 'result-icon defeat';
        this.finalScore.textContent = `最终得分: ${this.score}`;
        this.gameOverScreen.classList.remove('hidden');
    }

    victory() {
        this.gameState = 'victory';
        this.score += 1000;
        this.resultText.textContent = '胜利!';
        this.resultIcon.className = 'result-icon victory';
        this.finalScore.textContent = `最终得分: ${this.score}`;
        this.gameOverScreen.classList.remove('hidden');
    }

    render() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.renderBackground();
        this.renderClouds();
        this.renderLawn();

        if (this.gameState === 'playing') {
            this.renderGridHighlight();
            this.renderCardBar();

            for (const sun of this.suns) {
                sun.render(this.ctx);
            }

            const sortedPlants = [...this.plants].sort((a, b) => a.y - b.y);
            for (const plant of sortedPlants) {
                plant.render(this.ctx);
            }

            for (const projectile of this.projectiles) {
                projectile.render(this.ctx);
            }

            const sortedZombies = [...this.zombies].sort((a, b) => a.y - b.y);
            for (const zombie of sortedZombies) {
                zombie.render(this.ctx);
            }

            this.renderTopBar();
        }
    }

    renderBackground() {
        const skyGrad = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height * 0.4);
        skyGrad.addColorStop(0, '#87ceeb');
        skyGrad.addColorStop(1, '#b0e0e6');
        this.ctx.fillStyle = skyGrad;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height * 0.35);

        const grassGrad = this.ctx.createLinearGradient(0, this.canvas.height * 0.3, 0, this.canvas.height);
        grassGrad.addColorStop(0, '#7bc24a');
        grassGrad.addColorStop(0.3, '#5d9b4a');
        grassGrad.addColorStop(1, '#4a7c39');
        this.ctx.fillStyle = grassGrad;
        this.ctx.fillRect(0, this.canvas.height * 0.3, this.canvas.width, this.canvas.height * 0.7);
    }

    renderClouds() {
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        for (const cloud of this.clouds) {
            this.ctx.beginPath();
            this.ctx.ellipse(cloud.x, cloud.y, cloud.width * 0.3, 20, 0, 0, Math.PI * 2);
            this.ctx.ellipse(cloud.x + cloud.width * 0.25, cloud.y - 10, cloud.width * 0.25, 18, 0, 0, Math.PI * 2);
            this.ctx.ellipse(cloud.x + cloud.width * 0.5, cloud.y, cloud.width * 0.3, 22, 0, 0, Math.PI * 2);
            this.ctx.fill();
        }
    }

    renderLawn() {
        this.ctx.strokeStyle = 'rgba(0, 0, 0, 0.1)';
        this.ctx.lineWidth = 1;

        for (let row = 0; row < GAME_CONFIG.gridRows; row++) {
            for (let col = 0; col < GAME_CONFIG.gridCols; col++) {
                const x = GAME_CONFIG.lawnOffsetX + col * GAME_CONFIG.cellWidth;
                const y = GAME_CONFIG.lawnOffsetY + row * GAME_CONFIG.cellHeight;
                const w = GAME_CONFIG.cellWidth;
                const h = GAME_CONFIG.cellHeight;

                const grassGrad = this.ctx.createLinearGradient(x, y, x, y + h);
                grassGrad.addColorStop(0, '#5d9b4a');
                grassGrad.addColorStop(1, '#4a7c39');
                this.ctx.fillStyle = grassGrad;
                this.ctx.fillRect(x + 2, y + 2, w - 4, h - 4);

                this.ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
            }
        }

        this.ctx.fillStyle = '#8b4513';
        this.ctx.fillRect(0, GAME_CONFIG.lawnOffsetY + GAME_CONFIG.gridRows * GAME_CONFIG.cellHeight, this.canvas.width, 30);

        const soilGrad = this.ctx.createLinearGradient(0, GAME_CONFIG.lawnOffsetY + GAME_CONFIG.gridRows * GAME_CONFIG.cellHeight, 0, this.canvas.height);
        soilGrad.addColorStop(0, '#a0522d');
        soilGrad.addColorStop(1, '#654321');
        this.ctx.fillStyle = soilGrad;
        this.ctx.fillRect(0, GAME_CONFIG.lawnOffsetY + GAME_CONFIG.gridRows * GAME_CONFIG.cellHeight + 30, this.canvas.width, this.canvas.height);

        this.ctx.fillStyle = '#3d2817';
        this.ctx.fillRect(0, GAME_CONFIG.lawnOffsetY + GAME_CONFIG.gridRows * GAME_CONFIG.cellHeight + 25, this.canvas.width, 8);
    }

    renderGridHighlight() {
        if (this.selectedPlant && this.hoveredGrid.x >= 0 && this.hoveredGrid.y >= 0) {
            if (this.hoveredGrid.x < GAME_CONFIG.gridCols && this.hoveredGrid.y < GAME_CONFIG.gridRows) {
                const existingPlant = this.plants.find(p => p.gridX === this.hoveredGrid.x && p.gridY === this.hoveredGrid.y && p.isAlive);

                const x = GAME_CONFIG.lawnOffsetX + this.hoveredGrid.x * GAME_CONFIG.cellWidth;
                const y = GAME_CONFIG.lawnOffsetY + this.hoveredGrid.y * GAME_CONFIG.cellHeight;

                if (existingPlant) {
                    this.ctx.fillStyle = 'rgba(255, 0, 0, 0.2)';
                } else {
                    this.ctx.fillStyle = 'rgba(0, 255, 0, 0.3)';
                }
                this.ctx.fillRect(x + 2, y + 2, GAME_CONFIG.cellWidth - 4, GAME_CONFIG.cellHeight - 4);

                this.ctx.strokeStyle = existingPlant ? 'rgba(255, 0, 0, 0.8)' : 'rgba(0, 255, 0, 0.8)';
                this.ctx.lineWidth = 3;
                this.ctx.strokeRect(x + 2, y + 2, GAME_CONFIG.cellWidth - 4, GAME_CONFIG.cellHeight - 4);
            }
        }
    }

    renderCardBar() {
        const cardWidth = 70;
        const cardHeight = 80;
        const cardSpacing = 10;
        const startX = (this.canvas.width - (cardWidth * 5 + cardSpacing * 4)) / 2;
        const cardY = 50;

        const plantTypes = ['sunflower', 'peashooter', 'wallnut', 'snowpea', 'repeater'];

        for (let i = 0; i < plantTypes.length; i++) {
            const type = plantTypes[i];
            const config = PLANT_CONFIG[type];
            const x = startX + i * (cardWidth + cardSpacing);
            const canAfford = this.sun >= config.cost;
            const isSelected = this.selectedPlant === type;

            this.ctx.fillStyle = canAfford ? 'rgba(255, 255, 255, 0.95)' : 'rgba(200, 200, 200, 0.9)';
            this.ctx.strokeStyle = isSelected ? '#ffd700' : canAfford ? '#4CAF50' : '#999';
            this.ctx.lineWidth = isSelected ? 4 : 2;

            this.roundRect(x, cardY, cardWidth, cardHeight, 8);
            this.ctx.fill();
            this.ctx.stroke();

            if (isSelected) {
                this.ctx.shadowColor = '#ffd700';
                this.ctx.shadowBlur = 15;
                this.roundRect(x, cardY, cardWidth, cardHeight, 8);
                this.ctx.stroke();
                this.ctx.shadowBlur = 0;
            }

            this.ctx.save();
            this.ctx.translate(x + cardWidth / 2, cardY + 30);
            this.ctx.scale(0.5, 0.5);

            switch (type) {
                case 'sunflower':
                    this.renderCardSunflower();
                    break;
                case 'peashooter':
                    this.renderCardPeashooter();
                    break;
                case 'wallnut':
                    this.renderCardWallnut();
                    break;
                case 'snowpea':
                    this.renderCardSnowpea();
                    break;
                case 'repeater':
                    this.renderCardRepeater();
                    break;
            }

            this.ctx.restore();

            this.ctx.fillStyle = '#333';
            this.ctx.font = 'bold 14px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(`${config.cost}`, x + cardWidth / 2, cardY + cardHeight - 25);

            this.ctx.strokeStyle = '#ffd700';
            this.ctx.lineWidth = 2;
            this.ctx.beginPath();
            this.ctx.arc(x + 18, cardY + cardHeight - 27, 10, 0, Math.PI * 2);
            this.ctx.fillStyle = '#ffd700';
            this.ctx.fill();
            this.ctx.stroke();

            this.ctx.fillStyle = '#fff';
            this.ctx.font = 'bold 8px Arial';
            this.ctx.fillText('+', x + 18, cardY + cardHeight - 24);

            this.ctx.fillStyle = canAfford ? '#333' : '#888';
            this.ctx.font = '12px Arial';
            this.ctx.fillText(config.name, x + cardWidth / 2, cardY + cardHeight - 8);
        }
    }

    renderCardSunflower() {
        this.ctx.fillStyle = '#ffd700';
        for (let i = 0; i < 8; i++) {
            this.ctx.save();
            this.ctx.rotate((i * 45) * Math.PI / 180);
            this.ctx.beginPath();
            this.ctx.ellipse(0, -12, 4, 8, 0, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.restore();
        }
        this.ctx.fillStyle = '#8b4513';
        this.ctx.beginPath();
        this.ctx.arc(0, 0, 8, 0, Math.PI * 2);
        this.ctx.fill();
    }

    renderCardPeashooter() {
        this.ctx.fillStyle = '#4a7c39';
        this.ctx.beginPath();
        this.ctx.ellipse(0, 5, 18, 22, 0, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.fillStyle = '#2d5016';
        this.ctx.beginPath();
        this.ctx.arc(0, -10, 14, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.fillStyle = '#8b0000';
        this.ctx.beginPath();
        this.ctx.arc(18, 0, 8, 0, Math.PI * 2);
        this.ctx.fill();
    }

    renderCardWallnut() {
        const grad = this.ctx.createRadialGradient(-3, -3, 0, 0, 0, 25);
        grad.addColorStop(0, '#deb887');
        grad.addColorStop(1, '#a0522d');
        this.ctx.fillStyle = grad;
        this.ctx.beginPath();
        this.ctx.ellipse(0, 0, 22, 28, 0, 0, Math.PI * 2);
        this.ctx.fill();
    }

    renderCardSnowpea() {
        this.ctx.fillStyle = '#6495ed';
        this.ctx.beginPath();
        this.ctx.ellipse(0, 5, 18, 22, 0, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.fillStyle = '#4169e1';
        this.ctx.beginPath();
        this.ctx.arc(0, -10, 14, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.fillStyle = '#87ceeb';
        this.ctx.beginPath();
        this.ctx.arc(18, 0, 8, 0, Math.PI * 2);
        this.ctx.fill();
    }

    renderCardRepeater() {
        this.ctx.save();
        this.ctx.translate(-10, 0);
        this.renderCardPeashooter();
        this.ctx.restore();
        this.ctx.save();
        this.ctx.translate(10, 0);
        this.renderCardPeashooter();
        this.ctx.restore();
    }

    roundRect(x, y, width, height, radius) {
        this.ctx.beginPath();
        this.ctx.moveTo(x + radius, y);
        this.ctx.lineTo(x + width - radius, y);
        this.ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
        this.ctx.lineTo(x + width, y + height - radius);
        this.ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
        this.ctx.lineTo(x + radius, y + height);
        this.ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
        this.ctx.lineTo(x, y + radius);
        this.ctx.quadraticCurveTo(x, y, x + radius, y);
        this.ctx.closePath();
    }

    renderTopBar() {
        const barY = 10;
        const barHeight = 30;

        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
        this.roundRect(10, barY, 150, barHeight, 5);
        this.ctx.fill();

        this.ctx.fillStyle = '#ffd700';
        this.ctx.font = 'bold 18px Arial';
        this.ctx.textAlign = 'left';
        this.ctx.textBaseline = 'middle';
        this.ctx.beginPath();
        this.ctx.arc(35, barY + barHeight / 2, 12, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 12px Arial';
        this.ctx.fillText('+', 35, barY + barHeight / 2 + 1);

        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 16px Arial';
        this.ctx.fillText(this.sun, 55, barY + barHeight / 2);

        const waveText = `波次 ${this.currentWave}/${GAME_CONFIG.totalWaves}`;
        this.ctx.textAlign = 'center';
        this.ctx.fillText(waveText, this.canvas.width / 2, barY + barHeight / 2);

        this.ctx.textAlign = 'right';
        this.ctx.fillText(`分数: ${this.score}`, this.canvas.width - 20, barY + barHeight / 2);
    }

    gameLoop(timestamp) {
        const deltaTime = timestamp - this.lastTime;
        this.lastTime = timestamp;

        this.update(deltaTime);
        this.render();

        requestAnimationFrame((t) => this.gameLoop(t));
    }
}

window.addEventListener('load', () => {
    new Game();
});
