import sys
from PIL import Image
a=[Image.open(x).convert('RGB') for x in sys.argv[2:]];w=sum(x.width for x in a);c=Image.new('RGB',(w,max(x.height for x in a)));o=0
for x in a:c.paste(x,(o,0));o+=x.width
k=min(1,1900/w);c.resize((int(w*k),int(c.height*k))).save(sys.argv[1])
