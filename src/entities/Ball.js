import { game } from '../index.js';
import { GAME_CONFIG } from '../Game.js';
import Utils from '../Utils.js';
import Entity from './Entity.js';

export default class Ball extends Entity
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

            if(Utils.Collision(this, brick) && !brick.toDestroy)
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

        let d = this.d;
        if(this.flicker != null && (Math.floor(game.t / 7) % 2 == 0))
            d = this.flicker.w;

        _ctx.arc(this.x + this.d / 2, this.y + this.d / 2, d / 2, -Math.PI, Math.PI);
        _ctx.fill();
    }
}