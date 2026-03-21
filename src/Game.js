import Utils from './Utils.js';
import Paddle from './entities/Paddle.js';
import Ball from './entities/Ball.js';
import Brick from './entities/Brick.js';

import Bonus from './bonuses/Bonus.js';
import AddHPBonus from './bonuses/AddHPBonus.js';
import BigPaddleBonus from './bonuses/BigPaddleBonus.js';
import AddBallBonus from './bonuses/AddBallBonus.js';
import SlowBallBonus from './bonuses/SlowBallBonus.js';
import BigBallBonus from './bonuses/BigBallBonus.js';

export const GAME_CONFIG =
{
    BRICK_WIDTH:    65,
    BRICK_HEIGHT:   30,
    PADDLE_WIDTH:   125,
    PADDLE_SPEED:   10,
    BALL_DIAMETER:  25,
    BALL_SPEED:     10,
    MAX_BOUNCE_ANGLE: Math.PI / 6,
    BONUS_SPEED:    7,
    INITIAL_HP:     3,
    
    LEVELS:
    [
        `
        

        

        22222222222
        11111111111
        11111111111
        11111111111
        11111111111
        11111111111`,
        `


        1
        11
        111
        1111
        11111
        111111
        1111111
        11111111
        111111111
        1111111111
        22222222221`,

        `
        


        11111111111
        11111111111
        11333133311
        11333133311
        11131113111
        11131113111
        11111111111
        13111111131
        13111111131
        11333333311
        11333333311
        11111111111
        11111111111

        `
    ],

    BRICK_REGULAR: 1,
    BRICK_HARD: 2,
    BRICK_BONUS: 3,
    BRICK_WALL: 4,
    
    BONUS_CHANCE: .25,
    MAX_BONUSES: 20,
    BONUS_CHANCE_EFFICIENT: .5,

    BONUS_BIG_PADDLE: 0,
    BONUS_ADD_BALL: 1,
    BONUS_SLOW_BALL: 2,
    BONUS_ADD_HP: 3,
    BONUS_BIG_BALL: 4,

    SCORE_PER_BRICK: 80,

    BRICK_COLOR: '#000000',
    PADDLE_COLOR: '#000000',
    BALL_COLOR: '#000000',
    BALL_AUX_COLOR: '#aaaaaa',
    BRICK_HARD_COLOR: '#ff0000',
    BRICK_BONUS_COLOR: '#00cc00',
    BRICK_WALL_COLOR: '#aaaaaa',

    BACKGROUND_COLOR: '#ffffff',
    UI_BACKGROUND_COLOR: '#000000',
    UI_TEXT_COLOR: '#ffffff',
};

export default class Game
{
    constructor()
    {
        this.canvas = document.querySelector('#app');
        this.ctx = this.canvas.getContext('2d');

        document.addEventListener('keydown', this.KeyDown.bind(this));
        document.addEventListener('keyup', this.KeyUp.bind(this));
        window.addEventListener('blur', this.Blur.bind(this));

        this.lastRender = 0;
        requestAnimationFrame(this.Render.bind(this));

        this.screenShake = false;
        this.shakeTime = 5;
        this.shakeTimer = 0;
    }

    Init()
    {
        this.sheet = new Image();
        this.sheet.src = './img/sheet.png';

        this.score = 0;
        this.combo = 0;

        this.hp = GAME_CONFIG.INITIAL_HP;
        this.gameOver = false;

        Bonus.Register(GAME_CONFIG.BONUS_ADD_BALL, AddBallBonus);
        Bonus.Register(GAME_CONFIG.BONUS_ADD_HP, AddHPBonus);
        Bonus.Register(GAME_CONFIG.BONUS_BIG_BALL, BigBallBonus);
        Bonus.Register(GAME_CONFIG.BONUS_BIG_PADDLE, BigPaddleBonus);
        Bonus.Register(GAME_CONFIG.BONUS_SLOW_BALL, SlowBallBonus);

        this.LoadLevel(0);
    }

    LoadLevel(_id)
    {
        if(!GAME_CONFIG.LEVELS[_id])
        {
            this.gameOver = true;
            alert('спасибо за игру!');
            return;
        }

        this.ResetCombo();

        this.currentLevel = _id;
        
        this.bricks = [];
        this.bonusBricks = [];
        this.activeBonuses = {};

        this.balls = [];
        this.paddle = new Paddle((this.canvas.width - GAME_CONFIG.PADDLE_WIDTH) / 2, this.canvas.height - 200);

        this.SpawnBall(true);

        let level = GAME_CONFIG.LEVELS[_id];
        
        let x = 0;
        let y = 0;

        let bonusesAdded = 0;
        
        for(let i = 0; i < level.length; i++)
        {
            let type = 0;

            switch(level[i])
            {
                case '\n':
                    x = 0;
                    y++;
                    continue;

                case '1':
                    type = GAME_CONFIG.BRICK_REGULAR;
                    break;

                case '2':
                    type = GAME_CONFIG.BRICK_HARD;
                    break;

                case '3':
                    type = GAME_CONFIG.BRICK_BONUS;
                    bonusesAdded++;
                    break;

                case '4':
                    type = GAME_CONFIG.BRICK_WALL;
                    break;

                default:
                    continue;
            }

            let brick = new Brick(2 + x * GAME_CONFIG.BRICK_WIDTH, y * GAME_CONFIG.BRICK_HEIGHT, type);
            this.bricks.push(brick);

            x++;
        }

        // раскидаем бонусы на случайные кирпичи
        let randomize = this.bricks.toSorted((a, b) => Math.random() - .5);
        for(let i = randomize.length - 1; i >= 0; i--)
        {
            let brick = randomize[i];

            if(brick.type == GAME_CONFIG.BRICK_REGULAR && bonusesAdded < GAME_CONFIG.MAX_BONUSES && Math.random() <= GAME_CONFIG.BONUS_CHANCE)
            {
                brick.type = GAME_CONFIG.BRICK_BONUS;
                bonusesAdded++;
            }
        }
    }

    SpawnBall(_main)
    {
        let ball = new Ball(this.paddle.x + (this.paddle.w - GAME_CONFIG.BALL_DIAMETER) / 2, this.paddle.y - GAME_CONFIG.BALL_DIAMETER, GAME_CONFIG.BALL_DIAMETER, _main);

        if(!_main)
            ball.Launch();

        this.balls.push(ball);
    }
    RemoveBall(_ball)
    {
        let index = this.balls.indexOf(_ball);

        if(index == -1)
            return;

        this.balls.splice(index, 1);
    }

    LoseLife()
    {
        this.hp--;
        this.balls = [];
        this.bonusBricks = [];
        
        this.ResetCombo();

        for(let i in this.activeBonuses)
        {
            let bonus = this.activeBonuses[i];
            bonus.Disable();
        }
        this.activeBonuses = {};

        if(this.hp <= 0)
        {
            this.gameOver = true;
            alert('game over!');
        }
        else
            this.SpawnBall(true);
    }

    AddScore(_score, _addCombo)
    {
        if(_addCombo)
            this.combo++;

        this.score += _score * this.combo;
    }
    ResetCombo()
    {
        this.combo = 0;
    }

    ActivateBonus(_bonus)
    {
        if(this.activeBonuses[_bonus.type])
        {
            this.activeBonuses[_bonus.type].lifetime = this.activeBonuses[_bonus.type].maxLifetime;
            return;
        }

        this.activeBonuses[_bonus.type] = _bonus;
        _bonus.Enable();
    }

    Update(_dt)
    {
        if(this.gameOver)
            return;

        this.paddle.x += this.paddle.dx * _dt;
        if(this.paddle.x < 0)
            this.paddle.x = 0;
        if(this.paddle.x > this.canvas.width - this.paddle.w)
            this.paddle.x = this.canvas.width - this.paddle.w;

        for(let i = this.bonusBricks.length - 1; i >= 0; i--)
        {
            let bonus = this.bonusBricks[i];
            bonus.y += bonus.dy;
            
            if(Utils.Collision(this.paddle, bonus))
            {
                this.ActivateBonus(bonus.bonus);
                this.bonusBricks.splice(i, 1);

                this.paddle.SetOffset(12);
            }
        }

        for(let i = this.balls.length - 1; i >= 0; i--)
        {
            let ball = this.balls[i];
            ball.Update(_dt);
        }

        for(let i = this.bricks.length - 1; i >= 0; i--)
        {
            let brick = this.bricks[i];
            
            if(brick.toDestroy)
                this.bricks.splice(i, 1);
        }
        
        for(let i in this.activeBonuses)
        {
            let activeBonus = this.activeBonuses[i];

            activeBonus.Update(_dt);
            if(activeBonus.toDestroy)
                delete this.activeBonuses[i];
        }

        if(this.bricks.filter(a => a.type != GAME_CONFIG.BRICK_WALL).length == 0)
        {
            this.LoadLevel(this.currentLevel + 1);
        }
    }

    Render(_t)
    {
        requestAnimationFrame(this.Render.bind(this));

        let dt = (_t - this.lastRender) / (1000 / 60);
        if(dt > 1)
            dt = 1;

        this.Update(dt);

        this.ctx.save();

            this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

            this.ctx.fillStyle = GAME_CONFIG.BACKGROUND_COLOR;
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
            
            // эффект тряски экрана
            if(this.screenShake)
            {
                this.shakeTimer -= 1 * dt;
                if(this.shakeTimer <= 0)
                    this.screenShake = false;

                let shake =
                {
                    x: Utils.Random(-1, 1),
                    y: Utils.Random(-1, 1)
                }
                let t = Utils.Clamp(this.shakeTimer / this.shakeTime, 0, 1);
                shake.x *= t * 3;
                shake.y *= t * 3;

                this.ctx.translate(shake.x, shake.y);
            }

            let entities = [...this.balls, this.paddle, ...this.bricks, ...this.bonusBricks];

            for(let i in entities)
                entities[i].Render(this.ctx, dt);

        this.ctx.restore();

        // интерфейс
        this.ctx.fillStyle = GAME_CONFIG.UI_BACKGROUND_COLOR;
        this.ctx.fillRect(0, this.canvas.height - 100, this.canvas.width, 100);

        this.ctx.drawImage(this.sheet, 150, 50, 50, 50, 20, this.canvas.height - 50 - 15, 25, 25);
        
        this.ctx.fillStyle = GAME_CONFIG.UI_TEXT_COLOR;
        this.ctx.font = 'bold 40px sans-serif';
        this.ctx.textAlign = 'left';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(`${this.hp}/${GAME_CONFIG.INITIAL_HP}`, 20 + 25 + 10, this.canvas.height - 50);

        let n = 0;
        for(let i in this.activeBonuses)
        {
            let activeBonus = this.activeBonuses[i];
            this.ctx.drawImage(this.sheet, activeBonus.SpriteOffset() * 50, 50, 50, 50, 125 + n * (25 + 10), this.canvas.height - 50 - 15, 25, 25);

            n++;
        }

        this.ctx.textAlign = 'right';
        this.ctx.fillText(`${this.score}`.padStart(6, '0'), this.canvas.width - 20, this.canvas.height - 50);

        if(this.combo > 1)
            this.ctx.fillText(`x${this.combo}`, this.canvas.width - 20 - 150, this.canvas.height - 50);

        this.lastRender = _t;
    }

    ScreenShake()
    {
        this.screenShake = true;
        this.shakeTimer = this.shakeTime;
    }

    KeyDown(e)
    {
        switch(e.keyCode)
        {
            case 13:
            case 32:
                let main = this.balls.filter(a => a.main)[0];
                main.Launch();
                break;

            case 37:
            case 65:
                this.paddle.leftPressed = true;
                this.paddle.SetDirection(-1);
                break;

            case 39:
            case 68:
                this.paddle.rightPressed = true;
                this.paddle.SetDirection(1);
                break;
        }
    }

    KeyUp(e)
    {
        switch(e.keyCode)
        {
            case 37:
            case 65:
                this.paddle.leftPressed = false;
                this.paddle.ResetDirection();
                break;

            case 39:
            case 68:
                this.paddle.rightPressed = false;
                this.paddle.ResetDirection();
                break;
        }
    }

    Blur(e)
    {
        this.paddle.leftPressed = false;
        this.paddle.rightPressed = false;
        this.paddle.ResetDirection();
    }
}