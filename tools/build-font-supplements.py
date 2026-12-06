"""Generate tiny Korean-variant supplements from installed SIL OFL Noto CJK fonts."""
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools import subset

root=Path(__file__).resolve().parent.parent
for key,source in [('sans','NotoSansCJK-Regular.ttc'),('serif','NotoSerifCJK-Regular.ttc')]:
    font=TTFont('/usr/share/fonts/opentype/noto/'+source,fontNumber=1)
    options=subset.Options()
    options.name_IDs=['*']
    sub=subset.Subsetter(options=options)
    sub.populate(text='敎緖')
    sub.subset(font)
    for record in font['name'].names:
        if record.nameID in [1,2,3,4,6,16,17]:
            value='HanjaSupplement'+key.title()
            record.string=value.encode(record.getEncoding(),errors='replace')
    font.flavor='woff'
    font.save(root/'fonts'/(key+'-kr.woff'))
