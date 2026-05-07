# 像素风机甲对战游戏 - 技术架构文档

## 1. 系统架构设计

### 1.1 整体架构

```
┌─────────────────────────────────────────────────────────────┐
│                      游戏入口 (index.html)                   │
├─────────────────────────────────────────────────────────────┤
│                      游戏引擎层 (Game Engine)                │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐ │
│  │ 游戏循环     │  │ 碰撞检测    │  │ 输入处理            │ │
│  │ Game Loop   │  │ Collision   │  │ Input Handler       │ │
│  └─────────────┘  └─────────────┘  └─────────────────────┘ │
├─────────────────────────────────────────────────────────────┤
│                      游戏对象层 (Game Objects)               │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐ │
│  │ 机甲类      │  │ 特效类      │  │ UI元素类            │ │
│  │ Mech       │  │ Effect      │  │ UIElement           │ │
│  └─────────────┘  └─────────────┘  └─────────────────────┘ │
├─────────────────────────────────────────────────────────────┤
│                      渲染层 (Renderer)                       │
│  ┌─────────────────────────────────────────────────────┐   │
│  │              Canvas 2D Rendering Context            │   │
│  └─────────────────────────────────────────────────────┘   │
├─────────────────────────────────────────────────────────────┤
│                      资源层 (Assets)                        │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────┐   │
│  │ 精灵图      │  │ 调色板      │  │ 音效(预留)      │   │
│  │ Sprites     │  │ Palette     │  │ Audio           │   │
│  └─────────────┘  └─────────────┘  └─────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

### 1.2 技术选型

| 技术类别 | 选型方案 | 说明 |
|---------|---------|------|
| 前端框架 | 原生 HTML5 + JavaScript | 轻量级，无需构建工具 |
| 图形渲染 | Canvas 2D API | 适合2D像素游戏 |
| 游戏循环 | requestAnimationFrame | 60fps平滑渲染 |
| 样式方案 | CSS3 + CSS Variables | 像素复古风格 |
| 字体方案 | Press Start 2P (Google Fonts) | 经典像素字体 |

---

## 2. 核心模块设计

### 2.1 游戏引擎模块 (GameEngine)

**职责**: 管理游戏主循环、状态切换、时间控制

```javascript
// 伪代码结构
class GameEngine {
    - gameState: 'menu' | 'countdown' | 'playing' | 'gameover'
    - deltaTime: number
    - frameCount: number
    
    + init()
    + start()
    + update()
    + render()
    + reset()
}
```

### 2.2 机甲类 (Mech)

**职责**: 管理单个机甲的位置、状态、动画、属性

```javascript
// 伪代码结构
class Mech {
    // 属性
    - x, y: number              // 位置
    - velocityX, velocityY: number // 速度
    - health: number            // 当前血量
    - maxHealth: number         // 最大血量
    - isDefending: boolean      // 防御状态
    - isAttacking: boolean      // 攻击状态
    - isInvincible: boolean     // 无敌状态
    - attackCooldown: number    // 攻击冷却
    - facing: 'left' | 'right'  // 面向方向
    
    // 方法
    + move(direction)
    + jump()
    + attack()
    + defend()
    + takeDamage(amount)
    + update()
    + render()
}
```

### 2.3 碰撞检测模块 (Collision)

**职责**: 检测机甲之间的碰撞、攻击命中

```javascript
// 伪代码结构
class CollisionSystem {
    + checkMechAttack(attacker, defender): boolean
    + checkBoundaries(mech): void
    + checkPlatformLanding(mech, platform): void
}
```

### 2.4 输入处理模块 (InputHandler)

**职责**: 捕获键盘输入并映射到游戏操作

```javascript
// 伪代码结构
class InputHandler {
    - keys: Map<string, boolean>
    
    + handleKeyDown(event)
    + handleKeyUp(event)
    + isKeyPressed(key): boolean
}
```

### 2.5 特效系统 (Effects)

**职责**: 管理游戏中的视觉特效

```javascript
// 伪代码结构
class Effects {
    - particles: Particle[]
    - screenShake: { intensity, duration }
    
    + createAttackEffect(x, y, direction)
    + createDefenseEffect(mech)
    + createDamageEffect(x, y)
    + triggerScreenShake(intensity)
    + update()
    + render()
}
```

### 2.6 UI系统 (UI)

**职责**: 渲染游戏界面元素

```javascript
// 伪代码结构
class UI {
    - healthBars: { player1, player2 }
    - countdownText: string
    - gameOverText: string
    
    + renderHealthBar(ctx, mech, position)
    + renderCountdown(ctx, count)
    + renderGameOver(ctx, winner)
    + renderControls(ctx)
}
```

---

## 3. 数据模型

### 3.1 机甲属性配置

```javascript
const MECH_CONFIGS = {
    red: {
        name: '红莲机甲',
        primaryColor: '#ff6b6b',
        secondaryColor: '#ffa502',
        maxHealth: 100,
        attackDamage: 18,
        moveSpeed: 5,
        jumpForce: 12,
        attackRange: 80,
        attackCooldown: 500
    },
    blue: {
        name: '蓝钢机甲',
        primaryColor: '#4ecdc4',
        secondaryColor: '#45b7d1',
        maxHealth: 120,
        attackDamage: 15,
        moveSpeed: 4,
        jumpForce: 10,
        attackRange: 85,
        attackCooldown: 450
    }
}
```

### 3.2 游戏常量配置

```javascript
const GAME_CONFIG = {
    // 物理参数
    gravity: 0.6,
    groundY: 450,
    friction: 0.8,
    
    // 战斗参数
    defenseReduction: 0.5,
    invincibilityDuration: 200,
    
    // 动画参数
    spriteSize: 48,
    animationFPS: 12,
    
    // 场景参数
    canvasWidth: 960,
    canvasHeight: 540,
    
    // 游戏时间
    countdownDuration: 3,
    gameTimeLimit: 60000
}
```

---

## 4. 渲染管线

### 4.1 渲染层次

```
Layer 0: 背景层 (Background)
    └── 渐变背景 + 远景装饰

Layer 1: 平台层 (Platform)
    └── 战斗金属平台 + 装饰元素

Layer 2: 特效层 (Effects)
    └── 粒子效果 + 攻击特效

Layer 3: 机甲层 (Mechs)
    └── 玩家1机甲 + 玩家2机甲

Layer 4: UI层 (User Interface)
    └── 血条 + 状态文字 + 倒计时
```

### 4.2 渲染流程

```
每帧执行:
1. 清除画布 (ctx.clearRect)
2. 应用屏幕震动偏移 (ctx.save + translate)
3. 绘制背景
4. 绘制平台
5. 绘制所有特效
6. 绘制两个机甲
7. 绘制UI元素
8. 恢复画布状态 (ctx.restore)
```

---

## 5. 像素艺术实现方案

### 5.1 像素渲染配置

```javascript
// 禁用抗锯齿，保持像素锐利
ctx.imageSmoothingEnabled = false;

// 像素化缩放函数
function drawPixelImage(ctx, sprite, x, y, scale = 3) {
    ctx.drawImage(
        sprite,
        0, 0, sprite.width, sprite.height,
        x, y, sprite.width * scale, sprite.height * scale
    );
}
```

### 5.2 调色板定义

```javascript
const PALETTE = {
    background: ['#1a1a2e', '#16213e', '#0f3460'],
    platform: ['#4a4a6a', '#3d3d5c', '#2d2d4a'],
    red: ['#ff6b6b', '#ffa502', '#ff4757', '#c0392b'],
    blue: ['#4ecdc4', '#45b7d1', '#70a1ff', '#2980b9'],
    ui: ['#ffd93d', '#ffffff', '#000000'],
    effects: ['#ffffff', '#ffff00', '#ff00ff']
};
```

---

## 6. 输入控制方案

### 6.1 键盘映射

| 功能 | 玩家1 (红莲) | 玩家2 (蓝钢) |
|-----|-------------|-------------|
| 向左移动 | A | ← |
| 向右移动 | D | → |
| 跳跃 | W | ↑ |
| 攻击 | J | N |
| 防御 | K | M |

### 6.2 输入处理策略

```javascript
// 事件驱动 + 状态轮询
// 1. keydown/keyup 事件更新按键状态
// 2. 每帧根据按键状态执行动作
// 3. 支持同时按下多个按键

class InputHandler {
    - pressedKeys: Set<string>
    
    onKeyDown(key) { this.pressedKeys.add(key) }
    onKeyUp(key) { this.pressedKeys.delete(key) }
    isPressed(key) { return this.pressedKeys.has(key) }
}
```

---

## 7. 文件结构

```
/workspace/
├── index.html          # 游戏入口页面
├── SPEC.md             # 详细规格说明
├── style.css           # 样式表 (复古像素风格)
└── game.js             # 游戏主逻辑 (所有模块整合)
```

---

## 8. 性能优化策略

1. **对象池**: 粒子特效使用对象池复用，避免频繁创建销毁
2. **脏矩形渲染**: 仅重绘变化的区域 (可选优化)
3. **requestAnimationFrame**: 利用浏览器刷新同步，节能且流畅
4. **离屏Canvas**: 预渲染静态元素到离屏画布

---

## 9. 扩展性预留

当前版本为单机双人游戏，预留以下扩展接口：

- **音效接口**: `AudioManager.play(soundName)`
- **存档接口**: `SaveManager.save(gameState)` / `load()`
- **联机接口**: 预留 `NetworkModule` 类结构，可后续接入 WebSocket
