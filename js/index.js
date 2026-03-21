import Game from './Game.js';

export var game;

window.addEventListener('load', () =>
{
    game = new Game();
    game.Init();
});