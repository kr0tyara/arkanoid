const GAME_CONFIG =
{
    BRICK_WIDTH:    65,
    BRICK_HEIGHT:   25,
    PADDLE_WIDTH:   125,
    PADDLE_SPEED:   10,
    BALL_DIAMETER:  25,
    BALL_SPEED:     10,
    BONUS_SPEED:    7,
    INITIAL_HP:     3,
    
    LEVELS:
    [
        `
        
        

        22222222222
        11111111111
        13111111111
        11111111311
        11131111111
        33333333333`
    ],

    BRICK_REGULAR: 1,
    BRICK_HARD: 2,
    BRICK_BONUS: 3,

    BONUS_LARGE_PADDLE: 0,
    BONUS_ADD_BALL: 1,
    BONUS_SHOOT: 2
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

        this.lastRender = 0;
        requestAnimationFrame(this.Render.bind(this));
    }

    Init()
    {
        this.sheet = new Image();
        this.sheet.src = './sheet.png';

        this.LoadLevel();
    }

    LoadLevel()
    {
        this.hp = GAME_CONFIG.INITIAL_HP;
        this.gameOver = false;
        
        this.bricks = [];
        this.bonusBricks = [];

        this.activeBonuses = {};

        this.paddle = new Paddle((this.canvas.width - GAME_CONFIG.PADDLE_WIDTH) / 2, this.canvas.height - 200);

        this.ball = new Ball(this.paddle.x + (this.paddle.w - GAME_CONFIG.BALL_DIAMETER) / 2, this.paddle.y - GAME_CONFIG.BALL_DIAMETER, GAME_CONFIG.BALL_DIAMETER);

        let level = GAME_CONFIG.LEVELS[0];
        
        let x = 0;
        let y = 0;
        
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
                    break;

                default:
                    continue;
            }

            let brick = new Brick(2 + x * GAME_CONFIG.BRICK_WIDTH, y * GAME_CONFIG.BRICK_HEIGHT, type);
            this.bricks.push(brick);

            x++;
        }
    }

    LoseLife()
    {
        this.hp--;

        if(this.hp <= 0)
        {
            this.gameOver = true;
            alert('game over!');

            return;
        }

        this.ball = new Ball(this.paddle.x + (this.paddle.w - GAME_CONFIG.BALL_DIAMETER) / 2, this.paddle.y - GAME_CONFIG.BALL_DIAMETER, GAME_CONFIG.BALL_DIAMETER);
    }

    ActivateBonus(_type)
    {
        if(this.activeBonuses[_type])
        {
            this.activeBonuses[_type].lifetime = this.activeBonuses[_type].maxLifetime;
            return;
        }

        let bonus = null;

        switch(_type)
        {
            case GAME_CONFIG.BONUS_LARGE_PADDLE:
                bonus = new LargePaddleBonus();
                break;
        }

        if(bonus != null)
        {
            this.activeBonuses[_type] = bonus;
            bonus.Enable();
        }
    }

    Update(dt)
    {
        if(this.gameOver)
            return;

        this.paddle.x += this.paddle.dx * dt;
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
                this.ActivateBonus(bonus.type);
                this.bonusBricks.splice(i, 1);
            }
        }

        if(!this.ball.launched)
            this.ball.x = this.paddle.x + (this.paddle.w - this.ball.d) / 2;

        else
        {
            this.ball.x += this.ball.dx * dt;
            this.ball.y += this.ball.dy * dt;

            if(this.ball.x < 0 && this.ball.dx < 0
                || this.ball.x > this.canvas.width - this.ball.d && this.ball.dx > 0)
                this.ball.dx = -this.ball.dx;

            if(this.ball.y < 0 && this.ball.dy < 0)
                this.ball.dy = -this.ball.dy;

            if(this.ball.y > this.canvas.height - this.ball.d)
                this.LoseLife();

            if(Utils.Collision(this.ball, this.paddle) && this.ball.dy > 0)
            {
                let hit = (this.ball.x - (this.paddle.x + this.paddle.w / 2)) / (this.paddle.w / 2);
                let maxAngle = Math.PI / 3;
                let angle = hit * maxAngle;

                let speed = Math.hypot(this.ball.dx, this.ball.dy);

                this.ball.dx = speed * Math.sin(angle);
                this.ball.dy = -Math.abs(speed * Math.cos(angle));

                this.paddle.SetOffset(18);
            }

            for(let i = this.bricks.length - 1; i >= 0; i--)
            {
                let brick = this.bricks[i];

                if(Utils.Collision(this.ball, brick))
                {
                    brick.OnHit();

                    if(brick.toDestroy)
                    {
                        this.bricks.splice(i, 1);
                    }

                    if(this.ball.y + this.ball.d - this.ball.dy <= brick.y
                        || this.ball.y - this.ball.dy >= brick.y + brick.h)
                        this.ball.dy = -this.ball.dy;
                    else
                        this.ball.dx = -this.ball.dx;

                    break;
                }
            }
        }
        
        for(let i in this.activeBonuses)
        {
            let activeBonus = this.activeBonuses[i];

            activeBonus.Update(dt);
            if(activeBonus.toDestroy)
                delete this.activeBonuses[i];
        }
    }

    Render(_t)
    {
        requestAnimationFrame(this.Render.bind(this));

        let dt = (_t - this.lastRender) / (1000 / 60);
        if(dt > 1)
            dt = 1;

        this.Update(dt);

        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.ctx.fillStyle = '#ffffff';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        let entities = [this.ball, this.paddle, ...this.bricks, ...this.bonusBricks];

        for(let i in entities)
            entities[i].Render(this.ctx, dt);

        this.ctx.fillStyle = '#000000';
        this.ctx.fillRect(0, this.canvas.height - 100, this.canvas.width, 100);

        this.ctx.drawImage(this.sheet, 0, 0, 50, 50, 20, this.canvas.height - 50 - 15, 25, 25);
        
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = 'bold 32px sans-serif';
        this.ctx.textAlign = 'left';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(`${this.hp}/${GAME_CONFIG.INITIAL_HP}`, 20 + 25 + 5, this.canvas.height - 50);

        for(let i in this.activeBonuses)
        {
            let activeBonus = this.activeBonuses[i];

            let spriteOffset = 0;
            switch(activeBonus.type)
            {
                case GAME_CONFIG.BONUS_SHOOT:
                    spriteOffset = 2;
                    break;

                case GAME_CONFIG.BONUS_ADD_BALL:
                    spriteOffset = 1;
                    break;

                case GAME_CONFIG.BONUS_LARGE_PADDLE:
                    spriteOffset = 0;
                    break;
            }

            this.ctx.drawImage(this.sheet, spriteOffset * 50, 150, 50, 50, 100 + i * 25, this.canvas.height - 50 - 15, 25, 25);
        }

        this.lastRender = _t;
    }

    KeyDown(e)
    {
        switch(e.keyCode)
        {
            case 13:
            case 32:
                this.ball.Launch();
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
        _ctx.fillStyle = '#3f3f3f';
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

    OnHit()
    {
        this.hp--;

        if(this.hp <= 0)
            this.toDestroy = true;

        if(this.type == GAME_CONFIG.BRICK_BONUS && this.toDestroy)
        {
            let bonusType = GAME_CONFIG.BONUS_LARGE_PADDLE; // Utils.RandomArray([GAME_CONFIG.BONUS_ADD_BALL, GAME_CONFIG.BONUS_LARGE_PADDLE, GAME_CONFIG.BONUS_SHOOT]);
            let bonus = new BonusBrick(this.x, this.y, bonusType);
            game.bonusBricks.push(bonus);
        }
    }

    Render(_ctx, _dt)
    {
        let color = '#000000';

        if(this.hp == 2)
            color = '#ff0000';

        if(this.type == GAME_CONFIG.BRICK_BONUS)
            color = '#ff6600';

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
    }

    Render(_ctx, _dt)
    {
        let spriteOffset = 0;

        switch(this.type)
        {
            case GAME_CONFIG.BONUS_SHOOT:
                spriteOffset = 2;
                break;

            case GAME_CONFIG.BONUS_ADD_BALL:
                spriteOffset = 1;
                break;

            case GAME_CONFIG.BONUS_LARGE_PADDLE:
                spriteOffset = 0;
                break;
        }
        
        _ctx.fillStyle = '#ff6600';
        Utils.RoundRect(_ctx, this.x + 1, this.y + 1, this.w - 2, this.h - 2, 10);
        _ctx.fill();

        _ctx.drawImage(game.sheet, spriteOffset * 50, 100, 50, 50, this.x + (this.w - 25) / 2, this.y, 25, 25);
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
            
            _ctx.fillStyle = '#000000';
            _ctx.fillRect(-this.w / 2, -this.h / 2, this.w, this.h);

        _ctx.restore();
    }
}

class Ball extends Entity
{
    constructor(_x, _y, _d)
    {
        super(_x, _y, _d, _d);

        this.dx = 0;
        this.dy = 0;
        this.d = _d;

        this.launched = false;
    }

    Launch()
    {
        if(this.launched)
            return;
        
        this.launched = true;
        
        this.dx = GAME_CONFIG.BALL_SPEED;
        this.dy = -GAME_CONFIG.BALL_SPEED;
    }

    Render(_ctx, _dt)
    {
        _ctx.fillStyle = '#000000';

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

        this.maxLifetime = 200;
        this.lifetime = this.maxLifetime;
        this.toDestroy = false;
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

class LargePaddleBonus extends Bonus
{
    constructor()
    {
        super(GAME_CONFIG.BONUS_LARGE_PADDLE);
    }

    Enable()
    {
        super.Enable();

        let oldW = game.paddle.w;
        game.paddle.w = GAME_CONFIG.PADDLE_WIDTH * 1.5;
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