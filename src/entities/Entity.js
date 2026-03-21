export default class Entity
{
    constructor(_x, _y, _w, _h)
    {
        this.x = _x;
        this.y = _y;
        this.w = _w;
        this.h = _h;
        
        this.flicker = null;
    }

    Render(_ctx, _dt)
    {
        _ctx.fillStyle = '#9c0000';
        _ctx.fillRect(this.x, this.y, this.w, this.h);
    }

    Flicker(_w, _h)
    {
        this.flicker = {w: _w, h: _h};
    }
    Unflicker()
    {
        this.flicker = null;
    }
}