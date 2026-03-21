import { game } from '../index.js';
import { GAME_CONFIG } from '../Game.js';
import Bonus from './Bonus.js';

export default class BigPaddleBonus extends Bonus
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

    AboutToExpire()
    {
        super.AboutToExpire();
        game.paddle.Flicker(GAME_CONFIG.PADDLE_WIDTH, game.paddle.h);
    }

    Disable()
    {
        super.Disable();
        
        let oldW = game.paddle.w;
        game.paddle.w = GAME_CONFIG.PADDLE_WIDTH;
        game.paddle.x += (oldW - game.paddle.w) / 2;

        game.paddle.Unflicker();
    }
}