import { game } from '../index.js';
import { GAME_CONFIG } from '../Game.js';
import Utils from '../Utils.js';
import Entity from './Entity.js';
import BonusBrick from './BonusBrick.js';

export default class Brick extends Entity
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