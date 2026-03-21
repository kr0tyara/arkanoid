import { game } from '../index.js';
import { GAME_CONFIG } from '../Game.js';
import Bonus from './Bonus.js';

export default class AddHPBonus extends Bonus
{
    constructor()
    {
        super(GAME_CONFIG.BONUS_ADD_HP);
    }

    Enable()
    {
        super.Enable();

        game.hp = Math.min(game.hp + 1, GAME_CONFIG.INITIAL_HP);

        this.Disable();
    }
}