const GAME_CONFIG =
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

var game;

class Game
{
    constructor()
    {
        this.canvas = document.querySelector('#game');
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
        this.sheet.src = './sheet.png';

        this.score = 0;
        this.combo = 0;

        this.hp = GAME_CONFIG.INITIAL_HP;
        this.gameOver = false;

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

class Entity
{
    constructor(_x, _y, _w, _h)
    {
        this.x = _x;
        this.y = _y;
        this.w = _w;
        this.h = _h;
    }

    Render(_ctx, _dt)
    {
        _ctx.fillStyle = '#9c0000';
        _ctx.fillRect(this.x, this.y, this.w, this.h);
    }
}

class Brick extends Entity
{
    constructor(_x, _y, _type)
    {
        super(_x, _y, GAME_CONFIG.BRICK_WIDTH, GAME_CONFIG.BRICK_HEIGHT);

        this.type = _type;

        this.hp = 1;
        this.toDestroy = false;

        if(this.type == GAME_CONFIG.BRICK_HARD)
            this.hp = 2;
    }

    OnHit(_by)
    {
        if(this.type == GAME_CONFIG.BRICK_WALL && !_by.big)
            return;

        this.hp--;

        if(this.hp <= 0)
            this.toDestroy = true;

        // выпадение случайного бонуса
        if(this.type == GAME_CONFIG.BRICK_BONUS && this.toDestroy)
        {
            // у BONUS_BIG_BALL шанс выпасть в 2 раза меньше, чем у всех остальных
            let pool = [GAME_CONFIG.BONUS_ADD_BALL, GAME_CONFIG.BONUS_ADD_BALL, GAME_CONFIG.BONUS_BIG_PADDLE, GAME_CONFIG.BONUS_BIG_PADDLE, GAME_CONFIG.BONUS_BIG_BALL];
            if(game.hp < GAME_CONFIG.INITIAL_HP)
                pool.push(GAME_CONFIG.BONUS_ADD_HP, GAME_CONFIG.BONUS_ADD_HP);

            // с каким-то шансом игра постарается выдать конкретно тот бонус, которого сейчас у игрока нет
            if(Math.random() <= GAME_CONFIG.BONUS_CHANCE_EFFICIENT)
            {
                let newPool = pool.filter(a => (!game.activeBonuses[a] && game.bonusBricks.filter(a => a.type == a).length == 0));
                if(newPool.length > 0)
                    pool = newPool;
            }

            let bonusType = Utils.RandomArray(pool);
            let bonus = new BonusBrick(this.x, this.y, bonusType);
            game.bonusBricks.push(bonus);
        }
    }

    Render(_ctx, _dt)
    {
        let color = GAME_CONFIG.BRICK_COLOR;

        if(this.hp == 2)
            color = GAME_CONFIG.BRICK_HARD_COLOR;

        if(this.type == GAME_CONFIG.BRICK_BONUS)
            color = GAME_CONFIG.BRICK_BONUS_COLOR;

        if(this.type == GAME_CONFIG.BRICK_WALL)
            color = GAME_CONFIG.BRICK_WALL_COLOR;

        _ctx.fillStyle = color;
        _ctx.fillRect(this.x + 1, this.y + 1, this.w - 2, this.h - 2);
    }
}

class BonusBrick extends Entity
{
    constructor(_x, _y, _type)
    {
        super(_x, _y, GAME_CONFIG.BRICK_WIDTH, GAME_CONFIG.BRICK_HEIGHT);

        this.dy = GAME_CONFIG.BONUS_SPEED;
        this.type = _type;

        this.bonus = Bonus.GetByType(this.type);
    }

    Render(_ctx, _dt)
    {
        let spriteOffset = this.bonus.SpriteOffset();
        
        _ctx.fillStyle = GAME_CONFIG.BRICK_BONUS_COLOR;
        Utils.RoundRect(_ctx, this.x + 1, this.y + 1, this.w - 2, this.h - 2, 10);
        _ctx.fill();

        _ctx.drawImage(game.sheet, spriteOffset * 50, 50, 50, 50, this.x + (this.w - 20) / 2, this.y + (this.h - 20) / 2, 20, 20);
    }
}

class Paddle extends Entity
{
    constructor(_x, _y)
    {
        super(_x, _y, GAME_CONFIG.PADDLE_WIDTH, GAME_CONFIG.BRICK_HEIGHT);

        this.dx = 0;

        this.maxAngle = Math.PI / 20;
        this.speed = GAME_CONFIG.PADDLE_SPEED;

        this.angle = 0;
        this.targetAngle = 0;

        this.offset = 0;
        this.targetOffset = 0;

        this.rightPressed = false;
        this.leftPressed = false;
    }

    SetOffset(_offset)
    {
        this.offset = _offset;
        this.targetOffset = 0;
    }

    SetDirection(_dir)
    {
        this.dx = _dir * this.speed;

        this.targetAngle = this.dx > 0 ? this.maxAngle : this.dx < 0 ? -this.maxAngle : 0;
    }
    ResetDirection()
    {
        if(this.leftPressed)
            this.SetDirection(-1);

        else if(this.rightPressed)
            this.SetDirection(1);

        else
            this.SetDirection(0);
    }

    Render(_ctx, _dt)
    {
        _ctx.save();

            this.angle = Utils.LerpRotation(this.angle, this.targetAngle, _dt / 4);
            this.offset = Utils.Lerp(this.offset, this.targetOffset, _dt / 4);

            _ctx.translate(this.x + this.w / 2, this.y + this.h / 2 + this.offset);
            _ctx.rotate(this.angle);
            
            _ctx.fillStyle = GAME_CONFIG.PADDLE_COLOR;
            _ctx.fillRect(-this.w / 2, -this.h / 2, this.w, this.h);

        _ctx.restore();
    }
}

class Ball extends Entity
{
    constructor(_x, _y, _d, _main)
    {
        super(_x, _y, _d, _d);

        this.dx = 0;
        this.dy = 0;
        this.d = _d;
        this.main = _main;

        this.launched = false;
        this.big = false;
    }

    Launch()
    {
        if(this.launched)
            return;
        
        this.launched = true;
        
        this.speed = GAME_CONFIG.BALL_SPEED;
        if(!this.main)
            this.speed *= 1.5;

        let dir =  Utils.Random(-Math.PI / 4, Math.PI / 4);

        this.dx = Math.sin(dir) * this.speed;
        this.dy = -Math.abs(this.speed * Math.cos(dir));
    }

    Update(_dt)
    {
        if(!this.launched)
        {
            this.x = game.paddle.x + (game.paddle.w - this.d) / 2;
            return;
        }

        this.x += this.dx * _dt;
        this.y += this.dy * _dt;

        // отскок от стенок по горизонтали
        if(this.x < 0 && this.dx < 0 ||
            this.x > game.canvas.width - this.d && this.dx > 0)
            this.dx = -this.dx;

        // по вертикали
        if(this.y < 0 && this.dy < 0)
            this.dy = -this.dy;

        // вылет за пределы экрана
        if(this.y > game.canvas.height - this.d)
        {
            game.RemoveBall(this);

            if(this.main)
                game.LoseLife();
        }

        // отскок от ракетки
        if(Utils.Collision(this, game.paddle) && this.dy > 0)
        {
            if(this.main)
                game.ResetCombo();

            let hit = (this.x - (game.paddle.x + game.paddle.w / 2)) / (game.paddle.w / 2);
            let angle = hit * GAME_CONFIG.MAX_BOUNCE_ANGLE;

            this.dx = this.speed * Math.sin(angle);
            this.dy = -Math.abs(this.speed * Math.cos(angle));

            game.paddle.SetOffset(12);
        }

        // столкновение с кирпичами
        for(let i = game.bricks.length - 1; i >= 0; i--)
        {
            let brick = game.bricks[i];

            if(Utils.Collision(this, brick))
            {
                game.AddScore(GAME_CONFIG.SCORE_PER_BRICK, this.main);

                brick.OnHit(this);
                this.Bounce(brick, _dt);

                break;
            }
        }
    }

    Bounce(_brick, _dt)
    {
        if(this.big)
        {
            game.ScreenShake();
            return;
        }

        let prevX = this.x - this.dx * _dt;
        let prevY = this.y - this.dy * _dt;

        let hitFromTop      = prevY + this.d <= _brick.y;
        let hitFromBottom   = prevY >= _brick.y + _brick.h;
        let hitFromLeft     = prevX + this.d <= _brick.x;
        let hitFromRight    = prevX >= _brick.x + _brick.w;

        if(hitFromTop || hitFromBottom)
            this.dy = -this.dy;
        else if(hitFromLeft || hitFromRight)
            this.dx = -this.dx;
    }

    Render(_ctx, _dt)
    {
        _ctx.fillStyle = this.main ? GAME_CONFIG.BALL_COLOR : GAME_CONFIG.BALL_AUX_COLOR;

        _ctx.beginPath();
        _ctx.arc(this.x + this.d / 2, this.y + this.d / 2, this.d / 2, -Math.PI, Math.PI);
        _ctx.fill();
    }
}

class Bonus
{
    constructor(_type)
    {
        this.type = _type;

        this.maxLifetime = 600;
        this.lifetime = this.maxLifetime;
        this.toDestroy = false;
    }

    static GetByType(_type)
    {
        switch(_type)
        {
            case GAME_CONFIG.BONUS_BIG_PADDLE:
                return new BigPaddleBonus();

            case GAME_CONFIG.BONUS_ADD_BALL:
                return new AddBallBonus();

            case GAME_CONFIG.BONUS_SLOW_BALL:
                return new SlowBallBonus();

            case GAME_CONFIG.BONUS_ADD_HP:
                return new AddHPBonus();

            case GAME_CONFIG.BONUS_BIG_BALL:
                return new BigBallBonus();
        }
    }

    SpriteOffset()
    {
        let spriteOffset = 0;
        
        switch(this.type)
        {
            case GAME_CONFIG.BONUS_BIG_PADDLE:
                spriteOffset = 0;
                break;

            case GAME_CONFIG.BONUS_ADD_BALL:
                spriteOffset = 1;
                break;

            case GAME_CONFIG.BONUS_SLOW_BALL:
                spriteOffset = 2;
                break;

            case GAME_CONFIG.BONUS_ADD_HP:
                spriteOffset = 3;
                break;

            case GAME_CONFIG.BONUS_BIG_BALL:
                spriteOffset = 4;
                break;
        }

        return spriteOffset;
    }

    Update(_dt)
    {
        this.lifetime -= _dt;

        if(this.lifetime < 0)
            this.Disable();
    }

    Enable()
    {
        this.lifetime = this.maxLifetime;
    }

    Disable()
    {
        this.toDestroy = true;
    }
}

class BigPaddleBonus extends Bonus
{
    constructor()
    {
        super(GAME_CONFIG.BONUS_BIG_PADDLE);
    }

    Enable()
    {
        super.Enable();

        let oldW = game.paddle.w;
        game.paddle.w = GAME_CONFIG.PADDLE_WIDTH * 2;
        game.paddle.x += (oldW - game.paddle.w) / 2;
    }

    Disable()
    {
        super.Disable();
        
        let oldW = game.paddle.w;
        game.paddle.w = GAME_CONFIG.PADDLE_WIDTH;
        game.paddle.x += (oldW - game.paddle.w) / 2;
    }
}

class SlowBallBonus extends Bonus
{
    constructor()
    {
        super(GAME_CONFIG.BONUS_SLOW_BALL);
        this.maxLifetime = 300;
    }

    SetSpeed(_speed)
    {
        for(let i in game.balls)
        {
            let ball = game.balls[i];
            if(ball.main)
            {
                ball.dx = ball.dx / ball.speed * GAME_CONFIG.BALL_SPEED * _speed;
                ball.dy = ball.dy / ball.speed * GAME_CONFIG.BALL_SPEED * _speed;
                ball.speed = GAME_CONFIG.BALL_SPEED * _speed;
            }
        }
    }

    Enable()
    {
        super.Enable();
        this.SetSpeed(1 / 2);
    }

    Disable()
    {
        super.Disable();
        this.SetSpeed(1);
    }
}

class BigBallBonus extends Bonus
{
    constructor()
    {
        super(GAME_CONFIG.BONUS_BIG_BALL);
        this.maxLifetime = 180;
    }

    SetBig(_big)
    {
        for(let i in game.balls)
        {
            let ball = game.balls[i];
            if(ball.main)
            {
                let oldSize = ball.d;

                ball.d = GAME_CONFIG.BALL_DIAMETER * (_big ? 3 : 1);
                ball.w = ball.h = ball.d;

                let delta = (oldSize - ball.d) / 2;
                ball.x += delta;
                ball.y += delta;

                ball.big = _big;
            }
        }
    }

    Enable()
    {
        super.Enable();
        this.SetBig(true);
    }

    Disable()
    {
        super.Disable();
        this.SetBig(false);
    }
}

class AddBallBonus extends Bonus
{
    constructor()
    {
        super(GAME_CONFIG.BONUS_ADD_BALL);
    }

    Enable()
    {
        super.Enable();

        game.SpawnBall(false);

        this.Disable();
    }
}

class AddHPBonus extends Bonus
{
    constructor()
    {
        super(GAME_CONFIG.BONUS_ADD_HP);
    }

    Enable()
    {
        super.Enable();

        game.hp = Math.min(game.hp + 1, GAME_CONFIG.INITIAL_HP);

        this.Disable();
    }
}

class Utils
{
    static Collision(_a, _b)
    {
        return  _a.x < _b.x + _b.w &&
                _a.x + _a.w > _b.x &&
                _a.y < _b.y + _b.h &&
                _a.y + _a.h > _b.y;
    }

    static Lerp(_a, _b, _i)
    {
        return (1 - _i) * _a + _i * _b;
    }
    static LerpRotation(_a, _b, _i)
    {
        let a = Utils.Lerp(Math.sin(_a), Math.sin(_b), _i);
        let b = Utils.Lerp(Math.cos(_a), Math.cos(_b), _i);

        return Math.atan2(a, b);
    }

    static Random(_min, _max)
    {
        return Math.random() * (_max - _min) + _min;
    }
    static RandomRound(_min, _max)
    {
        return Math.floor(Math.random() * (_max - _min) + _min);
    }
    static RandomArray(_array)
    {
        let len = _array.length;
        return _array[this.RandomRound(0, len)];
    }

    static Clamp(_value, _min, _max)
    {
        return Math.min(Math.max(_value, _min), _max);
    }
    
    static RoundRect(_ctx, _x, _y, _w, _h, _r)
    {
        if(_w < 2 * _r) _r = _w / 2;
        if(_h < 2 * _r) _r = _h / 2;
        _ctx.beginPath();
        _ctx.moveTo(_x + _r, _y);
        _ctx.arcTo(_x + _w, _y,   _x + _w, _y + _h, _r);
        _ctx.arcTo(_x + _w, _y + _h, _x,   _y + _h, _r);
        _ctx.arcTo(_x, _y + _h, _x, _y, _r);
        _ctx.arcTo(_x, _y, _x + _w, _y, _r);
        _ctx.closePath();
    }
}

window.addEventListener('load', () =>
{
    game = new Game();
    game.Init();
});