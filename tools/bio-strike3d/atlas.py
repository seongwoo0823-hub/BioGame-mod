from PIL import Image
P=['tcell','bcell','macro','nk','dend','helix','virus','corona','adeno','bacteria','phage','amoeba','staph','ministaph','prion','hpylori','tb','candida','strep','boss','rifle','smg','shotgun','sniper','launcher','burner','cryo','grenade','melee']
D='./'
im=Image.new('RGBA',(1200,1000))
for i,n in enumerate(P):
    a=Image.open(D+f'pic/{n}.png').convert('RGBA')
    if i>5:
        a=a.crop(a.getbbox()); k=190/max(a.size); a=a.resize((round(a.width*k),round(a.height*k)),Image.LANCZOS); im.paste(a,(i%6*200+(200-a.width)//2,i//6*200+(200-a.height)//2))
    else: im.paste(a.resize((200,200),Image.LANCZOS),(i%6*200,i//6*200))
im.save('/home/user/test-mod/assets/bio-strike-pic.webp',quality=88,method=6)
b=Image.new('RGBA',im.size,(120,130,160,255));b.alpha_composite(im);b.convert('RGB').save(D+'atlas.png')
