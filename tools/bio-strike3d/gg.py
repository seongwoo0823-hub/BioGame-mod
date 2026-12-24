import os
from PIL import Image
A='virus corona adeno bacteria phage amoeba staph ministaph prion hpylori tb candida strep boss'.split()
c=Image.new('RGB',(7*480,4*480),(158,173,189))
for i,n in enumerate(A):
    for k,v in enumerate('fb'):
        p='g_%s_%s.png'%(n,v)
        if os.path.exists(p):c.paste(Image.open(p).convert('RGB'),(i%7*480,(i//7*2+k)*480))
c.resize((2000,1143)).save('look.jpg')
