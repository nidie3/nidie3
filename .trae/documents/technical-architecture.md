# 植物大战僵尸 - 写实画风版 技术架构文档

## 1. 系统架构设计

### 1.1 整体架构

```
┌─────────────────────────────────────────────────────────────┐
│                      游戏入口 (index.html)                  │
├─────────────────────────────────────────────────────────────┤
│                      游戏引擎层 (Game Engine)               │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐ │
│  │ 游戏循环     │  │ 碰撞检测    │  │ 时间管理            │ │
│  │ Game Loop   │  │ Collision   │  │ Time Manager        │ │
│  └─────────────┘  └─────────────┘  └─────────────────────┘ │
├─────────────────────────────────────────────────────────────┤
│                      游戏对象层 (Game Objects)              │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐ │
│  │ 植物类      │  │ 僵尸类      │  │ 投射物类            │ │
│  │ Plant       │  │ Zombie      │  │ Projectile          │ │
│  └─────────────┘  └─────────────┘  └─────────────────────┘ │
├─────────────────────────────────────────────────────────────┤
│                      场景层 (Scene)                         │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐ │
│  │ 草坪系统    │  │ 阳光系统    │  │ UI系统              │ │
│  │ Lawn        │  │ SunSystem   │  │ UI                  │ │
│  └─────────────┘  └─────────────┘  └─────────────────────┘ │
├─────────────────────────────────────────────────────────────┤
│                      渲染层 (Renderer)                       │
│  ┌─────────────────────────────────────────────────────┐   │
│  │              Canvas 2D Rendering Context            │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

### 1.2 技术选型

| 技术类别 | 选型方案 | 说明 |
|---------|---------|------|
| 前端框架 | 原生 HTML5 + JavaScript | 轻量级，无需构建工具 |
| 图形渲染 | Canvas 2D API | 适合2D写实风格游戏 |
| 游戏循环 | requestAnimationFrame | 60fps平滑渲染 |
| 样式方案 | CSS3 + CSS Variables | 现代样式管理 |
| 字体方案 | Cinzel (Google Fonts) | 优雅的游戏标题字体 |

---

## 2. 核心模块设计

### 2.1 游戏引擎模块 (GameEngine)

**职责**: 管理游戏主循环、状态切换、波次控制

```javascript
// 伪代码结构
class GameEngine {
    // 状态
    - gameState: 'menu' | 'playing' | 'paused' | 'gameover' | 'victory'
    - currentWave: number
    - score: number
    - sunAmount: number
    
    // 方法
    + init()
    + start()
    + update(deltaTime)
    + render(ctx)
    + spawnWave(waveNumber)
    + checkGameOver()
    + reset()
}
```

### 2.2 植物类 (Plant)

**职责**: 管理植物的位置、状态、动画、攻击逻辑

```javascript
// 伪代码结构
class Plant {
    // 位置与尺寸
    - gridX: number, gridY: number      // 网格坐标
    - x: number, y: number              // 像素坐标
    - width: number, height: number
    
    // 状态
    - health: number                    // 当前生命值
    - maxHealth: number                 // 最大生命值
    - isAlive: boolean                 // 是否存活
    
    // 动画
    - animationFrame: number
    - animationTimer: number
    - swayOffset: number
    
    // 方法
    + update(deltaTime)
    + render(ctx)
    + takeDamage(amount)
    + attack(zombies)                  // 攻击逻辑（子类实现）
}

class Sunflower extends Plant {
    - sunProductionTimer: number
    + produceSun()
}

class Peashooter extends Plant {
    - attackCooldown: number
    + shoot()
}

class Wallnut extends Plant {
    + render()                          // 特殊防御渲染
}

class SnowPea extends Peashooter {
    + shoot()                           // 冰豌豆特效
}

class Repeater extends Peashooter {
    + shoot()                           // 双发逻辑
}
```

### 2.3 僵尸类 (Zombie)

**职责**: 管理僵尸的位置、状态、AI行为

```javascript
// 伪代码结构
class Zombie {
    // 位置与尺寸
    - x: number, y: number              // 像素坐标
    - width: number, height: number
    
    // 状态
    - health: number                    // 当前生命值
    - maxHealth: number                 // 最大生命值
    - speed: number                     // 移动速度
    - damage: number                    // 攻击力
    - row: number                       // 所在行
    - isAlive: boolean                  // 是否存活
    - isEating: boolean                 // 是否在吃东西
    - slowedTimer: number               // 减速计时器
    
    // 动画
    - walkFrame: number
    - armSwing: number
    
    // 方法
    + update(deltaTime)
    + render(ctx)
    + takeDamage(amount)
    + move()
    + eat(plant)
}

class ConeheadZombie extends Zombie {
    - hasCone: boolean                  // 路障状态
}

class BucketheadZombie extends Zombie {
    - hasBucket: boolean                // 铁桶状态
}

class FlagZombie extends Zombie {
    - hasFlag: boolean                  // 旗帜状态
}
```

### 2.4 投射物类 (Projectile)

**职责**: 管理豌豆、冰豌豆等投射物

```javascript
// 伪代码结构
class Projectile {
    - x: number, y: number
    - speed: number
    - damage: number
    - isIce: boolean                   // 是否是冰豌豆
    - hasHit: boolean
    
    + update(deltaTime)
    + render(ctx)
    + checkCollision(zombies)
}
```

### 2.5 草坪系统 (Lawn)

**职责**: 管理草坪网格、格子状态

```javascript
// 伪代码结构
class Lawn {
    - grid: Plant[][]                   // 5行9列网格
    - gridWidth: number = 9
    - gridHeight: number = 5
    - cellWidth: number
    - cellHeight: number
    
    + init()
    + plantSeed(plant, gridX, gridY)
    + removePlant(gridX, gridY)
    + getPlant(gridX, gridY)
    + isCellEmpty(gridX, gridY)
    + render(ctx)
}
```

### 2.6 阳光系统 (SunSystem)

**职责**: 管理阳光生成、掉落、收集

```javascript
// 伪代码结构
class SunSystem {
    - fallingSuns: Sun[]
    - collectedSun: number             // 已收集的阳光量
    - lastDropTime: number
    - dropInterval: number = 15000     // 15秒掉落一次
    
    + update(deltaTime)
    + render(ctx)
    + createSun(x, y, fromFlower = false)
    + collectSun(sun)
    + removeSun(sun)
}
```

### 2.7 波次系统 (WaveSystem)

**职责**: 管理僵尸波次生成

```javascript
// 伪代码结构
class WaveSystem {
    - currentWave: number
    - totalWaves: number = 5
    - zombiesToSpawn: number
    - spawnTimer: number
    - spawnInterval: number
    - waveConfig: WaveConfig[]
    
    + update(deltaTime)
    + startWave(waveNumber)
    + spawnZombie()
    + isWaveComplete()
}

const WAVE_CONFIG = [
    { type: 'normal', count: 5, interval: 8000 },
    { type: 'mixed', count: 8, interval: 6000 },
    { type: 'mixed', count: 12, interval: 5000 },
    { type: 'all', count: 15, interval: 4000 },
    { type: 'flag', count: 20, interval: 3000 }
];
```

---

## 3. 数据模型

### 3.1 植物配置

```javascript
const PLANT_CONFIG = {
    sunflower: {
        name: '向日葵',
        cost: 50,
        health: 100,
        sunProductionInterval: 7500,
        sunProductionAmount: 25,
        width: 60,
        height: 70,
        color: '#ffd700'
    },
    peashooter: {
        name: '豌豆射手',
        cost: 100,
        health: 100,
        damage: 20,
        attackInterval: 1500,
        projectileSpeed: 5,
        width: 60,
        height: 70,
        color: '#4a7c39'
    },
    wallnut: {
        name: '坚果墙',
        cost: 50,
        health: 400,
        width: 60,
        height: 70,
        color: '#8b4513'
    },
    snowpea: {
        name: '寒冰射手',
        cost: 175,
        health: 100,
        damage: 20,
        attackInterval: 1500,
        projectileSpeed: 5,
        slowAmount: 0.5,
        width: 60,
        height: 70,
        color: '#87ceeb'
    },
    repeater: {
        name: '双发射手',
        cost: 200,
        health: 100,
        damage: 20,
        attackInterval: 1500,
        projectileSpeed: 5,
        shotsPerAttack: 2,
        width: 60,
        height: 70,
        color: '#228b22'
    }
};
```

### 3.2 僵尸配置

```javascript
const ZOMBIE_CONFIG = {
    normal: {
        name: '普通僵尸',
        health: 100,
        speed: 0.3,
        damage: 100,
        width: 50,
        height: 80,
        color: '#556b2f'
    },
    conehead: {
        name: '路障僵尸',
        health: 200,
        speed: 0.3,
        damage: 100,
        width: 50,
        height: 80,
        accessory: 'cone',
        color: '#ff8c00'
    },
    buckethead: {
        name: '铁桶僵尸',
        health: 400,
        speed: 0.3,
        damage: 100,
        width: 50,
        height: 80,
        accessory: 'bucket',
        color: '#696969'
    },
    flag: {
        name: '旗帜僵尸',
        health: 100,
        speed: 0.5,
        damage: 100,
        width: 50,
        height: 80,
        accessory: 'flag',
        color: '#556b2f'
    }
};
```

### 3.3 游戏常量配置

```javascript
const GAME_CONFIG = {
    // 场景参数
    canvasWidth: 900,
    canvasHeight: 600,
    
    // 草坪参数
    lawnOffsetX: 50,
    lawnOffsetY: 150,
    gridCols: 9,
    gridRows: 5,
    cellWidth: 90,
    cellHeight: 100,
    
    // 资源参数
    initialSun: 150,
    maxSun: 1000,
    sunLifetime: 30000,
    skySunDropInterval: 15000,
    
    // 波次参数
    totalWaves: 5,
    waveRestTime: 10000,
    
    // 物理参数
    projectileSpeed: 5
};
```

---

## 4. 渲染管线

### 4.1 渲染层次

```
Layer 0: 天空背景 (Sky Background)
    └── 渐变蓝天 + 白云装饰

Layer 1: 草坪背景 (Lawn Background)
    └── 草地纹理 + 泥土边框

Layer 2: 格子高亮 (Grid Highlight)
    └── 种植提示、选中格子

Layer 3: 阳光层 (Sun Layer)
    └── 掉落的阳光、收集特效

Layer 4: 植物层 (Plant Layer)
    └── 所有植物（按Y排序）

Layer 5: 投射物层 (Projectile Layer)
    └── 豌豆、冰豌豆

Layer 6: 僵尸层 (Zombie Layer)
    └── 所有僵尸（按Y排序）

Layer 7: UI层 (UI Layer)
    └── 顶部信息栏、卡片栏、胜利/失败界面
```

### 4.2 渲染流程

```
每帧执行:
1. 清除画布 (ctx.clearRect)
2. 绘制天空背景
3. 绘制草坪
4. 绘制格子高亮（如果有选中）
5. 绘制所有阳光
6. 绘制所有植物（按Y坐标排序）
7. 绘制所有投射物
8. 绘制所有僵尸（按Y坐标排序）
9. 绘制UI层
```

---

## 5. 写实画风实现方案

### 5.1 绘制函数库

```javascript
// 写实植物绘制函数
function drawRealisticPlant(ctx, type, x, y, width, height, animationFrame) {
    const centerX = x + width / 2;
    const centerY = y + height / 2;
    const sway = Math.sin(animationFrame * 0.05) * 2;
    
    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate(sway * Math.PI / 180);
    
    switch(type) {
        case 'sunflower':
            drawSunflower(ctx);
            break;
        case 'peashooter':
            drawPeashooter(ctx);
            break;
        case 'wallnut':
            drawWallnut(ctx);
            break;
        case 'snowpea':
            drawSnowPea(ctx);
            break;
        case 'repeater':
            drawRepeater(ctx);
            break;
    }
    
    ctx.restore();
}

function drawSunflower(ctx) {
    // 花瓣 - 渐变金黄色
    const petalGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 30);
    petalGradient.addColorStop(0, '#fff5cc');
    petalGradient.addColorStop(0.5, '#ffd700');
    petalGradient.addColorStop(1, '#daa520');
    
    ctx.fillStyle = petalGradient;
    for (let i = 0; i < 12; i++) {
        ctx.save();
        ctx.rotate(i * 30 * Math.PI / 180);
        ctx.beginPath();
        ctx.ellipse(0, -20, 8, 15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
    
    // 花心 - 深棕色
    const centerGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 15);
    centerGradient.addColorStop(0, '#8b4513');
    centerGradient.addColorStop(1, '#654321');
    ctx.fillStyle = centerGradient;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();
    
    // 茎 - 渐变绿色
    const stemGradient = ctx.createLinearGradient(0, 0, 0, 40);
    stemGradient.addColorStop(0, '#228b22');
    stemGradient.addColorStop(1, '#006400');
    ctx.fillStyle = stemGradient;
    ctx.fillRect(-5, 20, 10, 40);
    
    // 叶子
    drawLeaf(ctx, -20, 35, -45);
    drawLeaf(ctx, 20, 35, 45);
}
```

### 5.2 写实僵尸绘制函数

```javascript
function drawRealisticZombie(ctx, type, x, y, width, height, walkFrame, isEating) {
    ctx.save();
    ctx.translate(x + width/2, y + height);
    
    const wobble = Math.sin(walkFrame * 0.1) * 3;
    ctx.rotate(wobble * Math.PI / 180);
    
    switch(type) {
        case 'normal':
            drawNormalZombie(ctx);
            break;
        case 'conehead':
            drawConeheadZombie(ctx);
            break;
        case 'buckethead':
            drawBucketheadZombie(ctx);
            break;
        case 'flag':
            drawFlagZombie(ctx);
            break;
    }
    
    ctx.restore();
}

function drawNormalZombie(ctx) {
    // 身体 - 破旧衣服效果
    const bodyGradient = ctx.createLinearGradient(-15, -60, 15, -10);
    bodyGradient.addColorStop(0, '#4a5d23');
    bodyGradient.addColorStop(0.5, '#556b2f');
    bodyGradient.addColorStop(1, '#4a5d23');
    ctx.fillStyle = bodyGradient;
    
    // 头部
    ctx.fillStyle = '#6b8e23';
    ctx.beginPath();
    ctx.ellipse(0, -65, 15, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // 眼睛
    ctx.fillStyle = '#ffff00';
    ctx.beginPath();
    ctx.arc(-5, -68, 3, 0, Math.PI * 2);
    ctx.arc(5, -68, 3, 0, Math.PI * 2);
    ctx.fill();
}
```

### 5.3 配色方案

```javascript
const PALETTE = {
    sky: {
        top: '#87ceeb',
        bottom: '#b0e0e6'
    },
    lawn: {
        grass: ['#4a7c39', '#5d9b4a', '#7bc24a'],
        soil: '#8b4513'
    },
    sunflower: {
        petal: '#ffd700',
        center: '#8b4513',
        stem: '#228b22'
    },
    peashooter: {
        body: '#4a7c39',
        head: '#228b22',
        mouth: '#8b0000'
    },
    wallnut: {
        shell: '#deb887',
        shadow: '#a0522d'
    },
    zombie: {
        skin: '#6b8e23',
        clothes: '#556b2f',
        accessory: '#ff8c00'
    },
    projectile: {
        pea: '#32cd32',
        ice: '#87ceeb'
    },
    ui: {
        sun: '#ffd700',
        health: '#ff4444',
        highlight: '#ffffff'
    }
};
```

---

## 6. 输入处理方案

### 6.1 鼠标事件

```javascript
class InputHandler {
    - mouseX: number
    - mouseY: number
    - selectedPlant: string | null
    
    + handleClick(event, canvas)
    + handleMouseMove(event, canvas)
    + isOverCard(x, y, cardIndex)
    + isOverGrid(x, y)
    + selectPlant(plantType)
    + deselectPlant()
}
```

### 6.2 键盘快捷键

| 按键 | 功能 |
|-----|------|
| 1 | 选择向日葵 |
| 2 | 选择豌豆射手 |
| 3 | 选择坚果墙 |
| 4 | 选择寒冰射手 |
| 5 | 选择双发射手 |
| ESC | 取消选择 |
| Space | 开始游戏 / 重新开始 |

---

## 7. 文件结构

```
/workspace/
├── index.html          # 游戏入口页面
├── style.css           # 样式表（写实风格）
└── game.js             # 游戏主逻辑（所有模块整合）
```

---

## 8. 性能优化策略

1. **对象池**: 投射物使用对象池复用
2. **脏矩形渲染**: 仅重绘变化的区域
3. **requestAnimationFrame**: 浏览器刷新同步
4. **Y排序渲染**: 减少绘制顺序问题
5. **离屏预渲染**: 复杂图形预渲染到离屏Canvas

---

## 9. 扩展性预留

当前版本为单机离线游戏，预留以下扩展接口：

- **存档接口**: `SaveManager.save()` / `load()`
- **音效接口**: `AudioManager.play(soundName)`
- **关卡接口**: `LevelManager.loadLevel(levelNumber)`
