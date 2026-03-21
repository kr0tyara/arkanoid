import { game } from '../index.js';
import { GAME_CONFIG } from '../Game.js';
import Bonus from './Bonus.js';

export default class AddBallBonus extends Bonus
{
    constructor()
    {
        super(GAME_CONFIG.BONUS_ADD_BALL);
    }

    Enable()
    {
        super.Enable();

        game.SpawnBall(false);

        this.Disable();
    }
}