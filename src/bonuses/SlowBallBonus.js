import { game } from '../index.js';
import { GAME_CONFIG } from '../Game.js';
import Bonus from './Bonus.js';

export default class SlowBallBonus extends Bonus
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