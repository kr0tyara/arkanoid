import Game from './Game.js';
import {GAME_CONFIG} from './Game.js';

import Bonus from './bonuses/Bonus.js';
import AddHPBonus from './bonuses/AddHPBonus.js';
import BigPaddleBonus from './bonuses/BigPaddleBonus.js';
import AddBallBonus from './bonuses/AddBallBonus.js';
import SlowBallBonus from './bonuses/SlowBallBonus.js';
import BigBallBonus from './bonuses/BigBallBonus.js';

export var game;

window.addEventListener('load', () =>
{
    game = new Game();
    game.Init();

    Bonus.Register(GAME_CONFIG.BONUS_ADD_BALL, AddBallBonus);
    Bonus.Register(GAME_CONFIG.BONUS_ADD_HP, AddHPBonus);
    Bonus.Register(GAME_CONFIG.BONUS_BIG_BALL, BigBallBonus);
    Bonus.Register(GAME_CONFIG.BONUS_BIG_PADDLE, BigPaddleBonus);
    Bonus.Register(GAME_CONFIG.BONUS_SLOW_BALL, SlowBallBonus);

    document.querySelector('#app_close_tutorial').addEventListener('click', () =>
    {
        document.querySelector('#app_tutorial').style.display = 'none';
    });
});