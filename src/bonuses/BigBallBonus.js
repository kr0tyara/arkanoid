import { game } from '../index.js';
import { GAME_CONFIG } from '../Game.js';
import Bonus from './Bonus.js';

export default class BigBallBonus extends Bonus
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

    AboutToExpire()
    {
        super.AboutToExpire();

        for(let i in game.balls)
        {
            let ball = game.balls[i];
            if(ball.main)
                ball.Flicker(GAME_CONFIG.BALL_DIAMETER, GAME_CONFIG.BALL_DIAMETER);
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

        for(let i in game.balls)
        {
            let ball = game.balls[i];
            if(ball.main)
                ball.Unflicker();
        }
    }
}