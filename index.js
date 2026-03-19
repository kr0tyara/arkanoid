const   BRICK_WIDTH  = 75;
        BRICK_HEIGHT = 25;
        PADDLE_SPEED = 10;
        BALL_SPEED   = 10;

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
        this.entities = [];
        this.bricks = [];

        this.paddle = new Paddle();

        this.ball = new Ball();
        this.ball.dx = this.ball.dy = -BALL_SPEED;

        this.entities.push(this.paddle, this.ball);

        let rows = Math.floor(this.canvas.width / BRICK_WIDTH);
        let columns = 6;

        let x = Math.floor((this.canvas.width - rows * BRICK_WIDTH) / 2);

        for(let i = 0; i < rows; i++)
        {
            for(let j = 0; j < columns; j++)
            {
                let brick = new Brick(x + i * (BRICK_WIDTH + 2), 300 + j * (BRICK_HEIGHT + 2));
                this.bricks.push(brick);
                this.entities.push(brick);
            }
        }
    }

    KeyDown(e)
    {
        switch(e.keyCode)
        {
            case 37:
            case 65:
                this.paddle.leftPressed = true;
                this.paddle.dx = -PADDLE_SPEED;
                break;

            case 39:
            case 68:
                this.paddle.rightPressed = true;
                this.paddle.dx = PADDLE_SPEED;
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
                this.paddle.dx = (this.paddle.rightPressed ? PADDLE_SPEED : 0);
                break;

            case 39:
            case 68:
                this.paddle.rightPressed = false;
                this.paddle.dx = (this.paddle.leftPressed ? -PADDLE_SPEED : 0);
                break;
        }
    }

    Render(_t)
    {
        requestAnimationFrame(this.Render.bind(this));

        let dt = (_t - this.lastRender) / (1000 / 60);

        this.paddle.x += this.paddle.dx * dt;
        if(this.paddle.x < 0)
            this.paddle.x = 0;
        if(this.paddle.x > this.canvas.width - this.paddle.w)
            this.paddle.x = this.canvas.width - this.paddle.w;

        this.ball.x += this.ball.dx * dt;
        this.ball.y += this.ball.dy * dt;

        if(this.ball.x < 0 && this.ball.dx < 0
            || this.ball.x > this.canvas.width - this.ball.r && this.ball.dx > 0)
            this.ball.dx = -this.ball.dx;

        if(this.ball.y < 0 && this.ball.dy < 0)
            this.ball.dy = -this.ball.dy;

        if(Utils.Collision(this.ball, this.paddle) && this.ball.dy > 0)
        {
            let hit = (this.ball.x - (this.paddle.x + this.paddle.w / 2)) / (this.paddle.w / 2);
            let maxAngle = Math.PI / 3;
            let angle = hit * maxAngle;

            let speed = Math.hypot(this.ball.dx, this.ball.dy);

            this.ball.dx = speed * Math.sin(angle);
            this.ball.dy = -Math.abs(speed * Math.cos(angle));
        }

        for(let i = this.bricks.length - 1; i >= 0; i--)
        {
            let brick = this.bricks[i];

            if(Utils.Collision(this.ball, brick))
            {
                this.bricks.splice(i, 1);
                this.entities.splice(this.entities.indexOf(brick), 1);

                let overlapLeft = this.ball.x + this.ball.r - brick.x;
                let overlapRight = brick.x + brick.w - (this.ball.x - this.ball.r);
                let overlapTop = this.ball.y + this.ball.r - brick.y;
                let overlapBottom = brick.y + brick.h - (this.ball.y - this.ball.r);

                if(Math.min(overlapLeft, overlapRight) < Math.min(overlapTop, overlapBottom))
                    this.ball.dx = -this.ball.dx;
                else
                    this.ball.dy = -this.ball.dy;

                break;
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
    constructor(_x, _y)
    {
        super(_x, _y, BRICK_WIDTH, BRICK_HEIGHT);
    }
}
class Paddle extends Entity
{
    constructor()
    {
        super((game.canvas.width - BRICK_WIDTH * 2) / 2, game.canvas.height - 100, BRICK_WIDTH * 2, BRICK_HEIGHT);

        this.dx = 0;

        this.rightPressed = false;
        this.leftPressed = false;
    }
}
class Ball extends Entity
{
    constructor()
    {
        let r = 25;
        super((game.canvas.width - r) / 2, game.canvas.height - 200, r, r);

        this.dx = 0;
        this.dy = 0;
        this.r = r;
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
}

window.addEventListener('load', () =>
{
    game = new Game();
    game.Init();
});