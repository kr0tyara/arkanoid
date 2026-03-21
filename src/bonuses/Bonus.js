import { GAME_CONFIG } from '../Game.js';

export default class Bonus
{
    static All = {};

    constructor(_type)
    {
        this.type = _type;

        this.maxLifetime = 600;
        this.lifetime = this.maxLifetime;
        this.toDestroy = false;

        this.aboutToExpire = false;
    }

    static Register(_type, _class)
    {
        Bonus.All[_type] = _class;
    }

    static GetByType(_type)
    {
        let bonusClass = Bonus.All[_type];
        if(bonusClass != null)
            return new bonusClass();

        return null;
    }

    SpriteOffset()
    {
        let spriteOffset = 0;
        
        switch(this.type)
        {
            case GAME_CONFIG.BONUS_BIG_PADDLE:
                spriteOffset = 0;
                break;

            case GAME_CONFIG.BONUS_ADD_BALL:
                spriteOffset = 1;
                break;

            case GAME_CONFIG.BONUS_SLOW_BALL:
                spriteOffset = 2;
                break;

            case GAME_CONFIG.BONUS_ADD_HP:
                spriteOffset = 3;
                break;

            case GAME_CONFIG.BONUS_BIG_BALL:
                spriteOffset = 4;
                break;
        }

        return spriteOffset;
    }

    Update(_dt)
    {
        this.lifetime -= _dt;

        if(this.lifetime < this.maxLifetime / 4 && !this.aboutToExpire)
            this.AboutToExpire();

        if(this.lifetime < 0)
            this.Disable();
    }

    Enable()
    {
        this.lifetime = this.maxLifetime;
    }

    AboutToExpire()
    {
        this.aboutToExpire = true;
    }

    Disable()
    {
        this.toDestroy = true;
    }
}