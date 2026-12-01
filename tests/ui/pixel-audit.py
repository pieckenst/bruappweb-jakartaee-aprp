"""Decoded-pixel parity and cross-density sprite diagnostics; no source art modified."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageChops, ImageStat
import json, hashlib, math, sys
root=Path("src/main/webapp/enyo/framework")
out=Path(sys.argv[1] if len(sys.argv)>1 else "ui-visuals/artwork")
out.mkdir(parents=True,exist_ok=True)
records=[]; images={}
for theme in ("Heritage","Onyx"):
    base=root/"source/palm/themes"/theme
    for p in sorted(base.rglob("*.png")):
        name=p.relative_to(base).as_posix()
        with Image.open(p) as original:
            im=original.convert("RGBA")
        with Image.open(root/"build/palm/themes"/theme/name) as built:
            assert im.size==built.size and im.tobytes()==built.convert("RGBA").tobytes(), (theme,name)
        alpha=im.getchannel("A")
        records.append(dict(theme=theme,name=name,width=im.width,height=im.height,
                            rgba_sha256=hashlib.sha256(im.tobytes()).hexdigest(),
                            nontransparent_bbox=alpha.getbbox(),alpha_extrema=alpha.getextrema(),
                            unique_rgba=len(im.getcolors(im.width*im.height) or [])))
        images[(theme,name)]=im
def sheet(items,filename,cols=5,w=220,h=160):
    canvas=Image.new("RGB",(cols*w,math.ceil(len(items)/cols)*h),"#26323f");d=ImageDraw.Draw(canvas)
    for i,(label,src) in enumerate(items):
        x=i%cols*w;y=i//cols*h
        ratio=min((w-16)/src.width,(h-40)/src.height,3)
        thumb=src.resize((max(1,round(src.width*ratio)),max(1,round(src.height*ratio))),Image.Resampling.NEAREST if ratio>=1 else Image.Resampling.LANCZOS)
        tile=Image.new("RGB",thumb.size,"#dce1e6");td=ImageDraw.Draw(tile)
        for ty in range(0,tile.height,8):
            for tx in range(0,tile.width,8):
                if (tx//8+ty//8)%2: td.rectangle((tx,ty,tx+7,ty+7),fill="#b1bac4")
        tile.paste(thumb,(0,0),thumb)
        canvas.paste(tile,(x+(w-thumb.width)//2,y+5))
        d.text((x+5,y+h-30),label[:35],fill="white")
        d.text((x+5,y+h-16),f"{src.width} x {src.height}",fill="#bbc9d8")
    canvas.save(out/filename)
for theme in ("Heritage","Onyx"):
    sheet([(name,im) for (t,name),im in images.items() if t==theme],theme.lower()+"-all.png")
def frames(im,starts,height):
    return [im.crop((0,y,im.width,y+height)) for y in starts]
def dist(a,b):
    def flat(im,bg):
        v=Image.new("RGBA",im.size,bg);v.alpha_composite(im)
        return v.convert("RGB").resize((48,48),Image.Resampling.LANCZOS)
    return sum(sum(ImageStat.Stat(ImageChops.difference(flat(a,bg),flat(b,bg))).mean)/3 for bg in ("black","white"))/2
specs=[
 ("checkbox",[0,32,64,96],32,[0,48,96,144],48),
 ("toggle-button",[1,33,65,97],30,[2,50,98,146],45),
 ("radiobutton",list(range(0,592,37)),36,list(range(0,880,55)),54),
 ("slider-handle",[0,40],40,[0,60],60),
 ("progress-button-cancel",[0,32],32,[0,48],48),
 ("menuitem-arrow",[0,24],24,[0,36],36),
]
pairs=[]
for name,ys,h,his,hh in specs:
    a=images[("Onyx","images/"+name+".png")];b=images[("Onyx","images-1.5/"+name+".png")]
    assert max(ys)+h<=a.height and max(his)+hh<=b.height,name
    aa=frames(a,ys,h);bb=frames(b,his,hh)
    distances=[[round(dist(x,y),4) for y in bb] for x in aa]
    nearest=[min(range(len(bb)),key=lambda j:row[j]) for row in distances]
    pairs.append(dict(asset=name,normal_offsets=ys,hidpi_offsets=his,distances=distances,nearest_hidpi_frame=nearest,mismatches=[i for i,j in enumerate(nearest) if i!=j]))
    sheet([(f"1x frame {i}",x) for i,x in enumerate(aa)]+[(f"1.5x frame {i}",x) for i,x in enumerate(bb)],"frames-"+name+".png",cols=min(8,len(aa)),w=140,h=120)
for name,side in (("spinner",32),("spinner-large",128)):
    im=images[("Heritage","images/"+name+".png")]
    assert im.size==(side,side*12),name
    ff=frames(im,list(range(0,side*12,side)),side)
    assert len({x.tobytes() for x in ff})>1,name
    sheet([(f"frame {i}",x) for i,x in enumerate(ff)],"heritage-"+name+"-frames.png",cols=6,w=180,h=170)
checkbox=next(p for p in pairs if p['asset']=='checkbox')
assert checkbox['nearest_hidpi_frame']==[1,0,3,2], 'CheckBox artwork order changed; review CSS mapping'
report=dict(count=len(records),assets=records,frame_comparisons=pairs,
            methodology="RGBA decoded equality source/build; alpha bounding boxes; two-background resized mean absolute RGB difference. Nearest frame is diagnostic, not semantic proof. Contact sheets retain original pixels; no source art modified.")
(out/"pixel-audit.json").write_text(json.dumps(report,indent=2),encoding="utf-8")
print("Decoded pixel parity:",len(records),"PNGs; cross-DPR nearest frame diagnostics:",[(p["asset"],p["mismatches"]) for p in pairs])
