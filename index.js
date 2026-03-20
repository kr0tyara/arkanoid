const   BRICK_WIDTH   = 65;
        BRICK_HEIGHT  = 25;
        PADDLE_WIDTH  = 125;
        PADDLE_SPEED  = 10;
        BALL_DIAMETER = 25;
        BALL_SPEED    = 10;

const   LEVELS =
[
    `
     
     

     22222222222
     11111111111
     11111111111
     11111111111
     11111111111
     11111111111`
];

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
        this.LoadLevel();
    }

    LoadLevel()
    {
        this.hp = 3;
        this.gameOver = false;
        
        this.entities = [];
        this.bricks = [];

        this.paddle = new Paddle((this.canvas.width - PADDLE_WIDTH) / 2, this.canvas.height - 200);

        this.ball = new Ball(this.paddle.x + (this.paddle.w - BALL_DIAMETER) / 2, this.paddle.y - BALL_DIAMETER, BALL_DIAMETER);

        this.entities.push(this.paddle, this.ball);

        let level = LEVELS[0];
        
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
                    type = 1;
                    break;

                case '2':
                    type = 2;
                    break;

                default:
                    continue;
            }

            let brick = new Brick(x * BRICK_WIDTH, y * BRICK_HEIGHT, type);
            this.bricks.push(brick);
            this.entities.push(brick);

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

        this.entities.splice(this.entities.indexOf(this.ball), 1);

        this.ball = new Ball(this.paddle.x + (this.paddle.w - BALL_DIAMETER) / 2, this.paddle.y - BALL_DIAMETER, BALL_DIAMETER);
        this.entities.push(this.ball);
    }

    Render(_t)
    {
        requestAnimationFrame(this.Render.bind(this));

        if(this.gameOver)
        {
            this.lastRender = _t;
            return;
        }

        let dt = (_t - this.lastRender) / (1000 / 60);
        if(dt > 1)
            dt = 1;

        this.paddle.x += this.paddle.dx * dt;
        if(this.paddle.x < 0)
            this.paddle.x = 0;
        if(this.paddle.x > this.canvas.width - this.paddle.w)
            this.paddle.x = this.canvas.width - this.paddle.w;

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
                        this.entities.splice(this.entities.indexOf(brick), 1);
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

        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.ctx.fillStyle = '#ffffff';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        for(let i in this.entities)
        {
            this.entities[i].Render(this.ctx, dt);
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
        super(_x, _y, BRICK_WIDTH, BRICK_HEIGHT);

        this.type = _type;

        this.hp = 1;
        this.toDestroy = false;

        if(this.type == 2)
            this.hp = 2;
    }

    OnHit()
    {
        this.hp--;

        if(this.hp <= 0)
            this.toDestroy = true;
    }

    Render(_ctx, _dt)
    {
        let color = '#000000';

        if(this.hp == 2)
            color = '#ff0000';

        _ctx.fillStyle = color;
        _ctx.fillRect(this.x + 1, this.y + 1, this.w - 2, this.h - 2);
    }
}

class Paddle extends Entity
{
    constructor(_x, _y)
    {
        super(_x, _y, PADDLE_WIDTH, BRICK_HEIGHT);

        this.dx = 0;

        this.maxAngle = Math.PI / 20;
        this.speed = PADDLE_SPEED;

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
        
        this.dx = BALL_SPEED;
        this.dy = -BALL_SPEED;
    }

    Render(_ctx, _dt)
    {
        _ctx.fillStyle = '#000000';

        _ctx.beginPath();
        _ctx.arc(this.x + this.d / 2, this.y + this.d / 2, this.d / 2, -Math.PI, Math.PI);
        _ctx.fill();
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


    static Clamp(_value, _min, _max)
    {
        return Math.min(Math.max(_value, _min), _max);
    }
}

window.addEventListener('load', () =>
{
    game = new Game();
    game.Init();
});