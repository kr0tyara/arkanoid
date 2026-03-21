import Utils from '../Utils.js';
import { GAME_CONFIG } from '../Game.js';
import Entity from './Entity.js';

export default class Paddle extends Entity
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