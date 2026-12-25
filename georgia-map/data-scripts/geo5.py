# English names from the Georgian ones where Overture has Abkhaz, Ossetian or Russian forms; settlements reassigned; checks
import pickle,re,shapely,numpy as np,pyarrow.parquet as pq,difflib
from shapely import wkb
g=pickle.load(open('v2/g1.pkl','rb'));U=g['U'];LON0,LAT0,KX,KY=g['fw'];L=pickle.load(open('L.pkl','rb'))
T=dict(zip('აბგდევზთიკლმნოპჟრსტუფქღყშჩცძწჭხჯჰ',['a','b','g','d','e','v','z','t','i','k','l','m','n','o','p','zh','r','s','t','u','p','k','gh','q','sh','ch','ts','dz','ts','ch','kh','j','h']))
def tr(s): 
    o=''.join(T.get(c,c) for c in s); return re.sub(r'(^|[ -])([a-z])',lambda m:m[1]+m[2].upper(),o)
fw=lambda lon,lat:((lon-LON0)*KX,(lat-LAT0)*KY)
occ={0,1,2,3,4,5,8,33,34,35,60,67}
D={x['id']:x for x in pq.read_table('division.parquet').to_pylist()}
out=[];moved=[];far=[]
for k,e,ui,lon,lat,cl,pop,pg in L:
    q=shapely.Point(*fw(lon,lat)); n=next((i for i,u in enumerate(U) if not u.get('x') and u['s'].contains(q)),None)
    if n is None: n=min((i for i in range(len(U)) if not U[i].get('x')),key=lambda i:U[i]['s'].distance(q))
    if n!=ui: moved.append((k,U[ui]['n'][:10],U[n]['n'][:10]))
    k=k.strip()
    if n in occ or not e: e2=tr(k)
    else:
        e2=e; r=difflib.SequenceMatcher(None,re.sub('[^a-z]','',e.lower()),tr(k).lower()).ratio()
        if r<.6: far.append((k,e,round(r,2),U[n]['n'][:12],cl)); e2=tr(k)
    out.append((k,e2,n,lon,lat,cl,pop,pg))
print(len(moved),moved);print(len(far),far)
have={o[0] for o in out if o[2] in(0,1,2,3,4,5,8)}
add={'Риҵа':'რიწა','Ԥсырӡха':'ფსირცხა','Приморское':'პრიმორსკოე','Шакуран':'შაკურანი','Аҷандара':'აჭანდარა','Захаровка':'ზახაროვკა','Ацитрус':'აციტრუსი'}
for x in D.values():
    p=x['names']['primary']
    if x['subtype']=='locality' and x['region']=='GE-AB' and p in add:
        pt=wkb.loads(x['geometry']); q=shapely.Point(*fw(pt.x,pt.y)); n=next((i for i,u in enumerate(U) if not u.get('x') and u['s'].contains(q)),None)
        print('add?',add[p],add[p] in have,n and U[n]['n'],x['class'],[o[0] for o in out if abs(o[3]-pt.x)*KX<1.2 and abs(o[4]-pt.y)*KY<1.2])
        if n in(0,1,2,3,4,5) and (add[p] not in have or p=='Приморское'): out.append((add[p],tr(add[p]),n,pt.x,pt.y,x['class'] or 'village',0,None))
NM={'ტყვარჩელი':'Tkvarcheli','სოხუმი':'Sokhumi','ბიჭვინთა':'Bichvinta','ახალი ათონი':'Akhali Atoni'}
out=[(o[0],NM.get(o[0],o[1]),*o[2:]) if o[2]<9 else o for o in out]
RN={'ყულანირჰუა':'ყულანურხვა','ხუაფი':'ხოფი','ბზიბთა':'ბზიფი'}
out=[(RN[o[0]],tr(RN[o[0]]),*o[2:]) if o[2]<9 and o[0] in RN else o for o in out]
# the same village twice within 1.2 km: keep the bigger record
keep=[];dup=[]
for o in sorted(out,key=lambda o:(-{'city':3,'town':2,'village':1}.get(o[5],0),o[7] is None)):
    if any(k[0]==o[0] and k[2]==o[2] and np.hypot((k[3]-o[3])*KX,(k[4]-o[4])*KY)<1.2 for k in keep): dup.append((o[0],U[o[2]]['n'][:9]))
    else: keep.append(o)
print('dup',len(dup),dup); out=keep
print('rows',len(out)); pickle.dump(out,open('v2/L.pkl','wb'))
gu='აჩიგვარა ბედია განახლება გუდავა დიხაზურგა ბარღები თაგილონი ლეკუხონა მუხური ნაბაკევი ოტობაია ოქუმი რეფო რეჩხი საბერიო სიდა ფიჩორი ღუმურიში ჩხორთოლი წარჩე ჭუბურხინჯი'.split()
for nme in gu: print(nme,{U[o[2]]['n'][:9] for o in out if nme in o[0]},end=' ')
print()
for nme in 'ააცი აბღარხუ აგარაკი ანუხვა აჭანდარა ახალსოფელი ბარმიში ბლაბურხვა დურიფში ზვანდრიფში კალდახვარა ლიხნი მუგუძირხვა მწარა ოთხარა პრიმორსკოე ფსირცხა ყულანურხვა ხოფი ჯირხვა ალახაძი ბაღნარი კოლხიდა ლესელიძე ლიძავა მეხადირი მიქელრიფში ხაშუფსე ხეივანი ხოლოდნაია მიუსერა ბზიფი განთიადი'.split(): print(nme,{U[o[2]]['n'][:9] for o in out if nme[:-1] in o[0]} or 'NO',end='; ')
