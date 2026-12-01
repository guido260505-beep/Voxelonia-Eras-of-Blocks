import json
from fractions import Fraction

def frame(acc, dt, speed=1, paused=False):
    if not paused:
        acc += max(0, dt)*10*speed
    due=acc//1000000
    return min(due,8), acc%1000000

out={}
for speed in (1,2,3):
    acc=0; ticks=0; first=[]
    for i in range(60):
        n,acc=frame(acc,16667,speed); ticks+=n
        if i<6: first.append([n,acc])
    assert (ticks,acc)==(10*speed,200*speed)
    out[str(speed)+'x']={'added':60*16667*10*speed,'ticks':ticks,'acc':acc,'alpha':acc/1000000,'first_six':first}
assert out['1x']['first_six']==[[0,166670],[0,333340],[0,500010],[0,666680],[0,833350],[1,20]]
n,acc=frame(0,1000500,3)
assert (n,acc)==(8,15000)
out['hitch']={'due':30,'run':n,'drop':22,'acc':acc,'alpha':acc/1000000,'next':frame(acc,16667,3)}
assert frame(0,3000000)==(8,0)
assert frame(999999,0)==(0,999999)
assert frame(999999,-100)==(0,999999)
assert all(frame(123456,16667,3,True)==(0,123456) for _ in range(60))
out['cap_fps_ideal']=str(Fraction(30,8))
out['144hz_first_frame']=frame(0,6944,1)
out['unspecified_fixture_acc_900000']={'first_1x_frame':frame(900000,16667),'hitch_3x':frame(900000,1000500,3),'three_seconds':frame(900000,3000000)}
out['tile_at_speed27']={'continuous_seconds':256/270,'centre_arrival_ticks':(256+26)//27,'distance_in_10_unclamped_ticks':270}
# Rendering counterexample: prior tick positions 0 and 27, alpha=0;
# eight hitch ticks yield previous/current positions 216 and 243.
out['hitch_draw_jump_subtiles']=216+27*.015
# A real 1-second dt split equally and rounded gives the specified 1,000,020 us.
out['rounded_second_us']=60*16667
print(json.dumps(out,indent=2))
