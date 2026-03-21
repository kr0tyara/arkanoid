export default class Utils
{
    static Collision(_a, _b)
    {
        return  _a.x < _b.x + _b.w &&
                _a.x + _a.w > _b.x &&
                _a.y < _b.y + _b.h &&
                _a.y + _a.h > _b.y;
    }

    static Lerp(_a, _b, _i)
    {
        return (1 - _i) * _a + _i * _b;
    }
    static LerpRotation(_a, _b, _i)
    {
        let a = Utils.Lerp(Math.sin(_a), Math.sin(_b), _i);
        let b = Utils.Lerp(Math.cos(_a), Math.cos(_b), _i);

        return Math.atan2(a, b);
    }

    static Random(_min, _max)
    {
        return Math.random() * (_max - _min) + _min;
    }
    static RandomRound(_min, _max)
    {
        return Math.floor(Math.random() * (_max - _min) + _min);
    }
    static RandomArray(_array)
    {
        let len = _array.length;
        return _array[this.RandomRound(0, len)];
    }

    static Clamp(_value, _min, _max)
    {
        return Math.min(Math.max(_value, _min), _max);
    }
    
    static RoundRect(_ctx, _x, _y, _w, _h, _r)
    {
        if(_w < 2 * _r) _r = _w / 2;
        if(_h < 2 * _r) _r = _h / 2;
        _ctx.beginPath();
        _ctx.moveTo(_x + _r, _y);
        _ctx.arcTo(_x + _w, _y,   _x + _w, _y + _h, _r);
        _ctx.arcTo(_x + _w, _y + _h, _x,   _y + _h, _r);
        _ctx.arcTo(_x, _y + _h, _x, _y, _r);
        _ctx.arcTo(_x, _y, _x + _w, _y, _r);
        _ctx.closePath();
    }
}