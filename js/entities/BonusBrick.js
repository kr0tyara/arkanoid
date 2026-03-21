import { game } from '../index.js';
import { GAME_CONFIG } from '../Game.js';
import Utils from '../Utils.js';
import Entity from './Entity.js';
import Bonus from '../bonuses/Bonus.js';

export default class BonusBrick extends Entity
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